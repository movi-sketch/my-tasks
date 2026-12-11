import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

const SESSION_COOKIE = 'session'
const SESSION_DAYS = 30
const SCRYPT_KEYLEN = 64
const PRIORITIES = new Set(['low', 'normal', 'high'])

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function openDatabase() {
  const dbPath = path.resolve(process.cwd(), 'data', 'app.sqlite')
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  const db = new DatabaseSync(dbPath)
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      priority TEXT NOT NULL,
      due_date TEXT,
      done INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      completed_at TEXT,
      position INTEGER NOT NULL,
      PRIMARY KEY (user_id, id)
    );

    CREATE TABLE IF NOT EXISTS gamification (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      xp INTEGER NOT NULL,
      awarded_json TEXT NOT NULL,
      streak INTEGER NOT NULL,
      last_active_date TEXT
    );
  `)
  return db
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex')
  return `scrypt$${salt}$${hash}`
}

function verifyPassword(password, stored) {
  const [scheme, salt, expectedHex] = String(stored).split('$')
  if (scheme !== 'scrypt' || !salt || !expectedHex) return false
  const expected = Buffer.from(expectedHex, 'hex')
  const actual = scryptSync(password, salt, expected.length)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest('hex')
}

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function isEmail(value) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function parseCookies(req) {
  const raw = req.headers.cookie || ''
  const cookies = {}
  for (const part of raw.split(';')) {
    const index = part.indexOf('=')
    if (index === -1) continue
    const key = part.slice(0, index).trim()
    const value = part.slice(index + 1).trim()
    if (key) cookies[key] = decodeURIComponent(value)
  }
  return cookies
}

function setSessionCookie(res, token, maxAge = SESSION_DAYS * 24 * 60 * 60) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`,
  )
}

function clearSessionCookie(res) {
  setSessionCookie(res, '', 0)
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(body)
}

function sendError(res, error) {
  if (error instanceof HttpError) {
    sendJson(res, error.status, { error: error.message })
    return
  }
  console.error(error)
  sendJson(res, 500, { error: 'Внутренняя ошибка сервера' })
}

async function readJson(req) {
  let raw = ''
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 2_000_000) throw new HttpError(413, 'Слишком большой запрос')
  }
  if (!raw) return {}
  try {
    return JSON.parse(raw)
  } catch {
    throw new HttpError(400, 'Некорректный JSON')
  }
}

function publicUser(row) {
  return { id: row.id, email: row.email }
}

function createSession(db, userId) {
  const token = randomBytes(32).toString('base64url')
  const now = new Date()
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  db.prepare(
    'INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(randomUUID(), userId, tokenHash(token), expiresAt.toISOString(), now.toISOString())
  return token
}

function userBySession(db, req) {
  const token = parseCookies(req)[SESSION_COOKIE]
  if (!token) return null
  const row = db
    .prepare(
      `SELECT users.id, users.email, sessions.expires_at
       FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = ?`,
    )
    .get(tokenHash(token))
  if (!row) return null
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token))
    return null
  }
  return publicUser(row)
}

function requireUser(db, req, res) {
  const user = userBySession(db, req)
  if (!user) {
    sendJson(res, 401, { error: 'Требуется вход' })
    return null
  }
  return user
}

function validateTask(value, index) {
  if (typeof value !== 'object' || value === null) throw new HttpError(400, 'Некорректная задача')
  const id = typeof value.id === 'string' ? value.id : ''
  const title = typeof value.title === 'string' ? value.title.trim() : ''
  const description = typeof value.description === 'string' ? value.description : ''
  const priority = typeof value.priority === 'string' ? value.priority : ''
  const dueDate = value.dueDate === null || typeof value.dueDate === 'string' ? value.dueDate : null
  const done = value.done === true
  const createdAt = typeof value.createdAt === 'string' ? value.createdAt : ''
  const completedAt =
    value.completedAt === null || typeof value.completedAt === 'string' ? value.completedAt : null

  if (!id || id.length > 200 || !title || title.length > 500) {
    throw new HttpError(400, 'Некорректная задача')
  }
  if (!PRIORITIES.has(priority) || !createdAt || description.length > 20_000) {
    throw new HttpError(400, 'Некорректная задача')
  }

  return {
    id,
    title,
    description,
    priority,
    dueDate: dueDate || null,
    done,
    createdAt,
    completedAt,
    position: index,
  }
}

function validateGamification(value) {
  if (value === null || value === undefined) return null
  if (typeof value !== 'object') throw new HttpError(400, 'Некорректная геймификация')
  const xp = value.xp
  const awarded = value.awarded
  const streak = value.streak
  const lastActiveDate = value.lastActiveDate

  if (typeof xp !== 'number' || !Number.isFinite(xp) || xp < 0) {
    throw new HttpError(400, 'Некорректная геймификация')
  }
  if (typeof awarded !== 'object' || awarded === null || Array.isArray(awarded)) {
    throw new HttpError(400, 'Некорректная геймификация')
  }
  for (const points of Object.values(awarded)) {
    if (typeof points !== 'number' || !Number.isFinite(points) || points < 0) {
      throw new HttpError(400, 'Некорректная геймификация')
    }
  }
  if (typeof streak !== 'number' || !Number.isInteger(streak) || streak < 0) {
    throw new HttpError(400, 'Некорректная геймификация')
  }
  if (lastActiveDate !== null && typeof lastActiveDate !== 'string') {
    throw new HttpError(400, 'Некорректная геймификация')
  }

  return {
    xp: Math.floor(xp),
    awarded,
    streak,
    lastActiveDate: lastActiveDate || null,
  }
}

function readState(db, userId) {
  const tasks = db
    .prepare(
      `SELECT id, title, description, priority, due_date, done, created_at, completed_at
       FROM tasks WHERE user_id = ? ORDER BY position ASC`,
    )
    .all(userId)
    .map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      priority: row.priority,
      dueDate: row.due_date ?? null,
      done: row.done === 1,
      createdAt: row.created_at,
      completedAt: row.completed_at ?? null,
    }))

  const gameRow = db
    .prepare(
      'SELECT xp, awarded_json, streak, last_active_date FROM gamification WHERE user_id = ?',
    )
    .get(userId)

  let gamification = null
  if (gameRow) {
    let awarded = {}
    try {
      awarded = JSON.parse(gameRow.awarded_json)
    } catch {
      awarded = {}
    }
    gamification = {
      xp: gameRow.xp,
      awarded,
      streak: gameRow.streak,
      lastActiveDate: gameRow.last_active_date ?? null,
    }
  }

  return { tasks, gamification }
}

function saveState(db, userId, body) {
  if (!body || !Array.isArray(body.tasks)) throw new HttpError(400, 'Ожидается массив задач')
  if (body.tasks.length > 2000) throw new HttpError(400, 'Слишком много задач')
  const tasks = body.tasks.map((task, index) => validateTask(task, index))
  const gamification = validateGamification(body.gamification)

  db.exec('BEGIN IMMEDIATE')
  try {
    db.prepare('DELETE FROM tasks WHERE user_id = ?').run(userId)
    const insert = db.prepare(
      `INSERT INTO tasks
       (user_id, id, title, description, priority, due_date, done, created_at, completed_at, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const task of tasks) {
      insert.run(
        userId,
        task.id,
        task.title,
        task.description,
        task.priority,
        task.dueDate,
        task.done ? 1 : 0,
        task.createdAt,
        task.completedAt,
        task.position,
      )
    }

    if (gamification) {
      db.prepare(
        `INSERT INTO gamification (user_id, xp, awarded_json, streak, last_active_date)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           xp = excluded.xp,
           awarded_json = excluded.awarded_json,
           streak = excluded.streak,
           last_active_date = excluded.last_active_date`,
      ).run(
        userId,
        gamification.xp,
        JSON.stringify(gamification.awarded),
        gamification.streak,
        gamification.lastActiveDate,
      )
    } else {
      db.prepare('DELETE FROM gamification WHERE user_id = ?').run(userId)
    }

    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

async function handleAuth(db, req, res, url) {
  if (url.pathname === '/api/auth/register' && req.method === 'POST') {
    const body = await readJson(req)
    const email = normalizeEmail(body.email)
    const password = typeof body.password === 'string' ? body.password : ''

    if (!isEmail(email)) throw new HttpError(400, 'Введите корректный email')
    if (password.length < 8 || password.length > 128) {
      throw new HttpError(400, 'Пароль должен быть от 8 до 128 символов')
    }
    const existing = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE').get(email)
    if (existing) throw new HttpError(409, 'Пользователь с таким email уже зарегистрирован')

    const userId = randomUUID()
    const now = new Date().toISOString()
    try {
      db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
        userId,
        email,
        hashPassword(password),
        now,
      )
    } catch {
      throw new HttpError(409, 'Пользователь с таким email уже зарегистрирован')
    }
    const token = createSession(db, userId)
    setSessionCookie(res, token)
    return sendJson(res, 201, { user: { id: userId, email } })
  }

  if (url.pathname === '/api/auth/login' && req.method === 'POST') {
    const body = await readJson(req)
    const email = normalizeEmail(body.email)
    const password = typeof body.password === 'string' ? body.password : ''
    const row = db
      .prepare('SELECT id, email, password_hash FROM users WHERE email = ? COLLATE NOCASE')
      .get(email)
    if (!row || !verifyPassword(password, row.password_hash)) {
      throw new HttpError(401, 'Неверный email или пароль')
    }
    const token = createSession(db, row.id)
    setSessionCookie(res, token)
    return sendJson(res, 200, { user: publicUser(row) })
  }

  if (url.pathname === '/api/auth/logout' && req.method === 'POST') {
    const token = parseCookies(req)[SESSION_COOKIE]
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token))
    clearSessionCookie(res)
    return sendJson(res, 200, { ok: true })
  }

  if (url.pathname === '/api/auth/me' && req.method === 'GET') {
    const user = userBySession(db, req)
    return sendJson(res, 200, { user: user ?? null })
  }

  return sendJson(res, 404, { error: 'Не найдено' })
}

async function handleState(db, req, res, url) {
  if (url.pathname === '/api/state' && req.method === 'GET') {
    const user = requireUser(db, req, res)
    if (!user) return
    return sendJson(res, 200, readState(db, user.id))
  }

  if (url.pathname === '/api/state' && req.method === 'PUT') {
    const user = requireUser(db, req, res)
    if (!user) return
    const body = await readJson(req)
    saveState(db, user.id, body)
    return sendJson(res, 200, { ok: true })
  }

  return sendJson(res, 404, { error: 'Не найдено' })
}

export function createApiMiddleware() {
  const db = openDatabase()

  return async function apiMiddleware(req, res, next) {
    if (!req.url || !req.url.startsWith('/api/')) {
      next()
      return
    }

    try {
      const url = new URL(req.url, 'http://localhost')
      if (url.pathname === '/api/health' && req.method === 'GET') {
        sendJson(res, 200, { ok: true })
        return
      }
      if (url.pathname.startsWith('/api/auth/')) {
        await handleAuth(db, req, res, url)
        return
      }
      if (url.pathname.startsWith('/api/state')) {
        await handleState(db, req, res, url)
        return
      }
      sendJson(res, 404, { error: 'Не найдено' })
    } catch (error) {
      sendError(res, error)
    }
  }
}

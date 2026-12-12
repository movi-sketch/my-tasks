import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

const SITE = 'https://movi-sketch.github.io/my-tasks/'
const SUPABASE_HOST = 'vsqhhsmsvqzofykznkwo'

async function get(path: string): Promise<Response> {
  return fetch(path)
}

describe('smoke: опубликованный сайт', () => {
  it('главная отдаёт 200 и HTML приложения', async () => {
    const response = await get(SITE)
    const html = await response.text()

    assert.equal(response.status, 200)
    assert.ok(html.includes('Мои задачи'), 'в HTML нет заголовка')
    assert.ok(html.includes('id="root"'), 'в HTML нет корневого элемента')
    assert.ok(html.includes('/my-tasks/assets/'), 'ассеты не под /my-tasks/')
    assert.ok(html.includes('Content-Security-Policy'), 'в HTML нет CSP')
    assert.ok(html.includes('name="referrer"'), 'в HTML нет Referrer-Policy meta')
  })

  it('JS-бандл существует и в нём нет service_role', async () => {
    const html = await (await get(SITE)).text()
    const match = html.match(/src="([^"]+\.js)"/)
    assert.ok(match, 'не найден script src')

    const assetUrl = new URL(match[1], SITE).href
    const response = await get(assetUrl)
    const bundle = await response.text()

    assert.equal(response.status, 200)
    assert.ok(!bundle.includes('service_role'), 'в бандле есть service_role')
    assert.ok(bundle.includes(SUPABASE_HOST), 'в бандле нет URL Supabase — секреты не подхватились')
  })

  it('прямой заход на /reset-password отдаёт SPA через 404.html', async () => {
    const response = await get(`${SITE}reset-password`)
    const html = await response.text()

    assert.equal(response.status, 404)
    assert.ok(html.includes('id="root"'), '404.html не отдаёт приложение')
  })

  it('прямой заход на /task/:id отдаёт SPA через 404.html', async () => {
    const response = await get(`${SITE}task/smoke-test`)
    const html = await response.text()

    assert.equal(response.status, 404)
    assert.ok(html.includes('id="root"'), '404.html не отдаёт приложение')
  })

  it('прямой заход на /notes отдаёт SPA через 404.html', async () => {
    const response = await get(`${SITE}notes`)
    const html = await response.text()

    assert.equal(response.status, 404)
    assert.ok(html.includes('id="root"'), '404.html не отдаёт приложение')
  })
})

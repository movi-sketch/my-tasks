import { ListTodo, NotebookPen } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const LINKS = [
  { to: '/', label: 'Задачи', icon: ListTodo, end: true },
  { to: '/notes', label: 'Заметки', icon: NotebookPen, end: false },
]

export function BottomNav() {
  const { pathname } = useLocation()
  const { isDemo } = useAuth()

  // В демо-режиме заметки не сохраняются в аккаунте.
  if (isDemo) return null

  // Полноэкранная задача и восстановление пароля бар не показывают.
  if (pathname !== '/' && pathname !== '/notes') return null

  return (
    <nav className="bottom-nav" aria-label="Основная навигация">
      <div className="bottom-nav__inner">
        {LINKS.map((link) => {
          const Icon = link.icon
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `bottom-nav__link${isActive ? ' bottom-nav__link--active' : ''}`
              }
            >
              <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
              <span>{link.label}</span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

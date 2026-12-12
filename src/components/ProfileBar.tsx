import { LogOut } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '../context/AuthContext'
import { BrandLogo } from './BrandLogo'

export function ProfileBar() {
  const { user, logout, isDemo } = useAuth()
  if (!user) return null

  return (
    <div className="profile-bar">
      <BrandLogo />

      <div className="profile-bar__account">
        <span className="profile-bar__email" title={user.email}>
          {user.email}
        </span>
        {isDemo && (
          <Badge
            variant="outline"
            className="rounded-full border-badge-border bg-badge-surface px-2 py-0.5 text-[11px] font-medium text-badge-text"
          >
            Демо
          </Badge>
        )}
        <button type="button" className="profile-bar__logout" onClick={() => void logout()}>
          <LogOut size={14} strokeWidth={1.8} aria-hidden="true" />
          Выйти
        </button>
      </div>
    </div>
  )
}

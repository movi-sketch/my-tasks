interface BrandLogoProps {
  size?: 'sm' | 'lg'
}

/**
 * Логотип Aweek: монограмма «a» с оранжевой точкой и антиквенный wordmark.
 * Используется в шапке приложения и на экране входа.
 */
export function BrandLogo({ size = 'sm' }: BrandLogoProps) {
  return (
    <span className={`brand-logo brand-logo--${size}`} role="img" aria-label="Aweek">
      <span className="brand-logo__mark" aria-hidden="true">
        a
      </span>
      <span className="brand-logo__name" aria-hidden="true">
        Aweek
      </span>
    </span>
  )
}

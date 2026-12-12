import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '#/components/ui/button.tsx'
import { useTheme } from '#/components/ThemeProvider.tsx'

/**
 * Accessible light/dark switch for the public site.
 * The existing ThemeProvider persists the preference and applies it before paint.
 */
export function ThemeSwitchButton() {
  const { theme, setTheme } = useTheme()
  const [systemDark, setSystemDark] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemDark(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  const isDark = theme === 'dark' || (theme === 'system' && systemDark)
  const label = isDark ? 'Activer le mode clair' : 'Activer le mode sombre'

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={label}
      title={label}
      className="shrink-0"
    >
      {isDark ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
    </Button>
  )
}

import { useCallback, useState } from 'react'

export type Theme = 'dark' | 'light'
const KEY = 'dm-theme'

/** Stored choice first, then the OS preference; the Cockpit HUD defaults to dark. */
export function getInitialTheme(): Theme {
  try {
    const s = localStorage.getItem(KEY)
    if (s === 'dark' || s === 'light') return s
  } catch {
    /* storage blocked */
  }
  try {
    if (window.matchMedia('(prefers-color-scheme: light)').matches) return 'light'
  } catch {
    /* no matchMedia */
  }
  return 'dark'
}

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  document.documentElement.style.colorScheme = t
}

function saveTheme(t: Theme) {
  try {
    localStorage.setItem(KEY, t)
  } catch {
    /* storage blocked */
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    const t = getInitialTheme()
    applyTheme(t)
    return t
  })
  const toggle = useCallback(() => {
    setTheme((cur) => {
      const next: Theme = cur === 'dark' ? 'light' : 'dark'
      applyTheme(next)
      saveTheme(next)
      return next
    })
  }, [])
  return { theme, toggle }
}

/** Token names readable from canvas code; each maps to the CSS variable `--c-<name>` (an "r g b" triplet). */
export type ColorName =
  | 'bg'
  | 'surface'
  | 'line'
  | 'fg'
  | 'muted'
  | 'accent'
  | 'ok'
  | 'warn'
  | 'alert'
  | 'mesh'
  | 'eye'
  | 'lips'
  | 'iris'
  | 'axis-x'
  | 'axis-y'
  | 'axis-z'

let cache: Partial<Record<ColorName, string>> = {}
let observing = false

/** Resolves a design token to a canvas-ready colour at runtime (cached, invalidated on theme change). */
export function color(name: ColorName, alpha = 1): string {
  if (!observing) {
    observing = true
    new MutationObserver(() => {
      cache = {}
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  }
  let v = cache[name]
  if (!v) {
    v = getComputedStyle(document.documentElement).getPropertyValue(`--c-${name}`).trim() || '255 255 255'
    cache[name] = v
  }
  return `rgb(${v} / ${alpha})`
}

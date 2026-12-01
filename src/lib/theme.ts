export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'techaimart_theme';

export function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved =
      window.localStorage.getItem(THEME_STORAGE_KEY) ??
      window.localStorage.getItem('ecomtech_theme');
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'light';
}

export function applyTheme(theme: ThemeMode): void {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }
}

/**
 * Gently lifts dark brand accent colors in dark mode so accent text links
 * keep crisp WCAG AA readability against dark slate surfaces.
 */
export function getAccentTextColor(hex: string, theme: ThemeMode): string {
  if (theme === 'light') return hex;
  const cleaned = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return '#818cf8';
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  // Relative luminance check
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum >= 0.52) return hex;
  // Blend 48% toward white for crisp legibility on dark-900/950 backgrounds
  const nr = Math.min(255, Math.round(r + (255 - r) * 0.48));
  const ng = Math.min(255, Math.round(g + (255 - g) * 0.48));
  const nb = Math.min(255, Math.round(b + (255 - b) * 0.48));
  return `rgb(${nr}, ${ng}, ${nb})`;
}

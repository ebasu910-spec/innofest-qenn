import {createContext, useContext, useEffect, useState, type ReactNode} from 'react';

export type ThemeMode = 'light' | 'dark';
export type FontScaleMode = 'normal' | 'large' | 'xlarge';

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  fontScale: FontScaleMode;
  cycleFontScale: (dir: 1 | -1) => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const SCALE_MAP: Record<FontScaleMode, string> = {
  normal: '1',
  large: '1.1',
  xlarge: '1.22',
};

export function ThemeProvider({children}: {children: ReactNode}) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('zakon_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  const [fontScale, setFontScale] = useState<FontScaleMode>(() => {
    try {
      const saved = localStorage.getItem('zakon_font_scale');
      if (saved === 'normal' || saved === 'large' || saved === 'xlarge') return saved;
    } catch {
      // ignore
    }
    return 'normal';
  });

  const [highContrast, setHighContrast] = useState<boolean>(() => {
    try {
      return localStorage.getItem('zakon_high_contrast') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('zakon_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--a11y-scale', SCALE_MAP[fontScale]);
    try {
      localStorage.setItem('zakon_font_scale', fontScale);
    } catch {
      // ignore
    }
  }, [fontScale]);

  useEffect(() => {
    const root = document.documentElement;
    if (highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
    try {
      localStorage.setItem('zakon_high_contrast', highContrast ? '1' : '0');
    } catch {
      // ignore
    }
  }, [highContrast]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const cycleFontScale = (dir: 1 | -1) => {
    const order: FontScaleMode[] = ['normal', 'large', 'xlarge'];
    setFontScale((prev) => {
      const idx = order.indexOf(prev);
      const nextIdx = Math.max(0, Math.min(order.length - 1, idx + dir));
      return order[nextIdx];
    });
  };

  const toggleHighContrast = () => setHighContrast((prev) => !prev);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        fontScale,
        cycleFontScale,
        highContrast,
        toggleHighContrast,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

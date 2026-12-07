import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Appearance = 'light' | 'dark' | 'system';

type AppearanceContextValue = {
  appearance: Appearance;
  updateAppearance: (value: Appearance) => void;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

function isAppearance(value: string | null): value is Appearance {
  return value === 'light' || value === 'dark' || value === 'system';
}

function applyAppearance(appearance: Appearance) {
  const isDark =
    appearance === 'dark' ||
    (appearance === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.classList.toggle('light', !isDark);
}

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance] = useState<Appearance>('system');

  useEffect(() => {
    const storedAppearance = localStorage.getItem('appearance');
    if (isAppearance(storedAppearance)) {
      setAppearance(storedAppearance);
    }
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const updateSystemAppearance = () => applyAppearance(appearance);

    updateSystemAppearance();
    mediaQuery.addEventListener('change', updateSystemAppearance);

    return () =>
      mediaQuery.removeEventListener('change', updateSystemAppearance);
  }, [appearance]);

  const updateAppearance = useCallback((value: Appearance) => {
    setAppearance(value);
    localStorage.setItem('appearance', value);
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie =
      `appearance=${value}; Path=/; Max-Age=31536000;` +
      ` SameSite=Lax${secure}`;
    applyAppearance(value);
  }, []);

  const value = useMemo(
    () => ({ appearance, updateAppearance }),
    [appearance, updateAppearance],
  );

  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance() {
  const context = useContext(AppearanceContext);
  if (!context) {
    throw new Error('useAppearance must be used within AppearanceProvider.');
  }

  return context;
}

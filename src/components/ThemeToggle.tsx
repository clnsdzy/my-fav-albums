import { Sun, Moon } from 'lucide-react';

interface ThemeToggleProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export function ThemeToggle({ theme, toggleTheme }: ThemeToggleProps) {
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  const Icon = theme === 'dark' ? Sun : Moon;

  return (
    <button type="button" onClick={toggleTheme} className="site-theme-toggle" aria-label={label} title={label}>
      <Icon aria-hidden="true" size={19} strokeWidth={1.7} />
    </button>
  );
}

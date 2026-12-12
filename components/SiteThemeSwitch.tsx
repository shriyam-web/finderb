'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'finderb-site-theme';

function applyTheme(dark: boolean) {
  if (dark) document.documentElement.setAttribute('data-site-theme', 'dark');
  else document.documentElement.removeAttribute('data-site-theme');
  try {
    localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light');
  } catch {
    // Private mode can block storage. The theme still applies for this visit.
  }
}

/** Light is the default. Dark is stored only after the visitor chooses it. */
export default function SiteThemeSwitch({ compact = false }: { compact?: boolean }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.getAttribute('data-site-theme') === 'dark');
  }, []);

  const toggle = () => {
    const next = !dark;
    applyTheme(next);
    setDark(next);
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={dark}
        aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        className="site-theme-compact flex h-9 w-9 items-center justify-center rounded-lg text-[#153551] transition-colors"
      >
        {dark ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      className="site-nav-link w-full"
    >
      <span className="site-nav-link-icon">
        {dark ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}
      </span>
      <span className="min-w-0 flex-1">Dark theme</span>
      <span className="text-[11px] font-medium tracking-wide text-current opacity-60">{dark ? 'On' : 'Off'}</span>
    </button>
  );
}

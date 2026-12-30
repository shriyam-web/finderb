'use client';

import { useEffect, useState } from 'react';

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

function ThemeToggleFace({ dark }: { dark: boolean }) {
  return (
    <span className={`site-theme-toggle ${dark ? 'is-dark' : ''}`} aria-hidden>
      <span className="site-theme-toggle-day" />
      <span className="site-theme-toggle-night" />
      <svg className="site-theme-toggle-clouds" viewBox="0 0 30 18" focusable="false">
        <path
          fill="currentColor"
          d="M6.2 16.2C3.4 16.2 1.2 14.3 1.2 12c0-2 1.5-3.7 3.6-4.1C5.4 5.4 7.7 3.4 10.5 3.4c2.3 0 4.3 1.3 5.2 3.3.7-.5 1.5-.7 2.4-.7 2.6 0 4.8 1.9 5.1 4.4 1.8.3 3.2 1.8 3.2 3.7 0 2.1-1.8 3.8-4 3.8H6.2Z"
        />
      </svg>
      <svg className="site-theme-toggle-stars" viewBox="0 0 28 24" focusable="false">
        <circle cx="6" cy="7" r="1.15" fill="currentColor" />
        <circle cx="14.5" cy="16.5" r="0.85" fill="currentColor" />
        <circle cx="21" cy="8.5" r="0.7" fill="currentColor" />
        <path
          fill="currentColor"
          d="M11.2 4.1 12 6.2l2.2.3-1.7 1.4.5 2.2-2-1.2-2 1.2.5-2.2-1.7-1.4 2.2-.3.7-2.1Z"
        />
        <path
          fill="currentColor"
          d="M20.4 13.2 21 14.6l1.5.2-1.1 1 .3 1.5-1.3-.8-1.3.8.3-1.5-1.1-1 1.5-.2.6-1.4Z"
        />
      </svg>
      <span className="site-theme-toggle-knob">
        <span className="site-theme-toggle-crater site-theme-toggle-crater-a" />
        <span className="site-theme-toggle-crater site-theme-toggle-crater-b" />
        <span className="site-theme-toggle-crater site-theme-toggle-crater-c" />
      </span>
    </span>
  );
}

/** Light is the default. Dark is stored only after the visitor chooses it. */
export default function SiteThemeSwitch({ compact = false }: { compact?: boolean }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => {
      setDark(document.documentElement.getAttribute('data-site-theme') === 'dark');
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-site-theme'],
    });
    return () => observer.disconnect();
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
        role="switch"
        aria-checked={dark}
        aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
        className="site-theme-switch"
      >
        <ThemeToggleFace dark={dark} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      role="switch"
      aria-checked={dark}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="site-nav-link w-full"
    >
      <span className="min-w-0 flex-1">Theme</span>
      <ThemeToggleFace dark={dark} />
    </button>
  );
}

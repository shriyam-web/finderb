import { useEffect, useState } from 'react';

export function useCyclingPhrase(phrases: readonly string[], intervalMs = 2800) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (phrases.length < 2) return;

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % phrases.length);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [phrases, intervalMs]);

  return {
    phrase: phrases[index] ?? phrases[0] ?? '',
    index,
  };
}

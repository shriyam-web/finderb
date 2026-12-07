'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type BusinessProfileOfferBannerProps = {
  headline: string;
  detail: string;
  label: string;
};

const SAVING_EMOJIS = ['💰', '🏷️', '💸', '✨', '%', '💵'] as const;
const MAX_VISIBLE = 2;

type MotionPattern = 'sway' | 'zigzag' | 'driftLeft' | 'driftRight' | 'popRise';

type Floater = {
  id: number;
  emoji: string;
  x: number;
  drift: number;
  duration: number;
  size: number;
  pattern: MotionPattern;
  rotateAmt: number;
  rise: number;
};

const PATTERNS: MotionPattern[] = ['sway', 'zigzag', 'driftLeft', 'driftRight', 'popRise'];

function splitDeal(headline: string): { amount: string; suffix: string | null } {
  const trimmed = headline.trim();
  const match = trimmed.match(/^(.*?)(\s+off)$/i);
  if (match) return { amount: match[1].trim(), suffix: 'off' };
  return { amount: trimmed, suffix: null };
}

function SavingEmojiRain() {
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const nextId = useRef(0);
  const emojiIndex = useRef(0);
  const activeCount = useRef(0);
  const mounted = useRef(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const removeFloater = useCallback((id: number) => {
    activeCount.current = Math.max(0, activeCount.current - 1);
    setFloaters((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    mounted.current = true;

    const clearTimers = () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };

    const spawnOne = () => {
      if (!mounted.current || activeCount.current >= MAX_VISIBLE) return;
      const id = nextId.current++;
      const emoji = SAVING_EMOJIS[emojiIndex.current % SAVING_EMOJIS.length];
      emojiIndex.current += 1;
      activeCount.current += 1;
      const pattern = PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
      setFloaters((prev) => [
        ...prev,
        {
          id,
          emoji,
          x: 2 + Math.random() * 30,
          drift: 8 + Math.random() * 14,
          duration:
            pattern === 'popRise'
              ? 3800 + Math.random() * 900
              : pattern === 'zigzag'
                ? 4800 + Math.random() * 1200
                : 4200 + Math.random() * 1600,
          size: emoji === '%' ? 24 : 24 + Math.floor(Math.random() * 6),
          pattern,
          rotateAmt: 10 + Math.random() * 12,
          rise: 100 + Math.random() * 24,
        },
      ]);
    };

    const scheduleNext = () => {
      if (!mounted.current) return;
      const wait = 900 + Math.random() * 1800;
      const timer = setTimeout(() => {
        spawnOne();
        if (Math.random() > 0.55 && activeCount.current < MAX_VISIBLE) {
          const burst = setTimeout(spawnOne, 400 + Math.random() * 500);
          timers.current.push(burst);
        }
        scheduleNext();
      }, wait);
      timers.current.push(timer);
    };

    const kick = setTimeout(() => {
      spawnOne();
      const second = setTimeout(spawnOne, 500 + Math.random() * 400);
      timers.current.push(second);
      scheduleNext();
    }, 250);
    timers.current.push(kick);

    return () => {
      mounted.current = false;
      clearTimers();
    };
  }, []);

  return (
    <div className="finderb-savings-banner__lane" aria-hidden>
      {floaters.map((item) => (
        <span
          key={item.id}
          className={`finderb-savings-emoji finderb-savings-emoji--${item.pattern}`}
          style={{
            left: item.x,
            fontSize: item.size,
            animationDuration: `${item.duration}ms`,
            ['--drift' as string]: `${item.drift}px`,
            ['--rise' as string]: `${item.rise}px`,
            ['--rot' as string]: `${item.rotateAmt}deg`,
          }}
          onAnimationEnd={() => removeFloater(item.id)}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
}

/** White FinderB Savings coupon, matching the mobile app offer banner. */
export default function BusinessProfileOfferBanner({
  headline,
  detail,
}: BusinessProfileOfferBannerProps) {
  const { amount, suffix } = splitDeal(headline);
  const note = detail?.trim() || '';

  return (
    <div className="finderb-savings-banner">
      <div className="finderb-savings-banner__save">
        FinderB
        <br />
        Savings
      </div>
      <div className="finderb-savings-banner__body">
        <p className="finderb-savings-banner__deal">
          <span className="finderb-savings-banner__amount">{amount}</span>
          {suffix ? <span className="finderb-savings-banner__suffix">{suffix}</span> : null}
        </p>
        {note ? <p className="finderb-savings-banner__detail">{note}</p> : null}
      </div>
      <SavingEmojiRain />
    </div>
  );
}

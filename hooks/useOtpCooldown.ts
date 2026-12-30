'use client';

import { useEffect, useState } from 'react';

export const OTP_RESEND_SECONDS = 90;

export function otpWaitSecondsFromError(error: string): number | null {
  const seconds = error.match(/(\d+)\s*seconds?/i);
  if (seconds) return Math.max(1, Number(seconds[1]));
  const minutes = error.match(/(\d+)\s*minutes?/i);
  if (minutes) return Math.max(1, Number(minutes[1]) * 60);
  if (/too many|try again later|rate/i.test(error)) return 15 * 60;
  return null;
}

export function otpWaitMessage(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `Please wait ${mins}:${secs.toString().padStart(2, '0')} before requesting another code. Your details are still here.`;
}

export function otpSendLabel(sent: boolean, waiting: boolean, seconds: number) {
  if (waiting) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
  return sent ? 'Resend' : 'Send OTP';
}

export function useOtpCooldown() {
  const [sentTo, setSentTo] = useState('');
  const [waitTarget, setWaitTarget] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const markSent = (target: string, seconds = OTP_RESEND_SECONDS) => {
    setSentTo(target);
    setWaitTarget(target);
    setSecondsLeft(Math.max(1, seconds));
  };

  const markWait = (target: string, seconds: number) => {
    setWaitTarget(target);
    setSecondsLeft(Math.max(1, seconds));
  };

  const clearSent = () => {
    setSentTo('');
    setWaitTarget('');
    setSecondsLeft(0);
  };

  const isSentTo = (target: string) => sentTo.length > 0 && sentTo === target;
  const isWaiting = (target: string) =>
    secondsLeft > 0 && ((sentTo.length > 0 && sentTo === target) || (waitTarget.length > 0 && waitTarget === target));

  return { secondsLeft, markSent, markWait, clearSent, isSentTo, isWaiting };
}

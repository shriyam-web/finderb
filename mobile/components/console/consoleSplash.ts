import { useEffect, useState } from 'react';

let splashOn = true;
let playId = 1;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

/** Plays again when the merchant opens the dashboard from the user side. */
export function beginConsoleSplash() {
  splashOn = true;
  playId += 1;
  emit();
}

/** Ends the play that is on screen. A newer play is left running. */
export function finishConsoleSplash(id?: number) {
  if (!splashOn) return;
  if (id != null && id !== playId) return;
  splashOn = false;
  emit();
}

export function useConsoleSplash() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((value) => value + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  void tick;
  return splashOn;
}

/** Changes every time the splash is asked to play, including a replay. */
export function useConsoleSplashPlayId() {
  const [id, setId] = useState(playId);

  useEffect(() => {
    const listener = () => setId(playId);
    listeners.add(listener);
    setId(playId);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return id;
}

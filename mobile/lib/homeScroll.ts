type Listener = () => void;

const listeners = new Set<Listener>();
const sectionOffsets = new Map<string, number>();
let scrollY = 0;
let pending = false;

export function getHomeScrollY() {
  return scrollY;
}

/** Content Y of a home category row, measured from the scroll content. */
export function setHomeSectionOffset(id: string, y: number) {
  const rounded = Math.round(y);
  if (sectionOffsets.get(id) === rounded) return;
  sectionOffsets.set(id, rounded);
  publishHomeScroll(scrollY);
}

export function getHomeSectionOffset(id: string) {
  return sectionOffsets.get(id);
}

/** Ask home rows that are not loaded yet to check if they are near the screen. */
export function publishHomeScroll(y = scrollY) {
  scrollY = y;
  if (pending) return;
  pending = true;
  setTimeout(() => {
    pending = false;
    listeners.forEach((listener) => listener());
  }, 80);
}

export function subscribeHomeScroll(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

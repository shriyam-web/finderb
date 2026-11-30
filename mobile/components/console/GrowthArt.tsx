import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** Badge shield, sitting at the top right of the growth card. */
export function GrowthShield() {
  return (
    <Svg width={62} height={68} viewBox="0 0 62 68">
      <Defs>
        <LinearGradient id="ga-shield" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#7EB6FF" />
          <Stop offset="1" stopColor="#2563EB" />
        </LinearGradient>
        <LinearGradient id="ga-shield-edge" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#BFDBFE" />
          <Stop offset="1" stopColor="#3B82F6" />
        </LinearGradient>
      </Defs>
      <Path d="M48 8l5-6M54 12l6-1M52 18l6 3" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" />
      <Path d="M28 14l18 6.5v14c0 11-6.5 18-18 21.5-11.5-3.5-18-10.5-18-21.5v-14L28 14z" fill="url(#ga-shield-edge)" />
      <Path d="M28 19l13 4.8v11c0 8-4.8 13-13 15.6-8.2-2.6-13-7.6-13-15.6v-11L28 19z" fill="url(#ga-shield)" />
      <Path d="M28 27l2.8 5.4 6 1-4.4 4.2 1 5.8L28 40.6l-5.4 2.8 1-5.8-4.4-4.2 6-1L28 27z" fill="#FFFFFF" />
    </Svg>
  );
}

/** Rising bars, sitting at the bottom right of the growth card. */
export function GrowthBars() {
  return (
    <Svg width={70} height={64} viewBox="0 0 70 64">
      <Defs>
        <LinearGradient id="ga-bar-a" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#60A5FA" />
          <Stop offset="1" stopColor="#2563EB" />
        </LinearGradient>
        <LinearGradient id="ga-bar-b" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FDE68A" />
          <Stop offset="1" stopColor="#F59E0B" />
        </LinearGradient>
        <LinearGradient id="ga-bar-c" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FDBA74" />
          <Stop offset="1" stopColor="#EA580C" />
        </LinearGradient>
      </Defs>
      <Rect x="6" y="34" width="16" height="26" rx="4" fill="url(#ga-bar-a)" />
      <Rect x="26" y="18" width="16" height="42" rx="4" fill="url(#ga-bar-b)" />
      <Rect x="46" y="4" width="16" height="56" rx="4" fill="url(#ga-bar-c)" />
    </Svg>
  );
}

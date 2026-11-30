import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export type ManageKind = 'profile' | 'offers' | 'advertise' | 'hiring' | 'team' | 'privacy' | 'timing' | 'theme';

export const MANAGE_WASH: Record<ManageKind, string> = {
  profile: '#E4EEFF',
  offers: '#E3F8EA',
  advertise: '#FFE4D4',
  hiring: '#EEE7FF',
  team: '#E3F7F1',
  privacy: '#E6EFFF',
  timing: '#FFF1CC',
  theme: '#E7F3FF',
};

/** Thick, colourful marks. Built to stay readable inside a small circle. */
export function ManageGlyph({ kind, size }: { kind: ManageKind; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      {kind === 'profile' ? <Profile /> : null}
      {kind === 'offers' ? <Offers /> : null}
      {kind === 'hiring' ? <Hiring /> : null}
      {kind === 'team' ? <Team /> : null}
      {kind === 'privacy' ? <Privacy /> : null}
      {kind === 'timing' ? <Timing /> : null}
      {kind === 'theme' ? <ThemeMark /> : null}
    </Svg>
  );
}

function Profile() {
  return (
    <G>
      <Defs>
        <LinearGradient id="mg-pencil" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#60A5FA" />
          <Stop offset="1" stopColor="#1D4ED8" />
        </LinearGradient>
      </Defs>
      <G transform="rotate(-42 24 24)">
        <Rect x="19.5" y="6" width="9" height="6" rx="2" fill="#F472B6" />
        <Rect x="19.5" y="11" width="9" height="2.4" fill="#FBBF24" />
        <Rect x="19.5" y="13" width="9" height="18" rx="1.2" fill="url(#mg-pencil)" />
        <Path d="M19.5 31 L24 42 L28.5 31 Z" fill="#FDE68A" />
        <Path d="M22.4 36.2 L24 42 L25.6 36.2 Z" fill="#44403C" />
      </G>
    </G>
  );
}

function Offers() {
  return (
    <G>
      <Defs>
        <LinearGradient id="mg-gift-box" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FB923C" />
          <Stop offset="1" stopColor="#EA580C" />
        </LinearGradient>
        <LinearGradient id="mg-gift-lid" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FDBA74" />
          <Stop offset="1" stopColor="#F97316" />
        </LinearGradient>
      </Defs>
      <Rect x="9" y="20" width="30" height="20" rx="3.2" fill="url(#mg-gift-box)" />
      <Rect x="7" y="14.5" width="34" height="8" rx="2.4" fill="url(#mg-gift-lid)" />
      <Rect x="21" y="14.5" width="6" height="25.5" fill="#EF4444" />
      <Ellipse cx="16.5" cy="12" rx="7.2" ry="4.6" fill="#F43F5E" />
      <Ellipse cx="31.5" cy="12" rx="7.2" ry="4.6" fill="#FB7185" />
      <Circle cx="24" cy="14.2" r="3.1" fill="#FBBF24" />
    </G>
  );
}

function Hiring() {
  return (
    <G>
      <Defs>
        <LinearGradient id="mg-case" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#60A5FA" />
          <Stop offset="1" stopColor="#1D4ED8" />
        </LinearGradient>
      </Defs>
      <Rect x="6" y="16" width="36" height="24" rx="4" fill="url(#mg-case)" />
      <Path d="M16 16.5v-2.4a8 8 0 0 1 16 0v2.4" stroke="#1E3A8A" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <Rect x="6" y="24" width="36" height="5" fill="#93C5FD" />
      <Rect x="19" y="22" width="10" height="8" rx="2" fill="#FBBF24" />
      <Rect x="22.2" y="24" width="3.6" height="4" rx="0.8" fill="#D97706" />
    </G>
  );
}

function Team() {
  return (
    <G>
      <Circle cx="12.5" cy="16" r="6.2" fill="#C4B5FD" />
      <Rect x="6" y="22" width="13" height="16" rx="6.5" fill="#DDD6FE" />
      <Circle cx="35.5" cy="17" r="5.6" fill="#FBBF24" />
      <Rect x="29.5" y="22.5" width="12" height="14.5" rx="6" fill="#FCD34D" />
      <Rect x="14" y="22" width="20" height="18" rx="9" fill="#7C3AED" />
      <Circle cx="24" cy="15" r="7.4" fill="#8B5CF6" />
    </G>
  );
}

function Privacy() {
  return (
    <G>
      <Defs>
        <LinearGradient id="mg-shield" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#60A5FA" />
          <Stop offset="1" stopColor="#1D4ED8" />
        </LinearGradient>
      </Defs>
      <Path d="M24 4.5 43 13.5v12.8c0 11.2-7.6 18.4-19 21.7-11.4-3.3-19-10.5-19-21.7V13.5L24 4.5z" fill="url(#mg-shield)" />
      <Path d="M19.2 24.2v-3.1a4.8 4.8 0 0 1 9.6 0v3.1" stroke="#FFFFFF" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      <Rect x="16.5" y="23.5" width="15" height="12" rx="2.6" fill="#FFFFFF" />
      <Circle cx="24" cy="28.2" r="1.6" fill="#2563EB" />
      <Rect x="23.2" y="29" width="1.6" height="2.8" rx="0.6" fill="#2563EB" />
    </G>
  );
}

function Timing() {
  return (
    <G>
      <Defs>
        <LinearGradient id="mg-clock" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#60A5FA" />
          <Stop offset="1" stopColor="#1D4ED8" />
        </LinearGradient>
      </Defs>
      <Circle cx="24" cy="24" r="16.5" fill="#FEF3C7" />
      <Circle cx="24" cy="24" r="16.5" stroke="url(#mg-clock)" strokeWidth="5.2" fill="none" />
      <Circle cx="24" cy="24" r="2.6" fill="#1D4ED8" />
      <Path d="M24 24V13.5" stroke="#1D4ED8" strokeWidth="3.2" strokeLinecap="round" />
      <Path d="M24 24l8.2 5" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
    </G>
  );
}

function ThemeMark() {
  return (
    <G>
      <Defs>
        <LinearGradient id="mg-palette" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FDBA74" />
          <Stop offset="1" stopColor="#F59E0B" />
        </LinearGradient>
      </Defs>
      <Path d="M16 18c0-7 6-12 14-11 8 1 14 7 13 15-1 5-4 7-8 7 2 7-3 13-10 13-8 0-14-6-14-14 0-3 1-6 5-10z" fill="url(#mg-palette)" />
      <Circle cx="20" cy="30" r="4.4" fill="#E7F3FF" />
      <Circle cx="20" cy="16" r="3.3" fill="#3B82F6" />
      <Circle cx="29" cy="14" r="3.3" fill="#EF4444" />
      <Circle cx="35" cy="21" r="3.3" fill="#22C55E" />
    </G>
  );
}

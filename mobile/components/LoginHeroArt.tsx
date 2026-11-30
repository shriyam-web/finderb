import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { FinderBLogo } from './BrandMark';
import { fonts } from '../constants/typography';

type Tone = 'warm' | 'blue';

/**
 * Phone scene on user login and registration.
 * The handset shows a nearby search. Cards around it show distance, a save, and a rating.
 */
export function LoginHeroArt({ tone = 'warm' }: { tone?: Tone }) {
  const float = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const phone = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const cards = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    phone.start();
    cards.start();
    return () => {
      phone.stop();
      cards.stop();
    };
  }, [drift, float]);

  const phoneY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  const leftY = drift.interpolate({ inputRange: [0, 1], outputRange: [0, 5] });
  const rightY = drift.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const onBlue = tone === 'blue';
  const ink = onBlue ? 'rgba(255,255,255,0.34)' : 'rgba(28,25,23,0.14)';
  const pin = onBlue ? '#F9B864' : '#E8811E';

  return (
    <View style={styles.wrap} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 390 230" style={styles.backdrop}>
        <Ellipse cx="195" cy="118" rx="132" ry="86" fill="none" stroke={ink} strokeWidth="1.25" />
        <Ellipse cx="195" cy="118" rx="92" ry="58" fill="none" stroke={ink} strokeWidth="1" />
        <Path
          d="M42 124 C 70 116, 96 122, 118 114"
          fill="none"
          stroke={pin}
          strokeWidth="1.6"
          strokeDasharray="3 4"
          strokeLinecap="round"
          opacity={0.9}
        />
        <Path
          d="M42 112 C39.2 112 37 114.1 37 116.8 C37 120.6 42 125 42 125 C42 125 47 120.6 47 116.8 C47 114.1 44.8 112 42 112 Z"
          fill={pin}
        />
        <Circle cx="42" cy="116.6" r="1.5" fill="#FFFFFF" />
        <Circle cx="318" cy="58" r="3.5" fill={onBlue ? '#FFFFFF' : '#0F766E'} opacity={0.55} />
        <Circle cx="78" cy="52" r="2.5" fill={pin} opacity={0.7} />
        <Circle cx="330" cy="156" r="2.2" fill={onBlue ? '#FFFFFF' : '#1D4ED8'} opacity={0.4} />
      </Svg>

      <Animated.View style={[styles.rateChip, { transform: [{ translateY: leftY }] }]}>
        <Ionicons name="star" size={11} color="#B45309" />
        <Text style={styles.rateText}>4.8 nearby</Text>
      </Animated.View>

      <Animated.View style={[styles.phoneWrap, { transform: [{ translateY: phoneY }] }]}>
        <PhoneScreen />
        <View style={styles.logoOnScreen}>
          <FinderBLogo size={18} />
        </View>
      </Animated.View>

      <Animated.View style={[styles.distanceCard, { transform: [{ translateY: leftY }] }]}>
        <View style={styles.navIcon}>
          <Ionicons name="navigate" size={13} color="#1D4ED8" />
        </View>
        <View>
          <Text style={styles.cardTitle}>1.2 km</Text>
          <Text style={styles.cardMeta}>By road</Text>
        </View>
      </Animated.View>

      <Animated.View style={[styles.savedCard, { transform: [{ translateY: rightY }] }]}>
        <View style={styles.savedHead}>
          <Ionicons name="heart" size={12} color="#BE185D" />
          <Text style={styles.savedLabel}>Saved</Text>
        </View>
        <Text style={styles.cardTitle}>Blue Door</Text>
        <Text style={styles.openMeta}>Open now</Text>
      </Animated.View>
    </View>
  );
}

function PhoneScreen() {
  return (
    <Svg width={156} height={208} viewBox="0 0 156 208">
      <Defs>
        <LinearGradient id="bezelShine" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#3F3F46" />
          <Stop offset="0.45" stopColor="#18181B" />
          <Stop offset="1" stopColor="#09090B" />
        </LinearGradient>
        <LinearGradient id="photo" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F8E6CF" />
          <Stop offset="1" stopColor="#E7B98A" />
        </LinearGradient>
      </Defs>

      <Ellipse cx="78" cy="204" rx="46" ry="3.2" fill="#0F172A" opacity={0.14} />
      <Rect x="2" y="0" width="152" height="202" rx="32" fill="url(#bezelShine)" />
      <Rect x="8" y="6" width="140" height="190" rx="26" fill="#FFFCF8" />
      <Rect x="62" y="13" width="32" height="5" rx="2.5" fill="#18181B" />

      <SvgText x="42" y="36" fill="#1C1917" fontSize="12" fontWeight="700">
        FinderB
      </SvgText>
      <SvgText x="42" y="48" fill="#A8A29E" fontSize="7" fontWeight="500">
        Indiranagar
      </SvgText>

      <Rect x="18" y="60" width="120" height="18" rx="9" fill="#FFFFFF" stroke="#E7E5E4" strokeWidth="0.8" />
      <Circle cx="30" cy="69" r="2.8" fill="none" stroke="#A8A29E" strokeWidth="1.1" />
      <Path d="M32 71 L33.6 72.6" stroke="#A8A29E" strokeWidth="1.1" strokeLinecap="round" />
      <SvgText x="38" y="72" fill="#A8A29E" fontSize="7.5" fontWeight="500">
        Search nearby
      </SvgText>

      <Rect x="18" y="88" width="36" height="16" rx="8" fill="#1C1917" />
      <SvgText x="36" y="99" fill="#FFFFFF" fontSize="7" fontWeight="600" textAnchor="middle">
        Cafe
      </SvgText>
      <Rect x="60" y="88" width="36" height="16" rx="8" fill="#FFFFFF" stroke="#E7E5E4" strokeWidth="0.8" />
      <SvgText x="78" y="99" fill="#57534E" fontSize="7" fontWeight="600" textAnchor="middle">
        Care
      </SvgText>
      <Rect x="102" y="88" width="36" height="16" rx="8" fill="#FFFFFF" stroke="#E7E5E4" strokeWidth="0.8" />
      <SvgText x="120" y="99" fill="#57534E" fontSize="7" fontWeight="600" textAnchor="middle">
        Stay
      </SvgText>

      <Rect x="18" y="116" width="120" height="52" rx="14" fill="#FFFFFF" stroke="#EFE8DF" strokeWidth="0.8" />
      <Rect x="26" y="124" width="104" height="20" rx="7" fill="url(#photo)" />
      <SvgText x="26" y="156" fill="#1C1917" fontSize="8" fontWeight="700">
        Blue Door Cafe
      </SvgText>
      <SvgText x="26" y="164" fill="#A8A29E" fontSize="6.5" fontWeight="500">
        4.8  ·  1.2 km  ·  Open
      </SvgText>

      <Circle cx="54" cy="182" r="2.2" fill="#1C1917" />
      <Circle cx="70" cy="182" r="2.2" fill="#E7E5E4" />
      <Circle cx="86" cy="182" r="2.2" fill="#E7E5E4" />
      <Circle cx="102" cy="182" r="2.2" fill="#E7E5E4" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    height: 236,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoOnScreen: {
    position: 'absolute',
    left: 20,
    top: 22,
    width: 18,
    height: 18,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  phoneWrap: {
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateChip: {
    position: 'absolute',
    left: 14,
    top: 22,
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 5,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  rateText: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: '#1C1917',
  },
  distanceCard: {
    position: 'absolute',
    left: 6,
    top: 70,
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  navIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedCard: {
    position: 'absolute',
    right: 12,
    top: 36,
    zIndex: 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 92,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  savedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  savedLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 10,
    color: '#BE185D',
  },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: '#0F172A',
  },
  cardMeta: {
    marginTop: 1,
    fontFamily: fonts.medium,
    fontSize: 10,
    color: '#64748B',
  },
  openMeta: {
    marginTop: 2,
    fontFamily: fonts.semiBold,
    fontSize: 10,
    color: '#047857',
  },
});

import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Font from 'expo-font';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { Ionicons } from '@expo/vector-icons';
import { FinderBLogo } from './BrandMark';
import { fonts } from '../constants/typography';
import { useTheme } from '../context/ThemeContext';
import { createThemedStyles } from '../hooks/useThemedStyles';

const LINES = ['Finding places near you', 'Checking what’s open', 'Looking at reviews'];

type Spot = {
  icon: keyof typeof Ionicons.glyphMap;
  left: `${number}%`;
  top: `${number}%`;
  tone: 'blue' | 'orange';
};

/** Marks spread through the empty parts of the screen, away from the logo and the loader. */
const SPOTS: Spot[] = [
  { icon: 'cafe-outline', left: '7%', top: '5%', tone: 'blue' },
  { icon: 'medkit-outline', left: '66%', top: '7%', tone: 'blue' },
  { icon: 'storefront-outline', left: '88%', top: '4%', tone: 'blue' },
  { icon: 'restaurant-outline', left: '30%', top: '15%', tone: 'blue' },
  { icon: 'pizza-outline', left: '52%', top: '18%', tone: 'blue' },
  { icon: 'cut-outline', left: '93%', top: '18%', tone: 'blue' },
  { icon: 'school-outline', left: '7%', top: '30%', tone: 'blue' },
  { icon: 'glasses-outline', left: '16%', top: '40%', tone: 'blue' },
  { icon: 'flower-outline', left: '5%', top: '48%', tone: 'blue' },
  { icon: 'bicycle-outline', left: '9%', top: '66%', tone: 'blue' },
  { icon: 'car-outline', left: '90%', top: '34%', tone: 'orange' },
  { icon: 'fast-food-outline', left: '72%', top: '32%', tone: 'orange' },
  { icon: 'bed-outline', left: '86%', top: '50%', tone: 'orange' },
  { icon: 'newspaper-outline', left: '78%', top: '42%', tone: 'orange' },
  { icon: 'barbell-outline', left: '92%', top: '66%', tone: 'orange' },
  { icon: 'shirt-outline', left: '76%', top: '22%', tone: 'orange' },
  { icon: 'construct-outline', left: '24%', top: '74%', tone: 'orange' },
  { icon: 'paw-outline', left: '84%', top: '90%', tone: 'orange' },
  { icon: 'home-outline', left: '6%', top: '82%', tone: 'orange' },
  { icon: 'bus-outline', left: '20%', top: '56%', tone: 'orange' },
  { icon: 'musical-notes-outline', left: '58%', top: '28%', tone: 'blue' },
  { icon: 'tennisball-outline', left: '80%', top: '58%', tone: 'orange' },
  { icon: 'library-outline', left: '18%', top: '11%', tone: 'blue' },
  { icon: 'color-palette-outline', left: '11%', top: '18%', tone: 'blue' },
  { icon: 'print-outline', left: '78%', top: '14%', tone: 'orange' },
  { icon: 'ice-cream-outline', left: '26%', top: '22%', tone: 'blue' },
  { icon: 'extension-puzzle-outline', left: '64%', top: '16%', tone: 'orange' },
  { icon: 'fish-outline', left: '42%', top: '26%', tone: 'blue' },
  { icon: 'airplane-outline', left: '96%', top: '26%', tone: 'orange' },
  { icon: 'key-outline', left: '26%', top: '34%', tone: 'blue' },
  { icon: 'flash-outline', left: '4%', top: '40%', tone: 'blue' },
  { icon: 'camera-outline', left: '46%', top: '36%', tone: 'blue' },
  { icon: 'headset-outline', left: '96%', top: '44%', tone: 'orange' },
  { icon: 'wine-outline', left: '74%', top: '80%', tone: 'orange' },
  { icon: 'gift-outline', left: '88%', top: '86%', tone: 'orange' },
  { icon: 'compass-outline', left: '82%', top: '70%', tone: 'orange' },
  { icon: 'wallet-outline', left: '14%', top: '76%', tone: 'orange' },
  { icon: 'leaf-outline', left: '22%', top: '90%', tone: 'blue' },
];

const ICON_SIZES = [14, 19, 13, 17, 20, 15, 18, 14, 16, 21, 13, 18];

/** A small spread of sizes. Icons on the screen edge stay the smaller ones. */
function iconSize(index: number, left: string) {
  const size = ICON_SIZES[(index * 5 + 1) % ICON_SIZES.length];
  const edge = left.startsWith('9') || left.startsWith('4%') || left.startsWith('5%') || left.startsWith('6%');
  return edge ? Math.min(size, 16) : size;
}

const LOCKUP_GAP = 10;

/**
 * The logo begins in the center. As FinderB wipes out of it, the logo
 * shifts left and the pair settles in the middle.
 */
function BrandLockup({
  lockupStyle,
  wordStyle,
}: {
  lockupStyle: StyleProp<ViewStyle>;
  wordStyle: StyleProp<TextStyle>;
}) {
  const [fontReady, setFontReady] = useState(() => Font.isLoaded(fonts.extraBold));
  const [width, setWidth] = useState(0);
  const [settled, setSettled] = useState(false);
  const reveal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (fontReady) return;
    let alive = true;
    void Font.loadAsync({ [fonts.extraBold]: PlusJakartaSans_800ExtraBold }).then(
      () => {
        if (alive) setFontReady(true);
      },
      () => {
        if (alive) setFontReady(true);
      },
    );
    return () => {
      alive = false;
    };
  }, [fontReady]);

  useEffect(() => {
    if (!fontReady || !width) return;
    setSettled(false);
    reveal.setValue(0);
    const run = Animated.timing(reveal, {
      toValue: 1,
      duration: 1100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    run.start(({ finished }) => {
      if (finished) setSettled(true);
    });
    return () => run.stop();
  }, [fontReady, reveal, width]);

  const shift = reveal.interpolate({
    inputRange: [0, 1],
    outputRange: [(width + LOCKUP_GAP) / 2, 0],
  });
  const wordX = reveal.interpolate({
    inputRange: [0, 1],
    outputRange: [-width, 0],
  });

  return (
    <Animated.View
      style={[lockupStyle, width ? { transform: [{ translateX: shift }] } : { opacity: 0 }]}
    >
      <FinderBLogo size={50} />
      <View style={{ overflow: settled ? 'visible' : 'hidden' }}>
        <Animated.View
          style={{ transform: [{ translateX: fontReady && width ? wordX : 0 }] }}
          onLayout={(event) => {
            if (!fontReady) return;
            const next = Math.ceil(event.nativeEvent.layout.width);
            if (next && next !== width) setWidth(next);
          }}
        >
          {fontReady ? <Text style={wordStyle}>FinderB</Text> : null}
        </Animated.View>
      </View>
    </Animated.View>
  );
}
type Props = {
  mode?: 'intro' | 'boot';
  message?: string;
};

/** Opening screen: brand mark, category marks, and a short status line. */
export function BrandedSplash({ message = LINES[0] }: Props) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useStyles();
  const enter = useRef(new Animated.Value(0)).current;
  const run = useRef(new Animated.Value(0)).current;
  const line = useRef(new Animated.Value(1)).current;
  const [lineIndex, setLineIndex] = useState(0);
  const [iconsReady, setIconsReady] = useState(() => Font.isLoaded('ionicons'));
  const lines = message === LINES[0] ? LINES : [message, LINES[1], LINES[2]];

  useEffect(() => {
    if (iconsReady) return;
    let alive = true;
    void Font.loadAsync(Ionicons.font).then(
      () => {
        if (alive) setIconsReady(true);
      },
      () => {
        if (alive) setIconsReady(true);
      },
    );
    return () => {
      alive = false;
    };
  }, [iconsReady]);

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 480,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    const loop = Animated.loop(
      Animated.timing(run, {
        toValue: 1,
        duration: 1200,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [enter, run]);

  useEffect(() => {
    let alive = true;
    let index = 0;
    const swap = () => {
      Animated.timing(line, {
        toValue: 0,
        duration: 280,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!alive || !finished) return;
        index = (index + 1) % lines.length;
        setLineIndex(index);
        Animated.timing(line, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      });
    };
    const id = setInterval(swap, 2000);
    return () => {
      alive = false;
      clearInterval(id);
      line.stopAnimation();
    };
  }, [line, lines.length]);

  const runnerX = run.interpolate({ inputRange: [0, 1], outputRange: [-48, 132] });

  return (
    <View style={styles.root}>
      <StatusBar style={colors.statusBarStyle} />
      {iconsReady ? (
        <View style={styles.wash} pointerEvents="none">
          {SPOTS.map((spot, index) => (
            <Ionicons
              key={`${spot.icon}-${spot.left}`}
              name={spot.icon}
              size={iconSize(index, spot.left)}
              color={
                spot.tone === 'blue'
                  ? isDark
                    ? '#9EC4DE'
                    : '#7EADD0'
                  : isDark
                    ? '#E7C4A2'
                    : '#E0A36A'
              }
              style={{ position: 'absolute', left: spot.left, top: spot.top }}
            />
          ))}
        </View>
      ) : null}
      <Animated.View
        style={[
          styles.stage,
          {
            opacity: enter,
            transform: [
              {
                translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }),
              },
            ],
          },
        ]}
      >
        <BrandLockup lockupStyle={styles.lockup} wordStyle={styles.word} />
        <Text style={styles.tag}>{'Trusted locals near you '}</Text>
      </Animated.View>
      <Animated.View
        style={[
          styles.foot,
          { opacity: enter, marginBottom: Math.max(insets.bottom, 12) + 72 },
        ]}
      >
        <View style={styles.track}>
          <Animated.View
            style={[
              styles.runner,
              { backgroundColor: isDark ? '#9EC4DE' : '#215481', transform: [{ translateX: runnerX }] },
            ]}
          />
        </View>
        <Animated.Text style={[styles.loading, { opacity: line }]}>
          {`${lines[lineIndex]} `}
        </Animated.Text>
      </Animated.View>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  root: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  wash: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden' as const,
  },
  stage: {
    alignItems: 'center' as const,
    marginTop: -36,
  },
  lockup: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: LOCKUP_GAP,
  },
  word: {
    fontFamily: fonts.extraBold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.3,
    paddingRight: 4,
    color: colors.heading,
  },
  tag: {
    marginTop: 6,
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: 8,
    color: colors.textMuted,
  },
  foot: {
    position: 'absolute' as const,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center' as const,
    gap: 12,
  },
  track: {
    width: 132,
    height: 3,
    borderRadius: 2,
    overflow: 'hidden' as const,
    backgroundColor: colors.border,
  },
  runner: {
    width: 48,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#215481',
  },
  loading: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 8,
    color: colors.textMuted,
  },
}));

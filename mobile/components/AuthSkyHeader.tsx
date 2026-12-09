import { type ReactNode, useState } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FinderBLogo } from './BrandMark';
import { fonts } from '../constants/typography';

const SKY = require('../assets/login-header-sky.jpg');
const IMAGE_W = 864;
const IMAGE_H = 1152;
/** Hide the empty sky above the bee. The hero never grows past the picture. */
const SCENE_START = 0.46;
/** Shift the scene down so more sky shows. The card covers whatever falls off the bottom. */
const SKY_NUDGE = 0.1;

/** Full-bleed sky header shared by the role, login, and join screens. */
export function AuthSkyHeader({ corner }: { corner?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const imageHeight = width * (IMAGE_H / IMAGE_W);
  const visible = imageHeight * (1 - SCENE_START);
  const overlap = 32;
  const cardRoom = 300;
  const maxBand = screenHeight - insets.top - insets.bottom - cardRoom + overlap;
  // Never taller than the artwork, so the flat light-blue fill cannot show under it.
  const band = Math.min(visible, Math.max(200, maxBand));

  return (
    <View
      style={[styles.hero, { height: insets.top + (width ? band : 168) }]}
      onLayout={(e) => {
        const next = e.nativeEvent.layout.width;
        if (next > 0 && Math.abs(next - width) > 1) setWidth(next);
      }}
    >
      {width > 0 ? (
        <Image
          source={SKY}
          resizeMode="cover"
          style={{
            position: 'absolute',
            left: 0,
            width,
            height: imageHeight,
            top: insets.top + band - imageHeight + imageHeight * SKY_NUDGE,
          }}
        />
      ) : null}
      <View style={[styles.overlay, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        {corner ? (
          <View style={[styles.corner, { top: insets.top + 12 }]} pointerEvents="box-none">
            {corner}
          </View>
        ) : null}
        <View style={styles.brandRow} pointerEvents="none">
          <FinderBLogo size={24} />
          <Text style={styles.word}>FinderB</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  overlay: {
    flex: 1,
  },
  corner: {
    position: 'absolute',
    right: 16,
    zIndex: 2,
    alignItems: 'flex-end',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  word: {
    fontFamily: fonts.extraBold,
    fontSize: 20,
    letterSpacing: -0.4,
    color: '#153551',
  },
});

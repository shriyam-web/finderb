import { type ReactNode, useState } from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FinderBLogo } from './BrandMark';
import { fonts } from '../constants/typography';

const SKY = require('../assets/login-header-sky.jpg');
const IMAGE_W = 864;
const IMAGE_H = 1152;
/** Sky behind the logo, then the full bee scene, edge to edge. */
const SCENE_START = 0.43;
const SCENE_SPAN = 0.605;

/** Full-bleed sky header shared by the login and join screens. */
export function AuthSkyHeader({ corner }: { corner?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const imageHeight = width * (IMAGE_H / IMAGE_W);
  const rawBand = imageHeight * SCENE_SPAN;
  const overlap = 40 + imageHeight * 0.05;
  // Keep the login card on screen. Tall phones use the full scene; short ones clip only the extra band.
  const cardRoom = 408;
  const maxBand = screenHeight - insets.top - insets.bottom - cardRoom + overlap;
  const band = Math.min(rawBand, Math.max(168, maxBand));

  return (
    <View
      style={[styles.hero, { height: insets.top + (width ? band : 200) }]}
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
            top: insets.top - imageHeight * SCENE_START,
          }}
        />
      ) : null}
      <View style={[styles.overlay, { paddingTop: insets.top }]} pointerEvents="box-none">
        <View style={styles.corner} pointerEvents="box-none">
          {corner}
        </View>
        <View style={styles.brandRow} pointerEvents="none">
          <FinderBLogo size={28} />
          <Text style={styles.word}>FinderB</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    overflow: 'hidden',
    backgroundColor: '#B9E6FB',
  },
  overlay: {
    flex: 1,
  },
  corner: {
    alignItems: 'flex-end',
    paddingRight: 16,
    paddingTop: 2,
    minHeight: 22,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: -22,
  },
  word: {
    fontFamily: fonts.extraBold,
    fontSize: 22,
    letterSpacing: -0.5,
    color: '#153551',
  },
});

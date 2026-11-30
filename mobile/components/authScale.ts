import { useWindowDimensions } from 'react-native';

const IMAGE_W = 864;
const IMAGE_H = 1152;

/** About 12% under the original login/join type sizes. One size on every screen. */
export function useAuthScale() {
  const { width } = useWindowDimensions();
  const imageHeight = width * (IMAGE_H / IMAGE_W);
  return {
    compact: false,
    headline: 22,
    headlineLine: 28,
    subhead: 15,
    subheadLine: 20,
    footer: 12,
    footerLine: 16,
    business: 13,
    terms: 11,
    termsLine: 15,
    skip: 14,
    overlap: -40 - imageHeight * 0.05,
    businessPad: 8,
    mark: 18,
  };
}

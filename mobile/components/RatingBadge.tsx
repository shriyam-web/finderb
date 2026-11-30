import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fonts } from '../constants/typography';
import { ratingBoxColor } from '../lib/ratingDisplay';

type Props = {
  rating: number;
  label: string;
  size?: 'sm' | 'md';
};

/** Round rating pill. Dark green, green, orange, then red as the score falls. */
export function RatingBadge({ rating, label, size = 'sm' }: Props) {
  const md = size === 'md';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: md ? 3 : 2,
        height: md ? 24 : 20,
        paddingHorizontal: md ? 8 : 7,
        borderRadius: 999,
        backgroundColor: ratingBoxColor(rating),
      }}
      accessibilityLabel={`Rated ${label}`}
    >
      <Ionicons name="star" size={md ? 11 : 10} color="#FFFFFF" />
      <Text
        style={{
          fontFamily: fonts.semiBold,
          fontSize: md ? 12 : 11,
          lineHeight: md ? 16 : 14,
          color: '#FFFFFF',
        }}
      >
        {label}
      </Text>
    </View>
  );
}

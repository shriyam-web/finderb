import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getBusinessOpenStatus } from '../lib/businessHours';
import { getDiscountOfferDisplay } from '../lib/discountOffer';
import { getRatingDisplay, UNRATED_LABEL } from '../lib/ratingDisplay';
import { RatingBadge } from './RatingBadge';
import { useDrivingDistanceLabel } from '../lib/drivingDistance';
import { listingThumbUrl, type Merchant } from '../lib/merchants';
import { ListSignalChips } from './ListSignalChips';
import { MerchantOfferBanner } from './MerchantOfferBanner';
import { fonts } from '../constants/typography';
import { SponsoredTag } from './SponsoredTag';
import { useTheme } from '../context/ThemeContext';
import { createThemedStyles } from '../hooks/useThemedStyles';

type Props = {
  merchant: Merchant;
  distanceLabel?: string | null;
  contactRevealed?: boolean;
  onRequestLogin?: () => void;
  onPress: () => void;
};

function maskPhone(value?: string | null): string {
  const trimmed = (value || '').trim();
  if (!trimmed) return 'Login to view';
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 6) return 'Login to view';
  return `${digits.slice(0, 2)}${'•'.repeat(Math.max(2, digits.length - 4))}${digits.slice(-2)}`;
}

export function CategoryMerchantRow({
  merchant,
  contactRevealed = false,
  onRequestLogin,
  onPress,
}: Props) {
  const distanceLabel = useDrivingDistanceLabel(merchant.latitude, merchant.longitude);
  const { colors } = useTheme();
  const styles = useStyles();
  const rating = getRatingDisplay(merchant.rating, merchant.reviewsCount);
  const open = getBusinessOpenStatus(merchant.timings);
  const offerDisplay = getDiscountOfferDisplay(merchant.discountRange, merchant.name);
  const about = (merchant.about || '').replace(/\*\*|__|\*/g, '').replace(/\s+/g, ' ').trim();
  const [imageFailed, setImageFailed] = useState(false);
  const showPhoto = Boolean(merchant.image) && !imageFailed;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.thumbWrap}>
        {showPhoto ? (
          <Image
            source={{ uri: listingThumbUrl(merchant.image) || merchant.image }}
            style={styles.thumb}
            contentFit="cover"
            cachePolicy="memory-disk"
            priority="high"
            recyclingKey={merchant.id}
            transition={0}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={[styles.thumb, styles.thumbPlaceholder]}>
            <Text style={styles.placeholderText}>Image not available</Text>
          </View>
        )}
        {merchant.sponsored ? (
          <View style={styles.sponsoredTag}>
            <SponsoredTag />
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {merchant.name}
          </Text>
          {merchant.isVerified ? (
            <View style={styles.verified}>
              <Ionicons name="checkmark" size={9} color="#fff" />
            </View>
          ) : null}
        </View>

        <Text style={styles.category} numberOfLines={1}>
          {merchant.category || 'Business'}
        </Text>

        <View style={styles.metaRow}>
          {open.status !== 'Unknown' ? (
            <Text
              style={[
                styles.openText,
                open.status === 'Open' ? styles.open : styles.closed,
              ]}
            >
              {open.label}
            </Text>
          ) : null}
          {rating.rated ? (
            <View style={styles.rating}>
              <RatingBadge rating={rating.rating} label={rating.label} />
              {rating.showCount ? (
                <Text style={styles.metaText}>({rating.reviewCount})</Text>
              ) : null}
            </View>
          ) : (
            <Text style={styles.metaText}>{UNRATED_LABEL}</Text>
          )}
        </View>

        <ListSignalChips id={merchant.id} />

        <View style={styles.locRow}>
          <Ionicons name="location-outline" size={12} color={colors.textSoft} />
          <Text style={styles.locText} numberOfLines={1}>
            {distanceLabel ? `${distanceLabel} · ` : ''}
            {merchant.location || merchant.city || 'India'}
          </Text>
        </View>

        {merchant.contact ? (
          contactRevealed ? (
            <Text style={styles.phone} numberOfLines={1}>
              {merchant.contact}
            </Text>
          ) : (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onRequestLogin?.();
              }}
              hitSlop={6}
            >
              <Text style={styles.phoneMasked}>{maskPhone(merchant.contact)}</Text>
            </Pressable>
          )
        ) : null}

        {about ? (
          <Text style={styles.about} numberOfLines={2}>
            {about}
          </Text>
        ) : null}

        {offerDisplay ? (
          <MerchantOfferBanner
            compact
            headline={offerDisplay.headline}
            detail={offerDisplay.detail}
            label={offerDisplay.label}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

const useStyles = createThemedStyles((colors) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: 10,
    overflow: 'hidden',
    maxWidth: '100%',
  },
  pressed: { opacity: 0.94 },
  thumbWrap: {
    width: 96,
    height: 96,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.surfaceSoft,
  },
  sponsoredTag: { position: 'absolute', left: 4, top: 4 },
  thumb: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  thumbPlaceholder: { backgroundColor: colors.surfaceSoft, paddingHorizontal: 6 },
  placeholderText: {
    fontFamily: fonts.medium,
    fontSize: 10,
    lineHeight: 13,
    textAlign: 'center',
    color: colors.textMuted,
  },
  body: { flex: 1, gap: 2, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: {
    flexShrink: 1,
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.ink,
  },
  verified: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.verified,
    alignItems: 'center',
    justifyContent: 'center',
  },
  category: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.textMuted,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 1,
    maxWidth: '100%',
  },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: '100%', flexShrink: 1 },
  metaText: {
    flexShrink: 1,
    maxWidth: '100%',
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  openText: {
    flexShrink: 1,
    maxWidth: '100%',
    fontFamily: fonts.medium,
    fontSize: 11,
  },
  open: { color: colors.open },
  closed: { color: colors.closed },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  locText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.textSoft,
  },
  phone: {
    marginTop: 2,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.brand,
  },
  phoneMasked: {
    marginTop: 2,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSoft,
    textDecorationLine: 'underline',
  },
  about: {
    marginTop: 3,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 15,
    color: colors.textMuted,
  },
}));

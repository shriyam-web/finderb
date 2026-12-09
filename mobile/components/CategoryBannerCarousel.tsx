import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { fetchCategoryBanners, type CategoryBanner } from '../lib/categoryBanners';
import { SponsoredTag } from './SponsoredTag';
import { fonts } from '../constants/typography';

type Props = {
  categoryQuery: string;
  onOpen: (banner: CategoryBanner) => void;
};

export function CategoryBannerCarousel({ categoryQuery, onOpen }: Props) {
  const [banners, setBanners] = useState<CategoryBanner[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setBanners([]);
    setIndex(0);
    void fetchCategoryBanners(categoryQuery).then((next) => {
      if (!cancelled) setBanners(next.slice(0, 3));
    });
    return () => {
      cancelled = true;
    };
  }, [categoryQuery]);

  useEffect(() => {
    if (banners.length < 2) return;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % banners.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [banners.length]);

  if (!banners.length) return null;
  const banner = banners[Math.min(index, banners.length - 1)];

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => onOpen(banner)}
        style={styles.frame}
        accessibilityRole="button"
        accessibilityLabel={`Sponsored banner for ${banner.businessName}`}
      >
        <Image source={{ uri: banner.imageUrl }} style={styles.image} />
        <View style={styles.tag}>
          <SponsoredTag />
        </View>
        <View style={styles.caption}>
          <Text style={styles.captionText} numberOfLines={1}>
            {banner.businessName}
          </Text>
        </View>
      </Pressable>
      {banners.length > 1 ? (
        <View style={styles.dots}>
          {banners.map((item, dot) => (
            <Pressable
              key={item.id}
              onPress={() => setIndex(dot)}
              accessibilityLabel={`Show banner ${dot + 1}`}
              style={[styles.dot, dot === index && styles.dotOn]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },
  frame: { height: 148, borderRadius: 16, overflow: 'hidden', backgroundColor: '#e7e5e4' },
  image: { width: '100%', height: '100%' },
  tag: { position: 'absolute', left: 10, top: 10 },
  caption: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  captionText: { color: '#fff', fontFamily: fonts.extraBold, fontSize: 14 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 },
  dot: { width: 6, height: 6, borderRadius: 99, backgroundColor: '#d6d3d1' },
  dotOn: { width: 16, backgroundColor: '#b45309' },
});

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { fonts } from '../constants/typography';
import { useBizColors } from '../constants/businessColors';

export const REGISTER_PHOTO_LIMIT = 3;

async function toDataUri(uri: string): Promise<string> {
  const rendered = await ImageManipulator.manipulate(uri).resize({ width: 1280 }).renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.72, base64: true });
  if (!saved.base64) throw new Error('empty image');
  return `data:image/jpeg;base64,${saved.base64}`;
}

export function RegisterPhotos({
  photos,
  onChange,
  onError,
  error,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  onError: (message: string) => void;
  error?: string;
}) {
  const biz = useBizColors();
  const room = REGISTER_PHOTO_LIMIT - photos.length;

  const addAssets = async (assets: ImagePicker.ImagePickerAsset[]) => {
    try {
      const next = [...photos];
      for (const asset of assets.slice(0, room)) {
        next.push(await toDataUri(asset.uri));
      }
      onChange(next.slice(0, REGISTER_PHOTO_LIMIT));
    } catch {
      onError('Could not read that photo. Try another one.');
    }
  };

  const pickGallery = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: Math.max(1, room),
      quality: 1,
    });
    if (picked.canceled || !picked.assets?.length) return;
    await addAssets(picked.assets);
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      onError('Allow camera access, or choose a photo from the gallery.');
      return;
    }
    const picked = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    if (picked.canceled || !picked.assets?.length) return;
    await addAssets(picked.assets);
  };

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: biz.ink }]}>Business photos</Text>
      <Text style={[styles.hint, { color: biz.body }]}>
        Start with a photo of the shop front if you can. Counter or work photos also help. You can add up to{' '}
        {REGISTER_PHOTO_LIMIT} now, and more later from the dashboard.
      </Text>
      {room > 0 ? (
        <View style={styles.actions}>
          <Pressable onPress={() => void takePhoto()} style={[styles.action, styles.actionPrimary]}>
            <Ionicons name="camera-outline" size={16} color="#FFFFFF" />
            <Text style={styles.actionPrimaryText}>Take photo</Text>
          </Pressable>
          <Pressable onPress={() => void pickGallery()} style={[styles.action, { borderColor: biz.line }]}>
            <Ionicons name="image-outline" size={16} color={biz.blue} />
            <Text style={[styles.actionText, { color: biz.blue }]}>Gallery</Text>
          </Pressable>
        </View>
      ) : null}
      <View style={styles.grid}>
        {photos.map((photo, index) => (
          <View key={`${index}-${photo.slice(0, 24)}`} style={styles.tile}>
            <Image source={{ uri: photo }} style={styles.image} contentFit="cover" />
            <Pressable
              onPress={() => onChange(photos.filter((_, i) => i !== index))}
              style={styles.remove}
              accessibilityLabel={`Remove photo ${index + 1}`}
            >
              <Ionicons name="close" size={14} color="#153551" />
            </Pressable>
          </View>
        ))}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8, marginTop: 8 },
  label: { fontFamily: fonts.semiBold, fontSize: 14 },
  hint: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 8 },
  action: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#fff',
  },
  actionPrimary: { backgroundColor: '#153551', borderColor: '#153551' },
  actionPrimaryText: { fontFamily: fonts.semiBold, fontSize: 13, color: '#FFFFFF' },
  actionText: { fontFamily: fonts.semiBold, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f8fafc',
  },
  image: { width: '100%', height: '100%' },
  remove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  error: { fontFamily: fonts.medium, fontSize: 12, color: '#be123c' },
});

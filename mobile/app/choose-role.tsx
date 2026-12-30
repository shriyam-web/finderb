import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FinderBLogo } from '../components/BrandMark';
import { fonts } from '../constants/typography';
import { useBottomInset } from '../hooks/useAppSafeArea';

/**
 * Cold start for someone who is not signed in.
 * They pick the customer app or the business app before any login screen.
 */
export default function ChooseRoleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const bottomInset = useBottomInset(20);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.sheet, { paddingTop: insets.top + 28, paddingBottom: bottomInset }]}>
        <View style={styles.brandRow}>
          <FinderBLogo size={28} />
          <Text style={styles.word}>FinderB</Text>
        </View>
        <Text style={styles.title}>How do you want to use FinderB?</Text>
        <Text style={styles.body}>
          Customers discover places nearby. Businesses manage their listing, leads, and reviews.
        </Text>

        <Pressable
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          onPress={() => router.replace('/login')}
          accessibilityRole="button"
          accessibilityLabel="Continue as a user"
        >
          <Image source={require('../assets/role-user-3d.jpg')} style={styles.icon} accessibilityIgnoresInvertColors />
          <View style={styles.cardCopy}>
            <Text style={styles.cardTitle}>Continue as a user</Text>
            <Text style={styles.cardBody}>Search businesses, news, jobs, and saved places.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>

        <View style={[styles.card, styles.cardTop]}>
          <Image source={require('../assets/role-business-3d.jpg')} style={styles.icon} accessibilityIgnoresInvertColors />
          <View style={styles.cardCopy}>
            <Text style={styles.cardTitle}>Continue as a business</Text>
            <Text style={styles.cardBody}>Register a new listing, or log in if you already have one.</Text>
            <View style={styles.bizActions}>
              <Pressable
                style={({ pressed }) => [styles.bizBtn, styles.bizBtnPrimary, pressed && styles.pressed]}
                onPress={() => router.replace('/(tabs)/business-register')}
                accessibilityRole="button"
                accessibilityLabel="Register a business"
              >
                <Text style={styles.bizBtnPrimaryText}>Register</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.bizBtn, styles.bizBtnSecondary, pressed && styles.pressed]}
                onPress={() => router.replace('/(tabs)/business-login')}
                accessibilityRole="button"
                accessibilityLabel="Log in as a business"
              >
                <Text style={styles.bizBtnSecondaryText}>Log in</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  sheet: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  word: {
    fontFamily: fonts.extraBold,
    fontSize: 22,
    letterSpacing: -0.4,
    color: '#153551',
  },
  title: {
    fontFamily: fonts.extraBold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.4,
    color: '#153551',
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: '#5C6B7A',
    marginBottom: 6,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  pressed: { opacity: 0.92 },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 16,
  },
  cardTop: { alignItems: 'flex-start' },
  cardCopy: { flex: 1, gap: 2 },
  bizActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  bizBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bizBtnPrimary: { backgroundColor: '#153551' },
  bizBtnSecondary: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#153551',
  },
  bizBtnPrimaryText: { fontFamily: fonts.bold, fontSize: 14, color: '#FFFFFF' },
  bizBtnSecondaryText: { fontFamily: fonts.bold, fontSize: 14, color: '#153551' },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: '#153551',
  },
  cardBody: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: '#64748B',
  },
});

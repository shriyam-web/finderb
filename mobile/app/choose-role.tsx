import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AuthSkyHeader } from '../components/AuthSkyHeader';
import { fonts } from '../constants/typography';
import { useBottomInset } from '../hooks/useAppSafeArea';

/**
 * Cold start for someone who is not signed in.
 * They pick the customer app or the business app before any login screen.
 */
export default function ChooseRoleScreen() {
  const router = useRouter();
  const bottomInset = useBottomInset(20);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <AuthSkyHeader />
      <View style={[styles.sheet, { paddingBottom: bottomInset }]}>
        <Text style={styles.kicker}>Welcome</Text>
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
          <View style={[styles.icon, styles.iconUser]}>
            <Ionicons name="person" size={22} color="#215481" />
          </View>
          <View style={styles.cardCopy}>
            <Text style={styles.cardTitle}>Continue as a user</Text>
            <Text style={styles.cardBody}>Search businesses, news, jobs, and saved places.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          onPress={() => router.replace('/(tabs)/business-login')}
          accessibilityRole="button"
          accessibilityLabel="Continue as a business"
        >
          <View style={[styles.icon, styles.iconBusiness]}>
            <Ionicons name="storefront" size={22} color="#9A3412" />
          </View>
          <View style={styles.cardCopy}>
            <Text style={styles.cardTitle}>Continue as a business</Text>
            <Text style={styles.cardBody}>Sign in to your listing or register a new one.</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F7FB' },
  sheet: {
    flex: 1,
    marginTop: -28,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 22,
    gap: 12,
  },
  kicker: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: '#E8811E',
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
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconUser: { backgroundColor: '#E7F1FA' },
  iconBusiness: { backgroundColor: '#FFEDD5' },
  cardCopy: { flex: 1, gap: 2 },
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

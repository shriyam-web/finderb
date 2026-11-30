import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthAlert } from '../components/AuthField';
import { AuthSkyHeader } from '../components/AuthSkyHeader';
import { useAuthScale } from '../components/authScale';
import { FinderBLogo } from '../components/BrandMark';
import { SocialAuthButtons } from '../components/SocialAuthButtons';
import { useAuth } from '../context/AuthContext';
import { fonts } from '../constants/typography';
import { useBottomInset } from '../hooks/useAppSafeArea';
import { goBackOrHome } from '../lib/navigation';
import { createThemedStyles } from '../hooks/useThemedStyles';
import { markGuestMode, passLaunchLogin } from '../lib/onboarding';
import { SITE_URL } from '../lib/supabase';
import { getStoredToken, getStoredUser, type AuthUser } from '../lib/session';

export default function LoginScreen() {
  const styles = useStyles();
  const type = useAuthScale();
  const router = useRouter();
  const { returnTo, fromPrompt } = useLocalSearchParams<{
    returnTo?: string;
    fromPrompt?: string;
  }>();
  const bottomInset = useBottomInset(18);
  const { signInWithGoogle, signInWithTruecaller, user, refresh } = useAuth();

  const [agreed, setAgreed] = useState(true);
  const [error, setError] = useState('');
  const [socialLoading, setSocialLoading] = useState<'google' | 'truecaller' | null>(
    null,
  );

  const sheetRise = useRef(new Animated.Value(40)).current;
  const sheetFade = useRef(new Animated.Value(0)).current;
  const formScrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(sheetFade, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(sheetRise, {
        toValue: 0,
        duration: 480,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [sheetFade, sheetRise]);

  const finishOk = (account?: AuthUser | null) => {
    const signedIn = account ?? user;
    if (signedIn?.isBusinessAccount) {
      router.replace('/merchant-welcome' as never);
      return;
    }
    if (typeof returnTo === 'string' && returnTo.startsWith('/')) {
      router.replace(returnTo as never);
      return;
    }
    router.replace('/(tabs)/home');
  };

  // Deep-link / AuthSession races can leave us on login after a successful session.
  useEffect(() => {
    if (!user) return;
    setSocialLoading(null);
    finishOk(user);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- navigate once when session appears
  }, [user]);

  const skipAsGuest = async () => {
    passLaunchLogin();
    await markGuestMode();
    if (fromPrompt === '1') {
      goBackOrHome(router);
      return;
    }
    router.replace('/(tabs)/home');
  };

  const requireAgreement = () => {
    if (!agreed) {
      setError('Please agree to Terms and Conditions to continue.');
      return false;
    }
    return true;
  };

  const runSocial = async (kind: 'google' | 'truecaller') => {
    if (!requireAgreement()) return;
    setError('');
    setSocialLoading(kind);
    try {
      const result = kind === 'google' ? await signInWithGoogle() : await signInWithTruecaller();
      if (result.success && result.twoFactorRequired) return;
      if (result.success) {
        finishOk(result.user);
        return;
      }
      // The deep-link screen may have finished sign-in while this flow reported a failure.
      await refresh();
      if (await getStoredToken()) {
        finishOk(await getStoredUser());
        return;
      }
      setError(result.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setSocialLoading(null);
    }
  };

  const handleGoogle = () => runSocial('google');
  const handleTruecaller = () => runSocial('truecaller');

  const openLink = (path: string) => {
    void Linking.openURL(`${SITE_URL}${path}`);
  };

  const busy = Boolean(socialLoading);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <AuthSkyHeader
        corner={
          <Pressable
            onPress={() => void skipAsGuest()}
            style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
            hitSlop={8}
            accessibilityLabel="Skip login"
          >
            <Text style={[styles.skipText, { fontSize: type.skip }]}>Skip</Text>
          </Pressable>
        }
      />

      <KeyboardAvoidingView
        style={styles.sheetFlex}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 20}
      >
        <Animated.View
          style={[
            styles.sheet,
            {
              marginTop: type.overlap,
              paddingBottom: bottomInset + 24,
              opacity: sheetFade,
              transform: [{ translateY: sheetRise }],
            },
          ]}
        >
          <ScrollView
            ref={formScrollRef}
            style={styles.sheetBody}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            contentContainerStyle={[
              styles.sheetScroll,
            ]}
            automaticallyAdjustKeyboardInsets
            contentInsetAdjustmentBehavior="automatic"
          >
            <View style={styles.sheetStack}>
              <View>
                <View style={styles.sheetHandle} />
                <Text style={[styles.headline, { fontSize: type.headline, lineHeight: type.headlineLine }]}>Welcome to FinderB</Text>
                <Text style={[styles.subhead, { fontSize: type.subhead, lineHeight: type.subheadLine }]}>
                  Pick up your saved places, reviews, and local searches.
                </Text>
              </View>

              {error ? (
                <View style={styles.alertWrap}>
                  <AuthAlert message={error} />
                </View>
              ) : null}

              <View style={styles.authBlock}>
              <SocialAuthButtons
                mode="login"
                audience="user"
                density={type.compact ? 'compact' : 'regular'}
                loading={socialLoading}
                disabled={busy}
                onGoogle={() => void handleGoogle()}
                onTruecaller={() => void handleTruecaller()}
                onBeforeWhatsApp={requireAgreement}
                onWhatsAppSuccess={(account) => finishOk(account)}
              />

              <View style={styles.underButtons}>
                <View style={styles.footerRow}>
                  <Text style={[styles.footerText, { fontSize: type.footer, lineHeight: type.footerLine }]}>New User? </Text>
                  <Pressable onPress={() => router.push('/signup')} hitSlop={6}>
                    <Text style={[styles.accountLink, { fontSize: type.footer }]}>Create FinderB account</Text>
                  </Pressable>
                </View>
              </View>

          <View style={styles.bottomBlock}>
            <Pressable
              onPress={() => {
                passLaunchLogin();
                router.replace('/(tabs)/business' as never);
              }}
              hitSlop={6}
              accessibilityRole="link"
              accessibilityLabel="Grow your business, login or register"
              style={[styles.businessLine, { paddingVertical: type.businessPad }]}
            >
              <View style={styles.businessBrand}>
                <FinderBLogo size={type.mark} />
                <Text style={[styles.businessWord, { fontSize: type.business }]}>Business</Text>
              </View>
              <Text style={[styles.footerText, { fontSize: type.footer, lineHeight: type.footerLine }]}>
                Grow your business?{' '}
                <Text style={[styles.businessLink, { fontSize: type.footer }]}>Login / Register</Text>
              </Text>
            </Pressable>

            <View style={styles.termsRow}>
              <Pressable
                onPress={() => setAgreed((v) => !v)}
                hitSlop={8}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: agreed }}
                accessibilityLabel="Agree to the Terms and Conditions and Privacy Policy"
              >
                <View style={[styles.checkbox, agreed && styles.checkboxOn]}>
                  {agreed ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
              </Pressable>
              <Text style={[styles.termsText, { fontSize: type.terms, lineHeight: type.termsLine }]} onPress={() => setAgreed((v) => !v)}>
                I agree to the{' '}
                <Text style={[styles.link, { fontSize: type.terms }]} onPress={() => openLink('/terms')}>
                  Terms and Conditions
                </Text>{' '}
                and{' '}
                <Text style={[styles.link, { fontSize: type.terms }]} onPress={() => openLink('/privacy')}>
                  Privacy Policy
                </Text>
              </Text>
            </View>
          </View>
              </View>
            </View>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  root: {
    flex: 1,
    backgroundColor: '#E8F4FF',
  },
  skipBtn: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  skipText: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: '#FFFFFF',
    textShadowColor: 'rgba(15, 40, 70, 0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  hero: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 8,
  },
  heroCompact: {
    paddingHorizontal: 22,
    paddingBottom: 8,
  },
  heroCompactTitle: {
    fontFamily: fonts.extraBold,
    fontSize: 22,
    letterSpacing: -0.4,
    color: colors.heading,
  },
  sheetFlex: {
    flex: 1,
  },
  sheetFlexExpanded: {
    flex: 1,
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -16,
    paddingHorizontal: 22,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    shadowColor: colors.ink,
    shadowOpacity: 0.1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -8 },
    elevation: 16,
  },
  sheetBody: {
    flex: 1,
  },
  sheetScroll: {
    flexGrow: 1,
  },
  sheetStack: {
    flexGrow: 1,
    paddingTop: 16,
    paddingBottom: 4,
  },
  authBlock: {
    marginTop: 22,
  },
  bottomBlock: {
    gap: 10,
    marginTop: 40,
  },
  underButtons: {
    marginTop: 12,
  },
  sheetScrollForm: {
    paddingBottom: 160,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: 6,
    opacity: 0.7,
  },
  headline: {
    fontFamily: fonts.extraBold,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.4,
    color: colors.heading,
    textAlign: 'center',
  },
  subhead: {
    marginTop: 6,
    marginBottom: 0,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  alertWrap: {
    marginBottom: 12,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkboxOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  checkMark: {
    color: colors.frost,
    fontSize: 10,
    fontFamily: fonts.bold,
    lineHeight: 12,
  },
  termsText: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 15,
    color: colors.textMuted,
  },
  link: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: colors.heading,
    textDecorationLine: 'underline',
  },
  emailToggle: {
    alignItems: 'center',
    paddingVertical: 6,
    marginBottom: 8,
  },
  emailToggleText: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.brand,
  },
  emailBlock: {
    gap: 2,
    marginBottom: 8,
    paddingBottom: 24,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: 10,
    marginTop: -4,
  },
  forgotText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.brand,
  },
  submit: {
    minHeight: 48,
    borderRadius: 12,
    marginTop: 4,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  businessLine: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.statusBarStyle === 'light' ? colors.surfaceSoft : colors.surface,
  },
  businessBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  businessWord: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    letterSpacing: -0.2,
    color: colors.heading,
  },
  footerText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
    textAlign: 'center',
  },
  accountLink: {
    fontFamily: fonts.semiBold,
    color: '#2563EB',
    fontSize: 13,
  },
  businessLink: {
    fontFamily: fonts.semiBold,
    color: colors.statusBarStyle === 'light' ? '#93C5FD' : '#1D4ED8',
    fontSize: 13,
  },
  pressed: { opacity: 0.9 },
}));

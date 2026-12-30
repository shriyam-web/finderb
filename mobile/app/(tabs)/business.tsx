import { useEffect, useRef, useState } from 'react';
import { Href, useRouter, useScrollToTop } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Animated, Easing, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { bizColors, useBizColors } from '../../constants/businessColors';
import { fonts } from '../../constants/typography';
import { useAuth } from '../../context/AuthContext';
import { useTabScrollPadding } from '../../hooks/useAppSafeArea';
import { createThemedStyles } from '../../hooks/useThemedStyles';
import { TabSwipeHost } from '../../lib/tabSwipe';
import { SITE_URL } from '../../lib/supabase';

type Point = {
  symbol: string;
  title: string;
  body: string;
};

const LEGAL = [
  { label: 'Privacy Policy', path: '/privacy' },
  { label: 'Terms', path: '/terms' },
  { label: 'Data safety', path: '/data-safety' },
  { label: 'Cancellation & Refund', path: '/cancellation-refund' },
  { label: 'Infringement policy', path: '/policy' },
  { label: 'Shipping & Delivery', path: '/shipping-delivery' },
];

const STEPS = [
  {
    n: '1',
    title: 'Your listing is reviewed',
    body: 'Register once. FinderB reviews new listings, usually within 24 hours, then people can see the shop.',
  },
  {
    n: '2',
    title: 'Nearby customers find you',
    body: 'A search in your category can turn into a call, a WhatsApp message, or a lead.',
  },
  {
    n: '3',
    title: 'You run it from the dashboard',
    body: 'Reply, update the page, and pick a plan when you want. Switch back to the user side any time.',
  },
];

const GROUPS: { label: string; hint: string; tone: 'blue' | 'warm'; items: Point[] }[] = [
  {
    label: 'Get found',
    hint: 'This is the page people open before they decide to visit.',
    tone: 'blue',
    items: [
      {
        symbol: '🔍',
        title: 'Show up in search',
        body: 'When someone nearby searches your category, your shop can appear with its name, photos, and rating.',
      },
      {
        symbol: '📸',
        title: 'Photos of the shop',
        body: 'Add the photos customers see on your page. A shop they can see is the one they trust enough to visit.',
      },
      {
        symbol: '⏰',
        title: 'Hours, address, and map',
        body: 'Set when you are open and pin the shop, so people know if they can come now and how to reach you.',
      },
      {
        symbol: '🏷️',
        title: 'Offers and payments',
        body: 'Show the discount you are running, and how you take payment: UPI, cash, cards, and the rest.',
      },
      {
        symbol: '💳',
        title: 'Buy a plan when you are ready',
        body: 'The page can start free. Growth and Pro open the customer phone numbers and emails on your leads.',
      },
    ],
  },
  {
    label: 'Customers reach you',
    hint: 'A search can turn into a call, a WhatsApp message, or a review.',
    tone: 'warm',
    items: [
      {
        symbol: '📞',
        title: 'Calls and WhatsApp',
        body: 'Put the number customers should use. They call or message you straight from the listing.',
      },
      {
        symbol: '📩',
        title: 'Leads in one place',
        body: 'See who asked to reach you and what they wanted. New enquiries come in as alerts, and you can mark them contacted.',
      },
      {
        symbol: '⭐',
        title: 'Reviews you can reply to',
        body: 'Customers rate the visit on your page. Share a FinderB review card or QR, then reply from the dashboard.',
      },
    ],
  },
  {
    label: 'Run the shop',
    hint: 'Jobs, ads, staff, and the plan stay in the same place.',
    tone: 'blue',
    items: [
      {
        symbol: '💼',
        title: 'Hire on your page',
        body: 'Post open jobs on the same shop page people already visit.',
      },
      {
        symbol: '📣',
        title: 'Promote the shop',
        body: 'Run ads through FinderB. You choose how far they go, and people can find the shop while they scroll.',
      },
      {
        symbol: '👥',
        title: 'A dashboard for the team',
        body: 'Invite staff, preview the page as a visitor, and keep your plan and billing in the same place.',
      },
    ],
  },
];

function AfterRegister() {
  const styles = useStyles();
  const [step, setStep] = useState(0);
  const reveal = useRef(new Animated.Value(1)).current;
  const bar = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(bar, {
      toValue: step,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [bar, step]);

  useEffect(() => {
    reveal.setValue(0);
    Animated.timing(reveal, {
      toValue: 1,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [reveal, step]);

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((current) => (current + 1) % STEPS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const fill = bar.interpolate({
    inputRange: [0, STEPS.length - 1],
    outputRange: ['34%', '100%'],
  });

  return (
    <View style={styles.pathWrap}>
      <Text style={styles.pathKicker}>After you register</Text>
      <View style={styles.pathCard}>
        <View style={styles.track}>
          <Animated.View style={[styles.trackFill, { width: fill }]} />
        </View>
        {STEPS.map((item, index) => {
          const on = index === step;
          return (
            <View key={item.n} style={[styles.stepRow, on && styles.stepRowOn]}>
              <Text style={[styles.stepNo, on && styles.stepNoOn]}>{item.n}</Text>
              <View style={styles.stepCopy}>
                <Text style={styles.stepTitle}>{item.title}</Text>
                {on ? (
                  <Animated.Text style={[styles.stepBody, { opacity: reveal }]}>{item.body}</Animated.Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function BusinessScreen() {
  const styles = useStyles();
  const biz = useBizColors();
  const router = useRouter();
  const { user } = useAuth();
  const scrollBottomPad = useTabScrollPadding(28);
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const isMerchant = Boolean(user?.isBusinessAccount);
  const light = biz.page === '#FFFFFF';
  const ink = light ? '#000000' : biz.ink;

  const actions = (
    <>
      {isMerchant ? (
        <>
          <Pressable
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            onPress={() => router.push('/merchant-welcome' as Href)}
          >
            <Text style={styles.primaryText}>Open business dashboard  →</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Pressable
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            onPress={() => router.push('/(tabs)/business-register' as Href)}
          >
            <Text style={styles.primaryText}>Register your business  →</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.loginBtn, pressed && styles.pressed]}
            onPress={() => router.push('/(tabs)/business-login' as Href)}
          >
            <Text style={styles.loginText}>Already registered? Log in here</Text>
          </Pressable>
        </>
      )}
    </>
  );

  return (
    <TabSwipeHost>
      <View style={styles.root}>
        <LinearGradient
          pointerEvents="none"
          colors={light ? ['#D4EAFF', '#EEF6FF', '#FFFFFF'] : ['#2A455C', '#243038', '#1F1C1A']}
          locations={[0, 0.42, 1]}
          style={styles.wash}
        />
        <LinearGradient
          pointerEvents="none"
          colors={light ? ['#FFFFFF', '#FFFCF9', '#FFF6EE'] : ['#1F1C1A', '#221E1C', '#2A2420']}
          locations={[0, 0.45, 1]}
          style={styles.bottomWash}
        />
        <SafeAreaView style={styles.safe} edges={['top']}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={[styles.scroll, { paddingBottom: scrollBottomPad }]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.hero}>
              <View style={[styles.brand, light ? styles.brandLight : styles.brandDark]}>
                <Image
                  source={require('../../assets/fb-mark-240.png')}
                  style={styles.mark}
                  contentFit="contain"
                />
                <Text style={[styles.pipe, { color: light ? '#B7B2AC' : '#8A837C' }]}>|</Text>
                <Text style={[styles.kicker, { color: ink }]}>Business</Text>
              </View>
              <Text style={styles.heroTitle}>{isMerchant ? 'Your business' : 'List your business'}</Text>
              <Text style={styles.heroBody}>
                {isMerchant
                  ? `${user?.businessName || 'Your shop'} is on FinderB. Open the dashboard to update the page, answer leads, and reply to reviews.`
                  : 'People nearby search FinderB when they need a shop. Register once, and run the page from your own dashboard.'}
              </Text>
            </View>

            <View style={styles.actions}>{actions}</View>

            <AfterRegister />

            {GROUPS.map((group) => {
              const warm = group.tone === 'warm';
              const well = warm ? (biz.page === '#FFFFFF' ? '#FFF1E4' : 'rgba(232,129,30,0.16)') : biz.blueSoft;
              return (
                <View key={group.label} style={styles.group}>
                  <Text style={styles.groupLabel}>{group.label}</Text>
                  <Text style={styles.groupHint}>{group.hint}</Text>
                  <View style={styles.panel}>
                    {group.items.map((item, index) => (
                      <View
                        key={item.title}
                        style={[styles.row, index > 0 && styles.rowLine]}
                      >
                        <View style={[styles.rowIcon, { backgroundColor: well }]}>
                          <Text style={styles.symbol}>{item.symbol}</Text>
                        </View>
                        <View style={styles.rowCopy}>
                          <Text style={styles.rowTitle}>{item.title}</Text>
                          <Text style={styles.rowBody}>{item.body}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              );
            })}

            <View style={styles.close}>
              <Text style={styles.closeTitle}>
                {isMerchant ? 'Your dashboard is ready' : 'Put your shop on FinderB'}
              </Text>
              <Text style={styles.closeBody}>
                {isMerchant
                  ? 'Update the page, answer a lead, or reply to a review. You can switch back to the user side any time.'
                  : 'Register once. You can move between the user side and the business dashboard any time after you sign in.'}
              </Text>
              {actions}
            </View>

            <View style={styles.legal}>
              <View style={styles.legalItem}>
                <Text style={styles.legalText}>Plans are on finderb.com</Text>
                <Text style={styles.legalDot}>·</Text>
              </View>
              {LEGAL.map((item, index) => (
                <View key={item.path} style={styles.legalItem}>
                  <Pressable
                    onPress={() => void Linking.openURL(`${SITE_URL}${item.path}`)}
                    hitSlop={6}
                  >
                    <Text style={styles.legalText}>{item.label}</Text>
                  </Pressable>
                  {index < LEGAL.length - 1 ? <Text style={styles.legalDot}>·</Text> : null}
                </View>
              ))}
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </TabSwipeHost>
  );
}

const useStyles = createThemedStyles((colors) => {
  const b = bizColors(colors);
  return {
    root: { flex: 1, backgroundColor: b.page },
    wash: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 148,
    },
    bottomWash: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: 160,
    },
    safe: { flex: 1 },
    scroll: { paddingBottom: 24 },
    hero: {
      marginHorizontal: 20,
      marginTop: 16,
    },
    brand: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 16,
      paddingLeft: 8,
      paddingRight: 14,
      paddingVertical: 6,
      borderRadius: 999,
    },
    brandLight: {
      backgroundColor: 'rgba(255,255,255,0.82)',
      borderWidth: 1,
      borderColor: 'rgba(33,84,129,0.12)',
    },
    brandDark: {
      backgroundColor: 'rgba(255,255,255,0.06)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.08)',
    },
    mark: { width: 28, height: 28 },
    pipe: {
      fontFamily: fonts.medium,
      fontSize: 20,
      lineHeight: 24,
    },
    kicker: {
      fontFamily: fonts.medium,
      fontSize: 24,
      lineHeight: 27,
    },
    heroTitle: {
      fontFamily: fonts.medium,
      fontSize: 32,
      lineHeight: 38,
      letterSpacing: -0.6,
      color: colors.heading,
    },
    heroBody: {
      marginTop: 8,
      fontFamily: fonts.medium,
      fontSize: 16,
      lineHeight: 24,
      color: b.body,
    },
    actions: {
      marginTop: 20,
      marginHorizontal: 20,
      gap: 10,
    },
    primaryBtn: {
      minHeight: 54,
      borderRadius: 16,
      paddingHorizontal: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: b.blueFill,
    },
    primaryText: {
      fontFamily: fonts.medium,
      fontSize: 16,
      color: b.onFill,
    },
    loginBtn: {
      minHeight: 48,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: b.blue,
      backgroundColor: b.page,
    },
    loginText: {
      fontFamily: fonts.medium,
      fontSize: 15,
      color: b.blue,
    },
    pathWrap: {
      marginTop: 22,
      marginHorizontal: 20,
    },
    pathKicker: {
      marginBottom: 10,
      fontFamily: fonts.medium,
      fontSize: 13,
      letterSpacing: 0.2,
      color: b.slate,
    },
    pathCard: {
      borderRadius: 18,
      backgroundColor: b.cardSoft,
      padding: 14,
      overflow: 'hidden',
    },
    track: {
      height: 3,
      borderRadius: 2,
      backgroundColor: b.line,
      marginBottom: 14,
      overflow: 'hidden',
    },
    trackFill: {
      height: 3,
      borderRadius: 2,
      backgroundColor: b.blue,
    },
    stepRow: {
      flexDirection: 'row',
      gap: 12,
      borderRadius: 14,
      paddingHorizontal: 8,
      paddingVertical: 8,
    },
    stepRowOn: {
      backgroundColor: b.page,
    },
    stepNo: {
      width: 26,
      height: 26,
      borderRadius: 13,
      textAlign: 'center',
      lineHeight: 26,
      overflow: 'hidden',
      fontFamily: fonts.medium,
      fontSize: 13,
      color: b.slate,
      backgroundColor: b.line,
    },
    stepNoOn: {
      color: b.onFill,
      backgroundColor: b.blueFill,
    },
    stepCopy: { flex: 1 },
    stepTitle: {
      fontFamily: fonts.medium,
      fontSize: 15,
      lineHeight: 20,
      color: colors.heading,
    },
    stepBody: {
      marginTop: 3,
      fontFamily: fonts.medium,
      fontSize: 13.5,
      lineHeight: 19,
      color: b.body,
    },
    group: {
      marginTop: 26,
      marginHorizontal: 20,
    },
    groupLabel: {
      fontFamily: fonts.medium,
      fontSize: 20,
      lineHeight: 26,
      color: colors.heading,
    },
    groupHint: {
      marginTop: 4,
      marginBottom: 10,
      fontFamily: fonts.medium,
      fontSize: 14,
      lineHeight: 20,
      color: b.body,
    },
    panel: {
      borderRadius: 18,
      backgroundColor: b.cardSoft,
      overflow: 'hidden',
    },
    row: {
      flexDirection: 'row',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 14,
    },
    rowLine: {
      borderTopWidth: 1,
      borderTopColor: b.line,
    },
    rowIcon: {
      width: 40,
      height: 40,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    symbol: {
      fontSize: 20,
      lineHeight: 24,
    },
    rowCopy: { flex: 1 },
    rowTitle: {
      fontFamily: fonts.medium,
      fontSize: 15,
      lineHeight: 20,
      color: colors.heading,
    },
    rowBody: {
      marginTop: 3,
      fontFamily: fonts.medium,
      fontSize: 13.5,
      lineHeight: 19,
      color: b.body,
    },
    close: {
      marginTop: 28,
      marginHorizontal: 20,
      borderRadius: 20,
      paddingHorizontal: 16,
      paddingTop: 18,
      paddingBottom: 10,
      backgroundColor: b.blueSoft,
      gap: 8,
    },
    closeTitle: {
      fontFamily: fonts.medium,
      fontSize: 22,
      lineHeight: 28,
      color: colors.heading,
    },
    closeBody: {
      fontFamily: fonts.medium,
      fontSize: 14,
      lineHeight: 21,
      color: b.body,
    },
    legal: {
      marginTop: 22,
      marginHorizontal: 24,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
    },
    legalItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    legalDot: {
      marginHorizontal: 6,
      fontFamily: fonts.medium,
      fontSize: 13,
      color: b.faint,
    },
    legalText: {
      fontFamily: fonts.medium,
      fontSize: 13,
      lineHeight: 22,
      color: b.slate,
    },
    pressed: { opacity: 0.88 },
  };
});

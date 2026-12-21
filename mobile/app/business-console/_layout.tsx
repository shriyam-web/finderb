import { useEffect } from 'react';
import { BackHandler, View } from 'react-native';
import { Stack, useRouter, useSegments, type Href } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { MerchantConsoleProvider } from '../../context/MerchantConsoleContext';
import { useConsoleColors } from '../../constants/consoleColors';
import { StackConsoleDock } from '../../components/console/ConsoleDock';
import { BusinessSplash } from '../../components/console/BusinessSplash';
import { finishConsoleSplash, useConsoleSplash, useConsoleSplashPlayId } from '../../components/console/consoleSplash';
import { ToastHost } from '../../components/console/kit';
import { useConsoleBackAction } from '../../lib/consoleNav';
import { setPreferredShell } from '../../lib/preferredShell';

const MIN_SPLASH_MS = 3200;

function ConsoleSplashOverlay() {
  const splashOn = useConsoleSplash();
  const playId = useConsoleSplashPlayId();
  const segments = useSegments();
  const onConsole = segments[0] === 'business-console';

  // Count time only while the dashboard is the screen in front. A timer started
  // on a hidden screen was finishing before the splash could be seen.
  useEffect(() => {
    if (!splashOn || !onConsole) return;
    const id = playId;
    const timer = setTimeout(() => finishConsoleSplash(id), MIN_SPLASH_MS);
    return () => clearTimeout(timer);
  }, [onConsole, playId, splashOn]);

  if (!splashOn) return null;
  return (
    <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 40, elevation: 40 }}>
      <BusinessSplash />
    </View>
  );
}

function ConsoleBackLock() {
  const goBack = useConsoleBackAction();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => goBack('hardware'));
    return () => sub.remove();
  }, [goBack]);

  return null;
}

export default function BusinessConsoleLayout() {
  const c = useConsoleColors();
  const router = useRouter();
  const { user, loading } = useAuth();
  const isMerchant = Boolean(user?.isBusinessAccount);

  useEffect(() => {
    if (isMerchant) void setPreferredShell('business');
  }, [isMerchant]);

  useEffect(() => {
    if (loading || isMerchant) return;
    router.replace((user ? '/business-app' : '/(tabs)/business-login') as Href);
  }, [isMerchant, loading, router, user]);

  if (!isMerchant) return <View style={{ flex: 1, backgroundColor: c.page }} />;

  return (
    <MerchantConsoleProvider>
      <View style={{ flex: 1, backgroundColor: c.page }}>
        <ConsoleBackLock />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: c.page },
            animation: 'slide_from_right',
            gestureEnabled: false,
          }}
        >
          <Stack.Screen name="(dock)" options={{ animation: 'fade' }} />
          <Stack.Screen name="account" />
          <Stack.Screen name="growth" />
          <Stack.Screen name="edit" />
          <Stack.Screen name="photos" />
          <Stack.Screen name="alerts" />
          <Stack.Screen name="jobs" />
          <Stack.Screen name="promote" />
          <Stack.Screen name="promotions" />
          <Stack.Screen name="promotion/[id]" />
          <Stack.Screen name="plan" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
        <StackConsoleDock />
        <ConsoleSplashOverlay />
        <ToastHost />
      </View>
    </MerchantConsoleProvider>
  );
}

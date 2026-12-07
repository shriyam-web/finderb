import { PermissionsAndroid, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { afterLocationPermission, queuePermissionRequest } from './permissionGate';

/** New channel id so Android can heads-up. Existing `updates` was DEFAULT and cannot be upgraded. */
export const UPDATES_CHANNEL = 'finderb_heads_up';
export const WELCOME_CHANNEL = 'finderb_welcome';
/**
 * Leads use their own channel. Android locks a channel's sound at creation,
 * so this id is separate from the default FinderB chime.
 */
export const LEADS_CHANNEL = 'finderb_leads';
/** iOS bundle filename. Android raw resource is `lead` (res/raw/lead.wav). */
export const LEAD_SOUND_FILE = 'lead.wav';
export const LEAD_SOUND_ANDROID = 'lead';

const CHANNELS_READY = { current: false };

let deviceAudience: 'user' | 'business' = 'user';

/** A merchant login sees business alerts only; customers never see business ones. */
export function setNotificationAudience(audience: 'user' | 'business') {
  deviceAudience = audience;
}

export function isBusinessNotification(data: Record<string, unknown> | undefined | null): boolean {
  if (!data) return false;
  return (
    data.audience === 'business' ||
    data.type === 'lead' ||
    data.type === 'review' ||
    data.type === 'ownership' ||
    data.type === 'listing'
  );
}

function isRemotePushTrigger(trigger: Notifications.NotificationTrigger | null): boolean {
  if (!trigger || typeof trigger !== 'object') return false;
  const type = 'type' in trigger ? String(trigger.type) : '';
  return type === 'push' || type === 'remote';
}

/** Expo often swallows remote heads-up while the app is open; replay as a local alert. */
export async function presentForegroundPush(
  notification: Notifications.Notification,
): Promise<void> {
  if (Platform.OS === 'web') return;
  const identifier = notification.request.identifier || '';
  if (identifier.startsWith('fg-')) return;

  const data = (notification.request.content.data || {}) as Record<string, unknown>;
  if (String(data._localReplay || '') === '1') return;

  const trigger = notification.request.trigger;
  const remote =
    isRemotePushTrigger(trigger) ||
    (trigger == null && Boolean(data.type || data.audience));
  if (!remote) return;

  const show = isBusinessNotification(data) === (deviceAudience === 'business');
  if (!show) return;

  const content = notification.request.content;
  const lead = String(data.type || '') === 'lead';
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: `fg-${identifier || Date.now()}`,
      content: {
        title: content.title || 'FinderB',
        body: content.body || '',
        data: { ...data, _localReplay: '1' },
        sound: lead ? (Platform.OS === 'android' ? LEAD_SOUND_ANDROID : LEAD_SOUND_FILE) : 'default',
        ...(Platform.OS === 'android'
          ? { channelId: lead ? LEADS_CHANNEL : UPDATES_CHANNEL }
          : null),
      },
      trigger: null,
    });
  } catch (error) {
    console.error('[foreground push]', error);
  }
}

export function configureNotificationHandler() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = notification.request.content.data as Record<string, unknown> | undefined;
      const show = isBusinessNotification(data) === (deviceAudience === 'business');
      return {
        shouldShowAlert: show,
        shouldShowBanner: show,
        shouldShowList: show,
        shouldPlaySound: show,
        shouldSetBadge: false,
        priority: Notifications.AndroidNotificationPriority.MAX,
      };
    },
  });
}

export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android' || CHANNELS_READY.current) return;

  try {
  const shared = {
    vibrationPattern: [0, 250, 140, 250],
    lightColor: '#E8811E',
    enableVibrate: true,
    enableLights: true,
    showBadge: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    sound: 'default' as const,
  };

  await Notifications.setNotificationChannelAsync(UPDATES_CHANNEL, {
    name: 'FinderB updates',
    description: 'Announcements and alerts from FinderB',
    importance: Notifications.AndroidImportance.MAX,
    ...shared,
  });

  await Notifications.setNotificationChannelAsync(WELCOME_CHANNEL, {
    name: 'Welcome',
    description: 'A short hello when you first install FinderB',
    importance: Notifications.AndroidImportance.MAX,
    ...shared,
  });

  await Notifications.setNotificationChannelAsync(LEADS_CHANNEL, {
    name: 'New leads',
    description: 'A distinct chime when a customer enquiry arrives',
    importance: Notifications.AndroidImportance.MAX,
    ...shared,
    sound: LEAD_SOUND_ANDROID,
  });

  CHANNELS_READY.current = true;
  } catch (error) {
    console.warn('Notification channels skipped:', error);
  }
}

let permissionInFlight: Promise<boolean> | null = null;

/**
 * Several startup tasks ask at once; they share one request, which waits for the location
 * dialog and then takes its turn in the permission queue.
 */
export function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(false);
  permissionInFlight ??= askNotificationPermission().finally(() => {
    permissionInFlight = null;
  });
  return permissionInFlight;
}

async function askNotificationPermission(): Promise<boolean> {
  await ensureAndroidNotificationChannels();

  const current = await Notifications.getPermissionsAsync();
  if (current.granted || current.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
    return true;
  }

  await afterLocationPermission();
  return queuePermissionRequest(async () => {
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        {
          title: 'FinderB notifications',
          message: 'Allow FinderB to send updates, offers, and alerts.',
          buttonPositive: 'Allow',
          buttonNegative: 'Not now',
        },
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }
    const asked = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
      android: {},
    });
    return asked.granted || asked.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  });
}

export function broadcastIdFromNotificationData(
  data: Record<string, unknown> | undefined | null,
): string | null {
  if (!data) return null;
  const raw = data.broadcastId ?? data.broadcast_id ?? data.id;
  const id = String(raw || '').trim();
  return id || null;
}

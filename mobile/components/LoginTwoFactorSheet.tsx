import { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Modal, Platform, Pressable, Text, View } from 'react-native';
import { fonts } from '../constants/typography';
import { createThemedStyles } from '../hooks/useThemedStyles';
import { useBottomInset } from '../hooks/useAppSafeArea';
import { OtpCodeBoxes } from './OtpCodeBoxes';
import type { AuthResult, AuthTwoFactor } from '../lib/authApi';
import { isTwoFactorChallenge } from '../lib/authApi';

type Props = {
  pending: AuthTwoFactor | null;
  onSubmit: (code: string) => Promise<AuthResult>;
  onDismiss: () => void;
};

export function LoginTwoFactorSheet({ pending, onSubmit, onDismiss }: Props) {
  const styles = useStyles();
  const bottomInset = useBottomInset(16);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const visible = Boolean(pending);

  useEffect(() => {
    setCode('');
    setError('');
  }, [pending?.ticket]);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates?.height || 0);
    });
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [visible]);

  const submit = async (value: string) => {
    if (value.length !== 6 || busy) return;
    setError('');
    setBusy(true);
    const result = await onSubmit(value);
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      setCode('');
      return;
    }
    if (isTwoFactorChallenge(result)) return;
    setCode('');
    setError('');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { paddingBottom: 20 + bottomInset + keyboardHeight },
          ]}
        >
          <Text style={styles.title}>Confirm it's you</Text>
          <Text style={styles.body}>
            {pending?.message || 'Enter the 6-digit code sent to your email.'}
          </Text>
          <OtpCodeBoxes
            value={code}
            onChange={setCode}
            onComplete={(value) => void submit(value)}
            autoFocus={visible}
            disabled={busy}
            accent="#215481"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            style={({ pressed }) => [styles.button, pressed && styles.pressed, busy && styles.disabled]}
            disabled={busy || code.length !== 6}
            onPress={() => void submit(code)}
          >
            {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Continue</Text>}
          </Pressable>
          <Pressable onPress={onDismiss} disabled={busy} style={styles.cancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = createThemedStyles((colors) => ({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(10, 21, 32, 0.45)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 22,
    gap: 14,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.ink,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: '#B42318',
  },
  button: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: '#215481',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    color: '#FFFFFF',
  },
  pressed: { opacity: 0.9 },
  disabled: { opacity: 0.6 },
  cancel: { alignItems: 'center', paddingVertical: 4 },
  cancelText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.textMuted,
  },
}));

import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fonts } from '../../constants/typography';
import { useConsoleColors } from '../../constants/consoleColors';
import type { ConsoleBusiness, ConsoleResult } from '../../lib/merchantConsoleApi';
import { isFailure } from '../../lib/merchantConsoleApi';
import { Btn, Field, Panel, Section } from './kit';

type Props = {
  business: ConsoleBusiness;
  isOwner: boolean;
  run: <T>(action: string, payload?: Record<string, unknown>) => Promise<ConsoleResult<T>>;
  notify: (message: string, tone?: 'good' | 'bad' | 'info') => void;
  refresh: () => Promise<void> | void;
};

export function SignInSecurity({ business, isOwner, run, notify, refresh }: Props) {
  const c = useConsoleColors();
  const styles = {
    label: { fontFamily: fonts.semiBold, fontSize: 13, color: c.muted },
    value: { fontFamily: fonts.bold, fontSize: 16, color: c.ink, marginTop: 2 },
    body: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: c.body, marginTop: 8 },
    gap: { marginTop: 12, gap: 10 },
    lock: { width: 32, height: 32, borderRadius: 10, alignItems: 'center' as const, justifyContent: 'center' as const },
    factor: {
      marginTop: 16,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: c.line,
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 12,
    },
    flex: { flex: 1 },
  };
  const [step, setStep] = useState<'idle' | 'code' | 'password'>('idle');
  const [code, setCode] = useState('');
  const [proof, setProof] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const method = business.signInMethod || 'unknown';
  const canCreatePassword = isOwner && method === 'google' && !business.hasPassword;
  const contactsReady = business.emailVerified && business.mobileVerified && business.whatsappVerified;

  const sendCode = async () => {
    setBusy(true);
    const result = await run<{ success: true; message?: string }>('requestPasswordOtp');
    setBusy(false);
    if (isFailure(result)) {
      notify(result.error, 'bad');
      return;
    }
    notify(result.message || 'Code sent.');
    setStep('code');
  };

  const confirmCode = async () => {
    setBusy(true);
    const result = await run<{ success: true; proof: string }>('confirmPasswordOtp', { code });
    setBusy(false);
    if (isFailure(result)) {
      notify(result.error, 'bad');
      return;
    }
    setProof(result.proof);
    setPassword('');
    setConfirm('');
    setStep('password');
  };

  const savePassword = async () => {
    setBusy(true);
    const result = await run<{ success: true; message?: string }>('saveLoginPassword', {
      proof,
      password,
      confirm,
    });
    setBusy(false);
    if (isFailure(result)) {
      notify(result.error, 'bad');
      return;
    }
    notify(result.message || 'Password saved.');
    setStep('idle');
    void refresh();
  };

  const toggleTwoFactor = async (enabled: boolean) => {
    if (!isOwner || busy) return;
    setBusy(true);
    const result = await run<{ success: true; message?: string }>('setTwoFactor', { enabled });
    setBusy(false);
    if (isFailure(result)) {
      notify(result.error, 'bad');
      return;
    }
    notify(result.message || (enabled ? 'Two-factor sign-in is on.' : 'Two-factor sign-in is off.'));
    void refresh();
  };

  return (
    <Section title="Sign-in">
      <Panel>
        <Text style={styles.label}>Sign-up method</Text>
        <Text style={styles.value}>{business.signInMethodLabel || 'Not recorded'}</Text>
        {method === 'google' ? (
          <Text style={styles.body}>
            You can sign in directly with your Google profile. If you also want email and password access, create a password here.
          </Text>
        ) : null}
        {method === 'google' && business.hasPassword ? (
          <Text style={styles.body}>Email and password sign-in is on. Google sign-in still works.</Text>
        ) : null}
        {canCreatePassword && !business.emailVerified ? (
          <Text style={styles.body}>
            Add your email in business details and verify it, then you can create a password for email sign-in.
          </Text>
        ) : null}
        {canCreatePassword && business.emailVerified && step === 'idle' ? (
          <View style={styles.gap}>
            <Text style={styles.body}>
              We will send a code to {business.loginEmail || 'your verified email'}. After you enter it, you can create a password.
            </Text>
            <Btn label={busy ? 'Sending…' : 'Create your password'} busy={busy} onPress={() => void sendCode()} />
          </View>
        ) : null}
        {canCreatePassword && step === 'code' ? (
          <View style={styles.gap}>
            <Field
              label="Email code"
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="6-digit code"
            />
            <Btn label={busy ? 'Checking…' : 'Continue'} busy={busy} onPress={() => void confirmCode()} />
          </View>
        ) : null}
        {canCreatePassword && step === 'password' ? (
          <View style={styles.gap}>
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="At least 8 characters"
            />
            <Field
              label="Confirm password"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              placeholder="Repeat the password"
            />
            <Btn label={busy ? 'Saving…' : 'Save password'} busy={busy} onPress={() => void savePassword()} />
          </View>
        ) : null}

        <View style={styles.factor}>
          <View style={[styles.lock, { backgroundColor: c.sunken }]}>
            <Ionicons name="lock-closed" size={16} color={c.ink} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.value}>2FA</Text>
            <Text style={styles.label}>2 Factor Authentication</Text>
            <Text style={styles.body}>
              {business.twoFactorEnabled
                ? 'On. Each sign-in emails a code before the account opens.'
                : 'Off. Turn this on to require an email code at every sign-in.'}
            </Text>
            {!contactsReady ? (
              <Text style={styles.body}>
                Verify your email, mobile number, and WhatsApp before this can be turned on.
              </Text>
            ) : null}
          </View>
          <Switch
            value={Boolean(business.twoFactorEnabled)}
            onValueChange={(value) => void toggleTwoFactor(value)}
            disabled={!isOwner || busy || (!business.twoFactorEnabled && !contactsReady)}
            trackColor={{ false: c.lineStrong, true: c.primary }}
            thumbColor="#FFFFFF"
            accessibilityLabel="2 Factor Authentication"
          />
        </View>
      </Panel>
    </Section>
  );
}

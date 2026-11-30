import { useEffect, useRef, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { fonts } from '../../constants/typography';
import { useConsoleColors } from '../../constants/consoleColors';
import type { ConsoleBusiness, ConsoleResult } from '../../lib/merchantConsoleApi';
import { isFailure } from '../../lib/merchantConsoleApi';
import { Btn, Field, Panel, Section } from './kit';

function GoogleMark({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

function MethodMark({ method }: { method: string }) {
  const c = useConsoleColors();
  if (method === 'google') return <GoogleMark />;
  if (method === 'whatsapp') return <Ionicons name="logo-whatsapp" size={18} color="#25D366" />;
  if (method === 'truecaller') {
    return (
      <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#0074E8', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="call" size={11} color="#FFFFFF" />
      </View>
    );
  }
  if (method === 'password') return <Ionicons name="mail" size={18} color={c.ink} />;
  return <Ionicons name="ellipse-outline" size={18} color={c.muted} />;
}

function twoFactorNeeds(business: ConsoleBusiness): string[] {
  const needs: string[] = [];
  if (!business.emailVerified) needs.push(business.loginEmail ? 'Verify your email' : 'Add and verify your email');
  if (!business.mobileVerified) needs.push(business.loginMobile ? 'Verify your mobile number' : 'Add and verify your mobile number');
  if (!business.whatsappVerified) needs.push('Verify your WhatsApp number');
  return needs;
}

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
    flex: { flex: 1, minWidth: 0 },
    methodRow: { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, marginTop: 4 },
    methodName: { fontFamily: fonts.bold, fontSize: 16, color: c.ink },
    need: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: c.warning, marginTop: 8 },
    switchWrap: { flexShrink: 0 },
  };
  const [step, setStep] = useState<'idle' | 'code' | 'password'>('idle');
  const [code, setCode] = useState('');
  const [proof, setProof] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [factorBusy, setFactorBusy] = useState(false);
  const [factorOn, setFactorOn] = useState(Boolean(business.twoFactorEnabled));
  const factorHope = useRef<boolean | null>(null);
  const method = business.signInMethod || 'unknown';
  const canCreatePassword = isOwner && method === 'google' && !business.hasPassword;
  const needs = twoFactorNeeds(business);
  const contactsReady = needs.length === 0;

  useEffect(() => {
    const server = Boolean(business.twoFactorEnabled);
    if (factorHope.current == null || factorHope.current === server) {
      factorHope.current = null;
      setFactorOn(server);
    }
  }, [business.twoFactorEnabled]);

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
    if (!isOwner || factorBusy || busy) return;
    if (enabled && !contactsReady) {
      notify(`${needs.join('. ')}. Two-factor authentication turns on after that.`, 'info');
      return;
    }
    factorHope.current = enabled;
    setFactorOn(enabled);
    setFactorBusy(true);
    const result = await run<{ success: true; message?: string }>('setTwoFactor', { enabled });
    setFactorBusy(false);
    if (isFailure(result)) {
      factorHope.current = null;
      setFactorOn(!enabled);
      notify(result.error, 'bad');
      return;
    }
    notify(result.message || (enabled ? 'Two-Factor Authentication is on.' : 'Two-Factor Authentication is off.'));
    void refresh();
  };

  return (
    <Section title="Sign-in">
      <Panel>
        <Text style={styles.label}>Sign-up method</Text>
        <View style={styles.methodRow}>
          <MethodMark method={method} />
          <Text style={styles.methodName}>{business.signInMethodLabel || 'Not recorded'}</Text>
        </View>
        {canCreatePassword ? (
          <Text style={styles.body}>
            You signed in with Google, so this account has no password yet. Create one if you also want to sign in with your email and password. Google sign-in will still work.
          </Text>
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
            <Text style={styles.value}>Two-Factor Authentication</Text>
            <Text style={styles.body}>
              {factorOn
                ? 'On. Each sign-in emails a code before the account opens.'
                : 'Off. Turn this on to require an email code at every sign-in.'}
            </Text>
            {needs.length ? (
              <Text style={styles.need}>
                {`${needs.join('. ')}. Two-factor authentication turns on after that.`}
              </Text>
            ) : null}
          </View>
          <View style={styles.switchWrap}>
            <Switch
              value={factorOn}
              onValueChange={(value) => void toggleTwoFactor(value)}
              disabled={!isOwner || busy}
              trackColor={{ false: c.lineStrong, true: c.primary }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Two-Factor Authentication"
            />
          </View>
        </View>
      </Panel>
    </Section>
  );
}

import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fonts } from '../../constants/typography';
import { useConsoleColors } from '../../constants/consoleColors';
import { Btn, Chip, Field, Panel, Tag, createConsoleStyles } from './kit';
import { consoleCall, isFailure } from '../../lib/merchantConsoleApi';

type Kind = 'ranking' | 'banner';
type Surface = 'home' | 'results' | 'both';

type RequestRow = {
  id: string;
  kind: Kind;
  categoryName: string;
  surface: Surface | null;
  position: number | null;
  message: string;
  status: 'new' | 'contacted' | 'closed';
  createdAt: string;
};

type CategoryOption = { id: string; name: string; parentName: string | null };

type Desk = {
  success: true;
  requests: RequestRow[];
  categories: CategoryOption[];
  businessCategory?: CategoryOption | null;
  phone: string | null;
};

const STATUS = { new: 'Sent', contacted: 'FinderB replied', closed: 'Closed' };

function surfaceLabel(surface: Surface | null) {
  if (surface === 'home') return 'Home';
  if (surface === 'both') return 'Home and search';
  return 'Category and search';
}

export function PositioningEnquiry() {
  const styles = useStyles();
  const c = useConsoleColors();
  const [desk, setDesk] = useState<Desk | null>(null);
  const [kind, setKind] = useState<Kind | null>(null);
  const [surface, setSurface] = useState<Surface>('results');
  const [position, setPosition] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const result = await consoleCall<Desk>('positioningDesk');
    setLoading(false);
    if (isFailure(result)) {
      setError(result.error);
      return;
    }
    setDesk(result);
    setPhone(result.phone || '');
    setError('');
  }

  useEffect(() => {
    void load();
  }, []);

  const categoryLabel =
    desk?.businessCategory?.name ||
    desk?.requests[0]?.categoryName ||
    'Your listing category';

  async function submit() {
    if (!kind) return;
    setBusy(true);
    setError('');
    const result = await consoleCall<Desk>('submitPositioning', {
      kind,
      categoryId: desk?.businessCategory?.id || undefined,
      surface: kind === 'ranking' ? surface : undefined,
      position: kind === 'ranking' ? position : undefined,
      message,
      contactPhone: phone,
    });
    setBusy(false);
    if (isFailure(result)) {
      setError(result.error);
      return;
    }
    setDesk(result);
    setKind(null);
    setMessage('');
    setPosition(null);
    setError('');
  }

  function openForm(next: Kind) {
    setKind(next);
    setError('');
    setSurface('results');
    setPosition(null);
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.sectionTitle}>Paid placements</Text>
      <Text style={styles.lead}>
        Send an enquiry — FinderB confirms the price before anything goes live. No charge starts from
        this form.
      </Text>

      <Panel style={styles.offer}>
        <View style={styles.offerHead}>
          <View style={[styles.offerIcon, styles.offerIconNavy]}>
            <Ionicons name="trophy-outline" size={18} color="#FFFFFF" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.offerKicker}>Sponsored ranking</Text>
            <Text style={styles.offerTitle}>Positions 1, 2 and 3</Text>
          </View>
        </View>
        <Text style={styles.offerBody}>
          Stay fixed at the top of home or category search in your own category. A Sponsored label
          shows only while the spot is active.
        </Text>
        <Btn label="Enquire about ranking" onPress={() => openForm('ranking')} />
      </Panel>

      <Panel style={styles.offer}>
        <View style={styles.offerHead}>
          <View style={[styles.offerIcon, styles.offerIconAmber]}>
            <Ionicons name="images-outline" size={18} color="#FFFFFF" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.offerKicker}>Category banner</Text>
            <Text style={styles.offerTitle}>Up to three banners</Text>
          </View>
        </View>
        <Text style={styles.offerBody}>
          A banner rotates at the top of your category page. Taps open your FinderB profile. Every
          banner shows Sponsored.
        </Text>
        <Btn label="Enquire about banner" tone="outline" onPress={() => openForm('banner')} />
      </Panel>

      {kind ? (
        <Panel style={styles.form}>
          <View style={styles.formHead}>
            <Text style={styles.formTitle}>{kind === 'ranking' ? 'Ranking enquiry' : 'Banner enquiry'}</Text>
            <Pressable onPress={() => setKind(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
              <Text style={styles.close}>Close</Text>
            </Pressable>
          </View>
          <Text style={styles.formHint}>Runs in your category — FinderB places it where your shop already sits.</Text>
          <View style={styles.categoryBox}>
            <Text style={styles.categoryLabel}>Category</Text>
            <Text style={styles.categoryValue}>{categoryLabel}</Text>
            {desk?.businessCategory?.parentName ? (
              <Text style={styles.categoryParent}>{desk.businessCategory.parentName}</Text>
            ) : null}
          </View>

          {kind === 'ranking' ? (
            <>
              <Text style={styles.fieldLabel}>Where it should show</Text>
              <View style={styles.chipRow}>
                {(
                  [
                    ['home', 'Home'],
                    ['results', 'Search'],
                    ['both', 'Both'],
                  ] as const
                ).map(([value, label]) => (
                  <Chip key={value} label={label} active={surface === value} onPress={() => setSurface(value)} />
                ))}
              </View>
              <Text style={styles.fieldLabel}>Preferred position</Text>
              <View style={styles.chipRow}>
                {[1, 2, 3].map((value) => (
                  <Chip
                    key={value}
                    label={`#${value}`}
                    active={position === value}
                    onPress={() => setPosition(position === value ? null : value)}
                  />
                ))}
                <Chip label="Any" active={position == null} onPress={() => setPosition(null)} />
              </View>
            </>
          ) : null}

          <Field
            boxed
            label="Phone"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="Number FinderB can call"
          />
          <Field
            boxed
            label="What you want"
            value={message}
            onChangeText={setMessage}
            multiline
            placeholder="Dates, goals, or anything FinderB should know (at least 20 characters)"
            maxLength={800}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Btn label={busy ? 'Sending…' : 'Send enquiry'} busy={busy} disabled={busy} onPress={() => void submit()} />
        </Panel>
      ) : error && !desk ? (
        <Text style={styles.error}>{error}</Text>
      ) : null}

      <Panel style={styles.requests}>
        <Text style={styles.formTitle}>Your enquiries</Text>
        {loading ? (
          <ActivityIndicator color={c.accent} style={{ marginTop: 8 }} />
        ) : (desk?.requests ?? []).length === 0 ? (
          <Text style={styles.empty}>No enquiries yet.</Text>
        ) : (
          (desk?.requests ?? []).map((request, index, list) => (
            <View
              key={request.id}
              style={[styles.request, index < list.length - 1 ? styles.requestLine : null]}
            >
              <View style={styles.requestHead}>
                <Text style={styles.requestTitle}>
                  {request.kind === 'ranking' ? 'Ranking' : 'Banner'} · {request.categoryName}
                </Text>
                <Tag label={STATUS[request.status]} tone={request.status === 'closed' ? 'neutral' : 'info'} />
              </View>
              <Text style={styles.requestMeta}>
                {request.kind === 'ranking'
                  ? `${surfaceLabel(request.surface)}${request.position ? ` · #${request.position}` : ''}`
                  : 'Category page'}
              </Text>
              <Text style={styles.requestBody}>{request.message}</Text>
            </View>
          ))
        )}
      </Panel>
    </View>
  );
}

const useStyles = createConsoleStyles((c) => ({
  wrap: { gap: 12 },
  flex: { flex: 1, minWidth: 0 },
  sectionTitle: { fontFamily: fonts.semiBold, fontSize: 16, color: c.ink, paddingHorizontal: 2 },
  lead: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: c.body, paddingHorizontal: 2, marginTop: -4 },
  offer: { gap: 12 },
  offerHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  offerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerIconNavy: { backgroundColor: '#215481' },
  offerIconAmber: { backgroundColor: '#B45309' },
  offerKicker: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    letterSpacing: 0.6,
    color: c.muted,
    textTransform: 'uppercase',
  },
  offerTitle: { marginTop: 2, fontFamily: fonts.bold, fontSize: 17, color: c.ink },
  offerBody: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: c.body },
  form: { gap: 12 },
  formHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  formTitle: { fontFamily: fonts.bold, fontSize: 16, color: c.ink },
  formHint: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: c.muted, marginTop: -4 },
  close: { fontFamily: fonts.semiBold, fontSize: 13.5, color: c.accent },
  categoryBox: {
    gap: 2,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: c.sunken,
    borderWidth: 1,
    borderColor: c.line,
  },
  categoryLabel: { fontFamily: fonts.regular, fontSize: 12, color: c.muted },
  categoryValue: { fontFamily: fonts.semiBold, fontSize: 15, color: c.ink },
  categoryParent: { fontFamily: fonts.regular, fontSize: 12, color: c.muted },
  fieldLabel: { fontFamily: fonts.semiBold, fontSize: 13, color: c.ink },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  error: { color: c.danger, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  requests: { gap: 4 },
  empty: { fontFamily: fonts.regular, fontSize: 13.5, color: c.muted, paddingVertical: 6 },
  request: { gap: 4, paddingVertical: 12 },
  requestLine: { borderBottomWidth: 0.5, borderBottomColor: c.line },
  requestHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  requestTitle: { flex: 1, fontFamily: fonts.semiBold, fontSize: 14, color: c.ink },
  requestMeta: { fontFamily: fonts.regular, fontSize: 12, color: c.muted },
  requestBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: c.body },
}));

import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { fonts } from '../../constants/typography';
import { useConsoleColors } from '../../constants/consoleColors';
import { Panel, createConsoleStyles } from './kit';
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
  phone: string | null;
};

const STATUS = { new: 'Sent', contacted: 'FinderB replied', closed: 'Closed' };

export function PositioningEnquiry() {
  const styles = useStyles();
  const c = useConsoleColors();
  const [desk, setDesk] = useState<Desk | null>(null);
  const [kind, setKind] = useState<Kind | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [surface, setSurface] = useState<Surface>('results');
  const [position, setPosition] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    const result = await consoleCall<Desk>('positioningDesk');
    if (isFailure(result)) {
      setError(result.error);
      return;
    }
    setDesk(result);
    setPhone(result.phone || '');
  }

  useEffect(() => {
    void load();
  }, []);

  const categories = useMemo(() => {
    const rows = desk?.categories ?? [];
    const q = query.trim().toLowerCase();
    const filtered = q
      ? rows.filter((category) => `${category.parentName || ''} ${category.name}`.toLowerCase().includes(q))
      : rows;
    return filtered.slice(0, 8);
  }, [desk?.categories, query]);

  async function submit() {
    if (!kind) return;
    setBusy(true);
    setError('');
    const result = await consoleCall<Desk>('submitPositioning', {
      kind,
      categoryId,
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
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.lead}>
        Paid spots are arranged with FinderB. An enquiry does not start a charge. The team confirms the category and the price first.
      </Text>
      <Panel style={styles.heroNavy}>
        <Text style={styles.kicker}>Sponsored ranking</Text>
        <Text style={styles.heroTitle}>Positions 1, 2 and 3</Text>
        <Text style={styles.heroBody}>
          The business stays in that exact place on the home screen, or inside category and search results. Each side is set on its own. A Sponsored label shows only while the placement is active.
        </Text>
        <Pressable onPress={() => setKind('ranking')} style={styles.heroBtn}>
          <Text style={styles.heroBtnText}>Enquire about a ranking</Text>
        </Pressable>
      </Panel>
      <Panel style={styles.heroGold}>
        <Text style={styles.kickerDark}>Category banner</Text>
        <Text style={styles.heroTitleDark}>Up to three banners</Text>
        <Text style={styles.heroBodyDark}>
          Banners rotate at the top of a category page, including when someone opens it from Explore. A tap opens your FinderB profile. Every banner shows Sponsored, and a fourth active banner is not allowed.
        </Text>
        <Pressable onPress={() => setKind('banner')} style={styles.heroBtnDark}>
          <Text style={styles.heroBtnText}>Enquire about a banner</Text>
        </Pressable>
      </Panel>

      {kind ? (
        <Panel style={styles.form}>
          <Text style={styles.formTitle}>{kind === 'ranking' ? 'Ranking enquiry' : 'Banner enquiry'}</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search categories"
            placeholderTextColor={c.muted}
            style={styles.input}
          />
          <ScrollView style={styles.catList} nestedScrollEnabled>
            {categories.map((category) => {
              const on = category.id === categoryId;
              return (
                <Pressable key={category.id} onPress={() => setCategoryId(category.id)} style={[styles.cat, on && styles.catOn]}>
                  <Text style={[styles.catName, on && styles.catNameOn]}>{category.name}</Text>
                  {category.parentName ? (
                    <Text style={[styles.catParent, on && styles.catNameOn]}>{category.parentName}</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
          {kind === 'ranking' ? (
            <View style={styles.choiceRow}>
              {([
                ['home', 'Home'],
                ['results', 'Search'],
                ['both', 'Both'],
              ] as const).map(([value, label]) => (
                <Pressable key={value} onPress={() => setSurface(value)} style={[styles.chip, surface === value && styles.chipOn]}>
                  <Text style={[styles.chipText, surface === value && styles.chipTextOn]}>{label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {kind === 'ranking' ? (
            <View style={styles.choiceRow}>
              {[1, 2, 3].map((value) => (
                <Pressable key={value} onPress={() => setPosition(position === value ? null : value)} style={[styles.chip, position === value && styles.chipOn]}>
                  <Text style={[styles.chipText, position === value && styles.chipTextOn]}>#{value}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <TextInput value={phone} onChangeText={setPhone} placeholder="Phone" placeholderTextColor={c.muted} style={styles.input} />
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="What you want FinderB to arrange"
            placeholderTextColor={c.muted}
            multiline
            style={[styles.input, styles.note]}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable onPress={() => void submit()} disabled={busy} style={styles.send}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.sendText}>Send enquiry</Text>}
          </Pressable>
        </Panel>
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : null}

      {(desk?.requests ?? []).map((request) => (
        <Panel key={request.id} style={styles.request}>
          <Text style={styles.requestTitle}>
            {request.kind === 'ranking' ? 'Ranking' : 'Banner'} · {request.categoryName}
          </Text>
          <Text style={styles.requestMeta}>
            {STATUS[request.status]}
            {request.position ? ` · #${request.position}` : ''}
          </Text>
          <Text style={styles.requestBody}>{request.message}</Text>
        </Panel>
      ))}
    </View>
  );
}

const useStyles = createConsoleStyles((c) => ({
  wrap: { gap: 12 },
  lead: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: c.body },
  heroNavy: { backgroundColor: '#153551', gap: 8 },
  heroGold: { backgroundColor: '#FFF7ED', gap: 8, borderWidth: 1, borderColor: '#FDBA74' },
  kicker: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: '#FDE68A', textTransform: 'uppercase' },
  kickerDark: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: '#9A3412', textTransform: 'uppercase' },
  heroTitle: { fontFamily: fonts.extraBold, fontSize: 20, color: '#FFFFFF' },
  heroTitleDark: { fontFamily: fonts.extraBold, fontSize: 20, color: '#7C2D12' },
  heroBody: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: 'rgba(255,255,255,0.86)' },
  heroBodyDark: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: '#7C2D12' },
  heroBtn: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  heroBtnDark: { alignSelf: 'flex-start', backgroundColor: '#9A3412', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  heroBtnText: { fontFamily: fonts.semiBold, fontSize: 13, color: '#153551' },
  form: { gap: 8 },
  formTitle: { fontFamily: fonts.bold, fontSize: 16, color: c.ink },
  input: {
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: c.ink,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  note: { minHeight: 88, textAlignVertical: 'top' },
  catList: { maxHeight: 160 },
  cat: { paddingVertical: 8, paddingHorizontal: 8, borderRadius: 10 },
  catOn: { backgroundColor: '#153551' },
  catName: { fontFamily: fonts.semiBold, fontSize: 14, color: c.ink },
  catNameOn: { color: '#FFFFFF' },
  catParent: { fontFamily: fonts.regular, fontSize: 11, color: c.muted },
  choiceRow: { flexDirection: 'row', gap: 8 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: c.line, paddingHorizontal: 12, paddingVertical: 7 },
  chipOn: { backgroundColor: '#153551', borderColor: '#153551' },
  chipText: { fontFamily: fonts.semiBold, fontSize: 13, color: c.ink },
  chipTextOn: { color: '#FFFFFF' },
  send: { backgroundColor: '#153551', borderRadius: 999, alignItems: 'center', paddingVertical: 12 },
  sendText: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 14 },
  error: { color: '#BE123C', fontFamily: fonts.regular, fontSize: 13 },
  request: { gap: 4 },
  requestTitle: { fontFamily: fonts.bold, fontSize: 14, color: c.ink },
  requestMeta: { fontFamily: fonts.regular, fontSize: 12, color: c.muted },
  requestBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: c.body },
}));

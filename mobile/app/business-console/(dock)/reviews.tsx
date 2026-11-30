import { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { fonts } from '../../../constants/typography';
import { useConsoleColors } from '../../../constants/consoleColors';
import { useMerchantConsole } from '../../../context/MerchantConsoleContext';
import { getRatingDisplay } from '../../../lib/ratingDisplay';
import { isFailure, type ConsoleOverview, type ConsoleReview } from '../../../lib/merchantConsoleApi';
import { reviewFlagOutcomeLabel } from '../../../lib/reviewFlagOutcome';
import { ConsoleGate } from '../../../components/console/ConsoleGate';
import { FinderBQrStudio } from '../../../components/console/FinderBQrStudio';
import {
  Btn,
  Chip,
  ConsoleHeaderActions,
  ConsolePage,
  Empty,
  Field,
  HeaderIcon,
  Panel,
  Section,
  Sheet,
  createConsoleStyles,
  shortDate,
  useTabBack,
} from '../../../components/console/kit';

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const c = useConsoleColors();
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Ionicons
          key={star}
          name={value >= star ? 'star' : value >= star - 0.5 ? 'star-half' : 'star-outline'}
          size={size}
          color={value >= star - 0.5 ? c.star : c.lineStrong}
        />
      ))}
    </View>
  );
}

function Summary({ o }: { o: ConsoleOverview }) {
  const styles = useStyles();
  const rating = getRatingDisplay(o.stats.rating, o.stats.reviewCount);
  const total = o.reviews.length || 1;
  const buckets = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: o.reviews.filter((review) => Math.round(review.rating) === star).length,
  }));
  const replied = o.reviews.filter((review) => review.reply).length;
  return (
    <Panel>
      <View style={styles.summary}>
        <View style={styles.summaryLeft}>
          <Text style={styles.big}>{rating.rated ? rating.label : '–'}</Text>
          {rating.rated ? <Stars value={rating.rating} /> : null}
          <Text style={styles.summaryNote}>
            {o.stats.reviewCount ? `${o.stats.reviewCount} review${o.stats.reviewCount === 1 ? '' : 's'}` : 'Not rated yet'}
          </Text>
        </View>
        <View style={styles.bars}>
          {buckets.map((bucket) => (
            <View key={bucket.star} style={styles.barRow}>
              <Text style={styles.barLabel}>{bucket.star}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${(bucket.count / total) * 100}%` }]} />
              </View>
              <Text style={styles.barCount}>{bucket.count}</Text>
            </View>
          ))}
        </View>
      </View>
      {o.reviews.length ? (
        <Text style={styles.replyRate}>
          You replied to {replied} of {o.reviews.length} review{o.reviews.length === 1 ? '' : 's'}
        </Text>
      ) : null}
    </Panel>
  );
}

function ReviewCard({
  review,
  onReply,
  onFlag,
  highlight,
}: {
  review: ConsoleReview;
  onReply: () => void;
  onFlag: () => void;
  highlight?: boolean;
}) {
  const styles = useStyles();
  const c = useConsoleColors();
  const copyId = async () => {
    await Clipboard.setStringAsync(review.id);
    Alert.alert('Review ID copied', 'Share this ID with FinderB support if they ask for it.');
  };
  return (
    <View style={[styles.card, highlight && styles.cardHighlight]}>
      <Pressable
        onPress={() => void copyId()}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Copy review ID"
        style={styles.idBadge}
      >
        <Text style={styles.idBadgeText}>{review.id.slice(0, 8)}</Text>
      </Pressable>
      <View style={styles.cardHead}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(review.author || 'C').charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.flex}>
          <View style={styles.authorRow}>
            <Text style={styles.author} numberOfLines={1}>
              {review.author || 'Customer'}
            </Text>
            {review.anonymous ? <Text style={styles.badge}>Anonymous</Text> : null}
            {review.hidden && !review.deleted ? <Text style={styles.badgeHidden}>Hidden</Text> : null}
            {review.deleted ? <Text style={styles.badgeRemoved}>Removed</Text> : null}
          </View>
          <View style={styles.cardMeta}>
            <Stars value={review.rating} size={12} />
            {review.date ? <Text style={styles.date}>{shortDate(review.date)}</Text> : null}
          </View>
        </View>
      </View>
      {review.content ? <Text style={styles.content}>{review.content}</Text> : null}
      {review.reply ? (
        <View style={styles.reply}>
          <View style={styles.replyHead}>
            <Ionicons name="return-down-forward-outline" size={15} color={c.accent} />
            <Text style={styles.replyLabel}>Your reply</Text>
            <View style={styles.flex} />
            {!review.deleted ? (
            <Pressable onPress={onReply} hitSlop={8} accessibilityRole="button" accessibilityLabel="Edit reply">
              <Text style={styles.edit}>Edit</Text>
            </Pressable>
            ) : null}
          </View>
          <Text style={styles.replyText}>{review.reply.content}</Text>
        </View>
      ) : review.deleted ? null : (
        <Btn small tone="outline" icon="chatbubble-outline" label="Reply" onPress={onReply} style={styles.replyBtn} />
      )}
      <View style={styles.flagRow}>
        {review.flagged && reviewFlagOutcomeLabel(review.flagStatus) ? (
          <Text style={styles.flagResult} numberOfLines={2}>
            {reviewFlagOutcomeLabel(review.flagStatus)}
          </Text>
        ) : null}
        <Pressable
          onPress={onFlag}
          hitSlop={10}
          disabled={review.flagged || review.deleted}
          accessibilityRole="button"
          accessibilityLabel={
            review.flagged
              ? `Flagged — ${reviewFlagOutcomeLabel(review.flagStatus) || 'submitted'}`
              : 'Flag this review'
          }
          style={styles.flagBtn}
        >
          <Ionicons name={review.flagged ? 'flag' : 'flag-outline'} size={18} color={review.flagged ? '#E11D48' : c.muted} />
        </Pressable>
      </View>
    </View>
  );
}

function newestReviews(reviews: ConsoleReview[]) {
  return [...reviews].sort((a, b) => {
    const at = Date.parse(a.date || '');
    const bt = Date.parse(b.date || '');
    const aOk = Number.isFinite(at);
    const bOk = Number.isFinite(bt);
    if (aOk && bOk && at !== bt) return bt - at;
    if (aOk && !bOk) return -1;
    if (!aOk && bOk) return 1;
    return 0;
  });
}

function ReviewsBody({ o }: { o: ConsoleOverview }) {
  const styles = useStyles();
  const c = useConsoleColors();
  const router = useRouter();
  const { reviewId: reviewIdParam } = useLocalSearchParams<{ reviewId?: string }>();
  const focusReviewId = Array.isArray(reviewIdParam) ? reviewIdParam[0] : reviewIdParam;
  const back = useTabBack();
  const { run, notify, refresh, refreshing } = useMerchantConsole();
  const [filter, setFilter] = useState<'all' | 'open'>('all');
  const [shown, setShown] = useState(50);
  const [target, setTarget] = useState<ConsoleReview | null>(null);
  const [flagTarget, setFlagTarget] = useState<ConsoleReview | null>(null);
  const [flagReason, setFlagReason] = useState('');
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [template, setTemplate] = useState(o.profile.reviewReply || '');
  const [templateError, setTemplateError] = useState('');
  const { replyMin, replyMax } = o.limits;
  const minReply = replyMin > 0 ? replyMin : 10;
  const maxReply = replyMax > 0 ? replyMax : 500;

  const open = newestReviews(o.reviews.filter((review) => !review.reply && !review.deleted));
  const list = (() => {
    const base = filter === 'open' ? open : newestReviews(o.reviews);
    if (!focusReviewId) return base;
    const hit = base.find((review) => review.id === focusReviewId);
    if (!hit) return base;
    return [hit, ...base.filter((review) => review.id !== focusReviewId)];
  })();

  useFocusEffect(
    useCallback(() => {
      if (!focusReviewId) return;
      const review = o.reviews.find((item) => item.id === focusReviewId);
      if (!review || review.deleted) return;
      setFilter('all');
      setTarget(review);
      setDraft(review.reply?.content || '');
      router.setParams({ reviewId: '' });
    }, [focusReviewId, o.reviews, router]),
  );

  const startReply = (review: ConsoleReview) => {
    setTarget(review);
    setDraft(review.reply?.content || '');
  };

  const sendFlag = async () => {
    if (!flagTarget) return;
    const reason = flagReason.trim();
    if (reason.length < 8) {
      notify('Tell us why this review should be checked (at least 8 characters).', 'bad');
      return;
    }
    setSaving(true);
    const result = await run('flagReview', { reviewId: flagTarget.id, reason });
    setSaving(false);
    if (isFailure(result)) {
      notify(result.error, 'bad');
      return;
    }
    setFlagTarget(null);
    setFlagReason('');
    notify('Flag sent to FinderB admins');
  };

  const sendReply = async () => {
    if (!target) return;
    const content = draft.trim();
    if (content.length < replyMin || content.length > replyMax) {
      notify(`Write between ${replyMin} and ${replyMax} characters.`, 'bad');
      return;
    }
    setSaving(true);
    const result = await run('replyReview', { reviewId: target.id, content });
    setSaving(false);
    if (isFailure(result)) {
      notify(result.error, 'bad');
      return;
    }
    setTarget(null);
    notify('Reply posted on your page');
  };

  const saveTemplate = async () => {
    const value = template.trim();
    if (value.length > 0 && value.length < minReply) {
      setTemplateError(`Write at least ${minReply} characters, or leave it empty to remove it.`);
      return;
    }
    if (value.length > maxReply) {
      setTemplateError(`Keep it to ${maxReply} characters.`);
      return;
    }
    setTemplateError('');
    setSaving(true);
    const result = await run('saveProfile', { patch: { reviewReply: value } });
    setSaving(false);
    if (isFailure(result)) {
      setTemplateError(result.error);
      return;
    }
    setTemplateOpen(false);
    notify('Saved reply updated');
  };

  const draftLength = draft.trim().length;

  return (
    <>
    <ConsolePage
      title="Reviews"
      subtitle={
        open.length
          ? `${open.length} waiting for your reply · ${o.reviewFlags?.remaining ?? 10} flags left this month`
          : `All reviews answered · ${o.reviewFlags?.remaining ?? 10} flags left this month`
      }
      onBack={back}
      right={
        <ConsoleHeaderActions>
          <HeaderIcon
            icon="qr-code-outline"
            label="Create review QR"
            onPress={() => setQrOpen(true)}
          />
          <HeaderIcon
            icon="notifications-outline"
            label="Notifications"
            badge={o.notifications?.unread || 0}
            onPress={() => router.push('/business-console/alerts')}
          />
        </ConsoleHeaderActions>
      }
      docked
      refreshing={refreshing}
      onRefresh={() => void refresh()}
    >
      <Pressable
        onPress={() => setQrOpen(true)}
        style={({ pressed }) => [pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Ask for a review"
      >
        <LinearGradient
          colors={['#9A3412', '#EA580C', '#F59E0B']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.rankBanner}
        >
          <View style={styles.rankBannerIcon}>
            <Ionicons name="qr-code" size={20} color="#9A3412" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.rankBannerKicker}>Your public rank</Text>
            <Text style={styles.rankBannerTitle}>
              {Math.max(0, 10 - o.stats.reviewCount) > 0
                ? `${Math.max(0, 10 - o.stats.reviewCount)} more review${Math.max(0, 10 - o.stats.reviewCount) === 1 ? '' : 's'} and this shop ranks higher`
                : 'Reviews are in. Keep asking so the shop stays easy to trust.'}
            </Text>
          </View>
          <View style={styles.rankBannerCta}>
            <Text style={styles.rankBannerCtaText}>Ask</Text>
            <Ionicons name="arrow-forward" size={13} color="#9A3412" />
          </View>
        </LinearGradient>
      </Pressable>
      <Summary o={o} />

      <Pressable
        onPress={() => {
          setTemplate(o.profile.reviewReply || '');
          setTemplateError('');
          setTemplateOpen(true);
        }}
        style={({ pressed }) => [styles.template, pressed && styles.pressed]}
        accessibilityRole="button"
      >
        <View style={styles.templateIcon}>
          <Ionicons name="bookmark-outline" size={18} color={c.accent} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.templateTitle}>Saved reply</Text>
          <Text style={styles.templateBody} numberOfLines={2}>
            {o.profile.reviewReply || 'Write one thank-you note and use it in any reply with a tap.'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={c.faint} />
      </Pressable>

      {o.reviews.length ? (
        <Section title="Customer reviews">
          <View style={styles.filters}>
            <Chip label="All" count={o.reviews.length} active={filter === 'all'} onPress={() => { setFilter('all'); setShown(50); }} />
            <Chip label="Needs reply" count={open.length} active={filter === 'open'} onPress={() => { setFilter('open'); setShown(50); }} />
          </View>
          {list.length ? (
            list.slice(0, shown).map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                highlight={review.id === focusReviewId}
                onReply={() => startReply(review)}
                onFlag={() => {
                  setFlagTarget(review);
                  setFlagReason('');
                }}
              />
            ))
          ) : (
            <Empty icon="checkmark-done-outline" title="Every review has a reply" body="Nice work. New ones will show up here." />
          )}
          {shown < list.length ? (
            <Btn
              tone="outline"
              label={`Load more (${list.length - shown} left)`}
              onPress={() => setShown((count) => count + 50)}
            />
          ) : null}
        </Section>
      ) : (
        <Empty
          icon="star-outline"
          title="No reviews yet"
          body="Ask happy customers to rate you on FinderB. Sharing your shop link is the quickest way."
        />
      )}

      <Sheet
        visible={Boolean(target)}
        title={target?.reply ? 'Edit reply' : 'Reply to review'}
        onClose={() => setTarget(null)}
        action={{
          label: target?.reply ? 'Update' : 'Post',
          busy: saving,
          disabled: draftLength < replyMin,
          onPress: () => void sendReply(),
        }}
      >
        {target ? (
          <View style={styles.sheetQuote}>
            <View style={styles.cardMeta}>
              <Text style={styles.author}>{target.author || 'Customer'}</Text>
              <Stars value={target.rating} size={13} />
            </View>
            {target.content ? <Text style={styles.sheetQuoteText}>{target.content}</Text> : null}
          </View>
        ) : null}
        <Field
          label="Your reply"
          multiline
          autoFocus
          value={draft}
          onChangeText={setDraft}
          maxLength={replyMax}
          placeholder="Thank them by name and mention what they liked"
          counter={`${draftLength}/${replyMax}`}
          hint={`Shown publicly under the review. At least ${replyMin} characters.`}
        />
        {o.profile.reviewReply ? (
          <View style={styles.filters}>
            <Chip icon="bookmark-outline" label="Use saved reply" onPress={() => setDraft(o.profile.reviewReply)} />
          </View>
        ) : null}
      </Sheet>

      <Sheet
        visible={Boolean(flagTarget)}
        title="Flag this review"
        onClose={() => setFlagTarget(null)}
        action={{
          label: 'Submit flag',
          busy: saving,
          disabled: flagReason.trim().length < 8,
          onPress: () => void sendFlag(),
        }}
      >
        <Text style={styles.sheetIntro}>
          FinderB admins will check if this review is offensive, untruthful, or abusive. You can flag{' '}
          {o.reviewFlags?.limit ?? 10} reviews per month ({o.reviewFlags?.remaining ?? 10} left).
        </Text>
        {flagTarget?.content ? (
          <View style={styles.sheetQuote}>
            <Text style={styles.author}>{flagTarget.author || 'Customer'}</Text>
            <Text style={styles.sheetQuoteText}>{flagTarget.content}</Text>
          </View>
        ) : null}
        <Field
          label="Why are you flagging this?"
          multiline
          value={flagReason}
          onChangeText={setFlagReason}
          maxLength={500}
          placeholder="What is wrong with this review?"
          counter={`${flagReason.trim().length}/500`}
        />
      </Sheet>

      <Sheet
        visible={templateOpen}
        title="Saved reply"
        onClose={() => {
          setTemplateError('');
          setTemplateOpen(false);
        }}
        action={{ label: 'Save', busy: saving, onPress: () => void saveTemplate() }}
      >
        <Text style={styles.sheetIntro}>
          Write a thank-you note once. When you reply to a review, you can drop it in with one tap and edit it.
        </Text>
        <Field
          label="Thank-you note"
          multiline
          value={template}
          onChangeText={(text) => {
            setTemplate(text);
            const next = text.trim();
            if (!next || (next.length >= minReply && next.length <= maxReply)) setTemplateError('');
          }}
          maxLength={maxReply}
          placeholder="Thank you for visiting us! We’re glad you liked…"
          counter={`${template.trim().length}/${maxReply}`}
          error={templateError}
          hint={`At least ${minReply} characters. Leave it empty to remove it.`}
        />
      </Sheet>
    </ConsolePage>
      <FinderBQrStudio
        visible={qrOpen}
        businessName={o.business.name}
        category={o.business.category}
        city={o.business.city}
        slugOrId={o.business.slug || o.business.id}
        onClose={() => setQrOpen(false)}
      />
    </>
  );
}

export default function ReviewsScreen() {
  return <ConsoleGate>{(overview) => <ReviewsBody o={overview} />}</ConsoleGate>;
}

const useStyles = createConsoleStyles((c) => ({
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.8 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  summaryLeft: { alignItems: 'flex-start', gap: 6, minWidth: 96 },
  big: { fontFamily: fonts.semiBold, fontSize: 38, color: c.ink, lineHeight: 44 },
  summaryNote: { fontFamily: fonts.regular, fontSize: 12.5, color: c.muted },
  bars: { flex: 1, gap: 6 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 10, fontFamily: fonts.regular, fontSize: 12, color: c.muted, textAlign: 'right' },
  barTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: c.sunken, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: c.star },
  barCount: { width: 22, fontFamily: fonts.regular, fontSize: 12, color: c.faint, textAlign: 'right' },
  replyRate: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 0.5,
    borderTopColor: c.line,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: c.body,
  },
  template: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: c.card,
    borderWidth: c.isDark ? 1 : 0.5,
    borderColor: c.line,
  },
  templateIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.primarySoft,
  },
  templateTitle: { fontFamily: fonts.semiBold, fontSize: 14.5, color: c.ink },
  templateBody: { marginTop: 2, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17, color: c.muted },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rankBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  rankBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  rankBannerKicker: {
    fontFamily: fonts.semiBold,
    fontSize: 11,
    letterSpacing: 0.3,
    color: 'rgba(255,255,255,0.82)',
  },
  rankBannerTitle: {
    marginTop: 2,
    fontFamily: fonts.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: '#FFFFFF',
  },
  rankBannerCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  rankBannerCtaText: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: '#9A3412',
  },
  card: {
    position: 'relative',
    padding: 10,
    paddingBottom: 36,
    borderRadius: 12,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.line,
    gap: 6,
  },
  cardHighlight: {
    borderColor: '#E8873A',
    borderWidth: 1.5,
    backgroundColor: c.card,
  },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingRight: 64 },
  idBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 2,
    borderWidth: 1,
    borderColor: c.lineStrong,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: c.sunken,
  },
  idBadgeText: { fontFamily: fonts.medium, fontSize: 12, color: c.ink },
  flagRow: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '70%',
  },
  flagResult: {
    flexShrink: 1,
    fontFamily: fonts.semiBold,
    fontSize: 11,
    color: c.danger,
    textAlign: 'right',
  },
  flagBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.sunken,
  },
  badgeRemoved: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: c.danger,
    backgroundColor: c.dangerSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.sunken,
  },
  avatarText: { fontFamily: fonts.semiBold, fontSize: 12, color: c.body },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  authorRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  author: { fontFamily: fonts.semiBold, fontSize: 14, color: c.ink, flexShrink: 1 },
  badge: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: c.muted,
    backgroundColor: c.sunken,
    overflow: 'hidden',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeHidden: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: c.accent,
    backgroundColor: c.primarySoft,
    overflow: 'hidden',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  date: { fontFamily: fonts.regular, fontSize: 12, color: c.faint },
  content: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 18, color: c.body },
  reply: { padding: 8, borderRadius: 8, backgroundColor: c.sunken, gap: 4 },
  replyHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  replyLabel: { fontFamily: fonts.semiBold, fontSize: 13, color: c.accent },
  replyText: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: c.body },
  edit: { fontFamily: fonts.semiBold, fontSize: 13, color: c.accent },
  replyBtn: { alignSelf: 'flex-start' },
  sheetQuote: { padding: 14, borderRadius: 12, backgroundColor: c.sunken, gap: 8 },
  sheetQuoteText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: c.body },
  sheetIntro: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: c.body },
}));

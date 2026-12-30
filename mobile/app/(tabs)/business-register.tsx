import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Href, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthAlert, AuthField, PasswordToggle } from '../../components/AuthField';
import { bizColors, useBizColors } from '../../constants/businessColors';
import { fonts } from '../../constants/typography';
import { useTabScrollPadding } from '../../hooks/useAppSafeArea';
import { otpSendLabel, otpWaitMessage, otpWaitSecondsFromError, useOtpCooldown } from '../../hooks/useOtpCooldown';
import { createThemedStyles } from '../../hooks/useThemedStyles';
import { goBackOrHome } from '../../lib/navigation';
import { fetchAllCategories, type HomeCategory } from '../../lib/api';
import {
  checkBusinessTaken,
  EMAIL_TAKEN,
  MOBILE_TAKEN,
  requestBusinessEmailOtp,
  requestBusinessPhoneOtp,
  submitBusinessRegistration,
  verifyBusinessEmailOtp,
  verifyBusinessPhoneOtp,
  type BusinessTaken,
} from '../../lib/businessRegister';
import { citiesInState, INDIAN_STATES } from '../../lib/indianPlaces';
import { checkPinInsideCity, type MapPin } from '../../lib/mapPlace';
import {
  foundAddressFromDevicePlace,
  registrationAddressIsBlank,
  type FoundRegistrationAddress,
} from '../../lib/businessAddress';
import { SITE_URL } from '../../lib/supabase';
import { mobileInputDigits, PHONE_INPUT_MAX_LENGTH } from '../../lib/phoneInput';
import { ShopMapPicker } from '../../components/ShopMapPicker';
import * as Location from 'expo-location';
import {
  clearMobileRegisterDraft,
  readMobileRegisterDraft,
  writeMobileRegisterDraft,
} from '../../lib/registerDraft';
import { searchMapPlaces } from '../../lib/mapPlace';
import { RegisterPhotos, REGISTER_PHOTO_LIMIT } from '../../components/RegisterPhotos';
import { OtpCodeBoxes } from '../../components/OtpCodeBoxes';
import { useAuth } from '../../context/AuthContext';
import { mixedNameLanguageError, NAME_SINGLE_LANGUAGE_HINT } from '../../lib/aboutFormat';
import {
  BUSINESS_ENTITY_TYPES,
  KYC_AUTHENTIC_NAME_HINT,
  businessEntityTypeLabel,
  normalizeBusinessEntityType,
} from '../../lib/businessEntityType';

const UI = fonts.medium;
const METER_LABEL = ['', 'Risky', 'Fair', 'Good', 'Strong'];

type Country = { iso: string; name: string; dial: string };

const INDIA: Country = { iso: 'IN', name: 'India', dial: '91' };

function flagEmoji(iso: string) {
  return iso
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

function passwordMeter(password: string) {
  const rules = [
    { ok: password.length >= 8, label: '8 characters', tip: 'Use at least 8 characters' },
    { ok: /[a-z]/.test(password), label: 'A small letter', tip: 'Add a small letter' },
    { ok: /[A-Z]/.test(password), label: 'A capital letter', tip: 'Add a capital letter' },
    { ok: /\d/.test(password), label: 'A number', tip: 'Add a number' },
    { ok: /[^A-Za-z0-9]/.test(password), label: 'A symbol', tip: 'Add a symbol, like ! or @' },
    { ok: password.length >= 12, label: '12 characters', tip: 'Make it 12 characters or longer' },
  ];
  const met = rules.filter((rule) => rule.ok).length;
  const level =
    password.length === 0 ? 0 : met <= 2 ? 1 : met <= 4 ? 2 : met === 5 ? 3 : 4;
  return {
    rules,
    level,
    label: METER_LABEL[level],
    ready: password.length >= 8,
    tips: rules.filter((rule) => !rule.ok).map((rule) => rule.tip),
  };
}

export default function BusinessRegisterScreen() {
  const styles = useStyles();
  const biz = useBizColors();
  const light = biz.page === '#FFFFFF';
  const ink = light ? '#000000' : biz.ink;
  const { user: signedInUser, signOut } = useAuth();
  const meterColors = [biz.meterOff, biz.danger, biz.warn, biz.successBright, biz.success];
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [reached, setReached] = useState<1 | 2 | 3>(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [whatsappError, setWhatsappError] = useState('');
  const [customDisplayName, setCustomDisplayName] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const autoSentMobile = useRef('');
  const autoSentEmail = useRef('');
  const autoSentWhatsapp = useRef('');
  const autoGpsCity = useRef('');
  const autoAddressKey = useRef('');
  const offeredAddressFor = useRef('');
  const [gpsSettled, setGpsSettled] = useState(false);
  const restoredCats = useRef<{ parentId: string | null; subId: string | null; leafId: string | null } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStep, setPasswordStep] = useState<'password' | 'confirm'>('password');
  const [catalogState, setCatalogState] = useState<{ categories: HomeCategory[]; error?: string } | null>(null);
  const [parent, setParent] = useState<HomeCategory | null>(null);
  const [sub, setSub] = useState<HomeCategory | null>(null);
  const [leaf, setLeaf] = useState<HomeCategory | null>(null);
  const [categoryQuery, setCategoryQuery] = useState('');
  const [placeMenu, setPlaceMenu] = useState<null | 'state' | 'city'>(null);
  const [placeQuery, setPlaceQuery] = useState('');
  const [entityMenu, setEntityMenu] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [mapLive, setMapLive] = useState(false);
  const mapCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pin, setPin] = useState<MapPin | null>(null);
  const [pinNote, setPinNote] = useState('');
  const [pinOk, setPinOk] = useState<boolean | null>(null);
  const [pinChecking, setPinChecking] = useState(false);
  const [foundAddress, setFoundAddress] = useState<FoundRegistrationAddress | null>(null);
  const [declared, setDeclared] = useState(false);
  const [declareError, setDeclareError] = useState(false);
  const country = INDIA;
  const [photos, setPhotos] = useState<string[]>([]);
  const [emailCode, setEmailCode] = useState('');
  const [emailProof, setEmailProof] = useState('');
  const [emailProofFor, setEmailProofFor] = useState('');
  const [reuseApproved, setReuseApproved] = useState<string[]>([]);
  const [emailOtpSending, setEmailOtpSending] = useState(false);
  const [emailOtpVerifying, setEmailOtpVerifying] = useState(false);
  const [emailOtpHint, setEmailOtpHint] = useState('');
  const emailOtp = useOtpCooldown();
  const [mobileCode, setMobileCode] = useState('');
  const [mobileProof, setMobileProof] = useState('');
  const [mobileProofFor, setMobileProofFor] = useState('');
  const [mobileOtpSending, setMobileOtpSending] = useState(false);
  const [mobileOtpVerifying, setMobileOtpVerifying] = useState(false);
  const mobileOtp = useOtpCooldown();
  const [useMobileForWhatsApp, setUseMobileForWhatsApp] = useState(true);
  const [whatsapp, setWhatsapp] = useState('');
  const [whatsappCode, setWhatsappCode] = useState('');
  const [whatsappProof, setWhatsappProof] = useState('');
  const [whatsappProofFor, setWhatsappProofFor] = useState('');
  const [whatsappOtpSending, setWhatsappOtpSending] = useState(false);
  const [whatsappOtpVerifying, setWhatsappOtpVerifying] = useState(false);
  const whatsappOtp = useOtpCooldown();
  const scrollRef = useRef<ScrollView>(null);
  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    businessName: '',
    displayName: '',
    entityType: '',
    building: '',
    street: '',
    landmark: '',
    pin: '',
    city: '',
    state: '',
    publicPhone: '',
  });

  useEffect(
    () => () => {
      if (mapCloseTimer.current) clearTimeout(mapCloseTimer.current);
    },
    [],
  );

  const openMap = () => {
    if (!form.city) return;
    if (mapCloseTimer.current) clearTimeout(mapCloseTimer.current);
    setMapOpen(true);
  };

  // Android crashes if the map WebView is torn down while the Modal window is animating
  // away, so the WebView unmounts first and the Modal closes a moment later.
  const closeMap = () => {
    setMapLive(false);
    if (mapCloseTimer.current) clearTimeout(mapCloseTimer.current);
    mapCloseTimer.current = setTimeout(() => setMapOpen(false), 120);
  };

  const set = (key: keyof typeof form, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'businessName' && !customDisplayName) {
        next.displayName = value.slice(0, 50);
      }
      return next;
    });
    setError('');
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  useEffect(() => {
    let live = true;
    void fetchAllCategories().then((res) => {
      if (live) setCatalogState(res);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    let live = true;
    void readMobileRegisterDraft().then((draft) => {
      if (!live || !draft) {
        setDraftReady(true);
        return;
      }
      setForm((prev) => ({ ...prev, ...draft.form }));
      setStep(draft.step);
      setReached(draft.reached);
      setEmailProof(draft.emailProof || '');
      setEmailProofFor(draft.emailProofFor || '');
      setMobileProof(draft.mobileProof || '');
      setMobileProofFor(draft.mobileProofFor || '');
      setUseMobileForWhatsApp(draft.useMobileForWhatsApp !== false);
      setWhatsapp(draft.whatsapp || '');
      setWhatsappProof(draft.whatsappProof || '');
      setWhatsappProofFor(draft.whatsappProofFor || '');
      setPin(draft.pin);
      setPhotos(Array.isArray(draft.photos) ? draft.photos.slice(0, 3) : []);
      setCustomDisplayName(Boolean(draft.customDisplayName));
      setCategoryQuery(draft.categoryQuery || '');
      setFieldErrors({});
      setError('');
      restoredCats.current = {
        parentId: draft.parentId,
        subId: draft.subId,
        leafId: draft.leafId,
      };
      setDraftReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!draftReady || step > 3) return;
    void writeMobileRegisterDraft({
      step: step as 1 | 2 | 3,
      reached,
      form,
      emailProof,
      emailProofFor,
      mobileProof,
      mobileProofFor,
      useMobileForWhatsApp,
      whatsapp,
      whatsappProof,
      whatsappProofFor,
      pin,
      photos,
      customDisplayName,
      parentId: parent?.id ?? null,
      subId: sub?.id ?? null,
      leafId: leaf?.id ?? null,
      categoryQuery,
    });
  }, [
    draftReady,
    step,
    reached,
    form,
    emailProof,
    emailProofFor,
    mobileProof,
    mobileProofFor,
    useMobileForWhatsApp,
    whatsapp,
    whatsappProof,
    whatsappProofFor,
    pin,
    photos,
    customDisplayName,
    parent,
    sub,
    leaf,
    categoryQuery,
  ]);

  const retryCatalog = () => {
    setCatalogState(null);
    void fetchAllCategories(true).then(setCatalogState);
  };

  const catalog = useMemo(() => catalogState?.categories ?? [], [catalogState]);
  const catalogFailed = Boolean(catalogState && catalog.length === 0);
  const categoryById = useMemo(() => new Map(catalog.map((item) => [item.id, item])), [catalog]);
  const childrenOf = useMemo(() => {
    const map = new Map<string, HomeCategory[]>();
    for (const item of catalog) {
      if (!item.parentId) continue;
      const list = map.get(item.parentId) ?? [];
      list.push(item);
      map.set(item.parentId, list);
    }
    return map;
  }, [catalog]);
  const parents = useMemo(() => catalog.filter((item) => !item.parentId), [catalog]);
  const subs = parent ? (childrenOf.get(parent.id) ?? []) : [];
  const leaves = sub ? (childrenOf.get(sub.id) ?? []) : [];

  useEffect(() => {
    const saved = restoredCats.current;
    if (!draftReady || !saved?.parentId || catalog.length === 0) return;
    const parentItem = categoryById.get(saved.parentId);
    if (!parentItem) return;
    restoredCats.current = null;
    setParent(parentItem);
    setSub(saved.subId ? categoryById.get(saved.subId) ?? null : null);
    setLeaf(saved.leafId ? categoryById.get(saved.leafId) ?? null : null);
  }, [draftReady, catalog.length, categoryById]);

  const chooseCategory = (item: HomeCategory) => {
    const chain: HomeCategory[] = [item];
    let cursor = item.parentId ? categoryById.get(item.parentId) : undefined;
    while (cursor && chain.length < 4) {
      chain.unshift(cursor);
      cursor = cursor.parentId ? categoryById.get(cursor.parentId) : undefined;
    }
    setParent(chain[0]);
    setSub(chain[1] ?? null);
    setLeaf(chain[2] ?? null);
    setCategoryQuery(item.name);
    setError('');
  };

  const chooseSub = (item: HomeCategory) => {
    setSub(item);
    setLeaf(null);
    setError('');
  };

  const meter = passwordMeter(form.password.trim());
  const mobileOk =
    country.iso === 'IN'
      ? /^[6-9]\d{9}$/.test(form.mobile)
      : form.mobile.length >= 6;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const workEmail = form.email.trim().toLowerCase();
  const emailVerified = Boolean(emailProof) && emailProofFor === workEmail;
  const emailCodeOpen = emailOtp.isSentTo(workEmail);
  const emailCodeWaiting = emailOtp.isWaiting(workEmail);

  /** Resolves true when the value may be used: it is free, or its FinderB user account owner says yes. */
  const confirmReuse = async (kind: 'email' | 'mobile', value: string) => {
    const key = takenKey(kind, value);
    if (reuseApproved.includes(key)) return true;
    let state = takenCache.get(key);
    if (!state) {
      const res = await checkBusinessTaken(kind === 'email' ? { email: value } : { mobile: value });
      if (!res) return true;
      state = takenStateFor(kind, res);
      takenCache.set(key, state);
    }
    if (state !== 'user') return true;
    const label = kind === 'email' ? 'email' : 'mobile number';
    const shown = kind === 'email' ? value : `+91 ${value.slice(0, 5)} ${value.slice(5)}`;
    return new Promise<boolean>((resolve) => {
      Alert.alert(
        `This ${label} is already in use`,
        `${shown} is already used by a FinderB user account. Do you want to use the same ${label} for your business?\n\nOne ${label} can only have one FinderB account. Your user account will be converted into this business account, and its saved items will be removed. You will verify it with an OTP first.`,
        [
          {
            text: `Use a different ${label}`,
            style: 'cancel',
            onPress: () => {
              if (kind === 'email') set('email', '');
              else set('mobile', '');
              resolve(false);
            },
          },
          {
            text: 'Yes, use the same',
            onPress: () => {
              setReuseApproved((prev) => [...prev, key]);
              resolve(true);
            },
          },
        ],
        { cancelable: true, onDismiss: () => resolve(false) },
      );
    });
  };

  const sendWorkEmailCode = async () => {
    if (!emailOk || emailCodeWaiting || emailOtpSending) return;
    setError('');
    if (!(await confirmReuse('email', workEmail))) return;
    setEmailCode('');
    setEmailOtpHint('');
    setEmailOtpSending(true);
    const result = await requestBusinessEmailOtp(workEmail);
    setEmailOtpSending(false);
    if (!result.success) {
      const wait = otpWaitSecondsFromError(result.error);
      if (wait) {
        emailOtp.markWait(workEmail, wait);
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next.email;
          return next;
        });
        return;
      }
      setFieldErrors((prev) => ({ ...prev, email: result.error }));
      return;
    }
    emailOtp.markSent(workEmail);
    setEmailOtpHint(result.message);
  };

  const verifyEmailCode = async (value = emailCode) => {
    if (value.length !== 6 || emailOtpVerifying) return;
    setError('');
    setEmailOtpVerifying(true);
    const result = await verifyBusinessEmailOtp(workEmail, value);
    setEmailOtpVerifying(false);
    if (!result.success || !result.emailVerificationToken) {
      setEmailCode('');
      setError(result.success ? 'Could not verify that email.' : result.error);
      return;
    }
    setEmailProof(result.emailVerificationToken);
    setEmailProofFor(workEmail);
    setEmailCode('');
    setEmailOtpHint(result.message);
  };
  const mobileVerified = Boolean(mobileProof) && mobileProofFor === form.mobile;
  const mobileCodeOpen = mobileOtp.isSentTo(form.mobile);
  const mobileCodeWaiting = mobileOtp.isWaiting(form.mobile);
  const whatsappDigits = useMobileForWhatsApp
    ? form.mobile
    : mobileInputDigits(whatsapp, whatsapp, '91');
  const whatsappOk = /^[6-9]\d{9}$/.test(whatsappDigits);
  const whatsappVerified = useMobileForWhatsApp
    ? mobileVerified
    : Boolean(whatsappProof) && whatsappProofFor === whatsappDigits && whatsappOk;
  const whatsappCodeOpen = whatsappOtp.isSentTo(whatsappDigits);
  const whatsappCodeWaiting = whatsappOtp.isWaiting(whatsappDigits);

  useEffect(() => {
    if (!draftReady || mobileVerified || mobileOtpSending || !mobileOk || country.iso !== 'IN') return;
    if (autoSentMobile.current === form.mobile) return;
    autoSentMobile.current = form.mobile;
    void sendMobileCode();
  }, [draftReady, form.mobile, mobileOk, mobileVerified, mobileOtpSending, country.iso]);

  useEffect(() => {
    if (!draftReady || emailVerified || emailOtpSending || !emailOk) return;
    if (autoSentEmail.current === workEmail) return;
    autoSentEmail.current = workEmail;
    void sendWorkEmailCode();
  }, [draftReady, workEmail, emailOk, emailVerified, emailOtpSending]);

  useEffect(() => {
    if (!draftReady || useMobileForWhatsApp || whatsappVerified || whatsappOtpSending || !whatsappOk) return;
    if (autoSentWhatsapp.current === whatsappDigits) return;
    autoSentWhatsapp.current = whatsappDigits;
    void sendWhatsappCode();
  }, [draftReady, useMobileForWhatsApp, whatsappDigits, whatsappOk, whatsappVerified, whatsappOtpSending]);

  const setSameWhatsApp = (same: boolean) => {
    setUseMobileForWhatsApp(same);
    setError('');
    setWhatsappCode('');
    setWhatsappProof('');
    setWhatsappProofFor('');
    if (!same) setWhatsapp('');
  };

  const sendWhatsappCode = async () => {
    if (useMobileForWhatsApp || !whatsappOk || whatsappVerified || whatsappCodeWaiting || whatsappOtpSending) return;
    setError('');
    setWhatsappError('');
    setWhatsappCode('');
    setWhatsappOtpSending(true);
    const result = await requestBusinessPhoneOtp(whatsappDigits);
    setWhatsappOtpSending(false);
    if (!result.success) {
      const wait = otpWaitSecondsFromError(result.error);
      if (wait) {
        whatsappOtp.markWait(whatsappDigits, wait);
        setWhatsappError('');
        return;
      }
      setWhatsappError(result.error);
      return;
    }
    whatsappOtp.markSent(whatsappDigits);
  };

  const verifyWhatsappCode = async (value = whatsappCode) => {
    if (value.length !== 6 || whatsappOtpVerifying) return;
    setError('');
    setWhatsappOtpVerifying(true);
    const result = await verifyBusinessPhoneOtp(whatsappDigits, value);
    setWhatsappOtpVerifying(false);
    if (!result.success || !result.phoneVerificationToken) {
      setWhatsappCode('');
      setError(result.success ? 'Could not verify that WhatsApp number.' : result.error);
      return;
    }
    setWhatsappProof(result.phoneVerificationToken);
    setWhatsappProofFor(whatsappDigits);
    setWhatsappCode('');
  };

  const sendMobileCode = async () => {
    if (!mobileOk || country.iso !== 'IN' || mobileCodeWaiting || mobileOtpSending) return;
    setError('');
    if (!(await confirmReuse('mobile', form.mobile))) return;
    setMobileCode('');
    setMobileOtpSending(true);
    const result = await requestBusinessPhoneOtp(form.mobile);
    setMobileOtpSending(false);
    if (!result.success) {
      const wait = otpWaitSecondsFromError(result.error);
      if (wait) {
        mobileOtp.markWait(form.mobile, wait);
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next.mobile;
          return next;
        });
        return;
      }
      setFieldErrors((prev) => ({ ...prev, mobile: result.error }));
      return;
    }
    mobileOtp.markSent(form.mobile);
  };

  const verifyMobileCode = async (value = mobileCode) => {
    if (value.length !== 6 || mobileOtpVerifying) return;
    setError('');
    setMobileOtpVerifying(true);
    const result = await verifyBusinessPhoneOtp(form.mobile, value);
    setMobileOtpVerifying(false);
    if (!result.success || !result.phoneVerificationToken) {
      setMobileCode('');
      setError(result.success ? 'Could not verify that number.' : result.error);
      return;
    }
    setMobileProof(result.phoneVerificationToken);
    setMobileProofFor(form.mobile);
    setMobileCode('');
  };
  const nameOk = form.fullName.trim().length >= 2;
  const [emailTaken, checkEmailTaken] = useTakenCheck('email', form.email, emailOk);
  const [mobileTaken, checkMobileTaken] = useTakenCheck(
    'mobile',
    form.mobile,
    mobileOk && country.iso === 'IN',
  );
  const toBusinessLogin = () => router.push('/(tabs)/business-login' as Href);
  // Same stored label as the website: the two deepest picked levels, and a group root is never stored.
  const categoryLabel = leaf && sub
    ? `${sub.name} › ${leaf.name}`
    : sub && parent
      ? parent.level === 0
        ? sub.name
        : `${parent.name} › ${sub.name}`
      : parent?.name || '';
  const categoryMatches = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return parents.slice(0, 12);
    const rank = (item: HomeCategory) => {
      const name = item.name.toLowerCase();
      return (name.startsWith(q) ? 0 : 2) + (item.parentId ? 1 : 0);
    };
    return catalog
      .filter((item) => item.name.toLowerCase().includes(q))
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, 12);
  }, [catalog, categoryQuery, parents]);

  const cityChoices = useMemo(() => citiesInState(form.state), [form.state]);

  const placeOptions = useMemo(() => {
    const source = placeMenu === 'city' ? cityChoices : INDIAN_STATES;
    const q = placeQuery.trim().toLowerCase();
    if (!q) return source;
    return source.filter((name) => name.toLowerCase().includes(q));
  }, [cityChoices, placeMenu, placeQuery]);

  const clearPin = () => {
    setPin(null);
    setPinNote('');
    setPinOk(null);
    setPinChecking(false);
  };

  const placePin = (next: MapPin | null) => {
    setPin(next);
    setPinOk(null);
    setPinNote('');
    setPinChecking(Boolean(next));
    if (next) {
      setFieldErrors((prev) => {
        if (!prev.mapPin) return prev;
        const nextErrors = { ...prev };
        delete nextErrors.mapPin;
        return nextErrors;
      });
    }
  };

  const offerFoundAddress = async (lat: number, lng: number) => {
    if (!registrationAddressIsBlank(form)) return;
    try {
      const res = await fetch(`${SITE_URL}/api/geo/reverse?lat=${lat}&lng=${lng}&details=address`, {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const body = (await res.json()) as FoundRegistrationAddress;
        if (body.building || body.street || body.landmark || body.postalPin) {
          setFoundAddress(body);
          return;
        }
      }
    } catch {
      /* fall through to the phone geocoder */
    }
    try {
      const places = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      const found = places[0] ? foundAddressFromDevicePlace(places[0]) : null;
      if (found) setFoundAddress(found);
    } catch {
      /* leave the address blank for manual entry */
    }
  };

  const pinCurrentLocation = async (showError = true) => {
    if (!form.city) {
      if (showError) {
        setFieldErrors((prev) => ({ ...prev, mapPin: 'Select a city first, then use your current location.' }));
      }
      return;
    }
    const current = await Location.getForegroundPermissionsAsync();
    const granted = current.granted || (await Location.requestForegroundPermissionsAsync()).granted;
    if (!granted) {
      if (showError) {
        setFieldErrors((prev) => ({ ...prev, mapPin: 'Allow location access, or set the pin on the map.' }));
      }
      return;
    }
    try {
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const next = { lat: position.coords.latitude, lng: position.coords.longitude };
      if (!showError && form.state) {
        const check = await checkPinInsideCity(next, form.city, form.state);
        if (!check.ok) return;
      }
      placePin(next);
    } catch {
      if (!showError) return;
      setFieldErrors((prev) => ({
        ...prev,
        mapPin: 'Could not read your current location. Set the pin on the map instead.',
      }));
    }
  };

  const suggestPinFromAddress = async (showError = true) => {
    if (!form.city) {
      if (showError) {
        setFieldErrors((prev) => ({ ...prev, mapPin: 'Select a city first, then we can suggest a pin from the address.' }));
      }
      return;
    }
    const query = [form.building, form.street, form.landmark, form.pin, form.city, form.state]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(', ');
    if (!form.building.trim() || !form.street.trim()) {
      if (showError) {
        setFieldErrors((prev) => ({ ...prev, mapPin: 'Add the building and street first, then we can suggest a pin.' }));
      }
      return;
    }
    try {
      const places = await searchMapPlaces(query, form.city, form.state);
      const first = places[0];
      if (!first) {
        if (showError) {
          setFieldErrors((prev) => ({
            ...prev,
            mapPin: 'Could not find that address. Use current location or set the pin on the map.',
          }));
        }
        return;
      }
      placePin({ lat: first.lat, lng: first.lng });
    } catch {
      if (!showError) return;
      setFieldErrors((prev) => ({
        ...prev,
        mapPin: 'Could not look up that address. Use current location or set the pin on the map.',
      }));
    }
  };

  useEffect(() => {
    autoGpsCity.current = '';
    autoAddressKey.current = '';
    setGpsSettled(false);
  }, [form.city]);

  useEffect(() => {
    if (step !== 3 || !form.city || pin) return;
    if (autoGpsCity.current === form.city) return;
    autoGpsCity.current = form.city;
    void pinCurrentLocation(false).finally(() => setGpsSettled(true));
  }, [step, form.city, pin]);

  useEffect(() => {
    if (step !== 3 || !form.city || !gpsSettled || pinChecking) return;
    if (pin && pinOk !== false) return;
    if (!form.building.trim() || !form.street.trim()) return;
    const key = `${form.city}|${form.building.trim()}|${form.street.trim()}|${form.landmark.trim()}|${form.pin.trim()}`;
    if (autoAddressKey.current === key) return;
    const timer = setTimeout(() => {
      autoAddressKey.current = key;
      void suggestPinFromAddress(false);
    }, 700);
    return () => clearTimeout(timer);
  }, [step, form.city, form.building, form.street, form.landmark, form.pin, pin, pinOk, pinChecking, gpsSettled]);

  useEffect(() => {
    if (step !== 3 || !pin || pinOk !== true) return;
    const key = `${pin.lat},${pin.lng}`;
    if (offeredAddressFor.current === key) return;
    offeredAddressFor.current = key;
    void offerFoundAddress(pin.lat, pin.lng);
  }, [step, pin, pinOk]);

  const pickState = (name: string) => {
    set('state', name);
    set('city', '');
    setPlaceMenu(null);
    setPlaceQuery('');
    clearPin();
    setError('');
  };

  const pickCity = (name: string) => {
    set('city', name);
    setPlaceMenu(null);
    setPlaceQuery('');
    clearPin();
    setError('');
  };

  const openPlaceMenu = (which: 'state' | 'city') => {
    if (which === 'city' && !form.state) return;
    setPlaceQuery('');
    setPlaceMenu(which);
  };

  useEffect(() => {
    if (!pin || !form.city || !form.state) {
      setPinChecking(false);
      setPinOk(null);
      setPinNote('');
      return;
    }
    let cancel = false;
    setPinChecking(true);
    const timer = setTimeout(() => {
      void checkPinInsideCity(pin, form.city, form.state).then((result) => {
        if (cancel) return;
        setPinChecking(false);
        setPinOk(result.ok);
        setPinNote(result.message);
      });
    }, 400);
    return () => {
      cancel = true;
      clearTimeout(timer);
    };
  }, [form.city, form.state, pin]);

  const openStep = (next: 1 | 2 | 3) => {
    if (next > reached) return;
    setError('');
    setStep(next);
  };

  const visit = (next: 1 | 2 | 3) => {
    setReached((prev) => (next > prev ? next : prev));
    setError('');
    setStep(next);
  };

  useEffect(() => {
    Keyboard.dismiss();
    const jump = () => scrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
    jump();
    const frame = requestAnimationFrame(jump);
    const later = setTimeout(jump, 80);
    const afterKeyboard = setTimeout(jump, 280);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(later);
      clearTimeout(afterKeyboard);
    };
  }, [step]);

  const goBack = () => {
    setError('');
    setFieldErrors({});
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
    else goBackOrHome(router, '/(tabs)/business');
  };

  const continueOwner = async () => {
    const nextErrors: Record<string, string> = {};
    if (!nameOk) nextErrors.fullName = 'Enter the owner’s full name.';
    if (country.iso !== 'IN') nextErrors.mobile = 'Choose India, then enter the owner’s mobile number.';
    else if (!mobileOk) nextErrors.mobile = 'Enter a 10-digit mobile starting with 6, 7, 8, or 9.';
    else if (!mobileVerified) nextErrors.mobile = 'Verify your mobile number with the WhatsApp OTP before continuing.';
    if (!whatsappOk) nextErrors.whatsapp = 'Enter a 10-digit WhatsApp number starting with 6, 7, 8, or 9.';
    else if (!whatsappVerified) {
      nextErrors.whatsapp = useMobileForWhatsApp
        ? 'Verify your mobile number first — it will be used as your WhatsApp number.'
        : 'Verify your WhatsApp number with the OTP before continuing.';
    }
    if (!emailOk) nextErrors.email = 'Enter a valid work email.';
    else if (!emailVerified) nextErrors.email = 'Verify your work email with the 6-digit code before continuing.';
    if (mobileTaken === 'taken') nextErrors.mobile = MOBILE_TAKEN;
    if (emailTaken === 'taken') nextErrors.email = EMAIL_TAKEN;
    if (!meter.ready) nextErrors.password = 'Password needs at least 8 characters.';
    if (!form.confirmPassword.trim()) nextErrors.confirmPassword = 'Confirm your password.';
    else if (form.confirmPassword.trim() !== form.password.trim()) nextErrors.confirmPassword = 'Passwords do not match.';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError('');
      return;
    }
    const settled = (state: TakenState) => state === 'free' || state === 'user';
    if (!settled(mobileTaken) || !settled(emailTaken)) {
      setBusy(true);
      const taken = await checkBusinessTaken({ email: form.email, mobile: form.mobile });
      setBusy(false);
      if (taken) {
        takenCache.set(takenKey('mobile', form.mobile), takenStateFor('mobile', taken));
        takenCache.set(takenKey('email', form.email), takenStateFor('email', taken));
      }
      if (taken?.mobileTaken) {
        setError(MOBILE_TAKEN);
        return;
      }
      if (taken?.emailTaken) {
        setError(EMAIL_TAKEN);
        return;
      }
    }
    setError('');
    setFieldErrors({});
    if (!form.publicPhone) set('publicPhone', form.mobile);
    if (!form.displayName.trim()) set('displayName', form.businessName);
    visit(2);
  };

  const continueShop = () => {
    const nextErrors: Record<string, string> = {};
    if (!normalizeBusinessEntityType(form.entityType)) nextErrors.entityType = 'Select your business type.';
    if (form.businessName.trim().length < 2) nextErrors.businessName = 'Enter the legal business name.';
    else if (form.businessName.trim().length > 50) nextErrors.businessName = 'Business name must be 50 characters or fewer.';
    const mixedName = mixedNameLanguageError(form.businessName);
    if (mixedName) nextErrors.businessName = mixedName;
    if (form.displayName.trim() && form.displayName.trim().length < 2) {
      nextErrors.displayName = 'Business display name must be at least 2 characters.';
    }
    if (form.displayName.trim().length > 50) nextErrors.displayName = 'Business display name must be 50 characters or fewer.';
    const mixedDisplay = mixedNameLanguageError(form.displayName);
    if (form.displayName.trim() && mixedDisplay) nextErrors.displayName = mixedDisplay;
    if (!parent) nextErrors.category = 'Pick a category.';
    if (subs.length > 0 && !sub) nextErrors.category = 'Pick a subcategory.';
    if (leaves.length > 0 && !leaf) nextErrors.nestedSubcategory = 'Pick a subcategory.';
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError('');
      return;
    }
    setError('');
    setFieldErrors({});
    if (!form.displayName.trim()) set('displayName', form.businessName.trim());
    visit(3);
  };

  const submit = async () => {
    const phone = form.mobile;
    const building = form.building.trim();
    const street = form.street.trim();
    const landmark = form.landmark.trim();
    const postalPin = form.pin.trim();
    const savedPin = pin && pinOk === true ? pin : null;
    if (!normalizeBusinessEntityType(form.entityType)) {
      setError('Select your business type.');
      setStep(2);
      return;
    }
    const nextErrors: Record<string, string> = {};
    if (building.length < 2) nextErrors.building = 'Enter the building number.';
    if (street.length < 3) nextErrors.street = 'Enter the street and area.';
    if (landmark.length < 2) nextErrors.landmark = 'Enter a nearby landmark.';
    if (!/^[1-9]\d{5}$/.test(postalPin)) nextErrors.pin = 'Enter a 6-digit PIN code.';
    if (!form.state || !cityChoices.includes(form.city)) nextErrors.city = 'Pick a state, then choose a city from that state.';
    if (pin && pinChecking) nextErrors.mapPin = `Still checking that this pin is inside ${form.city}.`;
    else if (!savedPin) nextErrors.mapPin = pin ? pinNote || `Move the pin inside ${form.city}.` : 'Set your business location on the map.';
    if (photos.length < 1) nextErrors.photos = 'Add at least one photo of your shop, counter, or work.';
    if (photos.length > REGISTER_PHOTO_LIMIT) nextErrors.photos = `You can add up to ${REGISTER_PHOTO_LIMIT} photos during registration.`;
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError('');
      return;
    }
    if (!savedPin) {
      setError('Set your business location on the map.');
      return;
    }
    if (country.iso !== 'IN' || !/^[6-9]\d{9}$/.test(phone)) {
      setError('Enter a valid Indian mobile number.');
      return;
    }
    if (!declared) {
      setDeclareError(true);
      setError('Confirm that these particulars are accurate before registering.');
      return;
    }
    const mixedName = mixedNameLanguageError(form.businessName);
    if (mixedName) {
      setError(mixedName);
      return;
    }
    setError('');
    setBusy(true);
    const result = await submitBusinessRegistration({
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      emailVerificationToken: emailProof,
      phoneVerificationToken: mobileVerified ? mobileProof : '',
      password: form.password.trim(),
      mobile: form.mobile,
      whatsappNumber: whatsappDigits,
      whatsappVerificationToken: useMobileForWhatsApp ? undefined : whatsappProof,
      businessName: form.businessName.trim(),
      displayName: form.displayName.trim() || form.businessName.trim(),
      entityType: form.entityType,
      category: categoryLabel,
      city: form.city.trim(),
      state: form.state,
      country: 'India',
      publicPhone: phone,
      building,
      street,
      landmark,
      postalPin,
      photos,
      addressLine1: `${building}, ${street}`,
      addressLine2: `${landmark}, ${postalPin}`,
      latitude: savedPin.lat,
      longitude: savedPin.lng,
      selectedPlan: 'free',
      billingCycle: 'monthly',
    });
    setBusy(false);
    if (!result.success) {
      if (result.taken) {
        takenCache.set(takenKey(result.taken, result.taken === 'email' ? form.email : form.mobile), 'taken');
        setStep(1);
      } else if (/business type/i.test(result.error || '')) {
        setStep(2);
      } else if (/whatsapp number/i.test(result.error || '')) {
        setStep(1);
      } else if (/whatsapp otp|mobile verification/i.test(result.error || '')) {
        setMobileProof('');
        setStep(1);
      }
      setError(result.error || 'Registration failed.');
      return;
    }
    // The server removes a user account that shares these details, so drop its session too.
    const sameEmail = signedInUser?.email?.trim().toLowerCase() === form.email.trim().toLowerCase();
    const samePhone = (signedInUser?.phone || '').replace(/\D/g, '').slice(-10) === form.mobile.replace(/\D/g, '').slice(-10);
    if (signedInUser && !signedInUser.isBusinessAccount && (sameEmail || samePhone)) {
      await signOut();
    }
    void clearMobileRegisterDraft();
    setStep(4);
  };

  const bottomPad = useTabScrollPadding(16);
  const steps = [
    {
      key: 'Verify',
      title: 'Verify your details',
      line: 'Confirm mobile, WhatsApp, and email first.',
    },
    {
      key: 'Business',
      title: 'Name the business',
      line: 'People search this name and category.',
    },
    {
      key: 'Place',
      title: 'Where is it?',
      line: 'Add the address, set the shop on the map, and upload at least one photo.',
    },
  ];
  return (
    <View style={styles.root}>
      <LinearGradient
        pointerEvents="none"
        colors={light ? ['#D4EAFF', '#EEF6FF', '#FFFFFF'] : ['#2A455C', '#243038', '#1F1C1A']}
        locations={[0, 0.42, 1]}
        style={styles.wash}
      />
      <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          key={`register-step-${step}`}
          ref={scrollRef}
          contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 16 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topBar}>
            <Pressable onPress={goBack} hitSlop={10} style={styles.back}>
              <Ionicons name="chevron-back" size={22} color={biz.ink} />
            </Pressable>
            <View style={[styles.brand, light ? styles.brandLight : styles.brandDark]}>
              <Image
                source={require('../../assets/fb-mark-240.png')}
                style={styles.mark}
                contentFit="contain"
              />
              <Text style={[styles.pipe, { color: light ? '#B7B2AC' : '#8A837C' }]}>|</Text>
              <Text style={[styles.brandText, { color: ink }]}>Business</Text>
            </View>
          </View>

          {step < 4 ? (
            <>
              <View style={styles.stepper}>
                <View style={styles.stepTrack} />
                {reached > 1 ? (
                  <View style={[styles.stepTrackOn, reached === 2 ? styles.stepTrackMid : styles.stepTrackFull]} />
                ) : null}
                {steps.map((item, index) => {
                  const n = (index + 1) as 1 | 2 | 3;
                  const current = step === n;
                  const done = n <= reached && !current;
                  return (
                    <Pressable
                      key={item.key}
                      style={styles.stepItem}
                      disabled={n > reached}
                      onPress={() => openStep(n)}
                    >
                      <View style={[styles.stepDot, (current || done) && styles.stepDotOn]}>
                        {done ? (
                          <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                        ) : (
                          <Text style={[styles.stepNum, (current || done) && styles.stepNumOn]}>{n}</Text>
                        )}
                      </View>
                      <Text style={[styles.stepName, (current || done) && styles.stepNameOn]}>{item.key}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.title}>{steps[step - 1].title}</Text>
              <Text style={styles.lead}>{steps[step - 1].line}</Text>
            </>
          ) : null}

          {error ? (
            <View style={styles.alert}>
              <AuthAlert message={error} />
            </View>
          ) : null}

          {step === 1 ? (
            <>
              <AuthField fontFamily={UI}
                label="Your name"
                value={form.fullName}
                onChangeText={(v) => set('fullName', v)}
                placeholder="Owner name"
                autoComplete="name"
                error={fieldErrors.fullName}
              />
              <Text style={styles.searchHint}>{KYC_AUTHENTIC_NAME_HINT}</Text>
              <Status ok={nameOk} show={form.fullName.length > 0} label="Name looks good" />
              <AuthField fontFamily={UI}
                label="Mobile"
                value={form.mobile}
                onChangeText={(v) => set('mobile', mobileInputDigits(v, form.mobile, country.dial))}
                placeholder="Mobile number"
                error={fieldErrors.mobile}
                keyboardType="phone-pad"
                autoComplete="tel"
                textContentType="telephoneNumber"
                maxLength={PHONE_INPUT_MAX_LENGTH}
                onBlur={checkMobileTaken}
                leftSlot={<CountryCodeButton country={country} />}
                rightSlot={
                  mobileVerified ? (
                    <Ionicons name="checkmark-circle" size={22} color={biz.success} />
                  ) : (
                    <Pressable
                      onPress={() => void sendMobileCode()}
                      disabled={mobileOtpSending || mobileCodeWaiting || !mobileOk || country.iso !== 'IN'}
                      style={[
                        styles.otpInline,
                        styles.otpInlineWhatsApp,
                        (mobileOtpSending || mobileCodeWaiting || !mobileOk || country.iso !== 'IN') &&
                          styles.disabled,
                      ]}
                    >
                      <Text style={styles.otpInlineText}>
                        {mobileOtpSending
                          ? '…'
                          : otpSendLabel(mobileCodeOpen, mobileCodeWaiting, mobileOtp.secondsLeft)}
                      </Text>
                    </Pressable>
                  )
                }
              />
              <Status
                ok={mobileOk && mobileTaken !== 'taken'}
                show={form.mobile.length > 0}
                pending={mobileOk && mobileTaken === 'checking'}
                label={
                  !mobileOk
                    ? 'Enter the mobile number'
                    : mobileTaken === 'taken'
                      ? 'This number is already registered.'
                      : mobileTaken === 'user'
                        ? 'This number is on a FinderB user account. Using it will convert that account into your business.'
                        : mobileTaken === 'checking'
                          ? 'Checking this number…'
                          : mobileTaken === 'free'
                            ? 'Mobile number is available'
                            : mobileTaken === 'unknown'
                              ? "We'll confirm this number when you continue"
                              : 'Mobile looks good'
                }
                action={mobileTaken === 'taken' ? { label: 'Log in', onPress: toBusinessLogin } : undefined}
              />
              {mobileVerified ? (
                <Text style={styles.otpHint}>Mobile verified on WhatsApp.</Text>
              ) : mobileCodeWaiting && !mobileCodeOpen ? (
                <Text style={styles.passwordMismatch}>{otpWaitMessage(mobileOtp.secondsLeft)}</Text>
              ) : mobileCodeOpen ? (
                <View style={styles.otpBox}>
                  <Text style={styles.otpSentText}>
                    OTP has been sent to the WhatsApp account linked to{' '}
                    <Text style={styles.otpSentPhone}>
                      +91 {form.mobile.slice(0, 5)} {form.mobile.slice(5)}
                    </Text>
                  </Text>
                  <OtpCodeBoxes
                    value={mobileCode}
                    onChange={(value) => {
                      setMobileCode(value);
                      setError('');
                    }}
                    onComplete={(value) => void verifyMobileCode(value)}
                    disabled={mobileOtpVerifying}
                    autoFocus
                  />
                  <Pressable
                    style={({ pressed }) => [
                      styles.otpWhatsAppBtn,
                      pressed && styles.pressed,
                      (mobileOtpVerifying || mobileCode.length !== 6) && styles.disabled,
                    ]}
                    disabled={mobileOtpVerifying || mobileCode.length !== 6}
                    onPress={() => void verifyMobileCode()}
                  >
                    {mobileOtpVerifying ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.otpWhatsAppBtnText}>Verify mobile</Text>
                    )}
                  </Pressable>
                </View>
              ) : mobileOk && country.iso === 'IN' ? (
                <Text style={styles.otpLead}>We send a 6-digit code to WhatsApp as soon as the number looks valid.</Text>
              ) : null}
              <AuthField fontFamily={UI}
                label="Work email"
                value={form.email}
                onChangeText={(v) => {
                  const nextKey = v.trim().toLowerCase();
                  if (nextKey !== workEmail) {
                    setEmailCode('');
                    setEmailProof('');
                    setEmailProofFor('');
                  }
                  set('email', v);
                  setEmailOtpHint('');
                }}
                rightSlot={
                  emailVerified ? undefined : (
                    <Pressable
                      onPress={() => void sendWorkEmailCode()}
                      disabled={emailOtpSending || emailCodeWaiting || !emailOk}
                      style={[
                        styles.otpInline,
                        (emailOtpSending || emailCodeWaiting || !emailOk) && styles.disabled,
                      ]}
                    >
                      <Text style={styles.otpInlineText}>
                        {emailOtpSending
                          ? '…'
                          : otpSendLabel(emailCodeOpen, emailCodeWaiting, emailOtp.secondsLeft)}
                      </Text>
                    </Pressable>
                  )
                }
                onEndEditing={(event) => set('email', event.nativeEvent.text.trim().toLowerCase())}
                onBlur={checkEmailTaken}
                placeholder="you@business.com"
                error={fieldErrors.email}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
              />
              <Status
                ok={emailOk && emailTaken !== 'taken'}
                show={form.email.length > 0}
                pending={emailOk && emailTaken === 'checking'}
                label={
                  !emailOk
                    ? 'Use a full email address'
                    : emailTaken === 'taken'
                      ? 'This email is already registered.'
                      : emailTaken === 'user'
                        ? 'This email is on a FinderB user account. Using it will convert that account into your business.'
                        : emailTaken === 'checking'
                          ? 'Checking this email…'
                          : emailTaken === 'free'
                            ? 'Email is available'
                            : emailTaken === 'unknown'
                              ? "We'll confirm this email when you continue"
                              : 'Email looks good'
                }
                action={emailTaken === 'taken' ? { label: 'Log in', onPress: toBusinessLogin } : undefined}
              />
              {emailVerified ? (
                <Text style={styles.otpHint}>Work email verified. You can continue.</Text>
              ) : emailCodeWaiting && !emailCodeOpen ? (
                <Text style={styles.passwordMismatch}>{otpWaitMessage(emailOtp.secondsLeft)}</Text>
              ) : emailCodeOpen ? (
                <View style={styles.otpBox}>
                  <Text style={styles.otpSentText}>
                    Enter the 6-digit code sent to <Text style={styles.otpSentPhone}>{workEmail}</Text>
                  </Text>
                  <OtpCodeBoxes
                    value={emailCode}
                    onChange={(value) => {
                      setEmailCode(value);
                      setError('');
                    }}
                    onComplete={(value) => void verifyEmailCode(value)}
                    disabled={emailOtpVerifying}
                    autoFocus
                  />
                  <Pressable
                    style={({ pressed }) => [
                      styles.otpBtnPrimary,
                      pressed && styles.pressed,
                      (emailOtpVerifying || emailCode.length !== 6) && styles.disabled,
                    ]}
                    disabled={emailOtpVerifying || emailCode.length !== 6}
                    onPress={() => void verifyEmailCode()}
                  >
                    {emailOtpVerifying ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.otpBtnPrimaryText}>Verify email</Text>
                    )}
                  </Pressable>
                  {emailOtpHint ? <Text style={styles.otpHint}>{emailOtpHint}</Text> : null}
                </View>
              ) : emailOtpHint ? (
                <Text style={styles.otpHint}>{emailOtpHint}</Text>
              ) : null}
              <AuthField fontFamily={UI}
                label="Create password"
                value={form.password}
                onChangeText={(v) => set('password', v)}
                onEndEditing={(event) => set('password', event.nativeEvent.text.trim())}
                placeholder="Create a password"
                error={fieldErrors.password}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="password-new"
                rightSlot={
                  <PasswordToggle
                    visible={showPassword}
                    onToggle={() => setShowPassword((v) => !v)}
                  />
                }
                footer={
                  <>
                {form.password.length === 0 ? (
                  <Text style={styles.searchHint}>Use at least 8 characters. A capital letter, number, or symbol makes it stronger.</Text>
                ) : null}
                <View style={styles.strengthHead}>
                  <Text style={styles.strengthTitle}>Strength</Text>
                  <View style={styles.meterRow}>
                    {[0, 1, 2, 3].map((index) => (
                      <View
                        key={index}
                        style={[
                          styles.meterBar,
                          { backgroundColor: index < meter.level ? meterColors[meter.level] : biz.line },
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.meterLabel, { color: meter.level ? meterColors[meter.level] : biz.slateSoft }]}>
                    {meter.label}
                  </Text>
                </View>
                <View style={styles.rules}>
                  {meter.rules.map((rule) => (
                    <View key={rule.label} style={[styles.rule, rule.ok && (meter.level === 4 ? styles.ruleStrong : styles.ruleOn)]}>
                      <Ionicons
                        name={rule.ok ? 'checkmark' : 'ellipse-outline'}
                        size={11}
                        color={rule.ok ? (meter.level === 4 ? biz.success : biz.blue) : biz.slateSoft}
                      />
                      <Text style={[styles.ruleText, rule.ok && (meter.level === 4 ? styles.ruleTextStrong : styles.ruleTextOn)]}>{rule.label}</Text>
                    </View>
                  ))}
                </View>
                {meter.ready && meter.level === 4 ? (
                  <Text style={styles.tipDone}>Nothing else. This password is strong.</Text>
                ) : null}
                  </>
                }
              />
              <AuthField fontFamily={UI}
                label="Confirm password"
                value={form.confirmPassword}
                onChangeText={(v) => set('confirmPassword', v)}
                onEndEditing={(event) => set('confirmPassword', event.nativeEvent.text.trim())}
                placeholder="Re-enter your password"
                error={fieldErrors.confirmPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="password-new"
                rightSlot={
                  form.confirmPassword && form.confirmPassword.trim() === form.password.trim() ? (
                    <Ionicons name="checkmark-circle" size={20} color={biz.success} />
                  ) : undefined
                }
                footer={
                  form.confirmPassword ? (
                    <Text style={form.confirmPassword.trim() === form.password.trim() ? styles.otpHint : styles.passwordMismatch}>
                      {form.confirmPassword.trim() === form.password.trim() ? 'Passwords match' : 'Passwords do not match.'}
                    </Text>
                  ) : undefined
                }
              />
              {Platform.OS === 'ios' ? (
                <Pressable
                  style={styles.toggle}
                  onPress={() => setSameWhatsApp(!useMobileForWhatsApp)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: useMobileForWhatsApp }}
                >
                  <Ionicons
                    name={useMobileForWhatsApp ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={useMobileForWhatsApp ? biz.blue : biz.faint}
                  />
                  <Text style={styles.toggleText}>Use my mobile number for WhatsApp</Text>
                </Pressable>
              ) : (
                <Pressable
                  style={styles.toggle}
                  onPress={() => setSameWhatsApp(!useMobileForWhatsApp)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !useMobileForWhatsApp }}
                >
                  <Ionicons
                    name={!useMobileForWhatsApp ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={!useMobileForWhatsApp ? biz.blue : biz.faint}
                  />
                  <Text style={styles.toggleText}>I have a different WhatsApp number</Text>
                </Pressable>
              )}
              <AuthField
                fontFamily={UI}
                label={whatsappVerified ? 'Verified WhatsApp' : 'WhatsApp number'}
                value={useMobileForWhatsApp ? form.mobile : whatsapp}
                onChangeText={(v) => {
                  setWhatsapp(mobileInputDigits(v, whatsapp, '91'));
                  setWhatsappProof('');
                  setWhatsappProofFor('');
                  setError('');
                  setWhatsappError('');
                }}
                placeholder="WhatsApp number"
                keyboardType="phone-pad"
                editable={!useMobileForWhatsApp && !whatsappVerified}
                dimmed={useMobileForWhatsApp || whatsappVerified}
                maxLength={PHONE_INPUT_MAX_LENGTH}
                error={fieldErrors.whatsapp}
                leftSlot={
                  <View style={dialStyles.btn}>
                    <Text style={dialStyles.flag}>{flagEmoji('IN')}</Text>
                    <Text style={[dialStyles.code, { color: biz.ink }]}>+91</Text>
                  </View>
                }
                rightSlot={
                  whatsappVerified ? (
                    <Ionicons name="checkmark-circle" size={22} color={biz.success} />
                  ) : useMobileForWhatsApp ? null : (
                    <Pressable
                      onPress={() => void sendWhatsappCode()}
                      disabled={whatsappOtpSending || whatsappCodeWaiting || !whatsappOk}
                      style={[
                        styles.otpInline,
                        styles.otpInlineWhatsApp,
                        (whatsappOtpSending || whatsappCodeWaiting || !whatsappOk) && styles.disabled,
                      ]}
                    >
                      <Text style={styles.otpInlineText}>
                        {whatsappOtpSending
                          ? '…'
                          : otpSendLabel(whatsappCodeOpen, whatsappCodeWaiting, whatsappOtp.secondsLeft)}
                      </Text>
                    </Pressable>
                  )
                }
              />
              {whatsappError ? (
                <View style={styles.alert}>
                  <AuthAlert message={whatsappError} />
                </View>
              ) : null}
              {whatsappCodeWaiting && !whatsappCodeOpen && !whatsappVerified && !useMobileForWhatsApp ? (
                <Text style={styles.passwordMismatch}>{otpWaitMessage(whatsappOtp.secondsLeft)}</Text>
              ) : null}
              {whatsappVerified ? (
                <Text style={styles.otpHint}>
                  {useMobileForWhatsApp
                    ? 'This verified mobile will be used as your WhatsApp number.'
                    : 'WhatsApp number verified.'}
                </Text>
              ) : useMobileForWhatsApp ? (
                <Text style={styles.otpLead}>
                  {mobileVerified
                    ? 'This verified mobile will be used as your WhatsApp number.'
                    : 'Verify your mobile first. We will use it as your WhatsApp number.'}
                </Text>
              ) : whatsappCodeOpen ? (
                <View style={styles.otpBox}>
                  <Text style={styles.otpSentText}>
                    OTP has been sent to the WhatsApp account linked to{' '}
                    <Text style={styles.otpSentPhone}>
                      +91 {whatsappDigits.slice(0, 5)} {whatsappDigits.slice(5)}
                    </Text>
                  </Text>
                  <OtpCodeBoxes
                    value={whatsappCode}
                    onChange={(value) => {
                      setWhatsappCode(value);
                      setError('');
                    }}
                    onComplete={(value) => void verifyWhatsappCode(value)}
                    disabled={whatsappOtpVerifying}
                    autoFocus
                  />
                  <Pressable
                    style={({ pressed }) => [
                      styles.otpWhatsAppBtn,
                      pressed && styles.pressed,
                      (whatsappOtpVerifying || whatsappCode.length !== 6) && styles.disabled,
                    ]}
                    disabled={whatsappOtpVerifying || whatsappCode.length !== 6}
                    onPress={() => void verifyWhatsappCode()}
                  >
                    {whatsappOtpVerifying ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.otpWhatsAppBtnText}>Verify WhatsApp</Text>
                    )}
                  </Pressable>
                </View>
              ) : (
                <Text style={styles.otpLead}>
                  Customers will message this number. We send a code as soon as the number looks valid.
                </Text>
              )}
              <Pressable
                style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed, busy && styles.disabled]}
                onPress={() => void continueOwner()}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <View style={styles.btnRow}>
                    <Text style={styles.primaryText}>Continue</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                  </View>
                )}
              </Pressable>
              <Text style={styles.nextHint}>Next: the name on your signboard.</Text>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <AuthField fontFamily={UI}
                label="Legal business name"
                value={form.businessName}
                onChangeText={(v) => set('businessName', v)}
                placeholder="As on registration / GST"
                maxLength={50}
              />
              <Text style={styles.searchHint}>{KYC_AUTHENTIC_NAME_HINT}</Text>
              <Text style={[styles.searchHint, { marginTop: 4 }]}>{NAME_SINGLE_LANGUAGE_HINT}</Text>
              {fieldErrors.businessName ? <Text style={styles.passwordMismatch}>{fieldErrors.businessName}</Text> : null}
              <View style={styles.publicNameBox}>
                <Text style={styles.entityHeading}>Public name</Text>
                <Text style={styles.searchHint}>
                  Customers will see {form.displayName.trim() || form.businessName.trim() || 'your legal name'}.
                </Text>
                <Pressable
                  onPress={() => {
                    setCustomDisplayName((open) => {
                      if (open) set('displayName', form.businessName.slice(0, 50));
                      return !open;
                    });
                  }}
                >
                  <Text style={styles.quiet}>{customDisplayName ? 'Use the legal name instead' : 'Use a different public name'}</Text>
                </Pressable>
                {customDisplayName ? (
                  <AuthField
                    fontFamily={UI}
                    label="Business display name"
                    value={form.displayName}
                    onChangeText={(v) => set('displayName', v)}
                    placeholder="Name shown on your public profile"
                    maxLength={50}
                    error={fieldErrors.displayName}
                  />
                ) : null}
              </View>
              <PlaceSelect
                label="Business type"
                value={normalizeBusinessEntityType(form.entityType) ? businessEntityTypeLabel(form.entityType) : ''}
                placeholder="Select business type"
                onPress={() => setEntityMenu(true)}
              />
              {fieldErrors.entityType ? <Text style={styles.passwordMismatch}>{fieldErrors.entityType}</Text> : null}
              <AuthField
                fontFamily={UI}
                label={parent?.level === 0 ? 'Parent category' : 'Category'}
                value={categoryQuery}
                onChangeText={(text) => {
                  setCategoryQuery(text);
                  if (parent) {
                    setParent(null);
                    setSub(null);
                    setLeaf(null);
                  }
                }}
                placeholder="Search, like gym or salon"
                error={fieldErrors.category}
              />
              <View style={styles.chipWrap}>
                {!catalogState ? <ActivityIndicator color={biz.blue} /> : null}
                {categoryMatches.map((item) => {
                  const on = item.id === parent?.id || item.id === sub?.id || item.id === leaf?.id;
                  const above = item.parentId ? categoryById.get(item.parentId)?.name : undefined;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => chooseCategory(item)}
                      style={[styles.chip, on && styles.chipOn]}
                    >
                      <Text style={[styles.chipText, on && styles.chipTextOn]}>
                        {item.name}
                        {above ? (
                          <Text style={[styles.chipContext, on && styles.chipTextOn]}>{`  ·  ${above}`}</Text>
                        ) : null}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {catalogFailed ? (
                <Pressable onPress={retryCatalog} hitSlop={8}>
                  <Text style={styles.quiet}>Could not load categories. Tap to try again.</Text>
                </Pressable>
              ) : categoryQuery.trim() && categoryMatches.length === 0 ? (
                <Text style={styles.quiet}>Nothing named that. Try a shorter word.</Text>
              ) : !categoryQuery.trim() && parents.length > categoryMatches.length ? (
                <Text style={styles.searchHint}>Type to search all {catalog.length} categories and subcategories.</Text>
              ) : null}
              {subs.length > 0 ? (
                <>
                  <Text style={styles.fieldLabel}>{parent?.level === 0 ? 'Category' : 'Subcategory'}</Text>
                  <View style={styles.chipWrap}>
                    {subs.map((item) => {
                      const on = sub?.id === item.id;
                      return (
                        <Pressable
                          key={item.id}
                          onPress={() => chooseSub(item)}
                          style={[styles.chip, on && styles.chipTeal]}
                        >
                          <Text style={[styles.chipText, on && styles.chipTextOn]}>{item.name}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}
              {leaves.length > 0 ? (
                <>
                  <Text style={styles.fieldLabel}>Subcategory</Text>
                  <View style={styles.chipWrap}>
                    {leaves.map((item) => {
                      const on = leaf?.id === item.id;
                      return (
                        <Pressable
                          key={item.id}
                          onPress={() => setLeaf(item)}
                          style={[styles.chip, on && styles.chipTeal]}
                        >
                          <Text style={[styles.chipText, on && styles.chipTextOn]}>{item.name}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}
              {fieldErrors.nestedSubcategory ? (
                <Text style={styles.passwordMismatch}>{fieldErrors.nestedSubcategory}</Text>
              ) : null}
              <Pressable
                style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                onPress={continueShop}
              >
                <Text style={styles.primaryText}>Continue</Text>
              </Pressable>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <PlaceSelect
                label="State"
                value={form.state}
                placeholder="Select state"
                onPress={() => openPlaceMenu('state')}
              />
              <PlaceSelect
                label="City"
                value={form.city}
                placeholder={form.state ? 'Select city' : 'Select a state first'}
                disabled={!form.state}
                onPress={() => openPlaceMenu('city')}
              />
              <AuthField fontFamily={UI}
                label="Building"
                value={form.building}
                onChangeText={(v) => set('building', v)}
                placeholder="Building 12, 2nd floor"
                error={fieldErrors.building}
              />
              <AuthField fontFamily={UI}
                label="Street and area"
                value={form.street}
                onChangeText={(v) => set('street', v)}
                placeholder="MG Road, Indiranagar"
                error={fieldErrors.street}
              />
              <AuthField fontFamily={UI}
                label="Landmark"
                value={form.landmark}
                onChangeText={(v) => set('landmark', v)}
                placeholder="Near Metro station"
                error={fieldErrors.landmark}
              />
              <AuthField fontFamily={UI}
                label="PIN code"
                value={form.pin}
                onChangeText={(v) => set('pin', v.replace(/\D/g, '').slice(0, 6))}
                placeholder="560038"
                keyboardType="number-pad"
                maxLength={6}
                error={fieldErrors.pin}
              />
              {fieldErrors.city ? <Text style={styles.passwordMismatch}>{fieldErrors.city}</Text> : null}
              <Pressable
                style={[styles.primaryBtn, !form.city && styles.disabled]}
                onPress={() => void pinCurrentLocation()}
                disabled={!form.city}
              >
                <Text style={styles.primaryText}>Use current location</Text>
              </Pressable>
              <Pressable
                style={[styles.secondaryMapBtn, !form.city && styles.disabled]}
                onPress={() => void suggestPinFromAddress()}
                disabled={!form.city}
              >
                <Text style={styles.secondaryMapBtnText}>Suggest pin from address</Text>
              </Pressable>
              <Pressable
                style={[styles.mapLaunch, !form.city && styles.mapLaunchOff]}
                onPress={openMap}
                disabled={!form.city}
              >
                <Ionicons name="map-outline" size={22} color={form.city ? biz.blue : biz.faint} />
                <View style={styles.mapLaunchCopy}>
                  <Text style={styles.mapLaunchTitle}>Set location on map</Text>
                  <Text style={styles.mapLaunchSub}>
                    {!form.city
                      ? 'Select a city first, then set the shop location on the map.'
                      : pin && pinOk === true
                        ? `Pin set in ${form.city}. Tap to change.`
                        : pin
                          ? pinNote || 'Pin needs to sit inside the city.'
                          : 'Required. Search Google Maps, paste a Maps link, or drop a pin.'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={biz.faint} />
              </Pressable>
              {fieldErrors.mapPin ? <Text style={styles.passwordMismatch}>{fieldErrors.mapPin}</Text> : null}
              <RegisterPhotos
                photos={photos}
                onChange={setPhotos}
                onError={(message) => setFieldErrors((prev) => ({ ...prev, photos: message }))}
                error={fieldErrors.photos}
              />
              <View style={styles.publicNameBox}>
                <Text style={styles.entityHeading}>Display phone</Text>
                <Text style={styles.mapLaunchTitle}>+91 {form.mobile}</Text>
                <Text style={styles.searchHint}>Customers will see the mobile number you verified.</Text>
              </View>
              <Pressable
                style={styles.declare}
                onPress={() => {
                  setDeclared((on) => !on);
                  setDeclareError(false);
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: declared }}
              >
                <Ionicons
                  name={declared ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={declared ? biz.blue : declareError ? biz.danger : biz.faint}
                />
                <Text style={styles.declareText}>
                  I confirm that the business particulars submitted here are true, complete, and not misleading. I accept responsibility for their accuracy, and I agree that FinderB may suspend or remove this listing if any particular is found to be false, incomplete, or misleading.
                </Text>
              </Pressable>
              {declareError && !declared ? (
                <Text style={styles.declareHint}>Tick this confirmation before registering.</Text>
              ) : null}
              <Pressable
                style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed, busy && styles.disabled]}
                onPress={() => void submit()}
                disabled={busy}
              >
                {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Register business</Text>}
              </Pressable>
            </>
          ) : null}

          {step === 4 ? (
            <View style={styles.done}>
              <View style={styles.doneIcon}>
                <Ionicons name="checkmark" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.doneTitle}>Registration complete</Text>
              <Text style={styles.doneBody}>
                {form.businessName} is registered. Open the in-app dashboard to manage the listing and leads.
              </Text>
              <View style={styles.doneNote}>
                <Ionicons name="time-outline" size={18} color={biz.blueDeep} />
                <Text style={styles.doneNoteText}>
                  Your storefront will not be visible until the FinderB team verifies your business. Please wait up to
                  24 hours.
                </Text>
              </View>
              <Pressable
                style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
                onPress={() => router.replace('/business-console' as Href)}
              >
                <Text style={styles.primaryText}>Open dashboard</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        visible={Boolean(foundAddress)}
        transparent
        animationType="fade"
        onRequestClose={() => setFoundAddress(null)}
      >
        <Pressable style={styles.countryBackdrop} onPress={() => setFoundAddress(null)} />
        <View style={styles.entitySheet}>
          <Text style={styles.countryTitle}>We found these address details</Text>
          <Text style={styles.searchHint}>
            Do you want to use the same details, or enter the address manually? You can still edit anything after this.
          </Text>
          {foundAddress?.building ? <Text style={styles.foundAddressLine}>Building: {foundAddress.building}</Text> : null}
          {foundAddress?.street ? <Text style={styles.foundAddressLine}>Street and area: {foundAddress.street}</Text> : null}
          {foundAddress?.landmark ? <Text style={styles.foundAddressLine}>Landmark: {foundAddress.landmark}</Text> : null}
          {foundAddress?.postalPin ? <Text style={styles.foundAddressLine}>PIN code: {foundAddress.postalPin}</Text> : null}
          <Pressable
            style={styles.primaryBtn}
            onPress={() => {
              if (!foundAddress) return;
              if (foundAddress.building) set('building', foundAddress.building);
              if (foundAddress.street) set('street', foundAddress.street);
              if (foundAddress.landmark) set('landmark', foundAddress.landmark);
              if (foundAddress.postalPin) set('pin', foundAddress.postalPin);
              setFoundAddress(null);
            }}
          >
            <Text style={styles.primaryText}>Use these details</Text>
          </Pressable>
          <Pressable style={styles.secondaryMapBtn} onPress={() => setFoundAddress(null)}>
            <Text style={styles.secondaryMapBtnText}>Enter manually</Text>
          </Pressable>
        </View>
      </Modal>
      <Modal
        visible={entityMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setEntityMenu(false)}
      >
        <Pressable style={styles.countryBackdrop} onPress={() => setEntityMenu(false)} />
        <View style={styles.entitySheet}>
          <Text style={styles.countryTitle}>Business type</Text>
          <ScrollView keyboardShouldPersistTaps="handled">
            {BUSINESS_ENTITY_TYPES.map((type) => {
              const selected = form.entityType === type.id;
              return (
                <Pressable
                  key={type.id}
                  style={styles.placeRow}
                  onPress={() => {
                    set('entityType', type.id);
                    setEntityMenu(false);
                  }}
                >
                  <Text style={styles.placeRowText}>{type.label}</Text>
                  {selected ? <Ionicons name="checkmark" size={18} color={biz.blue} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
      <Modal
        visible={placeMenu !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPlaceMenu(null)}
      >
        <Pressable style={styles.countryBackdrop} onPress={() => setPlaceMenu(null)} />
        <View style={styles.placeSheet}>
          <Text style={styles.countryTitle}>{placeMenu === 'city' ? 'City' : 'State'}</Text>
          <TextInput
            value={placeQuery}
            onChangeText={setPlaceQuery}
            placeholder={placeMenu === 'city' ? 'Search city' : 'Search state'}
            placeholderTextColor={biz.faint}
            style={styles.countrySearch}
          />
          <ScrollView keyboardShouldPersistTaps="handled" style={styles.placeList}>
            {placeOptions.map((name) => {
              const selected = placeMenu === 'city' ? form.city === name : form.state === name;
              return (
                <Pressable
                  key={name}
                  style={styles.placeRow}
                  onPress={() => (placeMenu === 'city' ? pickCity(name) : pickState(name))}
                >
                  <Text style={styles.placeRowText}>{name}</Text>
                  {selected ? <Ionicons name="checkmark" size={18} color={biz.blue} /> : null}
                </Pressable>
              );
            })}
            {placeOptions.length === 0 ? (
              <Text style={styles.quiet}>Nothing matches that.</Text>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
      <Modal
        visible={mapOpen}
        animationType="slide"
        onShow={() => setMapLive(true)}
        onRequestClose={closeMap}
      >
        <SafeAreaView style={styles.mapScreen} edges={['top', 'bottom']}>
          <View style={styles.mapBar}>
            <Pressable onPress={closeMap} hitSlop={10} accessibilityLabel="Close map">
              <Ionicons name="close" size={24} color={biz.ink} />
            </Pressable>
            <View style={styles.mapBarCopy}>
              <Text style={styles.mapBarTitle}>Location on map</Text>
              <Text style={styles.mapBarSub}>Required. A pin has to sit inside {form.city}.</Text>
            </View>
            <Pressable onPress={closeMap} hitSlop={10}>
              <Text style={styles.mapDone}>Done</Text>
            </Pressable>
          </View>
          {form.city && mapLive ? (
            <ShopMapPicker
              fill
              city={form.city}
              state={form.state}
              pin={pin}
              note={pinNote}
              noteOk={pinOk}
              checking={pinChecking}
              onPin={placePin}
            />
          ) : (
            <View style={styles.mapPending}>
              <ActivityIndicator color={biz.blue} />
            </View>
          )}
        </SafeAreaView>
      </Modal>
      </SafeAreaView>
    </View>
  );
}

function PlaceSelect({
  label,
  value,
  placeholder,
  disabled,
  onPress,
}: {
  label: string;
  value: string;
  placeholder: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const biz = useBizColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.placeSelect, disabled && styles.placeSelectOff]}
      accessibilityRole="button"
    >
      <View style={styles.placeSelectCopy}>
        <Text style={styles.placeSelectLabel}>{label}</Text>
        <Text
          style={value ? styles.placeSelectValue : styles.placeSelectPlaceholder}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
      </View>
      <Ionicons name="chevron-down" size={18} color={disabled ? biz.faint : biz.body} />
    </Pressable>
  );
}

function CountryCodeButton({ country }: { country: Country }) {
  const biz = useBizColors();
  return (
    <View style={dialStyles.btn}>
      <Text style={dialStyles.flag}>{flagEmoji(country.iso)}</Text>
      <Text style={[dialStyles.code, { color: biz.ink }]}>+{country.dial}</Text>
    </View>
  );
}

const dialStyles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  flag: { fontSize: 18 },
  code: { fontFamily: fonts.medium, fontSize: 14 },
});

/**
 * `idle`: not checked yet. `user`: a FinderB user account uses the value; the owner may reuse it.
 * `unknown`: the lookup could not run.
 */
type TakenState = 'idle' | 'checking' | 'free' | 'taken' | 'user' | 'unknown';

const takenCache = new Map<string, Exclude<TakenState, 'idle' | 'checking' | 'unknown'>>();

function takenKey(kind: 'email' | 'mobile', value: string) {
  return `${kind}:${value.trim().toLowerCase()}`;
}

function takenStateFor(kind: 'email' | 'mobile', result: BusinessTaken) {
  const taken = kind === 'mobile' ? result.mobileTaken : result.emailTaken;
  const onUserAccount = kind === 'mobile' ? result.mobileOnUserAccount : result.emailOnUserAccount;
  return taken ? 'taken' : onUserAccount ? 'user' : 'free';
}

/**
 * "Already registered?" lookup for one field. Runs only when `check` is called (the field
 * loses focus), so typing never triggers a request; editing the value clears the result.
 */
function useTakenCheck(
  kind: 'email' | 'mobile',
  value: string,
  valid: boolean,
): [TakenState, () => void] {
  const key = takenKey(kind, value);
  const [result, setResult] = useState<{ key: string; state: TakenState }>({ key: '', state: 'idle' });

  const check = useCallback(() => {
    if (!valid || takenCache.has(key)) return;
    setResult({ key, state: 'checking' });
    void checkBusinessTaken(kind === 'email' ? { email: value } : { mobile: value }).then((res) => {
      if (res) takenCache.set(key, takenStateFor(kind, res));
      setResult({ key, state: res ? takenStateFor(kind, res) : 'unknown' });
    });
  }, [key, kind, valid, value]);

  if (!valid) return ['idle', check];
  const state = takenCache.get(key) ?? (result.key === key ? result.state : 'idle');
  return [state, check];
}

function Status({
  ok,
  show,
  label,
  pending,
  action,
}: {
  ok: boolean;
  show: boolean;
  label: string;
  pending?: boolean;
  action?: { label: string; onPress: () => void };
}) {
  const styles = useStyles();
  const biz = useBizColors();
  if (!show) return null;
  return (
    <View style={styles.status}>
      {pending ? (
        <ActivityIndicator size="small" color={biz.slate} style={styles.statusSpinner} />
      ) : (
        <Ionicons
          name={ok ? 'checkmark-circle' : 'alert-circle'}
          size={14}
          color={ok ? biz.blue : biz.danger}
        />
      )}
      <Text style={[styles.statusText, ok && styles.statusOk, pending && styles.statusPending]}>
        {label}
        {action ? (
          <Text style={styles.statusAction} onPress={action.onPress}>
            {`  ${action.label}`}
          </Text>
        ) : null}
      </Text>
    </View>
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
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 4 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    marginBottom: 18,
  },
  back: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    fontFamily: UI,
    fontSize: 20,
    lineHeight: 24,
  },
  brandText: {
    fontFamily: UI,
    fontSize: 24,
    lineHeight: 27,
  },
  stepper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 22,
    paddingHorizontal: 6,
  },
  stepTrack: {
    position: 'absolute',
    left: 28,
    right: 28,
    top: 13,
    height: 2,
    backgroundColor: b.line,
  },
  stepTrackOn: {
    position: 'absolute',
    left: 28,
    top: 13,
    height: 2,
    backgroundColor: b.blueFill,
  },
  stepTrackMid: { width: '34%' },
  stepTrackFull: { right: 28 },
  stepItem: { alignItems: 'center', width: 72 },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: b.card,
    borderWidth: 1.5,
    borderColor: b.lineStrong,
  },
  stepDotOn: {
    backgroundColor: b.blueFill,
    borderColor: b.blue,
  },
  stepNum: {
    fontFamily: UI,
    fontSize: 13,
    color: b.slate,
  },
  stepNumOn: { color: b.onFill },
  stepName: {
    marginTop: 6,
    fontFamily: UI,
    fontSize: 12,
    color: b.slateSoft,
  },
  stepNameOn: { color: b.blue },
  title: {
    fontFamily: UI,
    fontSize: 30,
    letterSpacing: -0.5,
    color: colors.heading,
  },
  lead: {
    marginTop: 8,
    marginBottom: 18,
    fontFamily: UI,
    fontSize: 15,
    lineHeight: 22,
    color: b.body,
  },
  strengthHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  strengthTitle: {
    fontFamily: UI,
    fontSize: 12,
    color: colors.heading,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nextHint: {
    marginTop: 10,
    textAlign: 'center',
    fontFamily: UI,
    fontSize: 13,
    color: b.slate,
  },
  alert: { marginBottom: 8 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: -4,
    marginBottom: 10,
  },
  statusText: {
    fontFamily: UI,
    fontSize: 12,
    color: b.danger,
  },
  statusOk: { color: b.blue },
  statusPending: { color: b.slate },
  statusSpinner: { transform: [{ scale: 0.7 }], width: 14, height: 14 },
  statusAction: {
    fontFamily: fonts.semiBold,
    color: b.blue,
    textDecorationLine: 'underline',
  },
  meterRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  meterBar: {
    flex: 1,
    height: 4,
    borderRadius: 4,
  },
  meterLabel: {
    width: 72,
    textAlign: 'right',
    fontFamily: UI,
    fontSize: 12,
  },
  rules: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 8,
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: b.card,
    borderWidth: 1,
    borderColor: b.line,
  },
  ruleOn: {
    backgroundColor: b.blueSoft,
    borderColor: b.blueLine,
  },
  ruleStrong: {
    backgroundColor: b.successSoft,
    borderColor: b.success,
  },
  ruleText: {
    fontFamily: UI,
    fontSize: 11,
    color: b.slate,
  },
  ruleTextOn: { color: b.blue },
  ruleTextStrong: { color: b.success },
  tips: {
    marginTop: 6,
    gap: 1,
  },
  tipsTitle: {
    fontFamily: UI,
    fontSize: 11,
    color: b.body,
  },
  tip: {
    fontFamily: UI,
    fontSize: 12,
    lineHeight: 16,
    color: b.blueDeep,
  },
  tipDone: {
    marginTop: 6,
    fontFamily: UI,
    fontSize: 12,
    color: b.success,
  },
  passwordMismatch: {
    fontFamily: UI,
    fontSize: 12,
    color: b.danger,
  },
  publicNameBox: {
    marginTop: 8,
    marginBottom: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: b.line,
    backgroundColor: b.card,
    gap: 4,
  },
  secondaryMapBtn: {
    marginTop: 8,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: b.blue,
    backgroundColor: '#FFFFFF',
  },
  secondaryMapBtnText: {
    fontFamily: UI,
    fontSize: 15,
    color: b.blue,
  },
  fieldLabel: {
    marginTop: 4,
    marginBottom: 8,
    fontFamily: UI,
    fontSize: 13,
    color: colors.heading,
  },
  search: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: b.line,
    backgroundColor: b.card,
    paddingHorizontal: 14,
    fontFamily: UI,
    fontSize: 15,
    color: colors.heading,
    marginBottom: 10,
  },
  searchDisabled: {
    backgroundColor: b.cardMuted,
    color: b.faint,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: b.line,
    backgroundColor: b.card,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipOn: { backgroundColor: b.blueFill, borderColor: b.blue },
  chipTeal: { backgroundColor: b.blueFill, borderColor: b.blue },
  chipText: { fontFamily: UI, fontSize: 13, color: b.ink },
  chipTextOn: { color: b.onFill },
  chipContext: { fontFamily: UI, fontSize: 12, color: b.faint },
  searchHint: {
    marginTop: -4,
    marginBottom: 12,
    fontFamily: UI,
    fontSize: 12,
    color: b.faint,
  },
  entityHeading: {
    marginTop: 8,
    marginBottom: 8,
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: b.ink,
  },
  entitySheet: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 120,
    maxHeight: 460,
    borderRadius: 16,
    backgroundColor: b.card,
    padding: 14,
  },
  foundAddressLine: {
    marginTop: 8,
    fontFamily: UI,
    fontSize: 14,
    color: b.ink,
  },
  quiet: {
    marginBottom: 10,
    fontFamily: UI,
    fontSize: 13,
    color: b.danger,
  },
  placeSelect: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    marginBottom: 10,
    paddingBottom: 6,
    borderBottomWidth: 1.5,
    borderBottomColor: b.lineStrong,
  },
  placeSelectOff: { opacity: 0.45 },
  placeSelectCopy: { flex: 1, paddingVertical: 7 },
  placeSelectLabel: {
    fontFamily: UI,
    fontSize: 11,
    color: colors.textSoft,
    marginBottom: 1,
  },
  placeSelectValue: {
    fontFamily: UI,
    fontSize: 15,
    color: colors.ink,
  },
  placeSelectPlaceholder: {
    fontFamily: UI,
    fontSize: 15,
    color: colors.textSoft,
  },
  placeSheet: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 72,
    bottom: 72,
    borderRadius: 16,
    backgroundColor: b.card,
    padding: 14,
  },
  placeList: { flex: 1 },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: b.line,
  },
  placeRowText: {
    flex: 1,
    fontFamily: UI,
    fontSize: 15,
    color: colors.heading,
  },
  mapLaunch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
    marginBottom: 8,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: b.line,
    backgroundColor: b.card,
  },
  mapLaunchOff: { opacity: 0.55 },
  mapLaunchCopy: { flex: 1 },
  mapLaunchTitle: {
    fontFamily: UI,
    fontSize: 15,
    color: colors.heading,
  },
  mapLaunchSub: {
    marginTop: 2,
    fontFamily: UI,
    fontSize: 12,
    lineHeight: 16,
    color: b.slate,
  },
  mapScreen: { flex: 1, backgroundColor: b.page },
  mapBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  mapBarCopy: { flex: 1 },
  mapBarTitle: {
    fontFamily: UI,
    fontSize: 16,
    color: colors.heading,
  },
  mapBarSub: {
    marginTop: 2,
    fontFamily: UI,
    fontSize: 12,
    lineHeight: 16,
    color: b.slate,
  },
  mapDone: {
    fontFamily: UI,
    fontSize: 16,
    color: b.blue,
  },
  mapPending: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mapWait: {
    marginTop: -2,
    marginBottom: 12,
    fontFamily: UI,
    fontSize: 13,
    lineHeight: 18,
    color: b.slate,
  },
  stateList: {
    marginTop: 2,
    marginBottom: 8,
  },
  stateRow: {
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: b.cardMuted,
  },
  stateRowText: {
    fontFamily: UI,
    fontSize: 15,
    color: colors.heading,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  toggleText: {
    flex: 1,
    fontFamily: UI,
    fontSize: 14,
    color: colors.heading,
  },
  declare: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 8,
    paddingVertical: 4,
  },
  declareText: {
    flex: 1,
    fontFamily: UI,
    fontSize: 12,
    lineHeight: 17,
    color: b.body,
  },
  declareHint: {
    marginTop: 2,
    marginLeft: 32,
    fontFamily: UI,
    fontSize: 12,
    lineHeight: 16,
    color: b.danger,
  },
  otpBox: {
    marginTop: 8,
    marginBottom: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: b.line,
    backgroundColor: b.card,
    padding: 12,
  },
  otpLead: {
    marginTop: 4,
    marginBottom: 8,
    fontFamily: UI,
    fontSize: 12,
    lineHeight: 17,
    color: b.slateSoft,
  },
  otpInline: {
    marginLeft: 8,
    minWidth: 76,
    height: 34,
    borderRadius: 8,
    backgroundColor: b.blueFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  otpInlineText: {
    fontFamily: UI,
    fontSize: 12,
    color: '#FFFFFF',
  },
  otpInlineWhatsApp: { backgroundColor: '#128C7E' },
  otpSentText: {
    fontFamily: UI,
    fontSize: 13,
    lineHeight: 19,
    color: b.body,
    textAlign: 'center',
    marginBottom: 6,
  },
  otpSentPhone: { color: b.ink },
  otpWhatsAppBtn: {
    marginTop: 12,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#128C7E',
  },
  otpWhatsAppBtnText: {
    fontFamily: UI,
    fontSize: 14,
    color: '#FFFFFF',
  },
  otpActions: {
    flexDirection: 'row',
    gap: 8,
  },
  otpBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: b.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: b.page,
  },
  otpBtnText: {
    fontFamily: UI,
    fontSize: 14,
    color: b.blue,
  },
  otpBtnPrimary: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: b.blueFill,
  },
  otpBtnPrimaryText: {
    fontFamily: UI,
    fontSize: 14,
    color: b.onFill,
  },
  otpHint: {
    marginTop: 8,
    fontFamily: UI,
    fontSize: 12,
    lineHeight: 16,
    color: b.success,
  },
  primaryBtn: {
    marginTop: 12,
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#157A3A',
  },
  primaryText: {
    fontFamily: UI,
    fontSize: 16,
    color: b.onFill,
  },
  pressed: { opacity: 0.9 },
  disabled: { opacity: 0.7 },
  done: { paddingTop: 12 },
  doneIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: b.blueFill,
    marginBottom: 16,
  },
  doneTitle: {
    fontFamily: UI,
    fontSize: 28,
    letterSpacing: -0.5,
    color: colors.heading,
  },
  countryBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: b.scrim,
  },
  countrySheet: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 120,
    maxHeight: 420,
    borderRadius: 16,
    backgroundColor: b.card,
    padding: 14,
  },
  countryTitle: {
    fontFamily: UI,
    fontSize: 16,
    color: colors.heading,
    marginBottom: 10,
  },
  countrySearch: {
    minHeight: 44,
    borderBottomWidth: 1.5,
    borderBottomColor: b.lineStrong,
    fontFamily: UI,
    fontSize: 15,
    color: colors.heading,
    marginBottom: 8,
  },
  countryList: { flexGrow: 0 },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  countryFlag: { fontSize: 20, width: 28 },
  countryName: { flex: 1, fontFamily: UI, fontSize: 15, color: colors.heading },
  countryDial: { fontFamily: UI, fontSize: 14, color: b.body },
  doneBody: {
    marginTop: 8,
    marginBottom: 8,
    fontFamily: UI,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  doneNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 8,
    marginBottom: 16,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: b.blueLine,
    backgroundColor: b.blueSoft,
  },
  doneNoteText: {
    flex: 1,
    fontFamily: UI,
    fontSize: 14,
    lineHeight: 20,
    color: b.blueDeep,
  },
};
});

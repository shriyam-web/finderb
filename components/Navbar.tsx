'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useCallback, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { Menu, X, User, Briefcase, Store, Globe, ChevronDown, Home, Settings, LogIn, LogOut, LayoutDashboard, Newspaper, BookOpen, ClipboardList, CreditCard, MessageSquare, ExternalLink, Users, Star } from 'lucide-react';
import { getSession, logoutUser } from '@/app/actions/user';
import { getBusinessSession, logoutBusiness } from '@/app/actions/business';
import { useRouter } from 'next/navigation';
import { getBusinessProfilePath } from '@/lib/businessSlug';
import SiteThemeSwitch from '@/components/SiteThemeSwitch';
import { plusJakarta } from '@/lib/fonts';

function NavbarContent({ whiteText: initialWhiteText = false }: { whiteText?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const [currentLang, setCurrentLang] = useState('English');
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isBusinessMenuOpen, setIsBusinessMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [isBusinessLoggedIn, setIsBusinessLoggedIn] = useState(false);
  const [business, setBusiness] = useState<any>(null);
  const pathname = usePathname();
  const router = useRouter();
  const isOnLoginPage = pathname === '/login';
  const loginHref = isOnLoginPage ? '/business/login' : '/login';
  const loginLabel = isOnLoginPage ? 'Business Login' : 'User Login / Signup';

  const whiteText = initialWhiteText;
  const isLight = !scrolled && whiteText;

  const businessDashboardHref = business?.id
    ? `/business/dashboard?id=${business.id}`
    : '/business/dashboard';

  const businessDisplayName =
    business?.displayName || business?.name || business?.businessName || 'My Business';

  const businessAvatarUrl =
    (typeof business?.profilePictureUrl === 'string' && business.profilePictureUrl) ||
    (typeof business?.image === 'string' && business.image) ||
    null;

  const businessDashboardTabHref = (tab: string) =>
    business?.id
      ? `/business/dashboard?id=${business.id}&tab=${tab}`
      : `/business/dashboard?tab=${tab}`;

  const businessMenuItems = business
    ? [
        { label: 'Overview', href: businessDashboardTabHref('overview'), icon: LayoutDashboard },
        { label: 'My Listing', href: businessDashboardTabHref('listings'), icon: ClipboardList },
        { label: 'Leads', href: businessDashboardTabHref('leads'), icon: Users },
        { label: 'Reviews', href: businessDashboardTabHref('reviews'), icon: Star },
        { label: 'Jobs', href: businessDashboardTabHref('jobs'), icon: Briefcase },
        { label: 'My Subscription', href: businessDashboardTabHref('subscription'), icon: CreditCard },
        { label: 'Messages', href: businessDashboardTabHref('messages'), icon: MessageSquare },
        { label: 'Settings', href: businessDashboardTabHref('settings'), icon: Settings },
        {
          label: 'View Public Profile',
          href: getBusinessProfilePath(business),
          icon: ExternalLink,
        },
      ]
    : [];

  const closeBusinessMenu = () => setIsBusinessMenuOpen(false);

  const checkSession = useCallback(async () => {
    const userResult = await getSession();
    if (userResult && userResult.success) {
      setIsLoggedIn(true);
      setUser(userResult.user);
    } else {
      setIsLoggedIn(false);
      setUser(null);
    }

    const businessResult = await getBusinessSession();
    if (businessResult && businessResult.success) {
      setIsBusinessLoggedIn(true);
      setBusiness(businessResult.business);
    } else {
      setIsBusinessLoggedIn(false);
      setBusiness(null);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [pathname, checkSession]);

  useEffect(() => {
    setIsUserMenuOpen(false);
    setIsBusinessMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleSessionChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ type: 'user' | 'business' | 'none' }>;
      if (customEvent.detail?.type === 'none') {
        setIsLoggedIn(false);
        setUser(null);
        setIsBusinessLoggedIn(false);
        setBusiness(null);
      }
      void checkSession();
    };

    window.addEventListener('finderb-session-change', handleSessionChange);
    return () => window.removeEventListener('finderb-session-change', handleSessionChange);
  }, [checkSession]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    await logoutUser();
    setIsLoggedIn(false);
    setUser(null);
    setIsUserMenuOpen(false);
    router.push('/login');
  };

  const handleBusinessLogout = async () => {
    await logoutBusiness();
    setIsBusinessLoggedIn(false);
    setBusiness(null);
    setIsBusinessMenuOpen(false);
    router.push('/business/login');
  };

  const renderBusinessMenuPanel = (compact = false) => (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={closeBusinessMenu}
        aria-hidden
      />
      <div
        className={`absolute top-full right-0 z-50 mt-2 animate-in fade-in zoom-in-95 rounded-2xl border border-gray-100 bg-white py-2 shadow-xl duration-200 ${
          compact ? 'w-56' : 'w-52'
        }`}
      >
        <div className="mb-1 border-b border-gray-50 px-4 py-2.5">
          <p className="text-sm font-normal text-slate-500">
            My Business
          </p>
          <p className="mt-0.5 truncate text-sm font-normal text-slate-700">
            {businessDisplayName}
          </p>
        </div>
        {businessMenuItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            onClick={closeBusinessMenu}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-normal text-slate-600 transition-all hover:bg-primary/5 hover:text-primary"
          >
            <item.icon size={16} className="text-gray-400" />
            {item.label}
          </Link>
        ))}
        <div className="my-1 border-t border-gray-50" />
        <button
          type="button"
          onClick={() => {
            closeBusinessMenu();
            void handleBusinessLogout();
          }}
          className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-normal text-red-500 transition-all hover:bg-red-50"
        >
          <LogOut size={16} />
          Log Out
        </button>
      </div>
    </>
  );

  const renderBusinessTrigger = ({
    compact = false,
  }: {
    compact?: boolean;
  }) => (
    <button
      type="button"
      onClick={() => {
        setIsBusinessMenuOpen((open) => !open);
        setIsUserMenuOpen(false);
      }}
      className={
        compact
          ? `inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-normal transition-all ${
              scrolled
                ? 'border-primary/10 bg-white text-slate-600'
                : 'border-primary/15 bg-white/90 text-slate-600 backdrop-blur-sm'
            }`
          : `flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-normal transition-all duration-300 ${
              isLight
                ? 'border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20'
                : 'border-gray-200 bg-white/50 text-slate-600 backdrop-blur-md hover:border-gray-300 hover:bg-white'
            }`
      }
      aria-expanded={isBusinessMenuOpen}
      aria-haspopup="menu"
    >
      {businessAvatarUrl ? (
        <span className="h-5 w-5 shrink-0 overflow-hidden rounded-full ring-1 ring-primary/15">
          <img src={businessAvatarUrl} alt="" className="h-full w-full object-cover" />
        </span>
      ) : (
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-normal text-white">
          <Briefcase size={12} />
        </span>
      )}
      <span>
        {compact
          ? 'My Business'
          : businessDisplayName.split(/\s+/)[0] || 'My Business'}
      </span>
      <ChevronDown
        size={14}
        className={`shrink-0 transition-transform duration-300 ${isBusinessMenuOpen ? 'rotate-180' : ''}`}
      />
    </button>
  );

  useEffect(() => {
    setMenuMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setIsLangOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('finderb-mobile-menu-change', { detail: { open: isOpen } })
    );
  }, [isOpen]);

  const menuItems = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Categories', href: '/categories', icon: LayoutDashboard },
    { name: 'Tourist Places', href: '/tourist-places', icon: Globe },
    { name: 'Blog', href: '/blog', icon: BookOpen },
    { name: 'FinderB News', href: '/news', icon: Newspaper },
    { name: 'Find Jobs', href: '/categories/job', icon: ClipboardList },
  ].filter((item) => !(pathname === '/' && item.href === '/'));

  const languages = ['English', 'Hindi', 'Bengali', 'Tamil', 'Telugu'];

  const showBusinessLogo = pathname === '/business/register';
  const businessProfileRoot = pathname.startsWith('/business/')
    ? pathname.slice('/business/'.length).split('/')[0]
    : '';
  const isBusinessProfile = Boolean(businessProfileRoot) && ![
    'dashboard',
    'login',
    'register',
    'list',
    'kyc',
    'payment',
    'invite',
    'onboarding-preview',
  ].includes(businessProfileRoot);

  const mobileMenu = (
    <>
      <button
        type="button"
        aria-label="Close menu"
        onClick={() => setIsOpen(false)}
        className={`site-nav-backdrop xl:hidden fixed inset-0 z-[10050] transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <div
        className={`site-nav-drawer xl:hidden fixed inset-y-0 right-0 z-[10051] flex w-[min(86vw,20rem)] flex-col overflow-hidden transition-transform duration-300 ease-out ${plusJakarta.className} ${
          isOpen ? 'translate-x-0' : 'pointer-events-none translate-x-full'
        }`}
      >
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="site-nav-drawer-head flex shrink-0 items-center justify-between px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">Menu</p>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="site-nav-close flex h-8 w-8 items-center justify-center rounded-full"
              aria-label="Close menu"
            >
              <X size={16} />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
            <div className="site-nav-divider mb-2 border-b pb-2">
              <SiteThemeSwitch />
            </div>
            <div className="space-y-0.5">
              {menuItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    data-active={active ? 'true' : 'false'}
                    className="site-nav-link"
                  >
                    <span className="site-nav-link-icon">
                      <item.icon size={16} strokeWidth={1.75} />
                    </span>
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })}
            </div>

            <div className="site-nav-divider my-2 border-t" />

            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => setIsLangOpen(!isLangOpen)}
                className="site-nav-link w-full"
              >
                <span className="site-nav-link-icon">
                  <Globe size={16} strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1 text-left">{currentLang}</span>
                <ChevronDown
                  className={`opacity-50 transition-transform duration-300 ${isLangOpen ? 'rotate-180' : ''}`}
                  size={15}
                />
              </button>

              <div
                className={`grid grid-cols-2 gap-1.5 overflow-hidden px-1 transition-all duration-300 ${
                  isLangOpen ? 'mb-1 max-h-24 pt-1 opacity-100' : 'max-h-0 opacity-0'
                }`}
              >
                {languages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setCurrentLang(lang);
                      setIsLangOpen(false);
                    }}
                    data-active={currentLang === lang ? 'true' : 'false'}
                    className="site-nav-lang"
                  >
                    {lang}
                  </button>
                ))}
              </div>

              {isLoggedIn && (
                <Link
                  href="/dashboard"
                  onClick={() => setIsOpen(false)}
                  className="site-nav-link"
                >
                  <span className="site-nav-link-icon">
                    <User size={16} strokeWidth={1.75} />
                  </span>
                  <span>My Account</span>
                </Link>
              )}
              {isBusinessLoggedIn && !isLoggedIn && business && (
                <Link
                  href={businessDashboardHref}
                  onClick={() => setIsOpen(false)}
                  className="site-nav-link"
                >
                  <span className="site-nav-link-icon">
                    <Briefcase size={16} strokeWidth={1.75} />
                  </span>
                  <span>My Business</span>
                </Link>
              )}
            </div>
          </div>

          <div className="site-nav-drawer-foot shrink-0 px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {isBusinessLoggedIn && business ? (
              <div className="grid grid-cols-1 gap-2">
                <Link
                  href={businessDashboardHref}
                  onClick={() => setIsOpen(false)}
                  className="site-nav-action"
                >
                  <LayoutDashboard size={15} />
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    handleBusinessLogout();
                    setIsOpen(false);
                  }}
                  className="site-nav-signout"
                >
                  <LogOut size={15} />
                  Sign Out
                </button>
              </div>
            ) : isBusinessLoggedIn ? (
              <button
                type="button"
                onClick={() => {
                  handleBusinessLogout();
                  setIsOpen(false);
                }}
                className="site-nav-signout w-full"
              >
                <LogOut size={15} />
                Sign Out
              </button>
            ) : isLoggedIn ? (
              <button
                type="button"
                onClick={() => {
                  handleLogout();
                  setIsOpen(false);
                }}
                className="site-nav-signout w-full"
              >
                <LogOut size={15} />
                Sign Out
              </button>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                <Link
                  href="/login"
                  onClick={() => setIsOpen(false)}
                  className="site-nav-action"
                >
                  <LogIn size={15} />
                  Login
                </Link>
                <Link
                  href="/business/register"
                  onClick={() => setIsOpen(false)}
                  className="site-nav-action-quiet"
                >
                  <Briefcase size={15} />
                  Register Business
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );

  return (
    <nav className={`site-top-nav fixed top-0 w-full z-[9999] transition-all duration-700 ${
      isBusinessProfile
        ? 'border-b border-stone-200 bg-white py-3 shadow-sm sm:py-3.5'
        : scrolled
        ? 'bg-white border-b border-gray-100 shadow-md py-2 sm:py-3'
        : 'bg-transparent py-3 sm:py-6 border-b border-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-full">
          {/* Logo - Left aligned */}
          <Link
            href={showBusinessLogo ? '/business/register' : '/'}
            aria-label={showBusinessLogo ? 'FinderB Business' : 'FinderB'}
            className={`relative z-[10002] flex items-center gap-2 shrink-0 ${isOpen ? 'max-xl:hidden' : ''}`}
          >
            <Image
              src="/brands/finderb-logo.png"
              alt="FinderB logo"
              width={30}
              height={30}
              className="h-[30px] w-[30px] object-contain"
              priority
              unoptimized
            />
            <span className="text-[14px] font-semibold leading-none tracking-tight text-[#153551] min-[380px]:text-[16px] sm:text-[19px]">
              {showBusinessLogo ? (
                <>
                  <span className="mr-1.5 font-medium text-[#8AA0B5]" aria-hidden>|</span>
                  Business
                </>
              ) : (
                'FinderB'
              )}
            </span>
          </Link>

          {/* Desktop menu items, centered with even spacing */}
          <div className="mx-8 hidden min-w-0 flex-1 grid-cols-[1fr_auto_1fr] items-center xl:grid">
            <div aria-hidden />
            <div className="flex items-center justify-center gap-7">
              {menuItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`whitespace-nowrap py-2 text-[12.6px] font-medium transition-colors ${
                    pathname === item.href
                      ? 'text-primary'
                      : 'text-slate-700 hover:text-primary'
                  }`}
                >
                  {item.name}
                </Link>
              ))}
            </div>
            <div className="flex items-center pl-7">
              <SiteThemeSwitch compact />
            </div>
          </div>

          <div className="ml-auto hidden shrink-0 items-center gap-3 xl:flex">
              {!isBusinessLoggedIn && (
                <Link
                  href="/business/register"
                  className="flex items-stretch overflow-hidden rounded-lg bg-[#1a6fe0] text-[11px] font-semibold text-white transition-colors hover:bg-[#1664cc]"
                >
                  <span className="relative z-10 flex w-10 shrink-0 items-center justify-center bg-[#f0b429] text-[#1c1917]">
                    <Store size={16} strokeWidth={2.25} aria-hidden />
                    <span
                      aria-hidden
                      className="absolute top-0 -right-[7px] h-full w-2 bg-[#f0b429] [clip-path:polygon(0_0,0_100%,100%_50%)]"
                    />
                  </span>
                  <span className="relative flex items-center overflow-hidden py-2.5 pl-4 pr-4">
                    <span className="register-arrow-swipe pointer-events-none absolute inset-y-0 left-0" aria-hidden />
                    <span className="relative z-10">Register Business</span>
                  </span>
                </Link>
              )}

              {isLoggedIn ? (
                <div className="relative">
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className={`flex items-center gap-2 px-4 py-2 border rounded-xl transition-all duration-300 font-medium text-xs shadow-sm hover:shadow-md ${isLight
                      ? 'bg-white/10 backdrop-blur-md text-white border-white/20 hover:bg-white/20'
                      : 'bg-white/50 backdrop-blur-md text-gray-700 border-gray-200 hover:bg-white hover:border-gray-300'
                      }`}
                  >
                    <div className="w-5 h-5 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-[10px] text-white font-bold shadow-sm">
                      {user?.fullName?.split(' ').map((n: string) => n[0]).join('').toUpperCase().substring(0, 1)}
                    </div>
                    <span>{user?.fullName?.split(' ')[0] || 'My Account'}</span>
                    <ChevronDown size={14} className={`transition-transform duration-300 ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isUserMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsUserMenuOpen(false)}
                      />
                      <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-gray-100 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-200">
                        <div className="px-4 py-2 mb-1 border-b border-gray-50">
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">My Account</p>
                        </div>
                        <Link
                          href="/dashboard"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-gray-600 hover:bg-primary/5 hover:text-primary transition-all"
                        >
                          <LayoutDashboard size={16} className="text-gray-400" />
                          Dashboard
                        </Link>
                        <Link
                          href="/dashboard?tab=profile"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-gray-600 hover:bg-primary/5 hover:text-primary transition-all"
                        >
                          <User size={16} className="text-gray-400" />
                          Profile
                        </Link>
                        <Link
                          href="/dashboard?tab=settings"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-gray-600 hover:bg-primary/5 hover:text-primary transition-all"
                        >
                          <Settings size={16} className="text-gray-400" />
                          Settings
                        </Link>
                        <div className="my-1 border-t border-gray-50" />
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-red-500 hover:bg-red-50 transition-all"
                        >
                          <LogOut size={16} />
                          Log Out
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : isBusinessLoggedIn && business ? (
                <div className="relative">
                  {renderBusinessTrigger({ compact: false })}
                  {isBusinessMenuOpen && renderBusinessMenuPanel()}
                </div>
              ) : (
                <Link
                  href={loginHref}
                  className="flex items-center gap-2 rounded-lg bg-[#f97316] px-4 py-2.5 text-[11px] font-semibold tracking-wide text-white transition-colors hover:bg-[#ea580c]"
                >
                  <LogIn size={15} />
                  <span>{loginLabel}</span>
                </Link>
              )}
          </div>

          <div className="flex xl:hidden shrink-0 items-center gap-1 max-[380px]:gap-1 min-[380px]:gap-1.5">
            <div className="flex shrink-0 items-center gap-1 min-[380px]:gap-1.5">
              {!isBusinessLoggedIn && (
                <Link
                  href="/business/register"
                  className={`flex shrink-0 items-stretch overflow-hidden rounded-lg bg-[#1a6fe0] font-semibold text-white ${isBusinessProfile ? 'text-[10px]' : 'text-[11px]'}`}
                >
                  <span className={`relative z-10 flex w-6 shrink-0 items-center justify-center bg-[#f0b429] text-[#1c1917] min-[380px]:w-7`}>
                    <Store size={13} strokeWidth={2.25} aria-hidden />
                    <span
                      aria-hidden
                      className="absolute top-0 -right-[5px] h-full w-1.5 bg-[#f0b429] [clip-path:polygon(0_0,0_100%,100%_50%)]"
                    />
                  </span>
                  <span className="relative flex items-center overflow-hidden py-1.5 pl-1.5 pr-1.5 min-[380px]:py-2 min-[380px]:pl-2 min-[380px]:pr-2">
                    <span className="register-arrow-swipe pointer-events-none absolute inset-y-0 left-0" aria-hidden />
                    <span className="relative z-10 whitespace-nowrap sm:hidden">Business</span>
                    <span className="relative z-10 hidden whitespace-nowrap sm:inline">Register Business</span>
                  </span>
                </Link>
              )}
              {isLoggedIn ? (
                <Link
                  href="/dashboard"
                  className={`rounded-lg px-3 py-1.5 text-center text-[10px] font-bold uppercase tracking-wider transition-all ${
                    scrolled
                      ? 'text-primary border border-primary/10 bg-white'
                      : 'text-primary border border-primary/15 bg-white/90 shadow-sm backdrop-blur-sm'
                  }`}
                >
                  My Account
                </Link>
              ) : isBusinessLoggedIn ? (
                <div className="relative z-[10002]">
                  {renderBusinessTrigger({ compact: true })}
                  {isBusinessMenuOpen && renderBusinessMenuPanel(true)}
                </div>
              ) : (
                <Link
                  href={loginHref}
                  className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-[#f97316] px-1.5 py-1.5 text-[10px] font-bold tracking-wide text-white transition-colors hover:bg-[#ea580c] min-[380px]:gap-1.5 min-[380px]:px-2.5 min-[380px]:py-2 min-[380px]:text-[11px]"
                >
                  <LogIn size={13} className="max-[379px]:hidden" />
                  <span className="whitespace-nowrap sm:hidden">{isOnLoginPage ? 'Business Login' : 'User Login'}</span>
                  <span className="hidden whitespace-nowrap sm:inline">{loginLabel}</span>
                </Link>
              )}
            </div>


            {!isOpen && (
              <button
                onClick={() => setIsOpen(true)}
                className="relative z-[10002] flex h-8 w-8 shrink-0 items-center justify-center text-[#153551] min-[380px]:h-9 min-[380px]:w-9"
                aria-label="Open menu"
              >
                <Menu size={22} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>
      </div>

      {menuMounted ? createPortal(mobileMenu, document.body) : null}
    </nav>
  );
}

export default function Navbar(props: { whiteText?: boolean }) {
  return (
    <Suspense fallback={null}>
      <NavbarContent {...props} />
    </Suspense>
  );
}

'use client';

import Image from 'next/image';
import { MerchantAuthMain } from '@/components/business/MerchantAuthShell';
import Link from 'next/link';
import {
  MerchantAuthFormBody,
  MerchantAuthFormCard,
  MerchantAuthFormHeader,
  MerchantAuthFormLegal,
  MerchantAuthPhoneField,
} from '@/components/business/MerchantAuthForm';

const TRUST_AVATARS = ['/1.jpg', '/2.jpeg', '/3.jpeg'] as const;

type Stat = { label: string; value: string };

type RegisterHeroProps = {
  mobile: string;
  onMobileChange: (value: string) => void;
  onStart: () => void;
  mobileError?: string;
  stats: Stat[];
};

export default function RegisterHero({
  mobile,
  onMobileChange,
  onStart,
  mobileError,
  stats,
}: RegisterHeroProps) {
  return (
    <section className="register-hero relative overflow-hidden pb-3 sm:pb-4">
      <div className="register-hero-bg pointer-events-none absolute inset-0" aria-hidden />
      <div
        className="pointer-events-none absolute -left-32 top-20 h-96 w-96 rounded-full bg-[#f9b864]/20 blur-[100px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#215481]/15 blur-[90px]"
        aria-hidden
      />

      <MerchantAuthMain className="relative z-10">
        {/*
          Mobile: intro → form → stats (natural DOM order).
          Desktop: intro + stats in left column; form sticky in right column spanning both rows.
        */}
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_minmax(0,400px)] lg:grid-rows-[auto_auto] lg:items-start lg:gap-x-8 lg:gap-y-5 xl:grid-cols-[1.05fr_minmax(0,420px)] xl:gap-x-10">
          {/* Hero intro — first on mobile */}
          <div className="max-w-2xl lg:col-start-1 lg:row-start-1">
            <h1 className="text-[2.15rem] font-extrabold leading-[1.08] tracking-tight text-[#0a1520] sm:text-5xl lg:text-[3.25rem] xl:text-[3.5rem]">
              Turn local searches into{' '}
              <span className="register-hero-headline-accent">paying customers</span>
            </h1>

            <p className="mt-3 max-w-xl text-base leading-relaxed text-[#3d4f63] sm:text-lg">
              List your business free on FinderB. Get discovered, collect leads, earn reviews, and
              upgrade when you&apos;re ready to scale.
            </p>
          </div>

          {/* Form — second on mobile, right column on desktop */}
          <div className="mx-auto w-full max-w-md lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:mx-0 lg:max-w-none lg:self-start">
            <div
              className="register-list-business-card w-full rounded-[1.25rem] px-5 py-5 shadow-none sm:px-6 sm:py-6"
              style={{
                backgroundImage:
                  'linear-gradient(125deg, #f8f9fb 0%, #e4e7ec 16%, #f7f8fa 32%, #b9c0cc 50%, #f3f5f7 66%, #d2d7e0 82%, #f9fafb 100%)',
                backgroundSize: '220% 220%',
                boxShadow: 'none',
                border: 0,
              }}
            >
              <MerchantAuthFormCard>
                <MerchantAuthFormHeader
                  title="List your business"
                  subtitle="Enter your mobile number to set up your partner account."
                />
                <MerchantAuthFormBody>
                  <MerchantAuthPhoneField
                    value={mobile}
                    onChange={onMobileChange}
                    onSubmit={onStart}
                    error={mobileError}
                    placeholder="Enter your mobile number"
                    tone="go"
                  />

                  <MerchantAuthFormLegal />

                  <Link
                    href="/business/login"
                    className="mt-5 inline-flex w-full items-center justify-center rounded-xl border border-[#c5ced8] bg-transparent px-4 py-2.5 text-center text-[13px] font-semibold text-[#3d4f63] transition-colors hover:border-[#94a3b8] hover:bg-white/50 hover:text-[#153551] sm:text-[14px]"
                  >
                    Already have a business account? Sign in
                  </Link>
                </MerchantAuthFormBody>
              </MerchantAuthFormCard>
            </div>
          </div>

          {/* Stats + trust — third on mobile, below intro on desktop */}
          <div className="space-y-4 lg:col-start-1 lg:row-start-2">
            <ul className="flex flex-col gap-5 sm:flex-row sm:flex-wrap sm:items-end sm:gap-x-10 sm:gap-y-3">
              {stats.map((stat) => (
                <li key={stat.label}>
                  <p className="merchant-auth-stat-value text-xl font-bold tabular-nums sm:text-2xl">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-sm text-[#64748b]">{stat.label}</p>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-4">
              <div className="flex -space-x-2.5">
                {TRUST_AVATARS.map((src) => (
                  <div
                    key={src}
                    className="relative h-9 w-9 overflow-hidden rounded-full ring-2 ring-white sm:h-10 sm:w-10"
                  >
                    <Image src={src} alt="" fill className="object-cover" sizes="40px" />
                  </div>
                ))}
              </div>
              <p className="text-sm font-medium text-[#3d4f63]">
                <span className="font-bold text-[#153551]">500+</span> local businesses are already using FinderB
              </p>
            </div>
          </div>
        </div>
      </MerchantAuthMain>
    </section>
  );
}

'use client';

import type { ReactNode } from 'react';

export type DashboardNoticeTone =
  | 'teal'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'blue'
  | 'orange'
  | 'slate';

const TONE_CLASS: Record<DashboardNoticeTone, string> = {
  teal: 'border-teal-200 bg-teal-50 text-teal-950',
  violet: 'border-violet-200 bg-violet-50 text-violet-950',
  amber: 'border-amber-200 bg-amber-50 text-amber-950',
  rose: 'border-rose-200 bg-rose-50 text-rose-950',
  blue: 'border-sky-200 bg-sky-50 text-sky-950',
  orange: 'border-orange-200 bg-orange-50 text-orange-950',
  slate: 'border-zinc-200 bg-white text-zinc-900',
};

const ICON_CLASS: Record<DashboardNoticeTone, string> = {
  teal: 'bg-teal-100 text-teal-800',
  violet: 'bg-violet-100 text-violet-800',
  amber: 'bg-amber-100 text-amber-800',
  rose: 'bg-rose-100 text-rose-800',
  blue: 'bg-sky-100 text-sky-800',
  orange: 'bg-orange-100 text-orange-800',
  slate: 'bg-zinc-100 text-zinc-700',
};

type DashboardNoticeCardProps = {
  tone: DashboardNoticeTone;
  title: string;
  description: ReactNode;
  icon?: ReactNode;
  extra?: ReactNode;
  action?: ReactNode;
};

/** Shared alert slide shell — same height/padding for every dashboard carousel banner. */
export default function DashboardNoticeCard({
  tone,
  title,
  description,
  icon,
  extra,
  action,
}: DashboardNoticeCardProps) {
  return (
    <div
      className={`dashboard-notice flex h-full min-h-[9.5rem] flex-col justify-center rounded-xl border px-4 py-4 sm:min-h-[8.75rem] sm:px-5 ${TONE_CLASS[tone]}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-start gap-3">
          {icon ? (
            <span
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${ICON_CLASS[tone]}`}
            >
              {icon}
            </span>
          ) : null}
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-snug tracking-normal">{title}</p>
            <div className="mt-1 text-sm leading-normal tracking-normal opacity-80">
              {description}
            </div>
            {extra ? <div className="mt-2.5">{extra}</div> : null}
          </div>
        </div>
        {action ? (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
            {action}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export const noticePrimaryBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-sm font-medium tracking-normal text-white hover:bg-zinc-800';

export const noticeSecondaryBtn =
  'inline-flex items-center justify-center gap-1.5 rounded-lg border border-current/20 bg-white/70 px-3.5 py-2 text-sm font-medium tracking-normal hover:bg-white';

'use client';

import Link from 'next/link';
import {
  HiOutlineBriefcase,
  HiOutlineChevronRight,
  HiOutlineCreditCard,
  HiOutlineLockClosed,
  HiOutlinePencilSquare,
} from 'react-icons/hi2';
import { dashboard } from './dashboard-ui';

type QuickAction = {
  label: string;
  description: string;
  onClick?: () => void;
  href?: string;
};

type DashboardQuickActionsProps = {
  actions: QuickAction[];
};

export default function DashboardQuickActions({ actions }: DashboardQuickActionsProps) {
  return (
    <div>
      <p className={dashboard.sectionTitle}>Shortcuts</p>
      <ul className={`mt-3 ${dashboard.surface}`}>
        {actions.map((action) => {
          const look =
            action.label === 'Post a job opening'
              ? { Icon: HiOutlineBriefcase, wash: 'bg-indigo-100 text-indigo-800' }
              : action.label === 'Account & verification'
                ? { Icon: HiOutlineLockClosed, wash: 'bg-violet-100 text-violet-800' }
                : action.label === 'My Subscription'
                  ? { Icon: HiOutlineCreditCard, wash: 'bg-amber-100 text-amber-800' }
                  : { Icon: HiOutlinePencilSquare, wash: 'bg-sky-100 text-sky-800' };
          const inner = (
            <>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${look.wash}`}>
                <look.Icon size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-900">{action.label}</p>
                <p className="mt-0.5 text-xs text-zinc-500">{action.description}</p>
              </div>
              <HiOutlineChevronRight size={16} className="shrink-0 text-zinc-400" />
            </>
          );

          return (
            <li key={action.label}>
              {action.href ? (
                <Link href={action.href} className="flex items-center gap-3 px-4 py-3 transition hover:bg-zinc-50 active:scale-[0.99]">
                  {inner}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={action.onClick}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-zinc-50 active:scale-[0.99]"
                >
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

'use client';

import { HiOutlineClipboardDocumentList } from 'react-icons/hi2';
import type { MissingProfileField } from '@/lib/dashboard/profileCompletion';
import DashboardNoticeCard, { noticePrimaryBtn } from './DashboardNoticeCard';

const VISIBLE_FIELDS = 4;

type ProfileIncompleteBannerProps = {
  fields: MissingProfileField[];
  completionPercent: number;
  onOpenField: (settingsKey: string) => void;
};

export default function ProfileIncompleteBanner({
  fields,
  completionPercent,
  onOpenField,
}: ProfileIncompleteBannerProps) {
  const first = fields.find((field) => field.settingsKey);
  const hidden = fields.length - VISIBLE_FIELDS;

  return (
    <DashboardNoticeCard
      tone="violet"
      icon={<HiOutlineClipboardDocumentList size={18} />}
      title={`Your business profile is ${completionPercent}% complete`}
      description={
        <>
          {fields.length} detail{fields.length > 1 ? 's are' : ' is'} missing. Complete profiles get
          more enquiries.
        </>
      }
      extra={
        <div className="flex flex-wrap gap-1.5">
          {fields.slice(0, VISIBLE_FIELDS).map((field) => (
            <button
              key={field.key}
              type="button"
              onClick={() => field.settingsKey && onOpenField(field.settingsKey)}
              className="rounded-md border border-violet-300/70 bg-white px-2 py-0.5 text-xs font-medium tracking-normal text-violet-950 hover:bg-violet-50"
            >
              {field.label}
            </button>
          ))}
          {hidden > 0 ? (
            <span className="px-1 py-0.5 text-xs font-medium tracking-normal text-violet-900">
              +{hidden} more
            </span>
          ) : null}
        </div>
      }
      action={
        first?.settingsKey ? (
          <button
            type="button"
            onClick={() => onOpenField(first.settingsKey as string)}
            className={noticePrimaryBtn}
          >
            Complete profile
          </button>
        ) : null
      }
    />
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  HiOutlineBriefcase,
  HiOutlineBuildingStorefront,
  HiOutlineCursorArrowRays,
  HiOutlineRocketLaunch,
  HiOutlinePhone,
  HiOutlineEnvelope,
  HiOutlineChevronRight,
  HiOutlineCheckCircle,
} from 'react-icons/hi2';
import { FaWhatsapp } from 'react-icons/fa';
import { categoryDisplayTags } from '@/lib/alsoServes';
import {
  getBusinessLeads,
  markLeadRead,
  updateLeadStatus,
  type BusinessLead,
} from '@/app/actions/leads';
import { isLeadUnread } from '@/lib/leadRead';
import { displayAccountEmail } from '@/lib/syntheticLoginEmail';
import LeadSourceBadge from '@/components/leads/LeadSourceBadge';
import {
  LEAD_PIPELINE_STATUSES,
  LEAD_STATUS_CONTACTED,
  isDirectLeadSource,
  leadPipelineClassName,
  leadPipelineOf,
  leadSourceOf,
} from '@/lib/leadBadges';
import { formatRelativeTime, phoneDigits, whatsappLink } from '@/lib/formatRelativeTime';
import { parseJobLeadDisplay } from '@/lib/jobLeadMessage';
import { getPaidPlansLabel } from '@/lib/subscription/merchantSubscription';
import { dashboard } from './dashboard-ui';

type LeadsSectionProps = {
  businessId: string;
  businessProfilePath?: string;
  isPaymentPending: boolean;
  variant: 'overview' | 'leads';
  onCountChange?: (count: number) => void;
  onUnreadChange?: (count: number) => void;
  canEdit?: boolean;
};

type LeadTab = 'business' | 'jobs';

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function isJobLead(lead: BusinessLead) {
  return lead.category === 'Job Application';
}

function isDirectLead(lead: BusinessLead) {
  return isDirectLeadSource(lead);
}

function isNewLead(lead: BusinessLead) {
  return isLeadUnread(lead);
}

function getLeadEnquiryDisplay(lead: BusinessLead) {
  if (isDirectLead(lead)) {
    return {
      primary: lead.message || 'Direct contact from profile',
      secondary: 'Customer signed in and clicked contact on your listing',
    };
  }

  if (isJobLead(lead)) {
    const { jobTitle, candidateMessage } = parseJobLeadDisplay(lead.message);
    if (jobTitle) {
      return {
        primary: jobTitle,
        secondary: candidateMessage && candidateMessage !== 'No message provided' ? candidateMessage : null,
      };
    }
  }

  return {
    primary: lead.message || categoryDisplayTags(lead.category).join(' · ') || lead.category,
    secondary: null as string | null,
  };
}

function LeadIdCopy({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(id).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1200);
        });
      }}
      className="shrink-0 rounded-md border border-zinc-300 bg-zinc-50 px-1.5 py-1 text-[10px] font-semibold leading-none text-zinc-700 hover:bg-zinc-100"
      title="Copy lead id"
    >
      {copied ? 'Copied' : 'Lead ID'}
    </button>
  );
}

function maskName(name: string, locked: boolean) {
  return locked ? name.replace(/(?<=.)./g, '•') : name;
}

function LeadStatChip({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: 'gold' | 'navy';
}) {
  return (
    <div
      className={`rounded-lg border px-3 py-2 ${
        accent === 'gold'
          ? 'border-amber-200 bg-amber-50'
          : accent === 'navy'
            ? 'border-zinc-200 bg-zinc-50'
            : 'border-zinc-200 bg-white'
      }`}
    >
      <p className="text-xs font-medium tracking-normal text-zinc-500">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums tracking-normal text-zinc-900">{value}</p>
    </div>
  );
}

export default function LeadsSection({
  businessId,
  businessProfilePath,
  isPaymentPending,
  variant,
  onCountChange,
  onUnreadChange,
  canEdit = true,
}: LeadsSectionProps) {
  const [leads, setLeads] = useState<BusinessLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<LeadTab>('business');
  const [shown, setShown] = useState(50);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      const res = await getBusinessLeads(businessId);
      if (cancelled) return;

      if (res.success) {
        setLeads(res.leads);
        onCountChange?.(res.leads.length);
      } else {
        setLeads([]);
        onCountChange?.(0);
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [businessId, onCountChange]);

  const businessLeads = useMemo(() => leads.filter((lead) => !isJobLead(lead)), [leads]);
  const jobLeads = useMemo(() => leads.filter(isJobLead), [leads]);
  const directLeadCount = useMemo(
    () => businessLeads.filter(isDirectLead).length,
    [businessLeads],
  );
  const overviewBusinessLimit = 3;
  const overviewJobLimit = 2;
  const hasMoreOverviewLeads =
    businessLeads.length > overviewBusinessLimit || jobLeads.length > overviewJobLimit;
  const newBusinessCount = businessLeads.filter(isNewLead).length;
  const newJobCount = jobLeads.filter(isNewLead).length;
  const totalNew = newBusinessCount + newJobCount;

  useEffect(() => {
    onUnreadChange?.(totalNew);
  }, [totalNew, onUnreadChange]);

  const markRead = (leadId: string) => {
    setLeads((prev) =>
      prev.map((lead) =>
        lead.id === leadId && !lead.merchant_read_at
          ? { ...lead, merchant_read_at: new Date().toISOString() }
          : lead,
      ),
    );
    void markLeadRead(leadId);
  };

  const handleSetStatus = async (leadId: string, status: string) => {
    setUpdatingId(leadId);
    const res = await updateLeadStatus(leadId, status);
    if (res.success) {
      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === leadId
            ? { ...lead, status, merchant_read_at: lead.merchant_read_at || new Date().toISOString() }
            : lead,
        ),
      );
    }
    setUpdatingId(null);
  };

  const handleMarkContacted = async (leadId: string) => {
    await handleSetStatus(leadId, LEAD_STATUS_CONTACTED);
  };

  const contactMessage = (lead: BusinessLead) => {
    if (isDirectLead(lead)) {
      return `Hi ${lead.name}, thanks for reaching out via our FinderB listing.`;
    }

    if (isJobLead(lead)) {
      const { jobTitle, candidateMessage } = parseJobLeadDisplay(lead.message);
      if (jobTitle) {
        return `Hi ${lead.name}, thanks for applying for ${jobTitle} on FinderB${candidateMessage && candidateMessage !== 'No message provided' ? `. Message: ${candidateMessage}` : '.'}`;
      }
    }
    return `Hi ${lead.name}, thanks for your enquiry on FinderB${lead.message ? `: ${lead.message}` : '.'}`;
  };

  const renderContactActions = (lead: BusinessLead) => {
    const phone = lead.phone?.trim();
    const email = displayAccountEmail(lead.email);
    const btnBase =
      'inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors';

    if (isPaymentPending) {
      return (
        <Link
          href={`/pricing?businessId=${businessId}`}
          className={`${btnBase} bg-[#f9b864] text-[#27272A] hover:bg-[#ffcc70]`}
        >
          <HiOutlineRocketLaunch size={12} />
          Activate to unlock
        </Link>
      );
    }

    return (
      <div className="flex flex-wrap gap-1.5">
        {phone && (
          <>
            <a
              href={`tel:${phoneDigits(phone)}`}
              onClick={() => markRead(lead.id)}
              className={`${btnBase} bg-emerald-600 text-white hover:bg-emerald-500`}
            >
              <HiOutlinePhone size={12} />
              Call
            </a>
            <a
              href={whatsappLink(phone, contactMessage(lead))}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => markRead(lead.id)}
              className={`${btnBase} bg-[#25D366] text-white hover:bg-[#1fb855]`}
            >
              <FaWhatsapp size={12} />
              WhatsApp
            </a>
          </>
        )}
        {email && (
          <a
            href={`mailto:${email}?subject=${encodeURIComponent('Re: Your FinderB enquiry')}&body=${encodeURIComponent(contactMessage(lead))}`}
            onClick={() => markRead(lead.id)}
            className={`${btnBase} border border-zinc-200 bg-white text-zinc-700 hover:border-[#3F3F46]/30 hover:text-[#3F3F46]`}
          >
            <HiOutlineEnvelope size={12} />
            Email
          </a>
        )}
        {!phone && !email && <span className="text-[11px] text-zinc-400">No contact on file</span>}
      </div>
    );
  };

  const renderLeadCard = (lead: BusinessLead) => {
    const enquiry = getLeadEnquiryDisplay(lead);
    const isNew = isNewLead(lead);

    return (
      <article
        key={lead.id}
        className={`rounded-lg border bg-white px-3.5 py-3 ${
          isNew ? 'border-amber-300' : 'border-zinc-200'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold tracking-normal ${
              isNew ? 'bg-amber-100 text-amber-950' : 'bg-zinc-100 text-zinc-700'
            }`}
          >
            {initials(lead.name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h4 className="min-w-0 flex-1 truncate text-sm font-semibold tracking-normal text-zinc-900">
                {maskName(lead.name, isPaymentPending)}
              </h4>
              <span className="shrink-0 text-xs tracking-normal text-zinc-400">
                {formatRelativeTime(lead.created_at)}
              </span>
              {variant === 'leads' ? <LeadIdCopy id={lead.id} /> : null}
            </div>
            <p className="mt-1 truncate text-sm tracking-normal text-zinc-600">{enquiry.primary}</p>
            {enquiry.secondary ? (
              <p className="mt-0.5 line-clamp-2 text-sm tracking-normal text-zinc-500">
                {enquiry.secondary}
              </p>
            ) : null}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <LeadSourceBadge source={leadSourceOf(lead)} />
              <span
                className={`inline-flex rounded-md border px-1.5 py-0.5 text-[11px] font-medium tracking-normal ${leadPipelineClassName(lead.status)}`}
              >
                {leadPipelineOf(lead)}
              </span>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 border-t border-zinc-100 pt-3">
          {!isPaymentPending && canEdit ? (
            <label className="mr-auto inline-flex items-center gap-1.5 text-xs tracking-normal text-zinc-500">
              Status
              <select
                value={leadPipelineOf(lead)}
                disabled={updatingId === lead.id}
                onChange={(event) => void handleSetStatus(lead.id, event.target.value)}
                className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium tracking-normal text-zinc-800 outline-none"
              >
                {LEAD_PIPELINE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {!isPaymentPending && canEdit && isNew ? (
            <button
              type="button"
              disabled={updatingId === lead.id}
              onClick={() => handleMarkContacted(lead.id)}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1.5 text-xs font-medium tracking-normal text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
            >
              <HiOutlineCheckCircle size={12} />
              {updatingId === lead.id ? 'Saving…' : 'Contacted'}
            </button>
          ) : null}
          {renderContactActions(lead)}
        </div>
      </article>
    );
  };

  const renderLeadList = (
    type: LeadTab,
    items: BusinessLead[],
    options?: { limit?: number; emptyTitle: string; emptyHint: string; onLoadMore?: () => void }
  ) => {
    const limit = options?.limit;
    const visible = limit ? items.slice(0, limit) : items;
    const isJob = type === 'jobs';
    const Icon = isJob ? HiOutlineBriefcase : HiOutlineBuildingStorefront;

    if (visible.length === 0) {
      return (
        <div className={`${dashboard.panel} px-4 py-8 text-center`}>
          <Icon size={22} className="mx-auto text-zinc-300" />
          <p className="mt-2 text-sm font-medium tracking-normal text-zinc-700">
            {options?.emptyTitle}
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {visible.map(renderLeadCard)}
        {options?.onLoadMore && limit && items.length > limit ? (
          <button
            type="button"
            onClick={options.onLoadMore}
            className="text-sm font-medium tracking-normal text-zinc-700 hover:underline"
          >
            Load more ({items.length - limit} left)
          </button>
        ) : null}
      </div>
    );
  };

  if (loading) {
    return (
      <div className={`${dashboard.panel} flex items-center justify-center gap-3 px-4 py-10`}>
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700" />
        <p className="text-sm tracking-normal text-zinc-500">Loading enquiries…</p>
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="space-y-4">
        {variant === 'overview' ? (
          <>
            <section className="space-y-2">
              <h2 className="text-base font-semibold tracking-normal text-zinc-900">
                Business enquiries
              </h2>
              <div className={`${dashboard.panel} px-4 py-8 text-center`}>
                <p className="text-sm tracking-normal text-zinc-500">No business enquiries yet</p>
              </div>
            </section>
            <section className="space-y-2">
              <h2 className="text-base font-semibold tracking-normal text-zinc-900">
                Job applications
              </h2>
              <div className={`${dashboard.panel} px-4 py-8 text-center`}>
                <p className="text-sm tracking-normal text-zinc-500">No job applications yet</p>
              </div>
            </section>
          </>
        ) : (
          <div className={`${dashboard.panel} px-4 py-10 text-center`}>
            <HiOutlineCursorArrowRays size={24} className="mx-auto text-zinc-300" />
            <p className="mt-3 text-sm font-medium tracking-normal text-zinc-800">No leads yet</p>
            {businessProfilePath ? (
              <Link
                href={businessProfilePath}
                target="_blank"
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium tracking-normal text-zinc-700 hover:underline"
              >
                View public profile <HiOutlineChevronRight size={14} />
              </Link>
            ) : null}
          </div>
        )}
      </div>
    );
  }

  if (isPaymentPending && variant === 'overview') {
    return (
      <div className="space-y-3">
        <h2 className="text-base font-semibold tracking-normal text-zinc-900">Enquiries</h2>
        <div className={`${dashboard.panel} flex flex-col items-start gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between`}>
          <div>
            <p className="text-2xl font-semibold tracking-normal text-zinc-900">{leads.length}</p>
            <p className="mt-1 text-sm tracking-normal text-zinc-500">
              Upgrade to {getPaidPlansLabel()} to see contact details
            </p>
          </div>
          <Link href={`/pricing?businessId=${businessId}`} className={dashboard.btnPrimary}>
            <HiOutlineRocketLaunch size={16} />
            Choose plan
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {variant === 'leads' && (
        <>
          {isPaymentPending && (
            <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold tracking-normal text-zinc-900">
                  You have enquiries waiting
                </p>
                <p className="mt-0.5 text-sm tracking-normal text-zinc-600">
                  Upgrade to {getPaidPlansLabel()} to unlock contact details for {leads.length} lead
                  {leads.length === 1 ? '' : 's'}.
                </p>
              </div>
              <Link href={`/pricing?businessId=${businessId}`} className={`shrink-0 ${dashboard.btnPrimary}`}>
                <HiOutlineRocketLaunch size={14} />
                Unlock leads
              </Link>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <LeadStatChip label="Total leads" value={leads.length} accent="navy" />
            <LeadStatChip label="To contact" value={totalNew} accent={totalNew > 0 ? 'gold' : undefined} />
            <LeadStatChip label="Direct" value={directLeadCount} />
            <LeadStatChip label="Job apps" value={jobLeads.length} />
          </div>

          <div className={dashboard.segmentGroup}>
            <button
              type="button"
              onClick={() => {
                setActiveTab('business');
                setShown(50);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium tracking-normal transition-colors ${
                activeTab === 'business' ? dashboard.segmentActive : dashboard.segmentInactive
              }`}
            >
              <HiOutlineBuildingStorefront size={13} />
              Business enquiries
              <span className="text-zinc-500">{businessLeads.length}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('jobs');
                setShown(50);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium tracking-normal transition-colors ${
                activeTab === 'jobs' ? dashboard.segmentActive : dashboard.segmentInactive
              }`}
            >
              <HiOutlineBriefcase size={13} />
              Job applications
              <span className="text-zinc-500">{jobLeads.length}</span>
            </button>
          </div>
        </>
      )}

      {variant === 'overview' ? (
        <div className="space-y-6">
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold tracking-normal text-zinc-900">
                Business enquiries
              </h2>
              {businessLeads.length > 0 ? (
                <span className="text-xs tracking-normal text-zinc-400">{businessLeads.length}</span>
              ) : null}
            </div>
            {renderLeadList('business', businessLeads, {
              limit: overviewBusinessLimit,
              emptyTitle: 'No business enquiries yet',
              emptyHint: '',
            })}
          </section>
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold tracking-normal text-zinc-900">
                Job applications
              </h2>
              {jobLeads.length > 0 ? (
                <span className="text-xs tracking-normal text-zinc-400">{jobLeads.length}</span>
              ) : null}
            </div>
            {renderLeadList('jobs', jobLeads, {
              limit: overviewJobLimit,
              emptyTitle: 'No job applications yet',
              emptyHint: '',
            })}
          </section>
          {hasMoreOverviewLeads ? (
            <div className="flex justify-end">
              <Link
                href="/business/dashboard?tab=leads"
                className="inline-flex items-center gap-1 text-sm font-medium tracking-normal text-zinc-700 hover:underline"
              >
                View all
                <HiOutlineChevronRight size={14} />
              </Link>
            </div>
          ) : null}
        </div>
      ) : activeTab === 'business' ? (
        renderLeadList('business', businessLeads, {
          limit: shown,
          onLoadMore: () => setShown((count) => count + 50),
          emptyTitle: 'No business enquiries',
          emptyHint: '',
        })
      ) : (
        renderLeadList('jobs', jobLeads, {
          limit: shown,
          onLoadMore: () => setShown((count) => count + 50),
          emptyTitle: 'No job applications',
          emptyHint: '',
        })
      )}
    </div>
  );
}

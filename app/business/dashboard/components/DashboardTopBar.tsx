'use client';

import DashboardAlertsMenu, {
  type DashboardNotification,
} from './DashboardAlertsMenu';

const tabMeta: Record<string, { title: string; description: string }> = {
  overview: {
    title: 'Overview',
    description: 'Performance, readiness, and incoming enquiries at a glance.',
  },
  listings: {
    title: 'My Listing',
    description: 'Preview and manage how customers see your business.',
  },
  leads: {
    title: 'Leads',
    description: 'Respond to FinderB enquiries and job applications.',
  },
  reviews: {
    title: 'Reviews',
    description: 'Read customer feedback and reply on your public listing.',
  },
  jobs: {
    title: 'Jobs',
    description: 'Create and manage open roles for your business.',
  },
  messages: {
    title: 'Messages',
    description: 'Conversations with customers on FinderB.',
  },
  settings: {
    title: 'Settings',
    description: 'Profile, documents, and account preferences.',
  },
  subscription: {
    title: 'My Subscription',
    description: '',
  },
};

type DashboardTopBarProps = {
  activeTab: string;
  unreadCount: number;
  isNotificationsOpen: boolean;
  onNotificationsToggle: () => void;
  onNotificationsClose: () => void;
  onOpenNotification?: (item: DashboardNotification) => void;
  onMarkAllRead?: () => void;
  notifications: DashboardNotification[];
  businessId?: string;
  onOwnershipAnswered?: () => void;
};

export default function DashboardTopBar({
  activeTab,
  unreadCount,
  isNotificationsOpen,
  onNotificationsToggle,
  onNotificationsClose,
  onOpenNotification,
  onMarkAllRead,
  notifications,
  businessId,
  onOwnershipAnswered,
}: DashboardTopBarProps) {
  const meta = tabMeta[activeTab] || { title: activeTab, description: '' };

  return (
    <header className="mb-6 flex flex-col gap-3 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end sm:justify-between md:mb-8">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-normal text-zinc-900 md:text-2xl">
          {meta.title}
        </h1>
        {meta.description ? (
          <p className="mt-1 max-w-2xl text-sm tracking-normal text-zinc-500">{meta.description}</p>
        ) : null}
      </div>

      {/* Desktop only — mobile alerts live in the fixed business navbar. */}
      <div className="relative hidden shrink-0 lg:block">
        <DashboardAlertsMenu
          unreadCount={unreadCount}
          isOpen={isNotificationsOpen}
          onToggle={onNotificationsToggle}
          onClose={onNotificationsClose}
          onOpenNotification={onOpenNotification}
          onMarkAllRead={onMarkAllRead}
          notifications={notifications}
          businessId={businessId}
          onOwnershipAnswered={onOwnershipAnswered}
        />
      </div>
    </header>
  );
}

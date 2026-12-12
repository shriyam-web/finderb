'use server';

import { loadBadgeReports } from '@/lib/businessBadgeState';
import { TEAM_TAB_LOCKED } from '@/lib/businessTeam/teamAccess';
import { resolveBusinessActor } from '@/lib/businessTeam/teamActor.server';
import { hasPublicTrustBadge } from '@/lib/businessVerification';
import { getPublicSupabase } from '@/lib/supabase/public';

export async function getGrowthBadgeDesk(businessId: string) {
  const actor = await resolveBusinessActor(businessId);
  if (!actor.ok) return { success: false as const, error: actor.error };
  if (!actor.isOwner && !actor.access.overview?.view) {
    return { success: false as const, error: TEAM_TAB_LOCKED };
  }

  const supabase = getPublicSupabase();
  const { data, error } = await supabase.from('Business').select('*').eq('id', businessId).maybeSingle();
  if (error || !data) return { success: false as const, error: 'Could not load badge status.' };

  const row = data as Record<string, unknown>;
  let reports: Awaited<ReturnType<typeof loadBadgeReports>> = [];
  try {
    reports = await loadBadgeReports(row);
  } catch {
    reports = [];
  }

  return {
    success: true as const,
    verified: hasPublicTrustBadge(row),
    badges: reports.map((report) => ({
      id: report.id,
      active: report.active,
      detail: report.detail,
    })),
  };
}

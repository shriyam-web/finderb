'use server';

import { TEAM_TAB_LOCKED } from '@/lib/businessTeam/teamAccess';
import { resolveBusinessActor } from '@/lib/businessTeam/teamActor.server';
import {
  positioningDesk,
  submitPositioningRequest,
} from '@/lib/positioningRequests.server';

async function actorCanEnquire(businessId: string) {
  const actor = await resolveBusinessActor(businessId);
  if (!actor.ok) return actor;
  if (!actor.isOwner && !actor.access.overview?.view) {
    return { ok: false as const, error: TEAM_TAB_LOCKED };
  }
  return actor;
}

export async function getPositioningDesk(businessId: string) {
  const actor = await actorCanEnquire(businessId);
  if (!actor.ok) return { success: false as const, error: actor.error };
  return positioningDesk(businessId);
}

export async function sendPositioningEnquiry(
  businessId: string,
  input: {
    kind?: unknown;
    categoryId?: unknown;
    surface?: unknown;
    position?: unknown;
    message?: unknown;
    contactPhone?: unknown;
  },
) {
  const actor = await actorCanEnquire(businessId);
  if (!actor.ok) return { success: false as const, error: actor.error };
  return submitPositioningRequest(businessId, input);
}

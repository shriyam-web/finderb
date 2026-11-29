-- Let the app decide the public green tick without reading payment ids.
-- Starter listings stay unticked; an active paid plan can still show the tick.
grant select (
  "paymentStatus", "selectedPlan", "billingCycle", "planExpiresAt"
) on public."Business" to anon, authenticated;

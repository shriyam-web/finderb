-- FinderB three-tier pricing catalog (Growth / Pro / Priority Plus × monthly/annual).
-- Safe to re-run: merges into site_config JSON and backfills legacy Business.selectedPlan rows.

-- 1) Seed / merge pricing.plans into site_config while preserving contact, features, media, billing.
UPDATE public.site_config
SET
  config = jsonb_set(
    jsonb_set(
      COALESCE(config, '{}'::jsonb),
      '{pricing}',
      COALESCE(config->'pricing', '{}'::jsonb) || jsonb_build_object(
        'growthMonthly', 999,
        'growthMonthlyRetail', 2000,
        'proAnnual', 11988,
        'proAnnualRetail', 42000,
        'plans', jsonb_build_array(
          jsonb_build_object(
            'id', 'growth',
            'name', 'Growth',
            'badge', 'ESSENTIAL',
            'tagline', 'Full power, pay as you grow',
            'cta', 'Get Growth',
            'enabled', true,
            'sortOrder', 1,
            'accent', 'blue',
            'features', COALESCE(config->'pricing'->'plans'->0->'features', '[]'::jsonb),
            'monthly', jsonb_build_object('offerInr', 999, 'retailInr', 2000),
            'annual', jsonb_build_object('offerInr', 7188, 'retailInr', 24000)
          ),
          jsonb_build_object(
            'id', 'pro',
            'name', 'Pro',
            'badge', 'MOST POPULAR',
            'tagline', 'Our best rate — built for serious growth',
            'cta', 'Go Pro',
            'enabled', true,
            'sortOrder', 2,
            'accent', 'green',
            'features', COALESCE(config->'pricing'->'plans'->1->'features', '[]'::jsonb),
            'monthly', jsonb_build_object('offerInr', 1499, 'retailInr', 3500),
            'annual', jsonb_build_object('offerInr', 11988, 'retailInr', 42000)
          ),
          jsonb_build_object(
            'id', 'priority_plus',
            'name', 'Priority Plus',
            'badge', 'FLAGSHIP',
            'tagline', 'Maximum visibility for ambitious brands',
            'cta', 'Get Priority Plus',
            'enabled', true,
            'sortOrder', 3,
            'accent', 'purple',
            'features', COALESCE(config->'pricing'->'plans'->2->'features', '[]'::jsonb),
            'monthly', jsonb_build_object('offerInr', 2999, 'retailInr', 6000),
            'annual', jsonb_build_object('offerInr', 21588, 'retailInr', 72000)
          )
        )
      )
    ),
    '{billing,razorpayPlanIds}',
    COALESCE(config->'billing'->'razorpayPlanIds', '{}'::jsonb),
    true
  ),
  updated_at = NOW()
WHERE id = 'finderb';

-- 2) Legacy migration: selectedPlan=`pro` + monthly meant Growth marketing tier.
UPDATE public."Business"
SET "selectedPlan" = 'growth',
    "updatedAt" = NOW()
WHERE LOWER(COALESCE("selectedPlan", '')) = 'pro'
  AND LOWER(COALESCE("billingCycle", '')) = 'monthly';

-- Script seed DEV idempotent : forfait SaaS + abonnement actif pour LYCEE-DAKAR
-- Respecte la Row-Level Security (RLS) via app.current_tenant_id et le journal immuable subscription_events.
-- Usage :
--   Get-Content scripts/seed-dev-subscription.sql | docker exec -i infra-postgres-1 psql -U ecole -d ecole -v ON_ERROR_STOP=1

BEGIN;

-- 1. Contexte plateforme (current_tenant_id() IS NULL) pour le catalogue global subscription_plans
SELECT set_config('app.current_tenant_id', '', true);

INSERT INTO subscription_plans (
    code,
    name,
    description,
    monthly_price_xof,
    yearly_price_xof,
    max_students,
    max_users,
    max_storage_mb,
    trial_days,
    active
)
VALUES (
    'DEV-STANDARD',
    'Forfait Établissement Dev',
    'Forfait de développement local pour les tests fonctionnels (montants en FCFA / XOF).',
    25000,
    250000,
    1000,
    50,
    5120,
    14,
    TRUE
)
ON CONFLICT (code) DO NOTHING;

-- 2. Abonnement actif + événement initial ACTIVATED pour l'établissement LYCEE-DAKAR (idempotent)
DO $$
DECLARE
    v_school_id UUID;
    v_plan_id UUID;
    v_plan_yearly_price BIGINT;
    v_plan_max_students INTEGER;
    v_plan_max_users INTEGER;
    v_plan_max_storage_mb INTEGER;
    v_existing_sub_id UUID;
    v_sub_id UUID;
    v_now TIMESTAMPTZ := now();
BEGIN
    SELECT id INTO v_school_id
      FROM schools
     WHERE code = 'LYCEE-DAKAR';

    IF v_school_id IS NULL THEN
        RAISE EXCEPTION 'Établissement LYCEE-DAKAR introuvable dans schools.';
    END IF;

    SELECT id, yearly_price_xof, max_students, max_users, max_storage_mb
      INTO v_plan_id, v_plan_yearly_price, v_plan_max_students, v_plan_max_users, v_plan_max_storage_mb
      FROM subscription_plans
     WHERE code = 'DEV-STANDARD';

    IF v_plan_id IS NULL THEN
        RAISE EXCEPTION 'Forfait DEV-STANDARD introuvable dans subscription_plans.';
    END IF;

    -- Active le contexte RLS du tenant pour les écritures isolées par tenant_id
    PERFORM set_config('app.current_tenant_id', v_school_id::text, true);

    SELECT id INTO v_existing_sub_id
      FROM subscriptions
     WHERE tenant_id = v_school_id
       AND status IN ('TRIAL', 'ACTIVE', 'PAST_DUE')
     LIMIT 1;

    IF v_existing_sub_id IS NULL THEN
        INSERT INTO subscriptions (
            tenant_id,
            plan_id,
            status,
            billing_cycle,
            amount_xof,
            max_students,
            max_users,
            max_storage_mb,
            starts_at,
            ends_at,
            status_reason
        )
        VALUES (
            v_school_id,
            v_plan_id,
            'ACTIVE',
            'YEARLY',
            v_plan_yearly_price,
            v_plan_max_students,
            v_plan_max_users,
            v_plan_max_storage_mb,
            v_now - INTERVAL '1 day',
            v_now + INTERVAL '1 year',
            'Seed développement local'
        )
        RETURNING id INTO v_sub_id;

        INSERT INTO subscription_events (
            tenant_id,
            subscription_id,
            sequence_no,
            event_type,
            previous_status,
            new_status,
            plan_id,
            amount_xof,
            effective_max_students,
            effective_max_users,
            effective_max_storage_mb,
            reason,
            occurred_at
        )
        VALUES (
            v_school_id,
            v_sub_id,
            1,
            'ACTIVATED',
            NULL,
            'ACTIVE',
            v_plan_id,
            v_plan_yearly_price,
            v_plan_max_students,
            v_plan_max_users,
            v_plan_max_storage_mb,
            'Seed développement local',
            v_now
        );

        RAISE NOTICE 'Abonnement ACTIVE créé pour LYCEE-DAKAR (subscription_id=%).', v_sub_id;
    ELSE
        RAISE NOTICE 'Abonnement ouvert déjà présent pour LYCEE-DAKAR (subscription_id=%), aucune modification.', v_existing_sub_id;
    END IF;
END
$$;

COMMIT;

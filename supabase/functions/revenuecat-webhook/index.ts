// Webhook do RevenueCat → tabela public.subscriptions.
// Configure no RevenueCat: Integrations → Webhooks → URL desta função e o
// header Authorization com o mesmo valor do secret REVENUECAT_WEBHOOK_AUTH.
import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const AUTH = Deno.env.get('REVENUECAT_WEBHOOK_AUTH');

const STATUS_BY_EVENT: Record<string, string> = {
  INITIAL_PURCHASE: 'active',
  RENEWAL: 'active',
  PRODUCT_CHANGE: 'active',
  UNCANCELLATION: 'active',
  SUBSCRIPTION_EXTENDED: 'active',
  TEMPORARY_ENTITLEMENT_GRANT: 'active',
  CANCELLATION: 'cancelled',
  BILLING_ISSUE: 'billing_issue',
  EXPIRATION: 'expired',
  SUBSCRIPTION_PAUSED: 'expired',
};

Deno.serve(async (req) => {
  if (!AUTH || req.headers.get('Authorization') !== AUTH) {
    return new Response('unauthorized', { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const event = body?.event;
  if (!event?.app_user_id) return new Response('bad request', { status: 400 });

  let status = STATUS_BY_EVENT[event.type];
  if (!status) return new Response('ignored', { status: 200 });
  if (status === 'active' && event.period_type === 'TRIAL') status = 'trialing';

  const { error } = await supabase.from('subscriptions').upsert({
    user_id: event.app_user_id,
    status,
    entitlement: event.entitlement_ids?.[0] ?? 'premium',
    product_id: event.product_id ?? null,
    expires_at: event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null,
    will_renew: status === 'active' || status === 'trialing',
    updated_at: new Date().toISOString(),
  });
  if (error) return new Response(error.message, { status: 500 });
  return new Response('ok', { status: 200 });
});

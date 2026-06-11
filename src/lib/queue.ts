import { createClient } from './supabase'
import type { QueueEntry, Shop, ShopSession } from '@/types'

const AVG_HAIRCUT_MINUTES = 18

export async function getShopBySlug(slug: string): Promise<Shop | null> {
  const supabase = createClient()
  const { data } = await supabase
    .from('shops')
    .select('*')
    .eq('slug', slug)
    .single()
  return data
}

export async function getQueueEntries(shopId: string): Promise<QueueEntry[]> {
  const supabase = createClient()
  const { data } = await supabase
    .from('queue_entries')
    .select('*')
    .eq('shop_id', shopId)
    .order('queue_number', { ascending: true })
  return data ?? []
}

export async function getShopSession(shopId: string): Promise<ShopSession | null> {
  const supabase = createClient()
  const { data } = await supabase
    .from('shop_sessions')
    .select('*')
    .eq('shop_id', shopId)
    .single()
  return data
}

export async function joinQueue(
  shopId: string,
  haircutType: string,
  alertMinutes: number,
  contactNumber?: string,
  alertTurns?: number
): Promise<{ queueNumber: number; token: string }> {
  const supabase = createClient()

  // Get current max queue number for this shop
  const { data: existing } = await supabase
    .from('queue_entries')
    .select('queue_number')
    .eq('shop_id', shopId)
    .order('queue_number', { ascending: false })
    .limit(1)

  const maxNumber = existing && existing.length > 0 ? existing[0].queue_number : 0
  const queueNumber = maxNumber + 1
  const token = crypto.randomUUID()

  const { error } = await supabase.from('queue_entries').insert({
    shop_id: shopId,
    queue_number: queueNumber,
    haircut_type: haircutType,
    status: 'waiting',
    alert_minutes: alertMinutes,
    customer_token: token,
    ...(contactNumber ? { customer_contact: contactNumber } : {}),
    ...(alertTurns != null ? { alert_turns: alertTurns } : {}),
  })

  if (error) throw new Error(error.message)
  return { queueNumber, token }
}

export async function advanceQueue(shopId: string, currentNumber: number): Promise<void> {
  const supabase = createClient()
  const nextNumber = currentNumber + 1

  // Mark current entry as done
  await supabase
    .from('queue_entries')
    .update({ status: 'done', updated_at: new Date().toISOString() })
    .eq('shop_id', shopId)
    .eq('queue_number', currentNumber)

  // Mark next entry as serving
  await supabase
    .from('queue_entries')
    .update({ status: 'serving', updated_at: new Date().toISOString() })
    .eq('shop_id', shopId)
    .eq('queue_number', nextNumber)

  // Advance shop session
  await supabase
    .from('shop_sessions')
    .update({ current_number: nextNumber, updated_at: new Date().toISOString() })
    .eq('shop_id', shopId)
}

export async function markArrived(token: string): Promise<void> {
  const supabase = createClient()
  await supabase
    .from('queue_entries')
    .update({ status: 'arrived', updated_at: new Date().toISOString() })
    .eq('customer_token', token)
}

export async function markNoShow(entryId: string, shopId: string): Promise<void> {
  const supabase = createClient()

  // Get max queue number to assign new slot at end
  const { data: existing } = await supabase
    .from('queue_entries')
    .select('queue_number')
    .eq('shop_id', shopId)
    .order('queue_number', { ascending: false })
    .limit(1)

  const maxNumber = existing && existing.length > 0 ? existing[0].queue_number : 0
  const newNumber = maxNumber + 1

  await supabase
    .from('queue_entries')
    .update({
      status: 'skipped',
      queue_number: newNumber,
      updated_at: new Date().toISOString(),
    })
    .eq('id', entryId)
}

export async function checkAndAlertCustomers(
  shopId: string,
  currentNumber: number
): Promise<void> {
  const supabase = createClient()

  const { data: waitingEntries } = await supabase
    .from('queue_entries')
    .select('*')
    .eq('shop_id', shopId)
    .eq('status', 'waiting')

  if (!waitingEntries) return

  for (const entry of waitingEntries) {
    const aheadCount = entry.queue_number - currentNumber
    const shouldAlert = entry.alert_turns != null
      ? aheadCount <= entry.alert_turns
      : aheadCount * AVG_HAIRCUT_MINUTES <= entry.alert_minutes
    if (shouldAlert) {
      await supabase
        .from('queue_entries')
        .update({ status: 'alerted', updated_at: new Date().toISOString() })
        .eq('id', entry.id)
    }
  }
}

export function estimateWait(aheadCount: number): number {
  return aheadCount * AVG_HAIRCUT_MINUTES
}

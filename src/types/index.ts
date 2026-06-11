export type HaircutType = {
  name: string
  slug: string
  estimatedMinutes: number
}

export const HAIRCUT_TYPES: HaircutType[] = [
  { name: 'Low Taper Fade', slug: 'low-taper-fade', estimatedMinutes: 20 },
  { name: 'High Taper Fade', slug: 'high-taper-fade', estimatedMinutes: 25 },
  { name: 'Skin Fade', slug: 'skin-fade', estimatedMinutes: 22 },
  { name: 'Buzz Cut', slug: 'buzz-cut', estimatedMinutes: 10 },
  { name: 'Classic Cut', slug: 'classic-cut', estimatedMinutes: 15 },
  { name: 'Line Up Only', slug: 'line-up', estimatedMinutes: 8 },
]

export type QueueStatus = 'waiting' | 'alerted' | 'arrived' | 'serving' | 'done' | 'skipped'

export type QueueEntry = {
  id: string
  shop_id: string
  queue_number: number
  haircut_type: string
  status: QueueStatus
  alert_minutes: number
  alert_turns?: number
  customer_token: string
  customer_contact?: string
  created_at: string
  updated_at: string
}

export type ShopSession = {
  id: string
  shop_id: string
  current_number: number
  is_open: boolean
}

export type Shop = {
  id: string
  name: string
  slug: string
}

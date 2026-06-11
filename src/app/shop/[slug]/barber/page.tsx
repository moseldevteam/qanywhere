'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import {
  getShopBySlug,
  getQueueEntries,
  getShopSession,
  advanceQueue,
  markNoShow,
  checkAndAlertCustomers,
} from '@/lib/queue'
import QueueListItem from '@/components/QueueListItem'
import type { Shop, ShopSession, QueueEntry } from '@/types'
import { HAIRCUT_TYPES } from '@/types'
import { ChevronRight, WifiOff, Scissors } from 'lucide-react'

interface PageProps {
  params: { slug: string }
}

export default function BarberPage({ params }: PageProps) {
  const { slug } = params
  const [shop, setShop] = useState<Shop | null>(null)
  const [session, setSession] = useState<ShopSession | null>(null)
  const [entries, setEntries] = useState<QueueEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [advancing, setAdvancing] = useState(false)
  const [connected, setConnected] = useState(true)

  const load = useCallback(async () => {
    const shopData = await getShopBySlug(slug)
    if (!shopData) { setNotFound(true); setLoading(false); return }
    setShop(shopData)
    const [sessionData, entriesData] = await Promise.all([
      getShopSession(shopData.id),
      getQueueEntries(shopData.id),
    ])
    setSession(sessionData)
    setEntries(entriesData)
    setLoading(false)
  }, [slug])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!shop) return
    const supabase = createClient()
    const channel = supabase
      .channel(`barber-${shop.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue_entries', filter: `shop_id=eq.${shop.id}` },
        (payload) => {
          setEntries((prev) => {
            if (payload.eventType === 'INSERT') return [...prev, payload.new as QueueEntry].sort((a, b) => a.queue_number - b.queue_number)
            if (payload.eventType === 'UPDATE') return prev.map((e) => e.id === payload.new.id ? payload.new as QueueEntry : e)
            if (payload.eventType === 'DELETE') return prev.filter((e) => e.id !== payload.old.id)
            return prev
          })
        }
      )
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'shop_sessions', filter: `shop_id=eq.${shop.id}` },
        (payload) => { setSession(payload.new as ShopSession) }
      )
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED')
      })
    return () => { supabase.removeChannel(channel) }
  }, [shop])

  async function handleAdvance() {
    if (!shop || !session) return
    setAdvancing(true)
    await advanceQueue(shop.id, session.current_number)
    const nextNumber = session.current_number + 1
    await checkAndAlertCustomers(shop.id, nextNumber)
    setAdvancing(false)
  }

  async function handleNoShow(entryId: string) {
    if (!shop) return
    await markNoShow(entryId, shop.id)
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-blue-600 border-t-transparent" />
          <p className="text-sm text-gray-400">Loading panel…</p>
        </div>
      </main>
    )
  }

  if (notFound || !shop || !session) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-4xl mb-3">✂️</p>
          <h1 className="text-xl font-semibold text-gray-900 mb-1">Shop not found</h1>
          <p className="text-sm text-gray-400">Check your barber panel URL.</p>
        </div>
      </main>
    )
  }

  const currentNumber = session.current_number
  const currentEntry = entries.find((e) => e.queue_number === currentNumber && e.status === 'serving')
  const currentHaircut = currentEntry ? HAIRCUT_TYPES.find((h) => h.slug === currentEntry.haircut_type) : null
  const queueList = entries
    .filter((e) => ['waiting', 'alerted', 'arrived'].includes(e.status))
    .sort((a, b) => {
      // Arrived first, then by queue number
      if (a.status === 'arrived' && b.status !== 'arrived') return -1
      if (b.status === 'arrived' && a.status !== 'arrived') return 1
      return a.queue_number - b.queue_number
    })
  const nextEntry = entries.find((e) => e.queue_number === currentNumber + 1)

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-sm mx-auto px-4 py-6 space-y-4">
        {/* Connection banner */}
        {!connected && (
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-700">
            <WifiOff className="h-3.5 w-3.5 flex-shrink-0" />
            Reconnecting to live queue…
          </div>
        )}

        {/* Header */}
        <div>
          <p className="text-xs font-medium text-gray-400 uppercase tracking-widest">{shop.name}</p>
          <h1 className="text-xl font-bold text-gray-900">Barber Panel</h1>
        </div>

        {/* Currently serving card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-3">Now serving</p>

          {currentEntry ? (
            <div className="flex items-center gap-4 mb-5">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white">
                <span className="text-xl font-bold">#{String(currentNumber).padStart(2, '0')}</span>
              </div>
              <div>
                <p className="text-lg font-bold text-gray-900">{currentHaircut?.name ?? currentEntry.haircut_type}</p>
                <p className="text-sm text-gray-400">~{currentHaircut?.estimatedMinutes ?? 18} min service</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 mb-5 py-2">
              <Scissors className="h-6 w-6 text-gray-300" />
              <p className="text-sm text-gray-400">No one being served right now</p>
            </div>
          )}

          {/* Next up preview */}
          {nextEntry && (
            <div className="mb-4 flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-2.5 text-sm text-gray-500">
              <ChevronRight className="h-4 w-4 text-gray-400" />
              <span>Up next: <span className="font-semibold text-gray-700">#{String(nextEntry.queue_number).padStart(2, '0')}</span> — {HAIRCUT_TYPES.find(h => h.slug === nextEntry.haircut_type)?.name ?? nextEntry.haircut_type}</span>
            </div>
          )}

          <button
            onClick={handleAdvance}
            disabled={advancing}
            className="w-full rounded-xl bg-blue-600 py-4 text-base font-semibold text-white shadow-sm hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-50"
          >
            {advancing ? 'Advancing…' : 'Done — Next customer ✓'}
          </button>
        </div>

        {/* Queue stats */}
        <div className="grid grid-cols-3 gap-3">
          {(['waiting', 'arrived', 'alerted'] as const).map((status) => {
            const count = entries.filter((e) => e.status === status).length
            const labels: Record<string, string> = { waiting: 'Waiting', arrived: 'Arrived', alerted: 'Alerted' }
            const colors: Record<string, string> = { waiting: 'text-blue-600', arrived: 'text-green-600', alerted: 'text-amber-600' }
            return (
              <div key={status} className="bg-white rounded-2xl border border-gray-100 p-3 shadow-sm text-center">
                <p className={`text-2xl font-bold ${colors[status]}`}>{count}</p>
                <p className="text-xs text-gray-400 mt-0.5">{labels[status]}</p>
              </div>
            )
          })}
        </div>

        {/* Queue list */}
        {queueList.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-widest">In queue</p>
            {queueList.map((entry) => (
              <QueueListItem key={entry.id} entry={entry} onNoShow={handleNoShow} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 p-8 shadow-sm text-center">
            <p className="text-3xl mb-2">🎉</p>
            <p className="text-sm font-medium text-gray-700">Queue is empty</p>
            <p className="text-xs text-gray-400 mt-1">All caught up!</p>
          </div>
        )}
      </div>
    </main>
  )
}

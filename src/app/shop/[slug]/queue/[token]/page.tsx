'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { getShopBySlug, getQueueEntries, getShopSession, markArrived, estimateWait } from '@/lib/queue'
import StatusPill from '@/components/StatusPill'
import QueueNumberDisplay from '@/components/QueueNumberDisplay'
import ProgressBar from '@/components/ProgressBar'
import type { Shop, ShopSession, QueueEntry } from '@/types'
import { HAIRCUT_TYPES } from '@/types'
import { WifiOff, Bell, CheckCircle, AlertTriangle, ArrowLeft, Copy, Check } from 'lucide-react'
import Link from 'next/link'

interface PageProps {
  params: { slug: string; token: string }
}

export default function CustomerQueuePage({ params }: PageProps) {
  const { slug, token } = params
  const router = useRouter()
  const [shop, setShop] = useState<Shop | null>(null)
  const [session, setSession] = useState<ShopSession | null>(null)
  const [entry, setEntry] = useState<QueueEntry | null>(null)
  const [allEntries, setAllEntries] = useState<QueueEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [connected, setConnected] = useState(true)
  const [checkingIn, setCheckingIn] = useState(false)
  const [alertDismissed, setAlertDismissed] = useState(false)
  const [copied, setCopied] = useState(false)

  const load = useCallback(async () => {
    const shopData = await getShopBySlug(slug)
    if (!shopData) { setNotFound(true); setLoading(false); return }
    setShop(shopData)

    const [sessionData, entriesData] = await Promise.all([
      getShopSession(shopData.id),
      getQueueEntries(shopData.id),
    ])
    setSession(sessionData)
    setAllEntries(entriesData)
    const myEntry = entriesData.find((e) => e.customer_token === token)
    if (!myEntry) { setNotFound(true); setLoading(false); return }
    setEntry(myEntry)
    setLoading(false)
  }, [slug, token])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!shop) return
    const supabase = createClient()
    const channel = supabase
      .channel(`customer-${token}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue_entries', filter: `shop_id=eq.${shop.id}` },
        (payload) => {
          setAllEntries((prev) => {
            let updated: QueueEntry[]
            if (payload.eventType === 'INSERT') updated = [...prev, payload.new as QueueEntry].sort((a, b) => a.queue_number - b.queue_number)
            else if (payload.eventType === 'UPDATE') updated = prev.map((e) => e.id === payload.new.id ? payload.new as QueueEntry : e)
            else if (payload.eventType === 'DELETE') updated = prev.filter((e) => e.id !== payload.old.id)
            else updated = prev
            const myEntry = updated.find((e) => e.customer_token === token)
            if (myEntry) setEntry(myEntry)
            return updated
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
  }, [shop, token])

  async function handleCopyLink() {
    await navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleCheckIn() {
    if (!entry) return
    setCheckingIn(true)
    await markArrived(token)
    setCheckingIn(false)
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-blue-600 border-t-transparent" />
          <p className="text-sm text-gray-400">Loading your spot…</p>
        </div>
      </main>
    )
  }

  if (notFound || !shop || !entry) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-4xl mb-3">🔍</p>
          <h1 className="text-xl font-semibold text-gray-900 mb-1">Queue not found</h1>
          <p className="text-sm text-gray-400 mb-4">It may have expired or the link is incorrect.</p>
          <Link href={`/shop/${slug}`} className="text-sm font-medium text-blue-600 hover:underline">
            ← Back to queue
          </Link>
        </div>
      </main>
    )
  }

  const currentNumber = session?.current_number ?? 0
  const activeEntries = allEntries.filter((e) => ['waiting', 'alerted', 'arrived', 'serving'].includes(e.status))
  const aheadCount = activeEntries.filter((e) => e.queue_number < entry.queue_number && e.status !== 'done' && e.status !== 'skipped').length
  const waitMinutes = estimateWait(aheadCount)
  const totalWaiting = activeEntries.length
  const haircut = HAIRCUT_TYPES.find((h) => h.slug === entry.haircut_type)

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
        <div className="flex items-center justify-between">
          <Link href={`/shop/${slug}`} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors">
            <ArrowLeft className="h-4 w-4" />
            {shop.name}
          </Link>
          <StatusPill status={entry.status} />
        </div>

        {/* Your number card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col items-center gap-3">
          <QueueNumberDisplay number={entry.queue_number} label="Your number" size="xl" />
          <div className="flex flex-col items-center gap-1">
            <p className="text-sm font-medium text-gray-700">{haircut?.name ?? entry.haircut_type}</p>
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <Bell className="h-3.5 w-3.5" />
              Alert set {entry.alert_minutes} min before your turn
            </div>
          </div>
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-blue-600 transition-colors mt-1"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span className={copied ? 'text-green-500' : ''}>{copied ? 'Link copied!' : 'Copy link to return here'}</span>
          </button>
        </div>

        {/* Conditional status banners */}
        {entry.status === 'alerted' && !alertDismissed && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-800">Your turn is coming up!</p>
                <p className="text-xs text-amber-600 mt-0.5">Start heading back to the shop now.</p>
              </div>
              <button onClick={() => setAlertDismissed(true)} className="text-amber-400 hover:text-amber-600 text-lg leading-none">×</button>
            </div>
          </div>
        )}

        {entry.status === 'arrived' && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-start gap-3">
            <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-green-800">You&apos;re checked in</p>
              <p className="text-xs text-green-600 mt-0.5">The barber knows you&apos;re here. Take a seat.</p>
            </div>
          </div>
        )}

        {entry.status === 'skipped' && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
            <p className="text-sm font-semibold text-red-800 mb-1">You weren&apos;t present</p>
            <p className="text-xs text-red-600 mb-3">You&apos;ve been moved to slot #{String(entry.queue_number).padStart(2, '0')} at the end of the queue.</p>
            <button
              onClick={() => router.refresh()}
              className="text-xs font-medium text-red-700 underline"
            >
              View new position
            </button>
          </div>
        )}

        {entry.status === 'done' && (
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 flex flex-col items-center gap-3">
            <p className="text-3xl">✂️</p>
            <p className="text-sm font-semibold text-gray-800">Your session is complete</p>
            <p className="text-xs text-gray-400">Thanks for visiting {shop.name}!</p>
            <Link
              href={`/shop/${slug}`}
              className="mt-1 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              Join queue again
            </Link>
          </div>
        )}

        {/* Live stats (only when active) */}
        {['waiting', 'alerted'].includes(entry.status) && (
          <>
            <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
              <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-3">Live stats</p>
              <div className="grid grid-cols-3 divide-x divide-gray-100">
                <div className="flex flex-col items-center gap-1 pr-3">
                  <span className="text-xl font-bold text-gray-900">#{String(currentNumber).padStart(2, '0')}</span>
                  <span className="text-xs text-gray-400 text-center">Now serving</span>
                </div>
                <div className="flex flex-col items-center gap-1 px-3">
                  <span className="text-xl font-bold text-gray-900">{aheadCount}</span>
                  <span className="text-xs text-gray-400 text-center">Ahead of you</span>
                </div>
                <div className="flex flex-col items-center gap-1 pl-3">
                  <span className="text-xl font-bold text-gray-900">~{waitMinutes}m</span>
                  <span className="text-xs text-gray-400 text-center">Est. wait</span>
                </div>
              </div>
            </div>

            <ProgressBar aheadCount={aheadCount} totalWaiting={totalWaiting} />
          </>
        )}

        {/* Check-in CTA */}
        {(entry.status === 'alerted' || (entry.status === 'waiting' && aheadCount <= 1)) && (
          <button
            onClick={handleCheckIn}
            disabled={checkingIn}
            className="w-full rounded-xl bg-green-600 py-4 text-base font-semibold text-white shadow-sm hover:bg-green-700 active:scale-95 transition-all disabled:opacity-50"
          >
            {checkingIn ? 'Checking in…' : "I'm here — check me in ✅"}
          </button>
        )}
      </div>
    </main>
  )
}

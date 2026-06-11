'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import { getShopBySlug, getQueueEntries, getShopSession, estimateWait } from '@/lib/queue'
import JoinQueueSheet from '@/components/JoinQueueSheet'
import QueueNumberDisplay from '@/components/QueueNumberDisplay'
import type { Shop, ShopSession, QueueEntry } from '@/types'
import { QrCode, WifiOff, Clock, Users } from 'lucide-react'

interface PageProps {
  params: { slug: string }
}

export default function ShopPage({ params }: PageProps) {
  const { slug } = params
  const [shop, setShop] = useState<Shop | null>(null)
  const [session, setSession] = useState<ShopSession | null>(null)
  const [entries, setEntries] = useState<QueueEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [showJoin, setShowJoin] = useState(false)
  const [showQrModal, setShowQrModal] = useState(false)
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
      .channel(`shop-${shop.id}`)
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

  const currentNumber = session?.current_number ?? 0
  const activeEntries = entries.filter((e) => ['waiting', 'alerted', 'arrived', 'serving'].includes(e.status))
  const waitingCount = entries.filter((e) => e.status === 'waiting' || e.status === 'alerted').length
  const aheadIfJoining = waitingCount
  const waitMinutes = estimateWait(aheadIfJoining)
  const nextThree = entries
    .filter((e) => e.status === 'waiting' || e.status === 'alerted')
    .slice(0, 3)
    .map((e) => e.queue_number)

  const shopUrl = typeof window !== 'undefined' ? window.location.href : ''

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-blue-600 border-t-transparent" />
          <p className="text-sm text-gray-400">Loading queue…</p>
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
          <p className="text-sm text-gray-400">This shop link may have expired or is incorrect.</p>
        </div>
      </main>
    )
  }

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

        {/* Shop header */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-1">Welcome to</p>
              <h1 className="text-xl font-bold text-gray-900">{shop.name}</h1>
            </div>
            <button
              onClick={() => setShowQrModal(true)}
              className="rounded-xl border border-gray-200 p-2 hover:bg-gray-50 transition-colors"
              title="Share / QR"
            >
              <QrCode className="h-5 w-5 text-gray-500" />
            </button>
          </div>

          {/* Now serving */}
          <div className="mt-5 flex flex-col items-center py-5 bg-gray-50 rounded-xl">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`h-2 w-2 rounded-full ${session.is_open ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}
              />
              <p className="text-xs font-medium text-gray-500 uppercase tracking-widest">
                {session.is_open ? 'Open now' : 'Closed'}
              </p>
            </div>
            <p className="text-xs text-gray-400 mb-2">Now serving</p>
            <QueueNumberDisplay number={currentNumber} size="xl" />
          </div>
        </div>

        {/* Queue status card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <div className="grid grid-cols-2 divide-x divide-gray-100 mb-4">
            <div className="flex flex-col items-center gap-1 pr-4">
              <Users className="h-4 w-4 text-gray-400" />
              <span className="text-2xl font-bold text-gray-900">{aheadIfJoining}</span>
              <span className="text-xs text-gray-400 text-center">People ahead if you join</span>
            </div>
            <div className="flex flex-col items-center gap-1 pl-4">
              <Clock className="h-4 w-4 text-gray-400" />
              <span className="text-2xl font-bold text-gray-900">~{waitMinutes}m</span>
              <span className="text-xs text-gray-400 text-center">Est. wait time</span>
            </div>
          </div>

          {nextThree.length > 0 && (
            <>
              <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-2">
                Up next
              </p>
              <div className="flex gap-2">
                {nextThree.map((num) => (
                  <span key={num} className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-semibold text-gray-700">
                    #{String(num).padStart(2, '0')}
                  </span>
                ))}
              </div>
            </>
          )}

          {activeEntries.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-2">Queue is empty — jump right in!</p>
          )}
        </div>

        {/* CTA */}
        <button
          onClick={() => setShowJoin(true)}
          className="w-full rounded-xl bg-blue-600 py-4 text-base font-semibold text-white shadow-sm hover:bg-blue-700 active:scale-95 transition-all"
        >
          Get my queue number ✂️
        </button>

        <p className="text-xs text-center text-gray-400">
          You can leave &mdash; we&apos;ll alert you before your turn
        </p>
      </div>

      {/* Join sheet */}
      {showJoin && (
        <JoinQueueSheet
          shopId={shop.id}
          shopSlug={shop.slug}
          onClose={() => setShowJoin(false)}
        />
      )}

      {/* QR / Share modal */}
      {showQrModal && (
        <>
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={() => setShowQrModal(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full">
              <h2 className="text-lg font-semibold text-gray-900 mb-1">Share this queue</h2>
              <p className="text-xs text-gray-400 mb-4">Show customers this link to scan</p>
              <div className="bg-gray-50 rounded-xl p-4 break-all">
                <p className="font-mono text-sm text-blue-600 text-center leading-relaxed">{shopUrl}</p>
              </div>
              <button
                onClick={() => { navigator.clipboard?.writeText(shopUrl); setShowQrModal(false) }}
                className="mt-4 w-full rounded-xl bg-gray-900 py-3 text-sm font-medium text-white hover:bg-gray-800 transition-colors"
              >
                Copy link
              </button>
            </div>
          </div>
        </>
      )}
    </main>
  )
}

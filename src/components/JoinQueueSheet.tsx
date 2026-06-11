'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import HaircutPicker from './HaircutPicker'
import { joinQueue } from '@/lib/queue'
import { X } from 'lucide-react'

interface Props {
  shopId: string
  shopSlug: string
  onClose: () => void
}

const ALERT_OPTIONS = [5, 10, 15, 20]

export default function JoinQueueSheet({ shopId, shopSlug, onClose }: Props) {
  const router = useRouter()
  const [selectedHaircut, setSelectedHaircut] = useState<string | null>(null)
  const [alertMinutes, setAlertMinutes] = useState(10)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleJoin() {
    if (!selectedHaircut) return
    setLoading(true)
    setError(null)
    try {
      const { token } = await joinQueue(shopId, selectedHaircut, alertMinutes)
      localStorage.setItem(`qanywhere_token_${shopSlug}`, token)
      router.push(`/shop/${shopSlug}/queue/${token}`)
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center animate-in slide-in-from-bottom duration-300">
        <div className="w-full max-w-sm bg-white rounded-t-3xl shadow-2xl pb-safe">
          {/* Handle */}
          <div className="flex justify-center pt-3 pb-1">
            <div className="h-1 w-10 rounded-full bg-gray-200" />
          </div>

          <div className="px-4 pb-8 overflow-y-auto max-h-[85vh]">
            <div className="flex items-center justify-between py-3 mb-2">
              <h2 className="text-lg font-semibold text-gray-900">Get your spot</h2>
              <button
                onClick={onClose}
                className="rounded-full p-1.5 hover:bg-gray-100 transition-colors"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            {/* Haircut picker */}
            <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-2">
              Choose a service
            </p>
            <HaircutPicker selected={selectedHaircut} onSelect={setSelectedHaircut} />

            {/* Alert timing */}
            <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mt-5 mb-2">
              Alert me before my turn
            </p>
            <div className="grid grid-cols-4 gap-2">
              {ALERT_OPTIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setAlertMinutes(mins)}
                  className={`rounded-xl border-2 py-2.5 text-sm font-medium transition-all ${
                    alertMinutes === mins
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>

            {error && (
              <p className="mt-3 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
            )}

            {/* CTA */}
            <button
              onClick={handleJoin}
              disabled={!selectedHaircut || loading}
              className="mt-6 w-full rounded-xl bg-blue-600 py-4 text-base font-semibold text-white transition-all hover:bg-blue-700 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? 'Joining queue…' : 'Join queue'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

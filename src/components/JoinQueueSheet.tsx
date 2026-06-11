'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import HaircutPicker from './HaircutPicker'
import { joinQueue } from '@/lib/queue'
import { X, Copy, Check, ArrowRight } from 'lucide-react'

interface Props {
  shopId: string
  shopSlug: string
  onClose: () => void
}

const ALERT_MINUTES_OPTIONS = [5, 10, 15, 20]
const ALERT_TURNS_OPTIONS = [1, 2, 3, 5]

type AlertMode = 'minutes' | 'turns'
type Step = 'form' | 'confirm'

export default function JoinQueueSheet({ shopId, shopSlug, onClose }: Props) {
  const router = useRouter()
  const [step, setStep] = useState<Step>('form')
  const [selectedHaircut, setSelectedHaircut] = useState<string | null>(null)
  const [alertMode, setAlertMode] = useState<AlertMode>('minutes')
  const [alertMinutes, setAlertMinutes] = useState(10)
  const [alertTurns, setAlertTurns] = useState(2)
  const [contactNumber, setContactNumber] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [queueLink, setQueueLink] = useState('')
  const [queueNumber, setQueueNumber] = useState(0)
  const [copied, setCopied] = useState(false)

  async function handleJoin() {
    if (!selectedHaircut) return
    setLoading(true)
    setError(null)
    try {
      const { token, queueNumber: num } = await joinQueue(
        shopId,
        selectedHaircut,
        alertMode === 'minutes' ? alertMinutes : 0,
        contactNumber.trim() || undefined,
        alertMode === 'turns' ? alertTurns : undefined
      )
      localStorage.setItem(`qanywhere_token_${shopSlug}`, token)
      setQueueLink(`${window.location.origin}/shop/${shopSlug}/queue/${token}`)
      setQueueNumber(num)
      setStep('confirm')
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleCopyLink() {
    await navigator.clipboard.writeText(queueLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleGoToSpot() {
    router.push(queueLink.replace(window.location.origin, ''))
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 animate-in fade-in duration-200"
        onClick={step === 'form' ? onClose : undefined}
      />

      {/* Sheet */}
      <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center animate-in slide-in-from-bottom duration-300">
        <div className="w-full max-w-sm bg-white rounded-t-3xl shadow-2xl pb-safe">
          {/* Handle */}
          <div className="flex justify-center pt-3 pb-1">
            <div className="h-1 w-10 rounded-full bg-gray-200" />
          </div>

          {step === 'form' ? (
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

              {/* Alert mode toggle + options */}
              <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mt-5 mb-2">
                Alert me before my turn
              </p>
              <div className="flex rounded-xl border-2 border-gray-200 p-0.5 mb-3">
                <button
                  type="button"
                  onClick={() => setAlertMode('minutes')}
                  className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
                    alertMode === 'minutes'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  By minutes
                </button>
                <button
                  type="button"
                  onClick={() => setAlertMode('turns')}
                  className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
                    alertMode === 'turns'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  By turns left
                </button>
              </div>

              {alertMode === 'minutes' ? (
                <div className="grid grid-cols-4 gap-2">
                  {ALERT_MINUTES_OPTIONS.map((mins) => (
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
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {ALERT_TURNS_OPTIONS.map((turns) => (
                    <button
                      key={turns}
                      type="button"
                      onClick={() => setAlertTurns(turns)}
                      className={`rounded-xl border-2 py-2.5 text-sm font-medium transition-all ${
                        alertTurns === turns
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      {turns === 1 ? '1 turn' : `${turns} turns`}
                    </button>
                  ))}
                </div>
              )}

              {/* Contact number */}
              <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mt-5 mb-2">
                Contact number <span className="normal-case text-gray-300">(optional)</span>
              </p>
              <input
                type="tel"
                inputMode="tel"
                placeholder="e.g. 011-1234 5678"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-sm text-gray-800 placeholder-gray-300 focus:border-blue-500 focus:outline-none transition-colors"
              />
              <p className="mt-1.5 text-xs text-gray-400">
                So the barber can reach you if needed.
              </p>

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
          ) : (
            <div className="px-4 pb-8">
              <div className="py-3 mb-2 text-center">
                <h2 className="text-lg font-semibold text-gray-900">You&apos;re in!</h2>
                <p className="text-sm text-gray-400 mt-0.5">Queue #{String(queueNumber).padStart(2, '0')}</p>
              </div>

              {/* Link share card */}
              <div className="bg-gray-50 rounded-2xl border border-gray-100 p-4 mb-4">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-3">
                  Your queue link
                </p>
                <p className="text-xs text-gray-500 break-all mb-3 leading-relaxed">{queueLink}</p>
                <button
                  onClick={handleCopyLink}
                  className={`w-full flex items-center justify-center gap-2 rounded-xl border-2 py-3 text-sm font-semibold transition-all ${
                    copied
                      ? 'border-green-400 bg-green-50 text-green-700'
                      : 'border-blue-200 bg-blue-50 text-blue-700 hover:border-blue-400'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy link
                    </>
                  )}
                </button>
                <p className="text-xs text-gray-400 text-center mt-2">
                  Share this link to track your position anytime.
                </p>
              </div>

              <button
                onClick={handleGoToSpot}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 text-base font-semibold text-white hover:bg-blue-700 active:scale-95 transition-all"
              >
                Go to my spot
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

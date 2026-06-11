'use client'
import { HAIRCUT_TYPES, type QueueEntry } from '@/types'
import StatusPill from './StatusPill'
import { Clock, UserX } from 'lucide-react'

interface Props {
  entry: QueueEntry
  onNoShow: (entryId: string) => void
}

export default function QueueListItem({ entry, onNoShow }: Props) {
  const haircut = HAIRCUT_TYPES.find((h) => h.slug === entry.haircut_type)
  const isArrived = entry.status === 'arrived'

  return (
    <div
      className={`bg-white rounded-2xl border p-4 shadow-sm transition-all ${
        isArrived ? 'border-green-300 bg-green-50' : 'border-gray-100'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold text-gray-900 tabular-nums w-10">
            #{String(entry.queue_number).padStart(2, '0')}
          </span>
          <div>
            <p className="text-sm font-medium text-gray-900">{haircut?.name ?? entry.haircut_type}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <StatusPill status={entry.status} />
              {haircut && (
                <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                  <Clock className="h-3 w-3" />
                  ~{haircut.estimatedMinutes}m
                </span>
              )}
            </div>
          </div>
        </div>
        {(entry.status === 'waiting' || entry.status === 'alerted') && (
          <button
            onClick={() => onNoShow(entry.id)}
            className="flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <UserX className="h-3.5 w-3.5" />
            No-show
          </button>
        )}
      </div>
    </div>
  )
}

import type { QueueStatus } from '@/types'

const CONFIG: Record<QueueStatus, { label: string; classes: string; dot?: string }> = {
  waiting:  { label: 'Waiting',            classes: 'bg-blue-100 text-blue-700',   dot: 'bg-blue-400' },
  alerted:  { label: 'Almost your turn',   classes: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  arrived:  { label: 'Checked in',         classes: 'bg-green-100 text-green-700', dot: 'bg-green-500' },
  serving:  { label: 'Now serving',        classes: 'bg-blue-600 text-white',       dot: 'bg-white' },
  skipped:  { label: 'Missed — rescheduled', classes: 'bg-red-100 text-red-700',   dot: 'bg-red-400' },
  done:     { label: 'Done',               classes: 'bg-gray-100 text-gray-500',   dot: 'bg-gray-400' },
}

export default function StatusPill({ status }: { status: QueueStatus }) {
  const { label, classes, dot } = CONFIG[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${classes}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${dot} ${status === 'alerted' ? 'animate-pulse' : ''}`}
      />
      {label}
    </span>
  )
}

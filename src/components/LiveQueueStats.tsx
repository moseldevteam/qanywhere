import { estimateWait } from '@/lib/queue'
import { Clock, Users, Scissors } from 'lucide-react'

interface Props {
  currentNumber: number
  aheadCount: number
}

export default function LiveQueueStats({ currentNumber, aheadCount }: Props) {
  const waitMinutes = estimateWait(aheadCount)
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
      <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-3">Live Queue</p>
      <div className="grid grid-cols-3 divide-x divide-gray-100">
        <div className="flex flex-col items-center gap-1 pr-3">
          <Scissors className="h-4 w-4 text-blue-500" />
          <span className="text-xl font-bold text-gray-900">#{String(currentNumber).padStart(2, '0')}</span>
          <span className="text-xs text-gray-400 text-center">Now serving</span>
        </div>
        <div className="flex flex-col items-center gap-1 px-3">
          <Users className="h-4 w-4 text-gray-400" />
          <span className="text-xl font-bold text-gray-900">{aheadCount}</span>
          <span className="text-xs text-gray-400 text-center">Ahead of you</span>
        </div>
        <div className="flex flex-col items-center gap-1 pl-3">
          <Clock className="h-4 w-4 text-gray-400" />
          <span className="text-xl font-bold text-gray-900">~{waitMinutes}m</span>
          <span className="text-xs text-gray-400 text-center">Est. wait</span>
        </div>
      </div>
    </div>
  )
}

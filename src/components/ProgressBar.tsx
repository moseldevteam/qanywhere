interface Props {
  aheadCount: number
  totalWaiting: number
}

export default function ProgressBar({ aheadCount, totalWaiting }: Props) {
  const total = totalWaiting + 1
  const position = total - aheadCount
  const pct = total <= 1 ? 100 : Math.round((position / total) * 100)

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
      <div className="flex justify-between items-center mb-2">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-widest">Queue position</p>
        <span className="text-xs font-medium text-blue-600">{pct}% there</span>
      </div>
      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-600 rounded-full transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-gray-400 mt-2">
        {aheadCount === 0 ? "You're next!" : `${aheadCount} ${aheadCount === 1 ? 'person' : 'people'} ahead of you`}
      </p>
    </div>
  )
}

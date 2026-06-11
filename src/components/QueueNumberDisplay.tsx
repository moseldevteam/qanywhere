interface Props {
  number: number
  label?: string
  size?: 'lg' | 'xl'
}

export default function QueueNumberDisplay({ number, label, size = 'xl' }: Props) {
  return (
    <div className="flex flex-col items-center gap-1">
      {label && (
        <span className="text-xs font-medium text-gray-400 uppercase tracking-widest">{label}</span>
      )}
      <span
        className={`font-bold tracking-tight text-gray-900 ${
          size === 'xl' ? 'text-7xl' : 'text-5xl'
        }`}
      >
        #{String(number).padStart(2, '0')}
      </span>
    </div>
  )
}

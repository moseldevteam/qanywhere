'use client'
import { HAIRCUT_TYPES } from '@/types'

interface Props {
  selected: string | null
  onSelect: (slug: string) => void
}

export default function HaircutPicker({ selected, onSelect }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {HAIRCUT_TYPES.map((haircut) => {
        const isSelected = selected === haircut.slug
        return (
          <button
            key={haircut.slug}
            type="button"
            onClick={() => onSelect(haircut.slug)}
            className={`rounded-xl border-2 p-3 text-left transition-all ${
              isSelected
                ? 'border-blue-600 bg-blue-50'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <p className={`text-sm font-medium ${isSelected ? 'text-blue-700' : 'text-gray-900'}`}>
              {haircut.name}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">~{haircut.estimatedMinutes} min</p>
          </button>
        )
      })}
    </div>
  )
}

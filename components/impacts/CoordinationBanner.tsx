interface CoordinationBannerProps {
  coordinationLevel: string
  notes: string | null
}

const levelConfig: Record<string, { bg: string; border: string; text: string; label: string }> = {
  LOW: {
    bg: 'bg-green-50',
    border: 'border-green-200',
    text: 'text-green-800',
    label: 'Low Coordination',
  },
  MODERATE: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-800',
    label: 'Moderate Coordination',
  },
  HIGH: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-800',
    label: 'High Coordination',
  },
}

export default function CoordinationBanner({ coordinationLevel, notes }: CoordinationBannerProps) {
  const config = levelConfig[coordinationLevel] ?? levelConfig['MODERATE']

  return (
    <div className={['rounded-lg border p-5', config.bg, config.border].join(' ')}>
      <div className="flex items-center gap-2 mb-2">
        <div
          className={[
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold',
            config.bg,
            config.text,
          ].join(' ')}
        >
          <span
            className={[
              'inline-block h-2 w-2 rounded-full',
              coordinationLevel === 'LOW'
                ? 'bg-green-500'
                : coordinationLevel === 'HIGH'
                ? 'bg-red-500'
                : 'bg-amber-500',
            ].join(' ')}
          />
          {config.label}
        </div>
      </div>
      {notes && (
        <p className={['text-sm leading-relaxed', config.text].join(' ')}>{notes}</p>
      )}
    </div>
  )
}

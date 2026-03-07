interface ConfidenceBadgeProps {
  score: number
}

export default function ConfidenceBadge({ score }: ConfidenceBadgeProps) {
  const percentage = Math.round(score * 100)

  let colorClasses: string
  let label: string

  if (score >= 0.8) {
    colorClasses = 'bg-green-100 text-green-700'
    label = 'High'
  } else if (score >= 0.5) {
    colorClasses = 'bg-yellow-100 text-yellow-800'
    label = 'Medium'
  } else {
    colorClasses = 'bg-red-100 text-red-700'
    label = 'Low'
  }

  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        colorClasses,
      ].join(' ')}
      title={`Confidence: ${percentage}%`}
    >
      {label} ({percentage}%)
    </span>
  )
}

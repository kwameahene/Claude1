interface WorkflowProgressProps {
  currentStep: 1 | 2 | 3 | 4
}

const steps = [
  { number: 1, label: 'Source Upload' },
  { number: 2, label: 'Requirement Review' },
  { number: 3, label: 'Impact & Coordination' },
  { number: 4, label: 'Solution & Tasks' },
]

export default function WorkflowProgress({ currentStep }: WorkflowProgressProps) {
  return (
    <nav aria-label="Workflow progress" className="bg-white border-b border-gray-200 px-6 py-4">
      <ol className="flex items-center gap-0">
        {steps.map((step, index) => {
          const isCompleted = step.number < currentStep
          const isCurrent = step.number === currentStep
          const isPending = step.number > currentStep
          const isLast = index === steps.length - 1

          return (
            <li key={step.number} className="flex items-center flex-1">
              <div className="flex flex-col items-center">
                <div className="flex items-center justify-center">
                  {isCompleted ? (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-600">
                      <svg className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </span>
                  ) : isCurrent ? (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white text-sm font-bold ring-4 ring-brand-100">
                      {step.number}
                    </span>
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-300 bg-white text-gray-500 text-sm font-medium">
                      {step.number}
                    </span>
                  )}
                </div>
                <span
                  className={[
                    'mt-1.5 text-xs font-medium whitespace-nowrap',
                    isCompleted ? 'text-green-600' : isCurrent ? 'text-brand-600' : 'text-gray-400',
                  ].join(' ')}
                >
                  {step.label}
                </span>
              </div>
              {!isLast && (
                <div
                  className={[
                    'flex-1 h-0.5 mx-3 mb-5',
                    isCompleted ? 'bg-green-400' : 'bg-gray-200',
                  ].join(' ')}
                  aria-hidden="true"
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

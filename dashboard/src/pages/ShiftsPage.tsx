import { useState } from 'react'
import { PlannerPanel } from './PlannerPanel'
import { ReportsPanel } from './ReportsPanel'

type Tab = 'planner' | 'reports'

const TABS: { value: Tab; label: string }[] = [
  { value: 'planner', label: 'Weekly planner' },
  { value: 'reports', label: 'Reports' },
]

// Shifts & Reports page: switches between the planner and the hours reports.
export function ShiftsPage() {
  const [tab, setTab] = useState<Tab>('planner')

  return (
    <div className="animate-rise flex flex-col gap-6">
      <div className="flex gap-2 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`-mb-px border-b-2 px-4 py-3 text-[15px] font-semibold transition-colors ${
              tab === t.value
                ? 'border-cyan text-cyan'
                : 'border-transparent text-text-muted hover:text-text'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'planner' ? <PlannerPanel /> : <ReportsPanel />}
    </div>
  )
}
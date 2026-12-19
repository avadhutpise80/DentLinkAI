
import React from 'react'

const upperRight = [18, 17, 16, 15, 14, 13, 12, 11]
const upperLeft = [21, 22, 23, 24, 25, 26, 27, 28]

const lowerRight = [48, 47, 46, 45, 44, 43, 42, 41]
const lowerLeft = [31, 32, 33, 34, 35, 36, 37, 38]

const toothNames = {
  1: 'Central incisor',
  2: 'Lateral incisor',
  3: 'Canine',
  4: 'First premolar',
  5: 'Second premolar',
  6: 'First molar',
  7: 'Second molar',
  8: 'Third molar'
}

function ToothIcon({ selected }) {
  return (
    <svg
      viewBox="0 0 40 46"
      className="h-10 w-9"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 5 C3 8 4 17 7 23 L10 36 C11 41 15 42 18 35 L20 29 L22 35 C25 42 29 41 30 36 L33 23 C36 17 37 8 32 5 C27 1 23 5 20 6 C17 5 13 1 8 5Z"
        fill={selected ? '#0D9488' : '#FFFFFF'}
        stroke={selected ? '#0F766E' : '#94A3B8'}
        strokeWidth="1.8"
      />
      <path
        d="M10 11 C13 8 17 10 20 12 C23 10 27 8 30 11"
        stroke={selected ? '#CCFBF1' : '#CBD5E1'}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ToothButton({ number, selected, onClick }) {
  const position = number % 10
  const name = toothNames[position]

  return (
    <button
      type="button"
      onClick={() => onClick(number)}
      aria-pressed={selected}
      aria-label={`Tooth ${number}, ${name}${selected ? ', selected' : ''}`}
      title={`Tooth ${number} - ${name}`}
      className={`flex min-w-0 flex-col items-center justify-center rounded-xl border p-1.5 transition-all hover:-translate-y-1 ${
        selected
          ? 'border-teal-600 bg-teal-50 shadow-md ring-2 ring-teal-200'
          : 'border-slate-200 bg-white hover:border-teal-400 hover:bg-teal-50'
      }`}
    >
      <ToothIcon selected={selected} />

      <span
        className={`mt-1 text-xs font-bold ${
          selected ? 'text-teal-700' : 'text-slate-700'
        }`}
      >
        {number}
      </span>
    </button>
  )
}

function Quadrant({
  title,
  teeth,
  selectedTeeth,
  onToggle
}) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </p>

      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {teeth.map((number) => (
          <ToothButton
            key={number}
            number={number}
            selected={selectedTeeth.includes(number)}
            onClick={onToggle}
          />
        ))}
      </div>
    </div>
  )
}

function ToothSelector({
  selectedTeeth = [],
  onChange
}) {
  const toggleTooth = (number) => {
    if (!onChange) return

    const exists = selectedTeeth.includes(number)

    const updated = exists
      ? selectedTeeth.filter((tooth) => tooth !== number)
      : [...selectedTeeth, number]

    onChange(updated.sort((a, b) => a - b))
  }

  const clearSelection = () => {
    onChange?.([])
  }

  const sortedTeeth = [...selectedTeeth].sort((a, b) => a - b)

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Select Teeth
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select one or more teeth for this laboratory order.
          </p>
        </div>

        <span className="rounded-full bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-700">
          {selectedTeeth.length} / 32 selected
        </span>
      </div>

      <div className="mb-5 flex flex-wrap justify-center gap-4 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded border border-slate-300 bg-white" />
          Available
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded border border-teal-600 bg-teal-600" />
          Selected
        </div>
      </div>

      {/* Upper jaw */}
      <div className="rounded-xl bg-slate-50 p-3 sm:p-4">
        <h3 className="mb-4 text-center text-sm font-bold text-slate-700">
          UPPER JAW
        </h3>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-3">
          <Quadrant
            title="Patient's upper right · 18–11"
            teeth={upperRight}
            selectedTeeth={selectedTeeth}
            onToggle={toggleTooth}
          />

          <Quadrant
            title="Patient's upper left · 21–28"
            teeth={upperLeft}
            selectedTeeth={selectedTeeth}
            onToggle={toggleTooth}
          />
        </div>
      </div>

      {/* Lower jaw */}
      <div className="mt-4 rounded-xl bg-slate-50 p-3 sm:p-4">
        <h3 className="mb-4 text-center text-sm font-bold text-slate-700">
          LOWER JAW
        </h3>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-3">
          <Quadrant
            title="Patient's lower right · 48–41"
            teeth={lowerRight}
            selectedTeeth={selectedTeeth}
            onToggle={toggleTooth}
          />

          <Quadrant
            title="Patient's lower left · 31–38"
            teeth={lowerLeft}
            selectedTeeth={selectedTeeth}
            onToggle={toggleTooth}
          />
        </div>
      </div>

      {/* Selection summary */}
      <div className="mt-5 rounded-xl border border-teal-100 bg-teal-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold text-teal-900">
            Selected Teeth
          </p>

          {selectedTeeth.length > 0 && (
            <button
              type="button"
              onClick={clearSelection}
              className="text-xs font-semibold text-red-600 hover:text-red-700"
            >
              Clear all
            </button>
          )}
        </div>

        {sortedTeeth.length === 0 ? (
          <p className="mt-2 text-sm text-teal-700">
            No teeth selected yet.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {sortedTeeth.map((number) => (
              <button
                key={number}
                type="button"
                onClick={() => toggleTooth(number)}
                className="rounded-lg border border-teal-200 bg-white px-3 py-1.5 text-sm font-bold text-teal-700 hover:bg-teal-100"
                title={`Remove tooth ${number}`}
              >
                {number} ×
              </button>
            ))}
          </div>
        )}
      </div>

    </section>
  )
}

export default ToothSelector

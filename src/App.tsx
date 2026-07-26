import { useEffect, useState } from 'react'
import { Home } from './pages/Home'
import { YearGallery } from './components/YearGallery'
import { loadHeader, loadYears, scheduleSearchIndexBuild } from './lib/gallery'
import type { HeaderConfig, YearsConfig } from './types'
import './App.css'

function App() {
  const [header, setHeader] = useState<HeaderConfig | null>(null)
  const [years, setYears] = useState<string[]>([])
  const [config, setConfig] = useState<YearsConfig | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedYear, setSelectedYear] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    void Promise.all([loadHeader(), loadYears()])
      .then(([loadedHeader, { years: loadedYears, config: loadedConfig }]) => {
        if (cancelled) return
        setHeader(loadedHeader)
        setYears(loadedYears)
        setConfig(loadedConfig)
        if (loadedHeader.documentTitle) {
          document.title = loadedHeader.documentTitle
        }
        // Fire-and-forget: never blocks first paint / Home render
        scheduleSearchIndexBuild(loadedYears)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load gallery')
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return (
      <div className="app-status">
        <p>{error}</p>
      </div>
    )
  }

  if (!header || !config || years.length === 0) {
    return (
      <div className="app-status">
        <p className="app-status__brand">
          {header?.titleLines.join(' ') ?? 'Galerie'}
        </p>
        <p>Loading…</p>
      </div>
    )
  }

  return (
    <>
      <Home
        header={header}
        years={years}
        config={config}
        onOpenYear={setSelectedYear}
      />
      {selectedYear ? (
        <YearGallery year={selectedYear} onClose={() => setSelectedYear(null)} />
      ) : null}
    </>
  )
}

export default App

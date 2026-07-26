import { useEffect, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { HeaderConfig, SearchSuggestion, YearsConfig } from '../types'
import { YearSection } from '../components/YearSection'
import { SearchBar } from '../components/SearchBar'
import { SearchResults } from '../components/SearchResults'

type HomeProps = {
  header: HeaderConfig
  years: string[]
  config: YearsConfig
  onOpenYear: (year: string) => void
}

export function Home({ header, years, config, onOpenYear }: HomeProps) {
  const parentRef = useRef<HTMLDivElement>(null)
  const [searchSelection, setSearchSelection] = useState<SearchSuggestion | null>(null)

  const virtualizer = useVirtualizer({
    count: years.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => (typeof window !== 'undefined' ? window.innerHeight : 800),
    overscan: 1,
  })

  useEffect(() => {
    const onResize = () => {
      virtualizer.measure()
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [virtualizer])

  return (
    <div className="home">
      <header className="brand-header">
        <div className="brand-header__copy">
          <h1 className="brand-header__title">
            {header.titleLines.map((line, index) => (
              <span key={`${index}-${line}`} className="brand-header__line">
                {line}
              </span>
            ))}
          </h1>
          {header.tagline ? (
            <p className="brand-header__tagline">{header.tagline}</p>
          ) : null}
        </div>
        <SearchBar onSelect={setSearchSelection} />
      </header>

      <div className="home__scroll" ref={parentRef}>
        <div
          className="home__virtual"
          style={{ height: `${virtualizer.getTotalSize()}px` }}
        >
          {virtualizer.getVirtualItems().map((item) => {
            const year = years[item.index]
            return (
              <div
                key={year}
                className="home__row"
                style={{
                  height: `${item.size}px`,
                  transform: `translateY(${item.start}px)`,
                }}
              >
                <YearSection
                  year={year}
                  background={config[year].background}
                  onOpen={onOpenYear}
                />
              </div>
            )
          })}
        </div>
      </div>

      {searchSelection ? (
        <SearchResults
          suggestion={searchSelection}
          onClose={() => setSearchSelection(null)}
        />
      ) : null}
    </div>
  )
}

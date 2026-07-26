import { useEffect, useState } from 'react'
import type { ResolvedPhoto, SearchSuggestion } from '../types'
import { photoUrl, resolveIndexedPhotos } from '../lib/gallery'
import { PhotoPreview } from './PhotoPreview'

type SearchResultsProps = {
  suggestion: SearchSuggestion
  onClose: () => void
}

export function SearchResults({ suggestion, onClose }: SearchResultsProps) {
  const [photos, setPhotos] = useState<ResolvedPhoto[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<ResolvedPhoto | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setSelected(null)

    void resolveIndexedPhotos(suggestion.kind, suggestion.label)
      .then((resolved) => {
        if (!cancelled) {
          setPhotos(resolved)
          setLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load photos')
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [suggestion.kind, suggestion.label])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (selected) return
      onClose()
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose, selected])

  return (
    <div
      className="search-results"
      role="dialog"
      aria-modal="true"
      aria-label={`Photos for ${suggestion.label}`}
    >
      <button type="button" className="search-results__close" onClick={onClose} aria-label="Close">
        Close
      </button>

      <div className="search-results__header">
        <p className="search-results__eyebrow">{suggestion.kind}</p>
        <h2 className="search-results__title">{suggestion.label}</h2>
        {!loading && !error ? (
          <p className="search-results__count">
            {photos.length} photograph{photos.length === 1 ? '' : 's'}
          </p>
        ) : null}
      </div>

      {error ? (
        <p className="search-results__status">{error}</p>
      ) : loading ? (
        <p className="search-results__status">Loading photographs…</p>
      ) : photos.length === 0 ? (
        <p className="search-results__status">No photographs found.</p>
      ) : (
        <div className="search-results__grid">
          {photos.map((item) => (
            <article
              key={`${item.year}-${item.photoIndex}-${item.photo.fileName}`}
              className="search-results__card"
            >
              <button
                type="button"
                className="search-results__thumb"
                onClick={() => setSelected(item)}
                aria-label={`View ${item.photo.description}`}
              >
                <img
                  src={photoUrl(item.year, item.photo.fileName)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </button>
              <div className="search-results__meta">
                <p className="search-results__description">{item.photo.description}</p>
                <p className="search-results__place">{item.photo.place}</p>
                <p className="search-results__year">{item.year}</p>
                <ul className="search-results__tags">
                  {item.photo.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected ? (
        <PhotoPreview
          year={selected.year}
          photo={selected.photo}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  )
}

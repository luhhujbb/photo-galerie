import { useEffect, useState } from 'react'
import type { Photo } from '../types'
import { loadYearPhotos, photoUrl } from '../lib/gallery'
import { PhotoPreview } from './PhotoPreview'

type YearGalleryProps = {
  year: string
  onClose: () => void
}

export function YearGallery({ year, onClose }: YearGalleryProps) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [error, setError] = useState<string | null>(null)
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null)

  useEffect(() => {
    let cancelled = false

    void loadYearPhotos(year)
      .then((loaded) => {
        if (!cancelled) setPhotos(loaded)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load photos')
        }
      })

    return () => {
      cancelled = true
    }
  }, [year])

  useEffect(() => {
    setSelectedPhoto(null)
  }, [year])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // PhotoPreview handles Escape first (capture); only close gallery when no preview
      if (selectedPhoto) return
      onClose()
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose, selectedPhoto])

  return (
    <div className="year-gallery" role="dialog" aria-modal="true" aria-label={`${year} gallery`}>
      <button type="button" className="year-gallery__close" onClick={onClose} aria-label="Close">
        Close
      </button>

      <div className="year-gallery__header">
        <p className="year-gallery__eyebrow">Year</p>
        <h2 className="year-gallery__title">{year}</h2>
      </div>

      {error ? (
        <p className="year-gallery__status">{error}</p>
      ) : photos.length === 0 ? (
        <p className="year-gallery__status">Loading photographs…</p>
      ) : (
        <div className="year-gallery__grid">
          {photos.map((photo) => (
            <article key={photo.fileName} className="year-gallery__card">
              <button
                type="button"
                className="year-gallery__thumb"
                onClick={() => setSelectedPhoto(photo)}
                aria-label={`View ${photo.description}`}
              >
                <img
                  src={photoUrl(year, photo.fileName)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </button>
              <div className="year-gallery__meta">
                <p className="year-gallery__description">{photo.description}</p>
                <p className="year-gallery__place">{photo.place}</p>
                <ul className="year-gallery__tags">
                  {photo.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedPhoto ? (
        <PhotoPreview
          year={year}
          photo={selectedPhoto}
          onClose={() => setSelectedPhoto(null)}
        />
      ) : null}
    </div>
  )
}

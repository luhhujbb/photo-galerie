import { useEffect, useState } from 'react'
import type { Photo } from '../types'
import { backgroundUrl, loadYearPhotos, photoUrl, pickRandom } from '../lib/gallery'

type YearSectionProps = {
  year: string
  background: string
  onOpen: (year: string) => void
}

const PREVIEW_COUNT = 3

export function YearSection({ year, background, onOpen }: YearSectionProps) {
  const [previews, setPreviews] = useState<Photo[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false

    void loadYearPhotos(year)
      .then((photos) => {
        if (cancelled) return
        setPreviews(pickRandom(photos, PREVIEW_COUNT))
        setReady(true)
      })
      .catch(() => {
        if (!cancelled) setReady(true)
      })

    return () => {
      cancelled = true
    }
  }, [year])

  return (
    <section
      className="year-section"
      style={{ backgroundImage: `url(${backgroundUrl(background)})` }}
      aria-label={`Year ${year}`}
    >
      <div className="year-section__veil" />
      <div className={`year-section__content${ready ? ' is-ready' : ''}`}>
        <h2 className="year-section__year">{year}</h2>
        <div className="year-section__previews" aria-hidden={previews.length === 0}>
          {previews.map((photo) => (
            <figure key={photo.fileName} className="year-section__preview">
              <img
                src={photoUrl(year, photo.fileName)}
                alt=""
                loading="lazy"
                decoding="async"
              />
            </figure>
          ))}
        </div>
        {previews.length > 0 && (
          <button
            type="button"
            className="year-section__open"
            onClick={() => onOpen(year)}
          >
            Open gallery
          </button>
        )}
      </div>
    </section>
  )
}

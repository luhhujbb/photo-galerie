import { useEffect } from 'react'
import type { Photo } from '../types'
import { photoUrl } from '../lib/gallery'

type PhotoPreviewProps = {
  year: string
  photo: Photo
  onClose: () => void
}

export function PhotoPreview({ year, photo, onClose }: PhotoPreviewProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }
    // Capture phase so preview handles Escape before YearGallery
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [onClose])

  return (
    <div
      className="photo-preview"
      role="dialog"
      aria-modal="true"
      aria-label={photo.description}
      onClick={onClose}
    >
      <button
        type="button"
        className="photo-preview__close"
        onClick={(event) => {
          event.stopPropagation()
          onClose()
        }}
        aria-label="Close preview"
      >
        <span aria-hidden="true" className="photo-preview__close-icon">
          ×
        </span>
      </button>

      <figure
        className="photo-preview__figure"
        onClick={(event) => event.stopPropagation()}
      >
        <img
          src={photoUrl(year, photo.fileName)}
          alt={photo.description}
          className="photo-preview__image"
        />
        <figcaption className="photo-preview__caption">
          <p className="photo-preview__description">{photo.description}</p>
          <p className="photo-preview__place">{photo.place}</p>
          <ul className="photo-preview__tags">
            {photo.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        </figcaption>
      </figure>
    </div>
  )
}

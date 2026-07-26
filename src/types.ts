export type YearConfig = {
  background: string
}

export type YearsConfig = Record<string, YearConfig>

export type HeaderConfig = {
  titleLines: string[]
  tagline: string
  documentTitle?: string
}

export type Photo = {
  fileName: string
  description: string
  place: string
  tags: string[]
}

export type YearPhotos = {
  photos: Photo[]
}

export type YearPhotoEntry = {
  year: string
  photoIndices: number[]
}

export type PlaceIndex = Record<string, YearPhotoEntry[]>
export type TagIndex = Record<string, YearPhotoEntry[]>

export type SearchIndexes = {
  places: PlaceIndex
  tags: TagIndex
}

export type SearchSuggestionKind = 'place' | 'tag'

export type SearchSuggestion = {
  kind: SearchSuggestionKind
  label: string
  score: number
}

export type ResolvedPhoto = {
  year: string
  photo: Photo
  photoIndex: number
}

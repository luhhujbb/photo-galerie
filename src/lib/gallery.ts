import type {
  HeaderConfig,
  Photo,
  PlaceIndex,
  ResolvedPhoto,
  SearchIndexes,
  SearchSuggestionKind,
  TagIndex,
  YearPhotoEntry,
  YearPhotos,
  YearsConfig,
} from '../types'

const PLACES_KEY = 'galerie:places'
const TAGS_KEY = 'galerie:tags'

const yearPhotosCache = new Map<string, Photo[]>()
let memoryIndexes: SearchIndexes | null = null
const indexListeners = new Set<() => void>()

function notifyIndexListeners(): void {
  for (const listener of indexListeners) {
    listener()
  }
}

export function readSearchIndexes(): SearchIndexes | null {
  if (memoryIndexes) return memoryIndexes

  try {
    const placesRaw = localStorage.getItem(PLACES_KEY)
    const tagsRaw = localStorage.getItem(TAGS_KEY)
    if (!placesRaw || !tagsRaw) return null
    memoryIndexes = {
      places: JSON.parse(placesRaw) as PlaceIndex,
      tags: JSON.parse(tagsRaw) as TagIndex,
    }
    return memoryIndexes
  } catch {
    return null
  }
}

export function subscribeSearchIndexes(listener: () => void): () => void {
  indexListeners.add(listener)
  return () => {
    indexListeners.delete(listener)
  }
}

export function photoUrl(year: string, fileName: string): string {
  return `/photos/${year}/${encodeURIComponent(fileName)}`
}

export function backgroundUrl(fileName: string): string {
  return `/backgrounds/${fileName.split('/').map(encodeURIComponent).join('/')}`
}

export function pickRandom<T>(items: T[], count: number): T[] {
  if (items.length === 0 || count <= 0) return []
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, Math.min(count, copy.length))
}

export async function loadHeader(): Promise<HeaderConfig> {
  const response = await fetch('/config/header.json', { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`Failed to load header.json (${response.status})`)
  }
  const data = (await response.json()) as HeaderConfig
  if (!Array.isArray(data.titleLines) || data.titleLines.length === 0) {
    throw new Error('header.json must include a non-empty titleLines array')
  }
  return {
    titleLines: data.titleLines,
    tagline: data.tagline ?? '',
    documentTitle: data.documentTitle,
  }
}

export async function loadYears(): Promise<{ years: string[]; config: YearsConfig }> {
  const response = await fetch('/config/years.json', { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`Failed to load years.json (${response.status})`)
  }
  const config = (await response.json()) as YearsConfig
  const years = Object.keys(config).sort((a, b) => Number(b) - Number(a))
  return { years, config }
}

export async function loadYearPhotos(year: string): Promise<Photo[]> {
  const cached = yearPhotosCache.get(year)
  if (cached) return cached

  const response = await fetch(`/config/year-${year}.json`, { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`Failed to load year-${year}.json (${response.status})`)
  }
  const data = (await response.json()) as YearPhotos
  const photos = data.photos ?? []
  yearPhotosCache.set(year, photos)
  return photos
}

function appendYearEntry(
  index: PlaceIndex | TagIndex,
  key: string,
  year: string,
  photoIndex: number,
): void {
  const entries = index[key] ?? (index[key] = [])
  let entry = entries.find((item) => item.year === year)
  if (!entry) {
    entry = { year, photoIndices: [] }
    entries.push(entry)
  }
  entry.photoIndices.push(photoIndex)
}

export function buildSearchIndexes(
  yearsPhotos: Record<string, Photo[]>,
): SearchIndexes {
  const places: PlaceIndex = {}
  const tags: TagIndex = {}

  for (const [year, photos] of Object.entries(yearsPhotos)) {
    photos.forEach((photo, photoIndex) => {
      if (photo.place) {
        appendYearEntry(places, photo.place, year, photoIndex)
      }
      for (const tag of photo.tags ?? []) {
        if (tag) {
          appendYearEntry(tags, tag, year, photoIndex)
        }
      }
    })
  }

  return { places, tags }
}

export function persistSearchIndexes(places: PlaceIndex, tags: TagIndex): void {
  memoryIndexes = { places, tags }
  try {
    localStorage.setItem(PLACES_KEY, JSON.stringify(places))
    localStorage.setItem(TAGS_KEY, JSON.stringify(tags))
  } catch {
    // Ignore quota / private-mode failures; in-memory indexes still work.
  }
  notifyIndexListeners()
}

export async function resolveIndexedPhotos(
  kind: SearchSuggestionKind,
  label: string,
): Promise<ResolvedPhoto[]> {
  const indexes = readSearchIndexes()
  if (!indexes) return []

  const entries: YearPhotoEntry[] =
    kind === 'place' ? (indexes.places[label] ?? []) : (indexes.tags[label] ?? [])

  const resolved: ResolvedPhoto[] = []
  for (const entry of entries) {
    const photos = await loadYearPhotos(entry.year)
    for (const photoIndex of entry.photoIndices) {
      const photo = photos[photoIndex]
      if (photo) {
        resolved.push({ year: entry.year, photo, photoIndex })
      }
    }
  }

  return resolved.sort((a, b) => Number(b.year) - Number(a.year) || a.photoIndex - b.photoIndex)
}

function runWhenIdle(task: () => void): void {
  if (typeof globalThis.requestIdleCallback === 'function') {
    globalThis.requestIdleCallback(() => task(), { timeout: 2000 })
    return
  }
  globalThis.setTimeout(task, 0)
}

/**
 * Lazily builds place/tag indexes without blocking first paint.
 * Processes one year per idle slice when possible.
 */
export function scheduleSearchIndexBuild(years: string[]): void {
  runWhenIdle(() => {
    void buildIndexesIncrementally(years)
  })
}

async function buildIndexesIncrementally(years: string[]): Promise<void> {
  const yearsPhotos: Record<string, Photo[]> = {}
  let cursor = 0

  const processNext = async (): Promise<void> => {
    if (cursor >= years.length) {
      const { places, tags } = buildSearchIndexes(yearsPhotos)
      persistSearchIndexes(places, tags)
      return
    }

    const year = years[cursor]
    cursor += 1

    try {
      yearsPhotos[year] = await loadYearPhotos(year)
    } catch {
      yearsPhotos[year] = []
    }

    if (cursor >= years.length) {
      const { places, tags } = buildSearchIndexes(yearsPhotos)
      persistSearchIndexes(places, tags)
      return
    }

    runWhenIdle(() => {
      void processNext()
    })
  }

  await processNext()
}

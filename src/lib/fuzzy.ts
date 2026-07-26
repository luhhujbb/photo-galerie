import type { SearchIndexes, SearchSuggestion } from '../types'

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
}

/** Subsequence fuzzy score; higher is better. Returns -1 if no match. */
export function fuzzyScore(query: string, candidate: string): number {
  const q = normalize(query)
  const c = normalize(candidate)
  if (!q) return 0
  if (!c) return -1

  if (c === q) return 1000
  if (c.startsWith(q)) return 900 - (c.length - q.length)
  if (c.includes(q)) return 800 - c.indexOf(q) - (c.length - q.length)

  let qi = 0
  let score = 0
  let prevMatch = -2
  for (let ci = 0; ci < c.length && qi < q.length; ci += 1) {
    if (c[ci] !== q[qi]) continue
    score += 10
    if (ci === prevMatch + 1) score += 15
    if (qi === 0 && ci === 0) score += 25
    prevMatch = ci
    qi += 1
  }

  if (qi < q.length) return -1
  return score - (c.length - q.length)
}

export function fuzzySuggest(
  query: string,
  indexes: SearchIndexes,
  limit = 8,
): SearchSuggestion[] {
  const trimmed = query.trim()
  if (!trimmed) return []

  const suggestions: SearchSuggestion[] = []

  for (const label of Object.keys(indexes.places)) {
    const score = fuzzyScore(trimmed, label)
    if (score >= 0) {
      suggestions.push({ kind: 'place', label, score })
    }
  }

  for (const label of Object.keys(indexes.tags)) {
    const score = fuzzyScore(trimmed, label)
    if (score >= 0) {
      suggestions.push({ kind: 'tag', label, score })
    }
  }

  return suggestions
    .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label))
    .slice(0, limit)
}

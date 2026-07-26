import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { SearchSuggestion } from '../types'
import { fuzzySuggest } from '../lib/fuzzy'
import { readSearchIndexes, subscribeSearchIndexes } from '../lib/gallery'

type SearchBarProps = {
  onSelect: (suggestion: SearchSuggestion) => void
}

export function SearchBar({ onSelect }: SearchBarProps) {
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [indexesReady, setIndexesReady] = useState(() => readSearchIndexes() !== null)

  useEffect(() => {
    const sync = () => setIndexesReady(readSearchIndexes() !== null)
    sync()
    return subscribeSearchIndexes(sync)
  }, [])

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    window.addEventListener('mousedown', onPointerDown)
    return () => window.removeEventListener('mousedown', onPointerDown)
  }, [])

  const suggestions = useMemo(() => {
    const indexes = readSearchIndexes()
    if (!indexes || !query.trim()) return []
    return fuzzySuggest(query, indexes)
  }, [query, indexesReady])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const choose = (suggestion: SearchSuggestion) => {
    onSelect(suggestion)
    setQuery('')
    setOpen(false)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) =>
        suggestions.length === 0 ? 0 : Math.min(index + 1, suggestions.length - 1),
      )
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const selected = suggestions[activeIndex]
      if (selected) choose(selected)
      return
    }
    if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="search-bar" ref={rootRef}>
      <label className="search-bar__label" htmlFor={`${listId}-input`}>
        Search
      </label>
      <input
        id={`${listId}-input`}
        className="search-bar__input"
        type="search"
        role="combobox"
        aria-expanded={open && suggestions.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          open && suggestions[activeIndex]
            ? `${listId}-option-${activeIndex}`
            : undefined
        }
        placeholder={indexesReady ? 'Search places & tags' : 'Indexing…'}
        disabled={!indexesReady}
        value={query}
        autoComplete="off"
        onChange={(event) => {
          setQuery(event.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />

      {open && query.trim() && suggestions.length > 0 ? (
        <ul className="search-bar__list" id={listId} role="listbox">
          {suggestions.map((suggestion, index) => (
            <li key={`${suggestion.kind}-${suggestion.label}`} role="presentation">
              <button
                type="button"
                id={`${listId}-option-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                className={`search-bar__option${index === activeIndex ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(suggestion)}
              >
                <span className="search-bar__kind">{suggestion.kind}</span>
                <span className="search-bar__value">{suggestion.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {open && query.trim() && indexesReady && suggestions.length === 0 ? (
        <div className="search-bar__empty" role="status">
          No matching place or tag
        </div>
      ) : null}
    </div>
  )
}

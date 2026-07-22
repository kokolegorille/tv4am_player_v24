/**
 * IndexV24 - v24 lot C2.1
 *
 * Unified Countries + Functions index with a recherche-first UX.
 *
 * UX
 *   - Single tab "Index" with an internal pill switch: Pays | Fonctions.
 *   - Default state (index_open_by_default=false):
 *       big central search bar + counter + button "Voir la liste complète".
 *   - When typing: inline results below, with match highlighted.
 *   - When "Voir la liste complète" is clicked OR index_open_by_default=true:
 *       full alphabetical list with sticky letter headers, A-Z quick nav,
 *       expandable rows for items having multiple periods (accordion timeline).
 *
 * DATA
 *   playlist.countries is the unified source for both:
 *     { name, type: "country" | "position", periods: [{start_msec, end_msec}] }
 *   Filter type === "country" for Pays, type !== "country" for Fonctions.
 *
 * BEHAVIORS
 *   - Click on an item: seek to periods[0].start_msec (legacy behavior preserved).
 *   - Click on the expand chevron (only visible if periods.length > 1):
 *       toggles the inline timeline drawer for this item.
 *   - In the timeline drawer: each period is clickable to seek to it,
 *       "Précédent / Suivant" buttons walk through periods.
 *
 * I18N
 *   Keys: Index, Country, Countries, Function, Functions, "Search a country",
 *   "Search a function", "See full list", "Collapse list", "result", "results",
 *   "No result", "Previous period", "Next period".
 */

import React, { useState, useMemo, useEffect, useCallback } from "react"

let useTranslation
try { useTranslation = require("react-i18next").useTranslation } catch (_) { useTranslation = null }

import safeT from "../../services/safeT"

import { usePlayer } from "../../hooks/usePlayer"
import { usePlaylist } from "../../hooks/usePlaylist"
import { useFeatures } from "../../hooks/useFeatures"
import { formatTimecode, formatDuration, formatPeriodLabel } from "../../services/timeFormat"

/* safeT is centralized in services/safeT.js (C2.1.3 fix for EN bug) */

/* Normalize a string for search: lowercase, strip diacritics. */
const normalize = (s) => {
    if (typeof s !== "string") return ""
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
}

/* Highlight occurrences of query in name. Returns React fragments. */
const highlight = (name, query) => {
    if (!query) return name
    const nName = normalize(name)
    const nQuery = normalize(query)
    const idx = nName.indexOf(nQuery)
    if (idx < 0) return name
    /* Use original character positions (same length since NFD only adds combining marks) */
    return (
        <>
            {name.slice(0, idx)}
            <span className="tv4am-index__mark">{name.slice(idx, idx + nQuery.length)}</span>
            {name.slice(idx + nQuery.length)}
        </>
    )
}

/* Returns the first letter (uppercase, accent-stripped) of a name. Non-letters -> "#". */
const firstLetter = (name) => {
    const ch = normalize(name).charAt(0).toUpperCase()
    return /[A-Z]/.test(ch) ? ch : "#"
}

/* Build a map { letter: firstItemIndex } from a flat sorted item array.
   Used to scroll the full list to the first occurrence of a given letter. */
const buildLetterIndex = (items) => {
    const map = new Map()
    items.forEach((it, idx) => {
        const L = firstLetter(it.name)
        if (!map.has(L)) map.set(L, idx)
    })
    return map
}

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")

/* ============================================================================ */
/* PeriodsList sub-component (C2.1.1)                                            */
/* Replaces the previous TimelinePeriods bar with a flat list of clickable       */
/* period buttons. Each button shows the period number, range and duration.      */
/* The period containing the current playback position gets an "is-current"      */
/* state. Click a button -> seek to that period start.                           */
/* ============================================================================ */
const PeriodsList = ({ periods, t }) => {
    const { state: playerState, actions: playerActions } = usePlayer()
    const positionMs = (playerState && playerState.time && playerState.time.position)
        ? playerState.time.position * 1000 : 0

    const sortedPeriods = useMemo(() =>
        [...(periods || [])].sort((a, b) => a.start_msec - b.start_msec),
        [periods])

    const currentIdx = useMemo(() => {
        for (let i = 0; i < sortedPeriods.length; i++) {
            const p = sortedPeriods[i]
            if (positionMs >= p.start_msec && positionMs < p.end_msec) return i
        }
        return -1
    }, [sortedPeriods, positionMs])

    const seekTo = useCallback((p) => {
        if (!p) return
        if (playerActions && typeof playerActions.seek === "function") {
            playerActions.seek(p.start_msec / 1000)
        }
    }, [playerActions])

    if (sortedPeriods.length === 0) return null

    return (
        <div className="tv4am-index__periods">
            {sortedPeriods.map((p, i) => {
                const isCurrent = i === currentIdx
                return (
                    <button
                        key={i}
                        type="button"
                        className={`tv4am-index__period ${isCurrent ? "is-current" : ""}`}
                        onClick={() => seekTo(p)}
                        aria-label={`${safeT(t, "Go to", "Aller à")} ${formatPeriodLabel(p.start_msec, p.end_msec)}`}
                        title={`${safeT(t, "Go to", "Aller à")} ${formatTimecode(p.start_msec)}`}
                    >
                        <span className="tv4am-index__period-num">{i + 1}</span>
                        {/* C2.1.4: compact format - start timecode + duration on a single line.
                            The end timecode is omitted (visible only on the title tooltip via
                            formatPeriodLabel). Layout is simpler and fits in one line on narrow
                            widths. */}
                        <span className="tv4am-index__period-info">
                            <span className="tv4am-index__period-start">{formatTimecode(p.start_msec)}</span>
                            <span className="tv4am-index__period-sep" aria-hidden="true">·</span>
                            <span className="tv4am-index__period-duration">
                                {formatDuration(p.end_msec - p.start_msec)}
                            </span>
                        </span>
                        <span className="tv4am-index__period-cta" aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polygon points="5 3 19 12 5 21 5 3" />
                            </svg>
                        </span>
                    </button>
                )
            })}
        </div>
    )
}

/* ============================================================================ */
/* IndexV24 main component                                                       */
/* ============================================================================ */
const IndexV24 = () => {
    const { state: playlist } = usePlaylist()
    const features = useFeatures()
    const { actions: playerActions } = usePlayer()

    let t = null
    if (useTranslation) {
        try { t = useTranslation().t } catch (_) {}
    }

    const allItems = playlist.countries || []

    /* Active mode: "country" or "position" */
    const [mode, setMode] = useState("country")

    /* Search input */
    const [query, setQuery] = useState("")

    /* Whether the full alphabetical list is expanded */
    const initialExpanded = features.index_open_by_default === true
    const [expanded, setExpanded] = useState(initialExpanded)

    /* Sync with feature flag changes */
    useEffect(() => {
        setExpanded(features.index_open_by_default === true)
    }, [features.index_open_by_default])

    /* Track which row is open in accordion mode (by name + mode) */
    const [openRow, setOpenRow] = useState(null)

    const filteredByMode = useMemo(() => {
        return allItems
            .filter(it => mode === "country" ? it.type === "country" : it.type !== "country")
            .sort((a, b) => a.name.localeCompare(b.name))
    }, [allItems, mode])

    const countByMode = useMemo(() => {
        let countries = 0, positions = 0
        for (const it of allItems) {
            if (it.type === "country") countries++
            else positions++
        }
        return { countries, positions }
    }, [allItems])

    /* C2.1.5 FIX: declared HERE (before filteredByLetter useMemo) instead of
       below. In C2.1.4 it was declared AFTER filteredByLetter, causing a
       temporal dead zone: the useMemo closure captured an undefined
       letterFilter and never re-ran when a letter was clicked, so the
       alphabet filter looked broken.
       The "alphabet bar is a filter, not a scroll-anchor" semantics are
       unchanged. */
    const [letterFilter, setLetterFilter] = useState(null)

    const toggleLetterFilter = useCallback((letter) => {
        setLetterFilter(prev => prev === letter ? null : letter)
    }, [])

    const clearLetterFilter = useCallback(() => setLetterFilter(null), [])

    /* C2.1.4: letter filter applied on top of mode filtering.
       The letter bar above clears/sets letterFilter. */
    const filteredByLetter = useMemo(() => {
        if (!letterFilter) return filteredByMode
        return filteredByMode.filter(it => firstLetter(it.name) === letterFilter)
    }, [filteredByMode, letterFilter])

    /* Search-filtered results (only when query non-empty). Search operates
       on the letter-filtered subset, so they combine naturally. */
    const searchResults = useMemo(() => {
        if (!query.trim()) return null
        const q = normalize(query.trim())
        return filteredByLetter.filter(it => normalize(it.name).includes(q))
    }, [query, filteredByLetter])

    /* Letter index built on the full mode subset (NOT letter-filtered),
       so the alphabet bar always shows ALL available initial letters. */
    const letterIndex = useMemo(() => buildLetterIndex(filteredByMode), [filteredByMode])

    /* Letters that have at least one item (for greying out the A-Z bar) */
    const presentLetters = useMemo(() => new Set(letterIndex.keys()), [letterIndex])

    const handleSeekItem = useCallback((item) => {
        if (!item || !Array.isArray(item.periods) || item.periods.length === 0) return
        const first = item.periods[0]
        if (typeof first.start_msec !== "number") return
        if (playerActions && typeof playerActions.seek === "function") {
            playerActions.seek(first.start_msec / 1000)
        }
    }, [playerActions])

    const toggleRow = useCallback((item) => {
        const key = `${mode}:${item.name}`
        setOpenRow(prev => prev === key ? null : key)
    }, [mode])

    /* Reset openRow when mode or query changes */
    useEffect(() => { setOpenRow(null) }, [mode, query])

    /* C2.1.4: also reset letterFilter when mode changes (a filter from
       Pays shouldn't carry over to Fonctions). */
    useEffect(() => { setLetterFilter(null) }, [mode])

    /* ------ EMPTY STATE -------------------------------------------------- */
    if (allItems.length === 0) {
        return (
            <div className="tv4am-index tv4am-index--empty">
                <p>{safeT(t, "No content", "Aucun contenu disponible")}</p>
            </div>
        )
    }

    const isSearching = query.trim().length > 0
    const showFullList = expanded && !isSearching

    return (
        <div className="tv4am-index">

            {/* ----- Mode switch (Pays | Fonctions) --------------------------- */}
            <div className="tv4am-index__head">
                <div className="tv4am-index__switch" role="tablist" aria-label={safeT(t, "Index", "Index")}>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode === "country"}
                        className={mode === "country" ? "is-active" : ""}
                        onClick={() => setMode("country")}
                    >
                        {safeT(t, "Countries", "Pays")} <span className="cnt">{countByMode.countries}</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={mode !== "country"}
                        className={mode !== "country" ? "is-active" : ""}
                        onClick={() => setMode("position")}
                    >
                        {safeT(t, "Functions", "Fonctions")} <span className="cnt">{countByMode.positions}</span>
                    </button>
                </div>
            </div>

            {/* ----- Search bar ----------------------------------------------- */}
            <div className="tv4am-index__search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
                </svg>
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={mode === "country"
                        ? safeT(t, "Search a country", "Rechercher un pays…")
                        : safeT(t, "Search a function", "Rechercher une fonction…")}
                    aria-label={mode === "country"
                        ? safeT(t, "Search a country", "Rechercher un pays")
                        : safeT(t, "Search a function", "Rechercher une fonction")}
                />
                {query && (
                    <button
                        type="button"
                        className="tv4am-index__search-clear"
                        onClick={() => setQuery("")}
                        aria-label="Effacer"
                        title="Effacer"
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                )}
            </div>

            {/* ----- Meta + toggle full list ---------------------------------- */}
            <div className="tv4am-index__meta">
                {isSearching ? (
                    <span>
                        {searchResults.length === 0
                            ? safeT(t, "No result", "Aucun résultat")
                            : `${searchResults.length} ${searchResults.length > 1
                                ? safeT(t, "results", "résultats")
                                : safeT(t, "result", "résultat")} ${safeT(t, "for", "pour")} « ${query.trim()} »`}
                    </span>
                ) : (
                    <>
                        <span>
                            {filteredByMode.length} {mode === "country"
                                ? (filteredByMode.length > 1 ? safeT(t, "Countries", "pays").toLowerCase() : safeT(t, "Country", "pays").toLowerCase())
                                : (filteredByMode.length > 1 ? safeT(t, "Functions", "fonctions").toLowerCase() : safeT(t, "Function", "fonction").toLowerCase())}
                        </span>
                        <button
                            type="button"
                            className="tv4am-index__toggle"
                            onClick={() => setExpanded(s => !s)}
                            aria-expanded={expanded}
                        >
                            {expanded
                                ? safeT(t, "Collapse list", "Replier")
                                : safeT(t, "See full list", "Voir la liste complète")}
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"
                                 style={{ transform: expanded ? "rotate(180deg)" : "none" }}>
                                <polyline points="6 9 12 15 18 9" />
                            </svg>
                        </button>
                    </>
                )}
            </div>

            {/* ----- RESULTS or FULL LIST ------------------------------------- */}

            {isSearching && (
                <div className="tv4am-index__results">
                    {searchResults.map((it, i) => (
                        <IndexRow
                            key={`${it.name}-${i}`}
                            item={it}
                            mode={mode}
                            query={query}
                            t={t}
                            isOpen={openRow === `${mode}:${it.name}`}
                            onSeek={() => handleSeekItem(it)}
                            onToggle={() => toggleRow(it)}
                        />
                    ))}
                </div>
            )}

            {showFullList && (
                <>
                    {/* C2.1.4: A-Z bar is now a FILTER. Clicking a letter shows only
                        items starting with it. Clicking the active letter again clears.
                        A "Tout" button (visible when a filter is active) clears the filter. */}
                    <div className="tv4am-index__alpha" aria-label="Filtre alphabétique">
                        <button
                            type="button"
                            className={`tv4am-index__alpha-all ${letterFilter === null ? "is-active" : ""}`}
                            onClick={clearLetterFilter}
                            aria-pressed={letterFilter === null}
                            title="Toutes les lettres"
                        >
                            {safeT(t, "All", "Tout")}
                        </button>
                        {ALPHA.map(L => {
                            const present = presentLetters.has(L)
                            const isActive = letterFilter === L
                            return (
                                <button
                                    key={L}
                                    type="button"
                                    className={`${present ? "" : "is-disabled"} ${isActive ? "is-active" : ""}`}
                                    disabled={!present}
                                    onClick={() => toggleLetterFilter(L)}
                                    aria-pressed={isActive}
                                    aria-label={`Filtrer par ${L}`}
                                    title={present ? `Filtrer par ${L}` : undefined}
                                >{L}</button>
                            )
                        })}
                    </div>

                    {filteredByLetter.length === 0 ? (
                        <div className="tv4am-index__empty">
                            {safeT(t, "No result", "Aucun résultat")}
                        </div>
                    ) : (
                        <div className="tv4am-index__full">
                            {filteredByLetter.map((it, i) => (
                                <div
                                    key={`${it.name}-${i}`}
                                    className="tv4am-index__full-item-wrap"
                                >
                                    <IndexRow
                                        item={it}
                                        mode={mode}
                                        t={t}
                                        isOpen={openRow === `${mode}:${it.name}`}
                                        onSeek={() => handleSeekItem(it)}
                                        onToggle={() => toggleRow(it)}
                                    />
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

/* ============================================================================ */
/* Single row in the index                                                       */
/* ============================================================================ */
const IndexRow = ({ item, mode, query, t, isOpen, onSeek, onToggle }) => {
    const periods = Array.isArray(item.periods) ? item.periods : []
    const hasMany = periods.length > 1
    const periodsLabel = periods.length > 1 ? `${periods.length} ${safeT(t, "periods", "périodes")}` : ""

    return (
        <div className={`tv4am-index__row ${isOpen ? "is-open" : ""}`}>
            <div className="tv4am-index__row-head">
                <button
                    type="button"
                    className="tv4am-index__row-main"
                    onClick={onSeek}
                    title={periods.length > 0
                        ? `${safeT(t, "Go to", "Aller à")} ${formatTimecode(periods[0].start_msec)}`
                        : item.name}
                >
                    <span className="tv4am-index__name">
                        {query ? highlight(item.name, query) : item.name}
                    </span>
                    {periodsLabel && <span className="tv4am-index__row-meta">{periodsLabel}</span>}
                </button>
                {hasMany && (
                    <button
                        type="button"
                        className="tv4am-index__row-toggle"
                        onClick={onToggle}
                        aria-expanded={isOpen}
                        aria-label={isOpen ? "Replier" : "Déplier"}
                        title={isOpen ? "Replier" : "Déplier"}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"
                             style={{ transform: isOpen ? "rotate(180deg)" : "none" }}>
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>
                )}
            </div>
            {isOpen && hasMany && (
                <PeriodsList periods={periods} t={t} />
            )}
        </div>
    )
}

export default IndexV24

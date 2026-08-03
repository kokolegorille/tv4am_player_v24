/**
 * TranscriptV24 - v24 lot C2.1
 *
 * Time-coded transcript with:
 *   - Current line highlighted (accent left bar)
 *   - Click any line to seek to that timecode
 *   - Live search filtering (matches text; speaker can be embedded in text)
 *   - Auto-scroll to follow the current line (toggleable)
 *   - Export as .txt (plain) or .vtt (preserves timecodes)
 *
 * DATA
 *   playlist.captions = [{ begin, end, text, type }, ...]  in msec
 *   We only render type === "caption". Chapter rows (type === "chapter") are
 *   skipped here since chapters live in their own tab.
 *
 * I18N
 *   Transcript, "Search in transcript", Export, "Auto-scroll",
 *   "Plain text (.txt)", "Subtitles (.vtt)", "No content"
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react"

let useTranslation
try { useTranslation = require("react-i18next").useTranslation } catch (_) { useTranslation = null }

import safeT from "../../services/safeT"

import { usePlayer } from "../../hooks/usePlayer"
import { usePlaylist } from "../../hooks/usePlaylist"
import { formatTimecode } from "../../services/timeFormat"

/* safeT is centralized in services/safeT.js (C2.1.3 fix for EN bug) */

const normalize = (s) => {
    if (typeof s !== "string") return ""
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
}

const highlightText = (text, query) => {
    if (!query) return text
    const nText = normalize(text)
    const nQuery = normalize(query)
    if (!nQuery) return text
    const parts = []
    let lastEnd = 0
    let from = 0
    while (from < nText.length) {
        const idx = nText.indexOf(nQuery, from)
        if (idx < 0) break
        parts.push(text.slice(lastEnd, idx))
        parts.push(<mark key={`m-${idx}`} className="tv4am-transcript__mark">
            {text.slice(idx, idx + nQuery.length)}
        </mark>)
        lastEnd = idx + nQuery.length
        from = lastEnd
    }
    parts.push(text.slice(lastEnd))
    return parts
}

/* Build a .vtt file content from captions */
const exportToVtt = (captions) => {
    const fmt = (ms) => {
        const totalSec = ms / 1000
        const h = Math.floor(totalSec / 3600)
        const m = Math.floor((totalSec % 3600) / 60)
        const s = totalSec - h * 3600 - m * 60
        const ss = Math.floor(s)
        const mss = Math.round((s - ss) * 1000)
        const pad = (n, w) => String(n).padStart(w, "0")
        return `${pad(h, 2)}:${pad(m, 2)}:${pad(ss, 2)}.${pad(mss, 3)}`
    }
    let out = "WEBVTT\n\n"
    for (const c of captions) {
        out += `${fmt(c.begin)} --> ${fmt(c.end)}\n${c.text}\n\n`
    }
    return out
}

const exportToTxt = (captions) => {
    return captions
        .map(c => `[${formatTimecode(c.begin)}] ${c.text}`)
        .join("\n")
}

const downloadBlob = (filename, mime, content) => {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    setTimeout(() => {
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
    }, 100)
}

const TranscriptV24 = () => {
    const { state: playlist } = usePlaylist()
    const { state: playerState, actions: playerActions } = usePlayer()

    let t = null
    if (useTranslation) {
        try { t = useTranslation().t } catch (_) {}
    }

    /* Only caption-type entries; preserve order */
    const allCaptions = useMemo(() => {
        const arr = playlist.captions || []
        return arr.filter(c => c && c.type === "caption")
    }, [playlist.captions])

    const positionMs = (playerState && playerState.time && playerState.time.position)
        ? playerState.time.position * 1000 : 0

    const [query, setQuery] = useState("")
    const [autoScroll, setAutoScroll] = useState(true)
    const [exportMenuOpen, setExportMenuOpen] = useState(false)

    const exportMenuRef = useRef(null)
    const exportTriggerRef = useRef(null)
    const listRef = useRef(null)
    const activeRef = useRef(null)

    /* Close export menu on click outside (capture phase to be reliable) */
    useEffect(() => {
        if (!exportMenuOpen) return
        const handler = (e) => {
            const path = (typeof e.composedPath === "function") ? e.composedPath() : []
            if (exportMenuRef.current && path.includes(exportMenuRef.current)) return
            if (exportTriggerRef.current && path.includes(exportTriggerRef.current)) return
            setExportMenuOpen(false)
        }
        const raf = requestAnimationFrame(() => {
            document.addEventListener("click", handler, true)
        })
        return () => {
            cancelAnimationFrame(raf)
            document.removeEventListener("click", handler, true)
        }
    }, [exportMenuOpen])

    /* Filtered captions for search */
    const filtered = useMemo(() => {
        if (!query.trim()) return allCaptions
        const q = normalize(query.trim())
        return allCaptions.filter(c => normalize(c.text).includes(q))
    }, [allCaptions, query])

    /* Current active caption index (across the FULL list, regardless of search) */
    const activeIdx = useMemo(() => {
        for (let i = 0; i < allCaptions.length; i++) {
            const c = allCaptions[i]
            if (positionMs >= c.begin && positionMs < c.end) return i
        }
        return -1
    }, [allCaptions, positionMs])

    const activeBegin = activeIdx >= 0 ? allCaptions[activeIdx].begin : null

    /* Auto-scroll the active line into view (only if it's visible in the filtered list) */
    useEffect(() => {
        if (!autoScroll) return
        if (!activeRef.current || !listRef.current) return
        /* C8.13 FIX PROD: scrollIntoView (meme avec block:"nearest") fait
           defiler TOUS les ancetres scrollables - donc la PAGE entiere
           quand la ligne active est hors du viewport: le spectateur qui
           regarde la video etait ramene de force vers le transcript.
           Remplace par un scrollTop manuel sur le SEUL conteneur du
           transcript (listRef): mathematiquement, rien d'autre ne peut
           bouger. */
        try {
            const list = listRef.current
            const line = activeRef.current
            const lineTop = line.offsetTop - list.offsetTop
            const lineBottom = lineTop + line.offsetHeight
            const viewTop = list.scrollTop
            const viewBottom = viewTop + list.clientHeight
            /* ne scrolle que si la ligne sort de la zone visible (equivalent
               de block:"nearest", mais confine au conteneur) */
            if (lineTop < viewTop) {
                list.scrollTo({ top: lineTop, behavior: "smooth" })
            } else if (lineBottom > viewBottom) {
                list.scrollTo({ top: lineBottom - list.clientHeight, behavior: "smooth" })
            }
        } catch (_) {
            /* ignore */
        }
    }, [activeBegin, autoScroll, query])

    const handleLineClick = useCallback((caption) => {
        if (playerActions && typeof playerActions.seek === "function") {
            playerActions.seek(caption.begin / 1000)
        }
    }, [playerActions])

    const filenameBase = useMemo(() => {
        const id = playlist.currentElement && playlist.currentElement.id
        return id ? `transcript-${id}` : "transcript"
    }, [playlist.currentElement])

    const onExportTxt = useCallback(() => {
        downloadBlob(`${filenameBase}.txt`, "text/plain;charset=utf-8", exportToTxt(allCaptions))
        setExportMenuOpen(false)
    }, [allCaptions, filenameBase])

    const onExportVtt = useCallback(() => {
        downloadBlob(`${filenameBase}.vtt`, "text/vtt;charset=utf-8", exportToVtt(allCaptions))
        setExportMenuOpen(false)
    }, [allCaptions, filenameBase])

    if (allCaptions.length === 0) {
        return (
            <div className="tv4am-transcript tv4am-transcript--empty">
                <p>{safeT(t, "No content", "Aucune transcription disponible")}</p>
            </div>
        )
    }

    return (
        <div className="tv4am-transcript">

            {/* Toolbar */}
            <div className="tv4am-transcript__toolbar">
                <div className="tv4am-transcript__search">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                        <circle cx="11" cy="11" r="8" />
                        <path d="m21 21-4.3-4.3" />
                    </svg>
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={safeT(t, "Search in transcript", "Rechercher dans la transcription…")}
                        aria-label={safeT(t, "Search in transcript", "Rechercher dans la transcription")}
                    />
                    {query && (
                        <button
                            type="button"
                            className="tv4am-transcript__search-clear"
                            onClick={() => setQuery("")}
                            aria-label="Effacer"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </button>
                    )}
                </div>

                <label className="tv4am-transcript__autoscroll">
                    <input
                        type="checkbox"
                        checked={autoScroll}
                        onChange={(e) => setAutoScroll(e.target.checked)}
                    />
                    <span>{safeT(t, "Auto-scroll", "Suivi auto")}</span>
                </label>

                <div className="tv4am-transcript__export-wrap" ref={exportMenuRef}>
                    <button
                        ref={exportTriggerRef}
                        type="button"
                        className="tv4am-transcript__btn"
                        onClick={() => setExportMenuOpen(s => !s)}
                        aria-haspopup="menu"
                        aria-expanded={exportMenuOpen}
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        {safeT(t, "Export", "Exporter")}
                    </button>
                    {exportMenuOpen && (
                        <div className="tv4am-transcript__export-menu" role="menu">
                            <button type="button" role="menuitem" onClick={onExportTxt}>
                                {safeT(t, "Plain text (.txt)", "Texte simple (.txt)")}
                            </button>
                            <button type="button" role="menuitem" onClick={onExportVtt}>
                                {safeT(t, "Subtitles (.vtt)", "Sous-titres (.vtt)")}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Result count when searching */}
            {query.trim() && (
                <div className="tv4am-transcript__meta">
                    {filtered.length === 0
                        ? safeT(t, "No result", "Aucun résultat")
                        : `${filtered.length} ${filtered.length > 1
                            ? safeT(t, "results", "résultats")
                            : safeT(t, "result", "résultat")}`}
                </div>
            )}

            {/* List of captions */}
            <div className="tv4am-transcript__list" ref={listRef}>
                {/* C2.1.4 bonus: discrete begin/end markers. Only shown when no
                    search is active (otherwise their position would be misleading). */}
                {!query.trim() && filtered.length > 0 && (
                    <div className="tv4am-transcript__bound" aria-hidden="true">
                        {safeT(t, "Beginning", "Début")}
                    </div>
                )}

                {filtered.map((c, i) => {
                    const isActive = activeBegin !== null && c.begin === activeBegin
                    return (
                        <button
                            key={`${c.begin}-${i}`}
                            ref={isActive ? activeRef : null}
                            type="button"
                            className={`tv4am-transcript__line ${isActive ? "is-active" : ""}`}
                            onClick={() => handleLineClick(c)}
                            aria-current={isActive ? "true" : undefined}
                        >
                            <span className="tv4am-transcript__time">{formatTimecode(c.begin)}</span>
                            <span className="tv4am-transcript__text">{highlightText(c.text, query)}</span>
                        </button>
                    )
                })}

                {!query.trim() && filtered.length > 0 && (
                    <div className="tv4am-transcript__bound" aria-hidden="true">
                        {safeT(t, "End", "Fin")}
                    </div>
                )}
            </div>
        </div>
    )
}

export default TranscriptV24

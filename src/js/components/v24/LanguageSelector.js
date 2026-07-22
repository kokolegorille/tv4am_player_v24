/**
 * LanguageSelector - v24 lot C1.3
 *
 * CHANGES IN LOT C1.3
 *   1. Adaptive pills/dropdown decision now considers the ACTUAL available
 *      width, not just a fixed language-count threshold. We estimate the
 *      width pills would need (langs x ~46px) and compare to the measured
 *      action bar width minus a reserve for tools. If pills won't fit, we
 *      switch to dropdown even when language count <= 6.
 *
 *   2. Dropdown click-outside uses CAPTURE phase + composedPath() and a
 *      one-rAF deferral, same robust pattern as DisclaimerBar. The previous
 *      timestamp guard is removed.
 *
 *   3. Dropdown menu opens UPWARD (handled in CSS via bottom:100%) to avoid
 *      being clipped by the player root overflow:hidden.
 *
 * Filtering by element availability and hide-if-single unchanged from C1.2.
 */

import React, { useEffect, useRef, useState, useCallback, useLayoutEffect } from "react"

import { useConfig } from "../../hooks/useConfig"
import { usePlaylist } from "../../hooks/usePlaylist"

const HARD_PILL_MAX = 6          /* never show more than 6 pills, even if they'd fit */
const PILL_WIDTH_EST = 46        /* px per pill incl. gap (heuristic) */
const TOOLS_RESERVE = 180        /* px reserved for tools + disclaimer on the right */
const MIN_PILL_WIDTH = 360       /* below this action bar width, always dropdown */

const detectCoarsePointer = () => {
    if (typeof window === "undefined") return false
    if (typeof window.matchMedia !== "function") return false
    try {
        return window.matchMedia("(pointer: coarse)").matches
    } catch (_) {
        return false
    }
}

const LanguageSelector = () => {
    const { state: config } = useConfig()
    const playlistCtx = usePlaylist()

    const playlistState = (playlistCtx && playlistCtx.state) || {}
    const playlistActions = (playlistCtx && playlistCtx.actions) || {}

    const allowedByConfig = (config && config.availableLang) || []
    const currentElement = playlistState.currentElement
    const currentLang = playlistState.currentLanguage || (config && config.defaultLang) || allowedByConfig[0]

    const elementAvailable = (() => {
        if (typeof playlistActions.getElementAvailableLanguages === "function") {
            return playlistActions.getElementAvailableLanguages(currentElement) || []
        }
        return []
    })()

    const visibleLangs = elementAvailable.length === 0
        ? allowedByConfig
        : allowedByConfig.filter(lang => elementAvailable.includes(lang))

    const wrapRef = useRef(null)
    const dropdownRef = useRef(null)
    const triggerRef = useRef(null)

    const [containerWidth, setContainerWidth] = useState(() => {
        if (typeof document !== "undefined" && document.body) {
            return document.body.offsetWidth || 1000
        }
        return 1000
    })
    const [isCoarse, setIsCoarse] = useState(detectCoarsePointer)
    const [open, setOpen] = useState(false)

    useLayoutEffect(() => {
        if (!wrapRef.current) return
        const target = wrapRef.current.closest(".tv4am-action-bar") || wrapRef.current
        const measure = () => {
            const rect = target.getBoundingClientRect()
            if (rect.width > 0) setContainerWidth(rect.width)
        }
        measure()
        const ro = new ResizeObserver(() => measure())
        ro.observe(target)
        return () => ro.disconnect()
    }, [])

    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return
        let mql
        try { mql = window.matchMedia("(pointer: coarse)") } catch (_) { return }
        const handler = (e) => setIsCoarse(e.matches)
        if (mql.addEventListener) {
            mql.addEventListener("change", handler)
            return () => mql.removeEventListener("change", handler)
        } else if (mql.addListener) {
            mql.addListener(handler)
            return () => mql.removeListener(handler)
        }
    }, [])

    /* Click-outside: capture phase + composedPath + one-rAF deferral */
    useEffect(() => {
        if (!open) return
        const handler = (e) => {
            const path = (typeof e.composedPath === "function") ? e.composedPath() : []
            if (dropdownRef.current && path.includes(dropdownRef.current)) return
            setOpen(false)
        }
        const raf = requestAnimationFrame(() => {
            document.addEventListener("click", handler, true)
        })
        return () => {
            cancelAnimationFrame(raf)
            document.removeEventListener("click", handler, true)
        }
    }, [open])

    useEffect(() => {
        if (!open) return
        const handler = (e) => { if (e.key === "Escape") setOpen(false) }
        window.addEventListener("keydown", handler)
        return () => window.removeEventListener("keydown", handler)
    }, [open])

    const selectLang = useCallback((lang) => {
        if (typeof playlistActions.setCurrentLanguage === "function") {
            playlistActions.setCurrentLanguage(lang)
        }
        setOpen(false)
    }, [playlistActions])

    const onTriggerClick = useCallback(() => {
        setOpen((s) => !s)
    }, [])

    if (!visibleLangs || visibleLangs.length === 0) return null
    if (visibleLangs.length === 1) return null

    /* Adaptive pills/dropdown decision */
    const pillsWidthNeeded = visibleLangs.length * PILL_WIDTH_EST
    const availableForPills = containerWidth - TOOLS_RESERVE
    const pillsFit = pillsWidthNeeded <= availableForPills && containerWidth >= MIN_PILL_WIDTH

    const usePills = !isCoarse
        && visibleLangs.length <= HARD_PILL_MAX
        && pillsFit

    /* ----- PILLS MODE -------------------------------------------------------- */
    if (usePills) {
        return (
            <div className="tv4am-lang-pills" ref={wrapRef} role="tablist" aria-label="Langues">
                {visibleLangs.map((lang) => (
                    <button
                        key={lang}
                        type="button"
                        role="tab"
                        aria-selected={lang === currentLang}
                        className={`tv4am-lang-pill ${lang === currentLang ? "tv4am-lang-pill--active" : ""}`}
                        onClick={() => selectLang(lang)}
                    >
                        {String(lang).toUpperCase()}
                    </button>
                ))}
            </div>
        )
    }

    /* ----- DROPDOWN MODE ---------------------------------------------------- */
    return (
        <div
            className="tv4am-lang-dropdown"
            ref={(el) => { wrapRef.current = el; dropdownRef.current = el }}
        >
            <button
                ref={triggerRef}
                type="button"
                className="tv4am-lang-dropdown__trigger"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={onTriggerClick}
            >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                <span>{(currentLang || "").toUpperCase()}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </button>

            <div
                className="tv4am-lang-dropdown__menu"
                data-open={open ? "true" : "false"}
                role="listbox"
                aria-label="Sélection de langue"
            >
                {visibleLangs.map((lang) => (
                    <button
                        key={lang}
                        type="button"
                        role="option"
                        aria-selected={lang === currentLang}
                        className={`tv4am-lang-dropdown__option ${lang === currentLang ? "tv4am-lang-dropdown__option--active" : ""}`}
                        onClick={() => selectLang(lang)}
                    >
                        <span>{String(lang).toUpperCase()}</span>
                    </button>
                ))}
            </div>
        </div>
    )
}

export default LanguageSelector

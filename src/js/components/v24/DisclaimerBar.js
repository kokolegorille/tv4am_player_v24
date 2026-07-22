/**
 * DisclaimerBar - v24 lot C1.5
 *
 * FIX IN LOT C1.5 - end of the flicker loop
 *   The previous C1.4 version measured overflow on the SAME node it then
 *   hid/showed. That created a feedback loop:
 *     overflow -> switch to button -> text node removed -> space frees up
 *     -> "no overflow" -> switch back to inline -> overflows again -> ...
 *   = infinite flicker.
 *
 *   The fix decouples measurement from display:
 *     - A hidden "measurement" node lives OUTSIDE the flow (position:absolute,
 *       visibility:hidden, white-space:nowrap). It always contains the full
 *       text and never changes the layout. We read its scrollWidth and compare
 *       to the available width of a same-width reference (the container).
 *     - Based on that, we render EITHER the inline text OR the button. Because
 *       the measurement node is out of flow, swapping the visible content does
 *       not change what we measure -> no loop.
 *     - Hysteresis: we switch to button when text width > available, and only
 *       return to inline when text width <= available - HYSTERESIS_PX. This
 *       prevents flutter right at the boundary.
 *
 * Reads ONLY from the playlist-root intros object (event disclaimer).
 */

import React, { useEffect, useState, useRef, useCallback, useLayoutEffect } from "react"
import { renderMarkdown } from "../../services/safeMarkdown"
import { marked } from "marked"

import { useConfig } from "../../hooks/useConfig"
import { usePlaylist } from "../../hooks/usePlaylist"
import { resolveIntroFile } from "../../services/resolveLocalized"

const HYSTERESIS_PX = 48   /* must regain at least this much room to go back inline */

const IconInfo = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
)

const IconClose = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
)

const stripMarkdown = (md) => {
    if (!md) return ""
    return md
        .replace(/^#+\s+/gm, "")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/\*([^*]+)\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
        .replace(/^\s*[-*+]\s+/gm, "")
        .replace(/\n{2,}/g, " ")
        .replace(/\n/g, " ")
        .trim()
}

const DisclaimerBar = () => {
    const { state: config } = useConfig()
    const { state: playlist } = usePlaylist()

    const lang = playlist.currentLanguage || (config && config.defaultLang)
    const defaultLang = config && config.defaultLang
    const introsRoot = playlist.intros || {}

    const introFile = resolveIntroFile(introsRoot, lang, defaultLang)

    const [content, setContent] = useState("")
    const [useButton, setUseButton] = useState(false)
    const [popoverOpen, setPopoverOpen] = useState(false)

    /* Out-of-flow measurement node + the wrapper that defines available width */
    const wrapRef = useRef(null)
    const measureRef = useRef(null)
    const popoverRef = useRef(null)
    const triggerRef = useRef(null)
    const useButtonRef = useRef(false)  /* mirror of state for the observer */

    useEffect(() => { useButtonRef.current = useButton }, [useButton])

    /* Fetch content on language change */
    useEffect(() => {
        let cancelled = false
        if (!introFile) {
            setContent("")
            return
        }
        fetch(introFile)
            .then(r => r.ok ? r.text() : Promise.reject(new Error("Fetch failed")))
            .then(text => { if (!cancelled) setContent(text) })
            .catch(() => { if (!cancelled) setContent("") })
        return () => { cancelled = true }
    }, [introFile])

    const plainText = stripMarkdown(content)

    /* Overflow decision from the OUT-OF-FLOW measurement node.
       The wrapper width is the available space. The measurement node holds
       the full text on a single nowrap line; its scrollWidth is the natural
       text width. Compare with hysteresis. */
    useLayoutEffect(() => {
        if (!plainText) {
            setUseButton(false)
            return
        }

        const wrap = wrapRef.current
        const measure = measureRef.current
        if (!wrap || !measure) return

        const evaluate = () => {
            /* Available width: the wrapper minus a small icon allowance.
               We reserve ~22px for the inline info icon + gap. */
            const available = wrap.clientWidth - 22
            const textWidth = measure.scrollWidth

            if (useButtonRef.current) {
                /* Currently button. Return to inline only if we regained room. */
                if (textWidth <= available - HYSTERESIS_PX) {
                    setUseButton(false)
                }
            } else {
                /* Currently inline. Switch to button if it no longer fits. */
                if (textWidth > available) {
                    setUseButton(true)
                }
            }
        }

        evaluate()

        /* Observe the WRAPPER (available width changes) and the action bar.
           We do NOT observe the measurement node's own box for layout changes
           that we cause - it's out of flow and its text width is stable for a
           given text/font, so this can't loop. */
        const ro = new ResizeObserver(() => evaluate())
        ro.observe(wrap)
        const actionBar = wrap.closest(".tv4am-action-bar")
        if (actionBar) ro.observe(actionBar)

        return () => ro.disconnect()
    }, [plainText])

    /* Popover close: capture phase + composedPath + rAF deferral */
    useEffect(() => {
        if (!popoverOpen) return
        const handler = (e) => {
            const path = (typeof e.composedPath === "function") ? e.composedPath() : []
            if (popoverRef.current && path.includes(popoverRef.current)) return
            if (triggerRef.current && path.includes(triggerRef.current)) return
            setPopoverOpen(false)
        }
        const raf = requestAnimationFrame(() => {
            document.addEventListener("click", handler, true)
        })
        return () => {
            cancelAnimationFrame(raf)
            document.removeEventListener("click", handler, true)
        }
    }, [popoverOpen])

    useEffect(() => {
        if (!popoverOpen) return
        const handler = (e) => { if (e.key === "Escape") setPopoverOpen(false) }
        window.addEventListener("keydown", handler)
        return () => window.removeEventListener("keydown", handler)
    }, [popoverOpen])

    const togglePopover = useCallback(() => setPopoverOpen(s => !s), [])
    const closePopover = useCallback(() => setPopoverOpen(false), [])

    if (!content || !plainText) return null

    return (
        <div className="tv4am-disclaimer" ref={wrapRef} role="note">

            {/* OUT-OF-FLOW measurement node - never affects layout, never seen */}
            <span className="tv4am-disclaimer__measure" ref={measureRef} aria-hidden="true">
                {plainText}
            </span>

            {/* INLINE display (when text fits) */}
            {!useButton && (
                <div className="tv4am-disclaimer--inline" title={plainText}>
                    <span className="tv4am-disclaimer__icon" aria-hidden="true">
                        <IconInfo />
                    </span>
                    <span className="tv4am-disclaimer__text">{plainText}</span>
                </div>
            )}

            {/* BUTTON + popover (when text overflows) */}
            {useButton && (
                <div className="tv4am-disclaimer--popover">
                    <button
                        ref={triggerRef}
                        type="button"
                        className="tv4am-disclaimer__trigger"
                        aria-haspopup="dialog"
                        aria-expanded={popoverOpen}
                        onClick={togglePopover}
                        title="Information"
                    >
                        <IconInfo />
                        <span className="tv4am-disclaimer__trigger-label">Info</span>
                    </button>

                    {popoverOpen && (
                        <div
                            ref={popoverRef}
                            className="tv4am-disclaimer__popover"
                            role="dialog"
                            aria-label="Information"
                        >
                            <div className="tv4am-disclaimer__popover-header">
                                <span>Information</span>
                                <button
                                    type="button"
                                    className="tv4am-disclaimer__popover-close"
                                    onClick={closePopover}
                                    aria-label="Fermer"
                                >
                                    <IconClose />
                                </button>
                            </div>
                            <div
                                className="tv4am-disclaimer__popover-body markdown-body"
                                dangerouslySetInnerHTML={renderMarkdown(content)}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default DisclaimerBar

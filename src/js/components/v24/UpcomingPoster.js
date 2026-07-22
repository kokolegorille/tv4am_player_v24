/**
 * UpcomingPoster - v24 lot C7
 *
 * Pre-event waiting screen, YouTube-live style. Shown when the current
 * element's status is "upcoming" (or legacy "waiting").
 *
 * Displays:
 *   - the event poster image as background (element.image)
 *   - a live-updating countdown to the start time (from PL_Date + PL_Hour)
 *   - the event title
 *
 * Behavior when the countdown reaches zero (validated decision):
 *   calls props.onStart() so the parent can reload the source / switch the
 *   element to live. A small guard prevents calling it more than once.
 *
 * Robustness:
 *   - if the start time can't be parsed, no countdown is shown (just the
 *     poster + title + a neutral "À venir" badge)
 *   - the interval is cleaned up on unmount
 *   - aria-live on the countdown for screen readers
 */

import React, { useEffect, useState, useRef } from "react"

import parseStartDateTime from "../../services/parseStartDateTime"

const formatCountdown = (ms) => {
    if (ms <= 0) return "00:00:00"
    const totalSeconds = Math.floor(ms / 1000)
    const days = Math.floor(totalSeconds / 86400)
    const hours = Math.floor((totalSeconds % 86400) / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    const pad = (n) => String(n).padStart(2, "0")

    if (days > 0) {
        return `${days}j ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    }
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

const UpcomingPoster = ({ element, title, onStart, labels }) => {
    /* Resolve start timestamp once per element (memo-like via ref). */
    const targetMs = parseStartDateTime(element)

    const [now, setNow] = useState(() => Date.now())
    const startFiredRef = useRef(false)

    /* Tick every second while we have a valid target and we're not past it. */
    useEffect(() => {
        if (!targetMs) return
        startFiredRef.current = false
        const id = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(id)
    }, [targetMs])

    /* When the countdown crosses zero, fire onStart() exactly once. */
    useEffect(() => {
        if (!targetMs) return
        if (now >= targetMs && !startFiredRef.current) {
            startFiredRef.current = true
            if (typeof onStart === "function") {
                onStart()
            }
        }
    }, [now, targetMs, onStart])

    const remaining = targetMs ? Math.max(0, targetMs - now) : null
    const reached = targetMs ? now >= targetMs : false

    const style = (element && element.image)
        ? { backgroundImage: `url("${element.image}")` }
        : {}

    const badgeLabel = (labels && labels.upcoming) || "À venir"
    const startingLabel = (labels && labels.starting) || "Le direct va commencer…"
    /* "débutera dans" — connecteur entre le titre et le décompte. */
    const startsInLabel = (labels && labels.startsIn) || "débutera dans"

    return (
        <div className="tv4am-upcoming-poster" style={style}>
            <div className="tv4am-upcoming-poster__scrim" />

            <div className="tv4am-upcoming-poster__content">
                <span className="tv4am-upcoming-poster__badge">{badgeLabel}</span>

                {/* Ligne titre : "[Titre] débutera dans" — le connecteur
                    "débutera dans" n'apparaît que s'il y a un décompte actif. */}
                {title && (
                    <h2 className="tv4am-upcoming-poster__title">
                        {title}
                        {remaining !== null && !reached && (
                            <span className="tv4am-upcoming-poster__title-connector">
                                {" "}{startsInLabel}
                            </span>
                        )}
                    </h2>
                )}

                {remaining !== null && !reached && (
                    <div
                        className="tv4am-upcoming-poster__countdown"
                        aria-live="polite"
                        aria-label="Compte à rebours avant le direct"
                    >
                        {formatCountdown(remaining)}
                    </div>
                )}

                {reached && (
                    <div className="tv4am-upcoming-poster__starting" aria-live="polite">
                        {startingLabel}
                    </div>
                )}
            </div>
        </div>
    )
}

export default UpcomingPoster

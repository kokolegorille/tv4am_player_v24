/**
 * EngagementStats - v24 lot C8.0
 *
 * Optional views counter + like button, displayed in the header meta
 * cluster next to the status badge (LIVE / VOD / UPCOMING).
 *
 * DESIGN PRINCIPLE (industrializable):
 *   The player does NOT invent or store counters. It reads/writes them
 *   through a small HTTP API that the backend (4VS / Phoenix) exposes.
 *   Without a configured endpoint, the component renders NOTHING - so
 *   existing events are completely unaffected.
 *
 * CONFIG (moduleVariable.json, root or features):
 *   "show_view_count": true,        // display the views counter
 *   "show_like_button": true,       // display the like button
 *   "stats_api": "https://api.4vs.example/player-stats"
 *
 * EXPECTED API CONTRACT (backend side):
 *   GET  {stats_api}?id={elementId}
 *     -> 200 {"views": 1234, "likes": 56}
 *   POST {stats_api}/view   body {"id": elementId}      (fire-and-forget)
 *   POST {stats_api}/like   body {"id": elementId}      -> {"likes": 57}
 *   POST {stats_api}/unlike body {"id": elementId}      -> {"likes": 56}
 *
 * BEHAVIOR:
 *   - on element change: report a view (POST /view, once per element per
 *     session), then fetch counters
 *   - live: refresh counters every 60s; vod: single fetch
 *   - like: optimistic toggle, persisted per element in-memory only (no
 *     localStorage per project rule); a page reload allows liking again -
 *     dedup/throttle is the backend's job (IP/session)
 *   - all network errors are silent: stats must never affect playback
 */

import React, { useEffect, useRef, useState } from "react"

import { useConfig } from "../../hooks/useConfig"
import { usePlaylist } from "../../hooks/usePlaylist"

const readCfg = (config, key) =>
    (config && config[key]) ||
    (config && config.features && config.features[key]) ||
    null

const formatCount = (n) => {
    if (n == null || Number.isNaN(n)) return null
    if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, "")}M`
    if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`
    return String(n)
}

const EngagementStats = () => {
    const { state: config } = useConfig()
    const { state: playlistState } = usePlaylist()
    const { currentElement } = playlistState

    const showViews = readCfg(config, "show_view_count") === true
    const showLikes = readCfg(config, "show_like_button") === true
    const statsApi = readCfg(config, "stats_api")

    const [views, setViews] = useState(null)
    const [likes, setLikes] = useState(null)
    const [liked, setLiked] = useState(false)

    /* one view report per element per session (in-memory) */
    const viewedIdsRef = useRef({})
    const likedIdsRef = useRef({})

    const elementId = currentElement && currentElement.id
    const isLive = currentElement &&
        String(currentElement.status || "").toLowerCase() === "live"

    /* Fetch counters + report view on element change. */
    useEffect(() => {
        if (!statsApi || !elementId || (!showViews && !showLikes)) return
        let cancelled = false

        setViews(null)
        setLikes(null)
        setLiked(Boolean(likedIdsRef.current[elementId]))

        const fetchStats = () => {
            fetch(`${statsApi}?id=${encodeURIComponent(elementId)}`)
                .then(r => (r.ok ? r.json() : null))
                .then(data => {
                    if (cancelled || !data) return
                    if (typeof data.views === "number") setViews(data.views)
                    if (typeof data.likes === "number") setLikes(data.likes)
                })
                .catch(() => { /* stats must never break the player */ })
        }

        /* report the view once per element per session */
        if (!viewedIdsRef.current[elementId]) {
            viewedIdsRef.current[elementId] = true
            fetch(`${statsApi}/view`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: elementId }),
            }).catch(() => {})
        }

        fetchStats()

        /* live: refresh every 60s so the counter feels alive */
        let intervalId = null
        if (isLive) intervalId = setInterval(fetchStats, 60000)

        return () => {
            cancelled = true
            if (intervalId) clearInterval(intervalId)
        }
    }, [statsApi, elementId, isLive, showViews, showLikes])

    const handleLike = () => {
        if (!statsApi || !elementId) return
        const next = !liked
        setLiked(next)
        likedIdsRef.current[elementId] = next
        /* optimistic update */
        setLikes(v => (v == null ? v : Math.max(0, v + (next ? 1 : -1))))
        fetch(`${statsApi}/${next ? "like" : "unlike"}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: elementId }),
        })
            .then(r => (r.ok ? r.json() : null))
            .then(data => {
                if (data && typeof data.likes === "number") setLikes(data.likes)
            })
            .catch(() => { /* keep optimistic value */ })
    }

    /* Render nothing unless configured - zero impact on existing events. */
    if (!statsApi || !elementId) return null
    if (!showViews && !showLikes) return null

    const viewsLabel = formatCount(views)
    const likesLabel = formatCount(likes)

    /* C8.3: si NI les vues NI les likes n'ont de valeur chargée depuis
       l'API, on n'affiche rien du tout (évite un "0" orphelin au hover
       quand l'API ne répond pas ou renvoie 0). */
    const hasAnythingToShow =
        (showViews && viewsLabel != null) ||
        (showLikes && likesLabel != null)
    if (!hasAnythingToShow) return null

    return (
        <span className="tv4am-engagement">
            {showViews && viewsLabel != null && (
                <span
                    className="tv4am-engagement__views"
                    title="Vues"
                    aria-label={`${viewsLabel} vues`}
                >
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                        <path
                            fill="currentColor"
                            d="M12 5c-5 0-9 4.5-10 7 1 2.5 5 7 10 7s9-4.5 10-7c-1-2.5-5-7-10-7zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"
                        />
                    </svg>
                    {viewsLabel}
                </span>
            )}
            {showLikes && likesLabel != null && (
                <button
                    type="button"
                    className={liked
                        ? "tv4am-engagement__like tv4am-engagement__like--active"
                        : "tv4am-engagement__like"}
                    onClick={handleLike}
                    title={liked ? "Je n'aime plus" : "J'aime"}
                    aria-pressed={liked}
                    aria-label={liked ? "Je n'aime plus" : "J'aime"}
                >
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                        <path
                            fill="currentColor"
                            d="M2 21h4V9H2v12zM22 10.5c0-1.1-.9-2-2-2h-5.7l.9-4.3v-.3c0-.4-.2-.8-.4-1.1L13.7 2 7.6 8.1c-.4.4-.6.9-.6 1.4V19c0 1.1.9 2 2 2h8c.8 0 1.5-.5 1.8-1.2l3-7.1c.1-.2.2-.5.2-.7v-1.5z"
                        />
                    </svg>
                    {likesLabel != null ? likesLabel : ""}
                </button>
            )}
        </span>
    )
}

export default EngagementStats

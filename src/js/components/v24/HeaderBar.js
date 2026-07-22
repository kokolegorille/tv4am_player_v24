/**
 * HeaderBar - v24 lot C1.3
 *
 * CHANGE IN LOT C1.3
 *   - Added an optional quality badge (e.g. "1080p", "720p") next to the
 *     status badge. Shows the currently-played visual quality. Controlled
 *     by features.header_bar_quality and the `quality` prop fed by VideoStage.
 *
 * Layout (hover mode):
 *   [Title ...........]            [LIVE] [1080p] [Mon. Nov 3, 14:00]
 */

import React from "react"

import CameraIndicator from "./CameraIndicator"
import EngagementStats from "./EngagementStats"

let useTranslation
try {
    useTranslation = require("react-i18next").useTranslation
} catch (_) {
    useTranslation = null
}

const safeT = (t, key, fallback) => {
    if (typeof t === "function") {
        const v = t(key)
        if (v && v !== key) return v
    }
    return fallback
}

const HeaderBar = ({
    title,
    status,
    date,
    time,
    quality,
    showTitle = true,
    showStatus = true,
    showDate = true,
    showQuality = true,
    isRtl = false,
    mode = "hover",
}) => {
    const dir = isRtl ? "rtl" : "ltr"
    const className = mode === "permanent"
        ? "tv4am-header-bar tv4am-header-bar--permanent"
        : "tv4am-header-bar tv4am-header-bar--hover"

    let t = null
    if (useTranslation) {
        try { t = useTranslation().t } catch (_) {}
    }

    const statusLabel = (() => {
        if (status === "live") return safeT(t, "Live", "LIVE")
        if (status === "upcoming") return safeT(t, "Upcoming", "À venir")
        if (status === "vod") return safeT(t, "Replay", "Replay")
        return null
    })()

    const dateLabel = (() => {
        if (!date) return null
        if (time) return `${date} - ${time}`
        return date
    })()

    return (
        <header className={className} dir={dir}>
            {showTitle && (
                <div className="tv4am-header-bar__title">
                    {title || ""}
                </div>
            )}

            {(showStatus || showQuality || showDate) && (
                <div className="tv4am-header-bar__meta">
                    {/* C3.1.3: camera indicator moved here (from VideoStage),
                        positioned just before the status badge in the header
                        top-right cluster. Self-hides when < 2 cameras. */}
                    <CameraIndicator />

                    {/* C8.0: vues + likes optionnels (show_view_count /
                        show_like_button + stats_api). Ne rend rien si non
                        configuré. */}
                    <EngagementStats />

                    {showStatus && statusLabel && (
                        <span
                            className="tv4am-header-bar__status"
                            data-state={status}
                        >
                            {statusLabel}
                        </span>
                    )}
                    {showQuality && quality && (
                        <span className="tv4am-header-bar__quality" title="Qualité de lecture">
                            {quality}
                        </span>
                    )}
                    {showDate && dateLabel && (
                        <span className="tv4am-header-bar__date">
                            {dateLabel}
                        </span>
                    )}
                </div>
            )}
        </header>
    )
}

export default HeaderBar

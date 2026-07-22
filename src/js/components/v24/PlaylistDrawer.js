/**
 * PlaylistDrawer - v24 lot C1.1
 *
 * CHANGES IN LOT C1.1
 *   - Uses centralized resolveTitle / resolveSubtitle / resolveImage helpers
 *     for robust multi-language fallback.
 *   - The card title now ALWAYS shows something (falls back through the full
 *     cascade including PL_Desc_*, title_undefined, any title_*).
 *   - Subtitle uses PL_Desc_<lang> as a fallback when subtitle_<lang> is missing.
 *
 * READS FROM CONTEXT
 *   playlist state: filteredElements, currentElement, categories, currentCategory
 *   playlist actions: setCurrentElement, setCurrentCategory
 */

import React from "react"

import { usePlaylist } from "../../hooks/usePlaylist"
import { useConfig } from "../../hooks/useConfig"

import {
    resolveTitle,
    resolveSubtitle,
    resolveImage,
} from "../../services/resolveLocalized"

const IconClose = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
)

const deriveItemStatus = (element) => {
    if (!element) return "vod"
    const s = (element.status || "").toLowerCase()
    if (s === "live") return "live"
    if (s === "waiting" || s === "upcoming") return "upcoming"
    return "vod"
}

const statusLabel = (status) => {
    if (status === "live") return "LIVE"
    if (status === "upcoming") return "À venir"
    if (status === "vod") return "VOD"
    return ""
}

const formatItemMeta = (element) => {
    const parts = []
    if (element.PL_Date) parts.push(element.PL_Date)
    let cat = element.categorie
    if (Array.isArray(cat)) cat = cat.join(", ")
    if (cat) parts.push(cat)
    return parts.join(" · ")
}

const PlaylistDrawer = ({ open, onClose, pinned = false }) => {
    const { state: playlist, actions } = usePlaylist()
    const { state: config } = useConfig()

    const {
        filteredElements = [],
        currentElement,
        categories = [],
        currentCategory,
        currentLanguage,
    } = playlist

    const lang = currentLanguage || (config && config.defaultLang)
    const defaultLang = config && config.defaultLang

    return (
        <div className="tv4am-playlist-drawer" role="region" aria-label="Playlist">

            <header className="tv4am-playlist-drawer__header">
                <h2 className="tv4am-playlist-drawer__title">
                    Playlist
                    <span className="tv4am-playlist-drawer__count">
                        {filteredElements.length}
                    </span>
                </h2>
                {!pinned && (
                    <button
                        type="button"
                        className="tv4am-playlist-drawer__close"
                        onClick={onClose}
                        aria-label="Fermer la playlist"
                        title="Fermer"
                    >
                        <IconClose />
                    </button>
                )}
            </header>

            {categories.length > 1 && (
                <div className="tv4am-playlist-drawer__categories tv4am-no-scrollbar" role="tablist">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={!currentCategory}
                        className={`tv4am-playlist-drawer__category ${!currentCategory ? "tv4am-playlist-drawer__category--active" : ""}`}
                        onClick={() => actions.setCurrentCategory(null)}
                    >
                        Toutes
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            role="tab"
                            aria-selected={cat === currentCategory}
                            className={`tv4am-playlist-drawer__category ${cat === currentCategory ? "tv4am-playlist-drawer__category--active" : ""}`}
                            onClick={() => actions.setCurrentCategory(cat)}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            )}

            {filteredElements.length === 0 ? (
                <div className="tv4am-playlist-drawer__empty">
                    Aucun élément à afficher
                </div>
            ) : (
                <div className="tv4am-playlist-drawer__list">
                    {filteredElements.map((el, i) => {
                        const isActive = currentElement && (currentElement === el || currentElement.id === el.id)
                        const itemStatus = deriveItemStatus(el)
                        const title = resolveTitle(el, lang, defaultLang)
                        const subtitle = resolveSubtitle(el, lang, defaultLang)
                        const meta = formatItemMeta(el)
                        const image = resolveImage(el, lang, defaultLang)

                        const thumbStyle = image ? { backgroundImage: `url(${image})` } : undefined

                        return (
                            <button
                                key={el.id || i}
                                type="button"
                                className={`tv4am-playlist-item ${isActive ? "tv4am-playlist-item--active" : ""}`}
                                onClick={() => {
                                    actions.setCurrentElement(el)
                                    /* C8.2 (mobile UX): après sélection, on
                                       ferme le drawer pour révéler le player
                                       - sauf en mode épinglé (sidebar
                                       desktop, qui doit rester visible). Sur
                                       mobile le bottom sheet couvrait la
                                       vidéo et restait ouvert. */
                                    if (!pinned && typeof onClose === "function") onClose()
                                }}
                                aria-current={isActive ? "true" : undefined}
                            >
                                <div
                                    className={`tv4am-playlist-item__thumb ${!image ? "tv4am-playlist-item__thumb--default" : ""}`}
                                    style={thumbStyle}
                                />
                                <div className="tv4am-playlist-item__body">
                                    <div className="tv4am-playlist-item__title">{title || "(sans titre)"}</div>
                                    {subtitle && (
                                        <div className="tv4am-playlist-item__subtitle">{subtitle}</div>
                                    )}
                                    {meta && (
                                        <div className="tv4am-playlist-item__meta">{meta}</div>
                                    )}
                                </div>
                                <span
                                    className="tv4am-playlist-item__badge"
                                    data-state={itemStatus}
                                >
                                    {statusLabel(itemStatus)}
                                </span>
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

export default PlaylistDrawer

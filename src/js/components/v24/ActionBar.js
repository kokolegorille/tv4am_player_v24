/**
 * ActionBar - v24 lot C1.2
 *
 * CHANGES IN LOT C1.2
 *   - Removed the "panel" toggle button (cinema mode covers the use case)
 *   - Integrated DisclaimerBar in the left section, between LanguageSelector
 *     and the spacer. Adaptive: inline if intro is short, popover button
 *     if intro is long.
 *
 * LAYOUT
 *   [Lang selector] [DisclaimerBar] ........... [Theme] [Playlist] [Cinema] [Connection]
 */

import React from "react"

import LanguageSelector from "./LanguageSelector"
import CameraSelectorV24 from "./CameraSelectorV24"
import DisclaimerBar from "./DisclaimerBar"

const IconTheme = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="5" />
        <path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
)

const IconPlaylist = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <line x1="8" y1="6" x2="21" y2="6" />
        <line x1="8" y1="12" x2="21" y2="12" />
        <line x1="8" y1="18" x2="21" y2="18" />
        <circle cx="3" cy="6" r="1" fill="currentColor" />
        <circle cx="3" cy="12" r="1" fill="currentColor" />
        <circle cx="3" cy="18" r="1" fill="currentColor" />
    </svg>
)

const IconCinema = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <polyline points="15 3 21 3 21 9" />
        <polyline points="9 21 3 21 3 15" />
        <line x1="21" y1="3" x2="14" y2="10" />
        <line x1="3" y1="21" x2="10" y2="14" />
    </svg>
)

const ActionBar = ({
    features,
    theme,
    cinema,
    drawerOpen,
    showPlaylistButton,
    onToggleTheme,
    onToggleDrawer,
    onToggleCinema,
    isRtl = false,
    connectionState = "connected",
}) => {
    const dir = isRtl ? "rtl" : "ltr"

    return (
        <div className="tv4am-action-bar" dir={dir}>

            {/* ----- LEFT: language selector + disclaimer ------------------- */}
            <div className="tv4am-action-bar__left">
                {features.action_bar_language && <LanguageSelector />}
                <DisclaimerBar />
            </div>

            {/* ----- RIGHT: tools group ------------------------------------- */}
            <div className="tv4am-action-bar__right">

                {/* C3.1: camera selector - self-hides when current element
                    has < 2 cameras, so no flag needed here. */}
                <CameraSelectorV24 />

                {features.action_bar_theme && (
                    <button
                        type="button"
                        data-tool="theme"
                        className={`tv4am-action-bar__tool ${theme === "dark" ? "tv4am-action-bar__tool--active" : ""}`}
                        onClick={onToggleTheme}
                        aria-label="Basculer le thème"
                        title="Thème"
                    >
                        <IconTheme />
                    </button>
                )}

                {features.action_bar_playlist && showPlaylistButton && (
                    <button
                        type="button"
                        data-tool="playlist"
                        className={`tv4am-action-bar__tool ${drawerOpen ? "tv4am-action-bar__tool--active" : ""}`}
                        onClick={onToggleDrawer}
                        aria-label="Playlist"
                        aria-expanded={drawerOpen}
                        title="Playlist"
                    >
                        <IconPlaylist />
                    </button>
                )}

                {features.action_bar_cinema && (
                    <button
                        type="button"
                        data-tool="cinema"
                        className={`tv4am-action-bar__tool ${cinema ? "tv4am-action-bar__tool--active" : ""}`}
                        onClick={onToggleCinema}
                        aria-label="Mode cinéma"
                        aria-pressed={cinema}
                        title="Cinéma"
                    >
                        <IconCinema />
                    </button>
                )}

                {features.action_bar_connection && (
                    <span
                        className={`tv4am-action-bar__connection tv4am-action-bar__connection--${connectionState}`}
                        title={
                            connectionState === "connected" ? "Connecté"
                            : connectionState === "reconnecting" ? "Reconnexion..."
                            : "Déconnecté"
                        }
                        aria-label={`État connexion : ${connectionState}`}
                    />
                )}

            </div>
        </div>
    )
}

export default ActionBar

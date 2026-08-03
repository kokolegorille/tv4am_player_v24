/**
 * PlayerLayout - v24 lot C1.4
 *
 * CHANGES IN LOT C1.4
 *   - closeDrawer is NEVER blocked by playlistPinned when in compact mode
 *     (pinned has no meaning on narrow viewports, so the X must always close).
 *   - On entering compact mode, the drawer is force-closed.
 *   - The drawer is guaranteed closed on mount when the viewport is compact.
 *
 * Kept from C1.3: theater mode, quality flag propagation, status-aware tab.
 */

import React, { useState, useEffect, useRef, useCallback } from "react"

import { useFeatures } from "../../hooks/useFeatures"
import { useTheme } from "../../hooks/useTheme"
import { useConfig } from "../../hooks/useConfig"
import { usePlaylist } from "../../hooks/usePlaylist"

import HeaderBar from "./HeaderBar"
import ActionBar from "./ActionBar"
import PlaylistDrawer from "./PlaylistDrawer"
import ContextPanel from "./ContextPanel"
import VideoStage from "./VideoStage"

import { resolveTitle } from "../../services/resolveLocalized"

const COMPACT_BREAKPOINT = 700

const deriveStatus = (currentElement) => {
    if (!currentElement) return "vod"
    const status = (currentElement.status || "").toLowerCase()
    if (status === "live") return "live"
    if (status === "waiting" || status === "upcoming") return "upcoming"
    return "vod"
}

const isCompactViewport = () => {
    if (typeof window === "undefined") return false
    return window.innerWidth < COMPACT_BREAKPOINT
}

const IconExitTheater = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
)

const PlayerLayout = (props) => {
    const features = useFeatures()
    const { theme, setTheme } = useTheme()
    const { state: config } = useConfig()
    const { state: playlistState } = usePlaylist()

    const { currentElement, currentLanguage, filteredElements } = playlistState

    const status = deriveStatus(currentElement)

    const rtlLangs = config.rtlLang || []
    const isRtl = currentLanguage && rtlLangs.includes(currentLanguage)
    const dir = isRtl ? "rtl" : "ltr"

    const headerBarMode = features.header_bar_mode || "hover"
    const headerBarEnabled = features.header_bar !== false

    const titleForHeader = resolveTitle(currentElement, currentLanguage, config && config.defaultLang)

    /*  ----- COMPACT TRACKING ---------------------------------------------- */

    const [isCompact, setIsCompact] = useState(() => isCompactViewport())

    useEffect(() => {
        if (typeof window === "undefined") return
        const onResize = () => setIsCompact(isCompactViewport())
        window.addEventListener("resize", onResize)
        return () => window.removeEventListener("resize", onResize)
    }, [])

    /*  ----- DRAWER STATE --------------------------------------------------- */

    const playlistPinnedFlag = features.playlist_default_open === true
    /*  Pinned only applies on desktop. In compact it's always false. */
    const playlistPinned = playlistPinnedFlag && !isCompact

    const [drawerOpen, setDrawerOpen] = useState(() => {
        if (isCompactViewport()) return false
        return playlistPinnedFlag
    })

    /*  Force-close the drawer whenever we are (or become) compact. */
    useEffect(() => {
        if (isCompact) setDrawerOpen(false)
    }, [isCompact])

    const toggleDrawer = useCallback(() => setDrawerOpen((s) => !s), [])

    /*  C1.4: closeDrawer is blocked by pinned ONLY on desktop.
        In compact mode, pinned is irrelevant, so the X always closes. */
    const closeDrawer = useCallback(() => {
        if (playlistPinned) return   /* desktop pinned sidebar: nothing to close */
        setDrawerOpen(false)
    }, [playlistPinned])

    const elementCount = (filteredElements || []).length
    const showPlaylistButton = (() => {
        const flag = features.action_bar_playlist
        if (flag === false) return false
        if (flag === "auto") return elementCount > 1
        return true
    })()

    /*  ----- ACTIVE TAB ----------------------------------------------------- */
    const [panelTab, setPanelTab] = useState(() => {
        const def = features.context_panel_default
        if (def === "closed") return null
        if (def === "auto") return undefined
        if (typeof def === "string") return def
        return undefined
    })

    /* C8.14: true des que l'utilisateur choisit un onglet manuellement.
       Empeche l'auto-pick d'ecraser ce choix ; remis a false au changement
       d'element (nouvel auto). */
    const userPickedRef = useRef(false)

    const handleAutoDefaultTabPicked = useCallback((tabKey) => {
        /* C8.14 FIX: au TOUT premier chargement, les onglets dependant de
           donnees asynchrones (transcript via WebSocket) ne sont pas encore
           dans visibleTabs quand l'auto-pick s'execute la 1re fois. Avant,
           on figeait panelTab (a `null` ou au 1er onglet deja present) ->
           l'auto-pick ne se re-declenchait plus (il exige activeTab ===
           undefined) et le transcript n'apparaissait qu'apres un clic.
           Desormais: tant que l'utilisateur n'a PAS choisi manuellement
           (userPickedRef=false) et qu'on est en mode auto, on laisse
           l'auto-pick suivre le 1er onglet disponible, y compris quand la
           liste se peuple apres coup. Un vrai onglet doit etre trouve
           (tabKey non vide) pour figer quoi que ce soit. */
        if (userPickedRef.current) return
        if (tabKey) setPanelTab((current) => current === tabKey ? current : tabKey)
    }, [])

    /* C7.2: when the current element changes AND the panel is in "auto"
       mode, reset panelTab to undefined so the auto mechanism re-picks the
       first available metadata tab for the NEW element. Without this, the
       tab chosen for the first element would stick across element changes
       (e.g. element 1 opens on Intro, element 2 has only Documents but the
       panel would wrongly stay on Intro/closed).
       We only do this in auto mode: if the integrator forced a specific tab
       or "closed", we respect that choice on every element. */
    const elementId = currentElement && (currentElement.id || currentElement.title)
    const prevElementIdRef = useRef(elementId)
    useEffect(() => {
        if (prevElementIdRef.current === elementId) return
        prevElementIdRef.current = elementId
        if (features.context_panel_default === "auto") {
            userPickedRef.current = false
            setPanelTab(undefined)
        }
    }, [elementId, features.context_panel_default])

    const togglePanelTab = useCallback((tab) => {
        userPickedRef.current = true
        setPanelTab((current) => current === tab ? null : tab)
    }, [])

    const closePanel = useCallback(() => {
        /* C8.15: fermer = choix explicite; l'auto-pick ne doit pas rouvrir
           le panneau quand un onglet asynchrone (transcript) arrive apres. */
        userPickedRef.current = true
        setPanelTab(null)
    }, [])

    /*  ----- THEATER MODE --------------------------------------------------- */

    const [theater, setTheater] = useState(false)
    const toggleTheater = useCallback(() => setTheater((s) => !s), [])
    const exitTheater = useCallback(() => setTheater(false), [])

    useEffect(() => {
        if (typeof document === "undefined") return
        if (theater) {
            const prev = document.body.style.overflow
            document.body.style.overflow = "hidden"
            return () => { document.body.style.overflow = prev }
        }
    }, [theater])

    /*  ----- THEME --------------------------------------------------------- */

    const toggleTheme = useCallback(() => {
        if (typeof setTheme === "function") {
            setTheme(theme === "dark" ? "light" : "dark")
        }
    }, [theme, setTheme])

    /*  ----- KEYBOARD: Esc -------------------------------------------------- */

    useEffect(() => {
        const handler = (e) => {
            if (e.key === "Escape") {
                if (theater) {
                    setTheater(false)
                } else if (drawerOpen && !playlistPinned) {
                    setDrawerOpen(false)
                } else if (panelTab) {
                    closePanel()
                }
            }
        }
        window.addEventListener("keydown", handler)
        return () => window.removeEventListener("keydown", handler)
    }, [theater, drawerOpen, panelTab, playlistPinned, closePanel])

    /*  ----- ROOT THEME ATTR ----------------------------------------------- */

    const rootRef = useRef(null)
    useEffect(() => {
        if (rootRef.current) rootRef.current.setAttribute("data-theme", theme || "light")
    }, [theme])

    const headerBarFlags = {
        title: features.header_bar_title !== false,
        status: features.header_bar_status !== false,
        date: features.header_bar_date !== false,
        quality: features.header_bar_quality !== false,
    }

    /*  ====================================================================
        RENDER
        ==================================================================== */

    /*  Drawer is open if: explicitly open, OR pinned (desktop only). */
    const drawerIsOpen = drawerOpen || playlistPinned

    return (
        <div
            ref={rootRef}
            className="tv4am-player-root tv4am-layout"
            data-version="24"
            data-status={status}
            data-theater={theater ? "true" : "false"}
            data-theme={theme}
            data-playlist-pinned={playlistPinned ? "true" : "false"}
            dir={dir}
        >
            {theater && (
                <button
                    type="button"
                    className="tv4am-theater-exit"
                    onClick={exitTheater}
                    aria-label="Quitter le mode théâtre"
                    title="Quitter (Échap)"
                >
                    <IconExitTheater />
                </button>
            )}

            {headerBarEnabled && headerBarMode === "permanent" && (
                <HeaderBar
                    mode="permanent"
                    title={titleForHeader}
                    status={status}
                    date={currentElement?.PL_Date}
                    time={currentElement?.PL_Hour}
                    showTitle={headerBarFlags.title}
                    showStatus={headerBarFlags.status}
                    showDate={headerBarFlags.date}
                    showQuality={false}
                    isRtl={isRtl}
                />
            )}

            <VideoStage
                {...props}
                status={status}
                isRtl={isRtl}
                headerBarMode={headerBarMode}
                headerBarEnabled={headerBarEnabled && headerBarMode === "hover"}
                headerBarFlags={headerBarFlags}
            />

            <ActionBar
                features={features}
                theme={theme}
                cinema={theater}
                drawerOpen={drawerOpen && !playlistPinned}
                showPlaylistButton={showPlaylistButton && !playlistPinned}
                onToggleTheme={toggleTheme}
                onToggleDrawer={toggleDrawer}
                onToggleCinema={toggleTheater}
                isRtl={isRtl}
            />

            {features.context_panel && features.context_panel_visible !== false && (
                <ContextPanel
                    activeTab={panelTab}
                    onChangeTab={togglePanelTab}
                    onClose={closePanel}
                    features={features}
                    status={status}
                    onAutoDefaultTabPicked={handleAutoDefaultTabPicked}
                />
            )}

            {(showPlaylistButton || playlistPinned) && (
                <>
                    <aside
                        className="tv4am-layout__drawer"
                        data-open={drawerIsOpen ? "true" : "false"}
                    >
                        <PlaylistDrawer
                            open={drawerIsOpen}
                            onClose={closeDrawer}
                            pinned={playlistPinned}
                        />
                    </aside>
                    {!playlistPinned && (
                        <div
                            className="tv4am-layout__scrim"
                            data-open={drawerOpen ? "true" : "false"}
                            onClick={closeDrawer}
                            aria-hidden="true"
                        />
                    )}
                </>
            )}
        </div>
    )
}

export default PlayerLayout

// The Main component

// MANAGE PROPS AND CONFIG

// import React, { useEffect, useState, useRef } from "react"
import React, { useEffect, useState } from "react"
// Use i18n
// import { useTranslation } from "react-i18next"

import { useConfig } from "../hooks/useConfig"
import { usePlaylist } from "../hooks/usePlaylist"
import { usePlayer } from "../hooks/usePlayer"
import { useExtendedPlayer } from "../hooks/useExtendedPlayer"
import { useTheme } from "../hooks/useTheme"
import { usePhx } from "../hooks/usePhx"
import useWindowSize from "../hooks/useWindowSize"
// NEW REQUEST, load overlays
// 20240925
import { useOverlays } from "../hooks/useOverlays"

// NEW request, maybe scripts path from props
// 20250424
import { useScripts } from "../hooks/useScripts"

// Variables
import playerVariable from "../playerVariable"

// Components
import Sidebar from "./Sidebar"
import Overlay from "./Overlay"
// import CustomMenus from "./CustomMenus"

// Toolbar under the player
import Toolbar from "./Toolbar"
import Intro from "./Intro"

// import Faces from "./Faces"
// import Documents from "./Documents"
// import Transcript from "./Transcript"
// import Countries from "./Countries"

//
import Tabs from "./Tabs"
import IFrame from "./IFrame"

import Network from "./Network"
import LiveTranscripts from "./LiveTranscripts"
import LivePluginTranscripts from "./LivePluginTranscripts"

// Props: id, playlist, config, all optionals
// Sample props {id: '77009e85-bc6c-488b-93ca-31aa6a732345', playlist: 'playlist.json', config: 'moduleVariable.json'}
// Id should be generated in index.js
// default name is set in playerVariables
//
// const playerVariable = {
//     configFile: "/moduleVariable.json"
// }

const ExtendedPlayer = (props) => {
    // console.log("Tv4AM Player is starting ", props)

    // Loading details are hidden in extended player hook!
    const { playerRef } = useExtendedPlayer()

    const { state: config, actions: configActions } = useConfig()
    const { state: playerState, actions: playerActions } = usePlayer()
    const { state: playlistState, actions: playlistActions } = usePlaylist()
    const { actions: overlaysActions } = useOverlays()
    const { actions: phxActions } = usePhx()
    const { actions: scriptsActions } = useScripts()
    const { theme } = useTheme()
    // const { t } = useTranslation()
    const size = useWindowSize()
    const [className, setClassName] = useState("player-wrapper")

    // Available types: faces, countries, positions
    // const [timelineType, setTimelineType] = useState("faces")
    // Request is to use countries as default!
    // const [timelineType, setTimelineType] = useState("countries")
    
    // const { introFile, faces, countries, documents } = playlistState
    const { currentElement, currentLanguage, introFile } = playlistState

    const isRtl = currentLanguage && (config.rtlLang || []).includes(currentLanguage)

    const { mode } = playerState

    const { socketUrl } = config

    // Do not use the same class as the react container element!
    // const className = mode === "cinema" ? "player-wrapper cinema" : "player-wrapper"

    // Using a unique id for multiple players
    const playerId = props.id || "player"

    // console.log("=> ", className)

    // Change wrapper className depending on mode and size
    // useEffect(() => {
    //     if(size && mode) {
    //         const { height } = size
    //         let tmpClass = "player-wrapper"
    //         if(mode === "cinema") { tmpClass = tmpClass + " cinema"}

    //         if(height < 600) { tmpClass = tmpClass + " small"}
    //         if(height > 800 && height < 1000) { tmpClass = tmpClass + " large"}
    //         if(height > 1000) { tmpClass = tmpClass + " very-large"}

    //         setClassName(tmpClass) 
    //     }
    //     return () => console.log("Clean up")
    // }, [size, mode])

    // NEW Request: Put socketUrl in the moduleVariable
    // useEffect(() => {
    //     const { socketUrl } = props
    //     if (socketUrl) { phxActions.setSocketUrl(socketUrl) }
    // }, [props])

    // NEW Request: Set socketUrl from moduleVariable config
    useEffect(() => {
        if (socketUrl) { 
            phxActions.setSocketUrl(socketUrl) 
        }
    }, [socketUrl])

    // NEW Request: Add support for hiding playlist
    useEffect(() => {
        if(size && mode) {
            const { height } = size
            let tmpClass = "player-wrapper"
            if(mode === "cinema") { tmpClass = tmpClass + " cinema"}

            if(height < 600) { tmpClass = tmpClass + " small"}
            if(height > 800 && height < 1000) { tmpClass = tmpClass + " large"}
            if(height > 1000) { tmpClass = tmpClass + " very-large"}

            if(!config.enablePlaylist) {
                tmpClass = tmpClass + " no-playlist"
            }

            setClassName(tmpClass) 
        }
        
        return () => console.log("Clean up")
    }, [size, mode])

    // Store the reference to the right jwplayer instance
    useEffect(() => {
        // let handleResize
        if (playerRef.current) {
            playerActions.setRef(playerRef)
        }
        return () => console.log("Clean up")
    }, [playerRef.current])

    // load config, or default config at boot time
    // Use props or default from playerVariable.js
    useEffect(() => {
        const configFile = props.config ? props.config : playerVariable.configFile
        console.log("Loading config ", configFile)
        configActions.fetchConfig(configFile)

        return () => console.log("Clean up")
    }, [])

    // New request, maybe load scripts path from props
    // 20250424
    useEffect(() => {
        const liveScript =  props.liveScript ? props.liveScript : scriptsActions.defaultLiveScript()
        const multiScript =  props.multiScript ? props.multiScript : scriptsActions.defaultMultiScript()
        scriptsActions.setLiveScript(liveScript)
        scriptsActions.setMultiScript(multiScript)

        return () => console.log("Clean up")
    }, [])

    // NEW REQUEST, load overlays
    // 20240925
    // Use props
    useEffect(() => {
        const { overlays } = props
        if (overlays) {
            console.log("Loading overlays ", overlays)
            overlaysActions.fetchOverlays(overlays)
        } else {
            console.log("No overlays")
        }

        return () => console.log("Clean up")
    }, [])

    // When the config has loaded, detect player mode
    // Can be playlist and/or network
    // playlist file can be defined in config, or props.
    // If playlist, load
    useEffect(() => {
        if(config) {
            console.log("Config loaded ", config)

            // if (config.defaultLang) { playlistActions.setCurrentLanguage(config.defaultLang) }
            if (config.availableLang) { playlistActions.setAvailableLanguages(config.availableLang) }

            // Countries

            // UNCOMMENT IF YOU WANT TO LOAD DATA FOR ALL COUNTRIES
            //
            // if (config.enableCountries) {
            //     playlistActions.loadAllCountries("countries.json")
            // }

            // if (config.enablePlaylist) {
            //     // LOAD PLAYLIST 

            //     // playlist passed by props have priority over playlist defined in config file.
            //     const playlistFile = props.playlist || config.playlistFile

            //     // Loading playlist will also loads...
            //     //   * elements
            //     //   * currentElement
            //     //   * categories
            //     //   * intros
            //     playlistActions.loadPlaylist(playlistFile)
            // } else if (config.enableNetwork && props.url) {
            //     // NETWORK PLACEHOLDER

            //     const { url } = props

            //     console.log("Loading from Network", url)
            //     playlistActions.loadPlaylistFromUrl(url)
            // } 
            const playlistFile = props.playlist || config.playlistFile
            playlistActions.loadPlaylist(playlistFile)
        }

        return () => console.log("Clean up")
    }, [config])

    return (
        <div className="responsive">
            <div className="responsive-child">
                <div className={className} data-theme={theme}>
                    <div className="player">
                        <div id={playerId} ref={playerRef}></div>
                        <Overlay id={playerId} />
                        <Toolbar />
                        {
                            config.enableNetwork &&
                            <Network />
                        }
                        <IFrame />
                        {
                            config.enableNetwork &&
                            currentElement && 
                            currentElement.status == "live" &&
                            currentElement.enableWebSocket &&
                            <LiveTranscripts />
                            
                        }
                        {
                            config.enableNetwork &&
                            config.enablePluginLiveTranscripts &&
                            currentElement && 
                            currentElement.status == "live" &&
                            <LivePluginTranscripts />
                        }
                    </div>

                    {
                        config.enablePlaylist &&
                        <div className="sidebar">
                            <Sidebar />
                        </div>
                    }

                    <div className="under-player">
                        { config.enableIntro && introFile && <Intro src={introFile} /> }
                    </div>

                    <div className={isRtl ? "footer rtl" : "footer"}>
                        {
                            currentElement &&
                            currentElement.status != "live" &&
                            <Tabs />
                        }
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ExtendedPlayer

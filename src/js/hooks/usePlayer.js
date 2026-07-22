import React, { createContext, useContext, useReducer } from "react"

import jwplayer from "./loadJwplayer"

const PlayerContext = createContext()

const defaultState = {
    // Set jwplayer in state
    jwplayer,
    // Set ref in state
    ref: null,
    // NEW REQUEST: Store environment for os, browser detection
    // 20250124
    environment: {},
    // Not used
    // isFullscreen: false,
    //
    time: {},
    ready: false,
    status: null,
    // Allowed modes : "normal", "cinema"
    mode: "normal"
}

const MODE = ["normal", "cinema", "small"]

const SET_TIME = "SET_TIME"
const SET_READY = "SET_READY"
const SET_MODE = "SET_MODE"
const SET_STATUS = "SET_STATUS"
const SET_REF = "SET_REF"
const SET_ENVIRONMENT = "SET_ENVIRONMENT"
// const SET_IS_FULLSCREEN = "SET_IS_FULLSCREEN"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_TIME:
            newState = {...state, time: action.payload}
            break

        case SET_READY:
            newState = {...state, ready: action.payload}
            break

        case SET_MODE:
            newState = {...state, mode: action.payload}
            break

        case SET_STATUS:
            newState = {...state, status: action.payload}
            break

        case SET_REF:
            newState = {...state, ref: action.payload}
            break

        case SET_ENVIRONMENT:
            newState = {...state, environment: action.payload}
            break

        // case SET_IS_FULLSCREEN:
        //     newState = {...state, isFullscreen: action.payload}
        //     break

        default: newState = state
    }
    // console.log(state, action, newState)

    return newState
}

const usePlayerReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)
    // Ref is the reference to the jwplayer instance.
    // It is needed when using multiple players.
    const {jwplayer, ref, environment} = state

    const setTime = payload => dispatch({type: SET_TIME, payload})
    const setReady = payload => dispatch({type: SET_READY, payload})
    const setMode = payload => {
        if (MODE.includes(payload)) {
            dispatch({type: SET_MODE, payload})
        }
    }
    const setStatus = payload => dispatch({type: SET_STATUS, payload})
    const setRef = payload => dispatch({type: SET_REF, payload})

    // NEW REQUEST: Manage environment
    const setEnvironment = payload => dispatch({type: SET_ENVIRONMENT, payload})
    // Test Browser
    const isAndroidNative = () => !!environment.Browser?.androidNative
    const isChrome = () => !!environment.Browser?.chrome
    const isEdge = () => !!environment.Browser?.edge
    const isFacebook = () => !!environment.Browser?.facebook
    const isFirefox = () => !!environment.Browser?.firefox
    const isIe = () => !!environment.Browser?.ie
    const isMsie = () => !!environment.Browser?.msie
    const isSafari = () => !!environment.Browser?.safari

    // Test OS
    const isAndroid = () => !!environment.OS?.android
    const isIOS = () => !!environment.OS?.iOS
    const isIphone = () => !!environment.OS?.iPhone
    const isIpad = () => !!environment.OS?.iPad
    const isMac = () => !!environment.OS?.mac
    const isMobile = () => !!environment.OS?.mobile
    const isTizen = () => !!environment.OS?.tizen
    const isTizenApp = () => !!environment.OS?.tizenApp
    const isWindows = () => !!environment.OS?.windows

    // Jwplayer.api
    // https://docs.jwplayer.com/players/reference

    // playback
    // const play = () => jwplayer(ref.current).play()
    const play = () => {
        try {
            jwplayer(ref.current).play()
        } catch(error) {
            console.error('Playback failed:', error)
        }
    }
    // jwplayer(ref.current).stop()
    const stop = () => {
        try {
            jwplayer(ref.current).stop()
        } catch(error) {
            console.error('Playback failed:', error)
        }
    }
    // const pause = () => jwplayer(ref.current).pause()
    const pause = () => {
        try {
            jwplayer(ref.current).pause()
        } catch(error) {
            console.error('Playback failed:', error)
        }
    }
    const getState = () => jwplayer(ref.current).getState()
    const getPlaybackRate = () => jwplayer(ref.current).getPlaybackRate()
    const setPlaybackRate = rate => jwplayer(ref.current).setPlaybackRate(rate)

    // seek
    const getAbsolutePosition = () => jwplayer(ref.current).getAbsolutePosition()
    const getDuration = () => jwplayer(ref.current).getDuration()
    const getPosition = () => jwplayer(ref.current).getPosition()
    const seek = args => jwplayer(ref.current).seek(args)

    // playlist
    const next = () => jwplayer(ref.current).next()
    const getPlaylist = () => jwplayer(ref.current).getPlaylist()
    const getPlaylistItem = index => jwplayer(ref.current).getPlaylistItem(index)
    const getPlaylistIndex = () => jwplayer(ref.current).getPlaylistIndex()
    const load = playlist => jwplayer(ref.current).load(playlist)
    const playlistItem = index => jwplayer(ref.current).playlistItem(index)
    const setPlaylistItemCallback = callback => 
        jwplayer(ref.current).setPlaylistItemCallback(callback)
    const removePlaylistItemCallback = () => jwplayer(ref.current).removePlaylistItemCallback()
    const getPlaylistItemPromise = index => jwplayer(ref.current).getPlaylistItemPromise(index)

    // setup
    const remove = () => jwplayer(ref.current).remove()
    const setConfig = config => jwplayer(ref.current).setConfig(config)
    const getProvider = () => jwplayer(ref.current).getProvider()
    const getContainer = () => jwplayer(ref.current).getContainer()
    const getEnvironment = () => jwplayer(ref.current).getEnvironment()
    const getPlugin = () => jwplayer(ref.current).getPlugin()

    // advertising
    const getAdBlock = () => jwplayer(ref.current).getAdBlock()
    const pauseAd = state => jwplayer(ref.current).pauseAd(state)
    const playAd = tag => jwplayer(ref.current).playAd(tag)
    const skipAd = () => jwplayer(ref.current).skipAd()

    // audio tracks
    const getAudioTracks = () => jwplayer(ref.current).getAudioTracks()
    const getCurrentAudioTrack = () => jwplayer(ref.current).getCurrentAudioTrack()
    const setCurrentAudioTrack = index => jwplayer(ref.current).setCurrentAudioTrack(index)

    // buffer
    const getBuffer = () => jwplayer(ref.current).getBuffer()

    // captions
    const setCaptions = styles => jwplayer(ref.current).setCaptions(styles)
    const getCaptionsList = () => jwplayer(ref.current).getCaptionsList()
    const getCurrentCaptions = () => jwplayer(ref.current).getCurrentCaptions()
    const setCurrentCaptions = index => jwplayer(ref.current).setCurrentCaptions(index)

    // cast
    const stopCasting = () => jwplayer(ref.current).stopCasting()
    const requestCast = () => jwplayer(ref.current).requestCast()

    // controls
    const addButton = (img, tooltip, callback, id, btnClass) => 
        jwplayer(ref.current).addButton(img, tooltip, callback, id, btnClass)
    const addCues = cues => jwplayer(ref.current).addCues(cues)
    const getControls = () => jwplayer(ref.current).getControls()
    const getCues = () => jwplayer(ref.current).getCues()
    const getSafeRegion = () => jwplayer(ref.current).getSafeRegion()
    const removeButton = id => jwplayer(ref.current).removeButton(id)
    const setAllowFullScreen = allowFullscreen => jwplayer(ref.current).setAllowFullScreen(allowFullscreen)
    const setControls = state => jwplayer(ref.current).setControls(state)
    const setCues = cues => jwplayer(ref.current).setCues(cues)

    // floating player
    const setFloating = shouldFloat => jwplayer(ref.current).setFloating(shouldFloat)
    const getFloating = () => jwplayer(ref.current).getFloating()

    // quality
    const getQualityLevels = () => jwplayer(ref.current).getQualityLevels()
    const getCurrentQuality = () => jwplayer(ref.current).getCurrentQuality()
    const getVisualQuality = () => jwplayer(ref.current).getVisualQuality()
    const setVisualQuality = index => jwplayer(ref.current).setVisualQuality(index)

    // related
    // resize
    const getFullScreen = () => jwplayer(ref.current).getFullScreen()
    const getHeight = () => jwplayer(ref.current).getHeight()
    const getWidth = () => jwplayer(ref.current).getWidth()
    const resize = (width, height) => jwplayer(ref.current).resize(width, height)

    // sharing
    // viewability
    const getPercentViewable = () => jwplayer(ref.current).getPercentViewable()
    const getViewable = () => jwplayer(ref.current).getViewable()

    // volume
    const getMute = () => jwplayer(ref.current).getMute()
    const getVolume = () => jwplayer(ref.current).getVolume()
    const setMute = state => jwplayer(ref.current).setMute(state)
    const setVolume = volume => jwplayer(ref.current).setVolume(volume)

    // End Jwplayer api

    // Reload player with a new element
    const reloadPlayer = element => {
        jwplayer(ref.current).stop()
        jwplayer(ref.current).load(element)
        jwplayer(ref.current).play()
    }

    // NEW Load player, without play
    const loadPlayer = element => {
        jwplayer(ref.current).stop()
        jwplayer(ref.current).load(element)
    }

    // const createPlayer = (ref, setup, callbacks) => {
    const createPlayer = (setup, callbacks) => {
        console.log("SETUP ", setup)

        /* C8.1 (iOS/iPhone): playsinline est OBLIGATOIRE. Sans lui, iOS
           bascule la vidéo en plein écran NATIF au play, ce qui masque tout
           le HTML par-dessus: overlays régie, transcription in-player,
           header, action bar. C'est la cause des "overlays invisibles sur
           iPhone". On le force ici (au niveau moteur) pour que TOUTES les
           configs d'événements en bénéficient sans toucher aux fichiers
           de config existants. Reste surchargeble par la config si un jour
           un cas l'exige explicitement. */
        const safeSetup = Object.assign({ playsinline: true }, setup)

        jwplayer(ref.current)
            .setup(safeSetup)
            // ONLY FOR DEBUG!
            // .on("all", event => { console.log("EVT: ", event) })

            // Custom
            .on("liveScriptReady", () => {
                if(callbacks["liveScriptReady"]) { callbacks["liveScriptReady"]() }
            })
            .on("multiScriptReady", () => {
                if(callbacks["multiScriptReady"]) { callbacks["multiScriptReady"]() }
            })

            // NEW REQUEST, 20251124, track captions change
            // Captions changed
            .on("captionsChanged", () => {
                if(callbacks["captionsChanged"]) { callbacks["captionsChanged"]() }
            })

            // Base
            .on("ready", () => {
                // setReady(true)
                setStatus("ready")
                if(callbacks["ready"]) { callbacks["ready"]() }
            })
            .on("play", () => {
                setReady(true)
                setStatus("play")
                if(callbacks["play"]) { callbacks["play"]() }
            })
            .on("pause", () => {
                setStatus("pause")
                if(callbacks["pause"]) { callbacks["pause"]() }
            })
            .on("seek", () => {
                setStatus("seek")
                if(callbacks["seek"]) { callbacks["seek"]() }
            })
            //
            .on("playAttemptFailed", () => {
                setStatus("playAttemptFailed")
                if(callbacks["playAttemptFailed"]) { callbacks["playAttemptFailed"]() }
            })
            .on("buffer", () => {
                setStatus("buffer")
                if(callbacks["buffer"]) { callbacks["buffer"]() }
            })
            .on("idle", () => {
                setStatus("idle")
                if(callbacks["idle"]) { callbacks["idle"]() }
            })
            .on("firstFrame", () => {
                setStatus("firstFrame")
                if(callbacks["firstFrame"]) { callbacks["firstFrame"]() }
            })
            .on("error", () => {
                setStatus("error")
                if(callbacks["error"]) { callbacks["error"]() }
            })
            .on("warning", () => {
                setStatus("warning")
                if(callbacks["warning"]) { callbacks["warning"]() }
            })
            .on("audioTrackChanged", e => {
                setStatus("audioTrackChanged")
                if(callbacks["audioTrackChanged"]) { 
                    // The callback needs the new current language

                    const playerAudioTracks = jwplayer(ref.current).getAudioTracks()
                    const playerAudioTrack = playerAudioTracks[e.currentTrack]

                    if (playerAudioTrack.language) {
                        callbacks["audioTrackChanged"](playerAudioTrack.language) 
                    }
                }
            })
            .on("beforePlay", () => {
                setStatus("beforePlay")
                if(callbacks["beforePlay"]) { callbacks["beforePlay"]() }
            })
            .on("complete", () => {
                setStatus("complete")
                if(callbacks["complete"]) { callbacks["complete"]() }
            })
    }

    const actions = {
        setTime, setReady, setMode, setRef, 
        setEnvironment, 
        // Test Browser 
        isAndroidNative, isChrome, isEdge, isFacebook, 
        isFirefox, isIe, isMsie, isSafari, 
        // Test OS
        isAndroid, isIOS, isIphone, isIpad, isMac, 
        isMobile, isTizen, isTizenApp, isWindows, 
        //
        reloadPlayer, createPlayer, loadPlayer,
        // jwplayer api
        // playback
        play, stop, pause, getState, getPlaybackRate, setPlaybackRate,
        // seek
        getAbsolutePosition, getDuration, getPosition, seek,
        // playlist
        next, getPlaylist, getPlaylistItem, getPlaylistIndex, load, playlistItem, 
        setPlaylistItemCallback, removePlaylistItemCallback, getPlaylistItemPromise, 
        // setup
        remove, setConfig, getProvider, getContainer, getEnvironment, getPlugin,
        // advertising
        getAdBlock, pauseAd, playAd, skipAd,
        // audio tracks
        getAudioTracks, getCurrentAudioTrack, setCurrentAudioTrack,
        // buffer
        getBuffer,
        // captions
        setCaptions, getCaptionsList, getCurrentCaptions, setCurrentCaptions,
        // cast
        stopCasting, requestCast,
        // controls
        addButton, addCues, getControls, getCues, getSafeRegion, removeButton,
        setAllowFullScreen, setControls, setCues,
        // floating player
        setFloating, getFloating,
        // quality
        getQualityLevels, getCurrentQuality, getVisualQuality, setVisualQuality, 
        // related
        // resize
        getFullScreen, getHeight, getWidth, resize, 
        // sharing
        // viewability
        getPercentViewable, getViewable,
        // volume
        getMute, getVolume, setMute, setVolume,
    }

    return {state, actions}
}

const PlayerProvider = ({children}) => {
    const {state, actions} = usePlayerReducer()

    return (
        <PlayerContext.Provider value={{state, actions}}>
            {children}
        </PlayerContext.Provider>
    )
}

export default PlayerProvider

export const usePlayer = () => useContext(PlayerContext)
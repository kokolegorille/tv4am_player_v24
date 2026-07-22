import React, { createContext, useContext, useReducer } from "react"

const PluginPlayerContext = createContext()

const defaultState = {
    player: null,
    time: {},
    status: null,
    // NEW REQUEST: Store environment for os, browser detection
    // 20250124
    environment: {},
}

const SET_PLAYER = "SET_PLAYER"
const SET_TIME = "SET_TIME"
const SET_STATUS = "SET_STATUS"
const SET_ENVIRONMENT = "SET_ENVIRONMENT"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_PLAYER:
            newState = { ...state, player: action.payload }
            break
        case SET_TIME:
            newState = {...state, time: action.payload}
            break

        case SET_STATUS:
            newState = {...state, status: action.payload}
            break
            
        case SET_ENVIRONMENT:
            newState = {...state, environment: action.payload}
            break

        default: newState = state
    }
    // Activate only in DEV mode, as setTime generates lots of logs!
    // console.log(state, action, newState)

    return newState
}

const usePluginPlayerReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)
    const { player, environment } = state

    const setPlayer = payload => dispatch({ type: SET_PLAYER, payload })
    const setTime = payload => dispatch({type: SET_TIME, payload})
    const setStatus = payload => dispatch({type: SET_STATUS, payload})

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

    // playback
    // const play = () => player.play()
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
    const getState = () => player.getState()
    const getPlaybackRate = () => player.getPlaybackRate()
    const setPlaybackRate = rate => player.setPlaybackRate(rate)

    // seek
    const getAbsolutePosition = () => player.getAbsolutePosition()
    const getDuration = () => player.getDuration()
    const getPosition = () => player.getPosition()
    const seek = args => player.seek(args)

    const actions = {
        setPlayer, setTime, setStatus,
        setEnvironment, 
        // Test Browser 
        isAndroidNative, isChrome, isEdge, isFacebook, 
        isFirefox, isIe, isMsie, isSafari, 
        // Test OS
        isAndroid, isIOS, isIphone, isIpad, isMac, 
        isMobile, isTizen, isTizenApp, isWindows, 
        // playback
        play, stop, pause, getState, getPlaybackRate, setPlaybackRate,
        // seek
        getAbsolutePosition, getDuration, getPosition, seek,
    }

    return {state, actions}
}

const PluginPlayerProvider = ({children}) => {
    const {state, actions} = usePluginPlayerReducer()

    return (
        <PluginPlayerContext.Provider value={{state, actions}}>
            {children}
        </PluginPlayerContext.Provider>
    )
}

export default PluginPlayerProvider

export const usePluginPlayer = () => useContext(PluginPlayerContext)
// import React, { createContext, useContext, useEffect, useReducer } from "react"

// import playerVariable from "../playerVariable"
import fetchJson from "../services/fetchJson"

import React, { createContext, useContext, useReducer } from "react"

const ConfigContext = createContext()

// Default state: every v23 flag listed here with its OFF/empty default.
//
// IMPORTANT
//   This list is no longer a whitelist for incoming JSON. It is purely a
//   set of safe defaults so v23 components that read e.g. config.enableShare
//   never get `undefined`. The reducer below merges incoming payload on top,
//   keys NOT listed here are now PRESERVED (this is the v24 fix).
const defaultState = {
    defaultLang: null,
    availableLang: [],
    rtlLang: [],
    enablePlaylist: false,
    playlistFile: null,
    enableNetwork: false,
    enableWebSocket: false,
    realtimeChannel: false,
    socketUrl: null,
    enableLanguages: false,
    enableFaces: false,
    enableTranscript: false,
    enableCountries: false,
    enableIntro: false,
    enableDocuments: false,
    enableSynthes: false,
    // enableCustomMenus: true,
    enableSummary: false,
    enableHighlights: false,
    // NEW Request
    // Should be retro compatible...
    enableChapters: true,
    // NEW Request
    enableShare: false,
    // NEW Request
    enablePlugins: false,
    enablePluginLiveTranscripts: false,
    shareList: ["facebook", "twitter", "email", "linkedin", "pinterest"],
    shareLink: "",
}

const LOAD_CONFIG = "LOAD_CONFIG"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case LOAD_CONFIG:
            if (action.payload) {
                // BUGFIX 2026-05 / v24
                //
                // Old behavior: iterated over Object.keys(state) and copied
                // only the keys we already knew about. This silently dropped
                // any unknown key in the JSON, including the v24 `features`
                // block and any v24 flag.
                //
                // New behavior: full merge. Defaults stay as a safety net so
                // v23 code never reads undefined. The payload overlays them,
                // and any extra key (e.g. features, header_bar, tab_*, etc)
                // is preserved for v24 consumers like useFeatures.
                //
                // This is a non-breaking change for v23: every key v23 reads
                // existed in defaultState, so its presence in the merged
                // result is unchanged. Only the SUPERSET grows.
                newState = { ...state, ...action.payload }
            } else {
                console.log("Cannot load undefined config.")
                newState = state
            }
            break

        default: newState = state
    }
    console.log(state, action, newState)

    return newState
}

const useConfigReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    const loadConfig = payload => dispatch({type: LOAD_CONFIG, payload})

    const fetchConfig = file => {
        fetchJson(file)
        .then(config => {
            if (config) {
                loadConfig(config)
            }
        })
    }

    const actions = {
        loadConfig,
        fetchConfig
    }

    return {state, actions}
}

// AUTOMATIC LOADING
// const ConfigProvider = ({children}) => {
//     const {state, actions} = useConfigReducer()

//     useEffect(() => {
//         // Load config from playerVariable
//         const {configFile} = playerVariable
//         fetchJson(configFile)
//         .then(config => actions.loadConfig(config))

//         return () => {
//             console.log("Clean up")
//         }
//     }, [])

//     return (
//         <ConfigContext.Provider value={state}>
//             {children}
//         </ConfigContext.Provider>
//     )
// }

// LOAD CONFIG MANUALLY
const ConfigProvider = ({children}) => {
    const {state, actions} = useConfigReducer()

    return (
        <ConfigContext.Provider value={{state, actions}}>
            {children}
        </ConfigContext.Provider>
    )
}

export default ConfigProvider

export const useConfig = () => useContext(ConfigContext)

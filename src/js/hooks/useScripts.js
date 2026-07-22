// Hook to manage path to scripts
// 20250424

import React, { createContext, useContext, useReducer } from "react"

const ScriptsContext = createContext()

const DEFAULT_LIVE_SCRIPT = "./scripts/liveScript.js"
const DEFAULT_MULTI_SCRIPT = "./scripts/multiScript.js"

const defaultState = {
    liveScript: DEFAULT_LIVE_SCRIPT,
    multiScript: DEFAULT_MULTI_SCRIPT,
    // Plugins
    livePlugin: null,
    multiPlugin: null,
}

const SET_LIVE_SCRIPT = "SET_LIVE_SCRIPT"
const SET_MULTI_SCRIPT = "SET_MULTI_SCRIPT"
const SET_LIVE_PLUGIN = "SET_LIVE_PLUGIN"
const SET_MULTI_PLUGIN = "SET_MULTI_PLUGIN"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_LIVE_SCRIPT:
            newState = { ...state, liveScript: action.payload }
            break

        case SET_MULTI_SCRIPT:
            newState = { ...state, multiScript: action.payload }
            break

        case SET_LIVE_PLUGIN:
            newState = { ...state, livePlugin: action.payload }
            break

        case SET_MULTI_PLUGIN:
            newState = { ...state, multiPlugin: action.payload }
            break

        default: newState = state
    }
    console.log(state, action, newState)

    return newState
}

const useScriptsReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    const defaultLiveScript = () => DEFAULT_LIVE_SCRIPT
    const defaultMultiScript = () => DEFAULT_MULTI_SCRIPT
    const setLiveScript = payload => dispatch({ type: SET_LIVE_SCRIPT, payload })
    const setMultiScript = payload => dispatch({ type: SET_MULTI_SCRIPT, payload })
    const setLivePlugin = payload => dispatch({ type: SET_LIVE_PLUGIN, payload })
    const setMultiPlugin = payload => dispatch({ type: SET_MULTI_PLUGIN, payload })

    const actions = { 
        setLiveScript, setMultiScript,
        setLivePlugin, setMultiPlugin,
        defaultLiveScript, defaultMultiScript
    }

    return { state, actions }
}

const ScriptsProvider = ({ children }) => {
    const { state, actions } = useScriptsReducer()

    return (
        <ScriptsContext.Provider value={{ state, actions }}>
            {children}
        </ScriptsContext.Provider>
    )
}

export default ScriptsProvider

export const useScripts = () => useContext(ScriptsContext)

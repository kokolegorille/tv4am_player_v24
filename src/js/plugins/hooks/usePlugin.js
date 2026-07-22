import React, { createContext, useContext, useReducer } from "react"

const PluginContext = createContext()

const defaultState = {
    config: null,
    div: null,
    // closed, open
    mode: "closed"
}

const SET_CONFIG = "SET_CONFIG"
const SET_DIV = "SET_DIV"
const SET_MODE = "SET_MODE"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_CONFIG:
            newState = { ...state, config: action.payload }
            break
        case SET_DIV:
            newState = { ...state, div: action.payload }
            break
        case SET_MODE:
            newState = { ...state, mode: action.payload }
            break
        default: newState = state
    }
    console.log(state, action, newState)

    return newState
}

const usePluginReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    const setConfig = payload => dispatch({ type: SET_CONFIG, payload })
    const setDiv = payload => dispatch({ type: SET_DIV, payload })
    const setMode = payload => dispatch({ type: SET_MODE, payload })

    const actions = {
        setConfig, setDiv, setMode
    }

    return { state, actions }
}

const PluginProvider = ({ children }) => {
    const { state, actions } = usePluginReducer()

    return (
        <PluginContext.Provider value={{ state, actions }}>
            {children}
        </PluginContext.Provider>
    )
}

export default PluginProvider

export const usePlugin = () => useContext(PluginContext)
import React, { createContext, useContext, useReducer } from "react"

import fetchJson from "../../services/fetchJson"

const PluginOverlaysContext = createContext()

const defaultState = {
    // The whole overlays
    overlays: [],
    // Overlays by id
    currentOverlays: [],
    // Filtered overlays, => Active overlays!
    filteredOverlays: [],
}

const SET_OVERLAYS = "SET_OVERLAYS"
const SET_CURRENT_OVERLAYS = "SET_CURRENT_OVERLAYS"
const SET_FILTERED_OVERLAYS = "SET_FILTERED_OVERLAYS"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_OVERLAYS:
            newState = { ...state, overlays: action.payload }
            break
        case SET_CURRENT_OVERLAYS:
            newState = { ...state, currentOverlays: action.payload }
            break
        case SET_FILTERED_OVERLAYS:
            newState = { ...state, filteredOverlays: action.payload }
            break
        default: newState = state
    }
    console.log(state, action, newState)

    return newState
}

const usePluginOverlaysReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    const fetchOverlays = file => {
        fetchJson(file)
        .then(overlays => {
            if (overlays) {
                setOverlays(overlays)
            }
        })
    }

    // Setters
    const setOverlays = payload => dispatch({ type: SET_OVERLAYS, payload })
    const setCurrentOverlays = payload => dispatch({ type: SET_CURRENT_OVERLAYS, payload })
    const setFilteredOverlays = payload => dispatch({ type: SET_FILTERED_OVERLAYS, payload })

    // Getters
    // get overlays by type, by start_msec, until end_msec
    // Add display position

    const findById = (overL, id) => {
        if (overL) {
            return overL.find(overlay => overlay.id == id)
        } else {
            return null
        }
    }

    const actions = {
        setOverlays, 
        setCurrentOverlays,
        setFilteredOverlays,
        fetchOverlays,
        findById
    }

    return {state, actions}
}

const PluginOverlaysProvider = ({children}) => {
    const {state, actions} = usePluginOverlaysReducer()

    return (
        <PluginOverlaysContext.Provider value={{state, actions}}>
            {children}
        </PluginOverlaysContext.Provider>
    )
}

export default PluginOverlaysProvider

export const usePluginOverlays = () => useContext(PluginOverlaysContext)
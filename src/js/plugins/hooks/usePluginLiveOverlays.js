import React, { createContext, useContext, useReducer } from "react"

const PluginLiveOverlaysContext = createContext()

const defaultState = {
    // The live overlays
    liveOverlays: [],
}

const SET_LIVE_OVERLAYS = "SET_LIVE_OVERLAYS"
const CLEAR_LIVE_OVERLAYS = "CLEAR_LIVE_OVERLAYS"

const PUSH_LIVE_OVERLAY = "PUSH_LIVE_OVERLAY"
const PUSH_LIVE_OVERLAYS = "PUSH_LIVE_OVERLAYS"
const DELETE_LIVE_OVERLAY = "DELETE_LIVE_OVERLAY"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_LIVE_OVERLAYS:
            newState = { ...state, liveOverlays: action.payload }
            break
        case CLEAR_LIVE_OVERLAYS:
            newState = { ...state, liveOverlays: defaultState.liveOverlays }
            break

        case PUSH_LIVE_OVERLAYS:
            newState = { ...state, liveOverlays: action.payload.overlays }
            break 
        case PUSH_LIVE_OVERLAY:
            newState = { ...state, liveOverlays: [...state.liveOverlays, action.payload] }
            break 
        case DELETE_LIVE_OVERLAY:
            newState = { 
                ...state, 
                liveOverlays: state.liveOverlays.filter(o => o.id !== action.payload.id) 
            }
            break 

        default: newState = state
    }
    console.log(state, action, newState)

    return newState
}

const usePluginLiveOverlaysReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    // Setters
    const setLiveOverlays = payload => dispatch({ type: SET_LIVE_OVERLAYS, payload })
    const clearLiveOverlays = _payload => dispatch({ type: SET_LIVE_OVERLAYS })

    const pushLiveOverlay = payload => dispatch({ type: PUSH_LIVE_OVERLAY, payload })
    const pushLiveOverlays = payload => dispatch({ type: PUSH_LIVE_OVERLAYS, payload })
    const deleteLiveOverlay = payload => dispatch({ type: DELETE_LIVE_OVERLAY, payload })

    const actions = {
        setLiveOverlays, clearLiveOverlays,
        pushLiveOverlay, pushLiveOverlays,
        deleteLiveOverlay
    }

    return {state, actions}
}

const PluginLiveOverlaysProvider = ({children}) => {
    const {state, actions} = usePluginLiveOverlaysReducer()

    return (
        <PluginLiveOverlaysContext.Provider value={{state, actions}}>
            {children}
        </PluginLiveOverlaysContext.Provider>
    )
}

export default PluginLiveOverlaysProvider

export const usePluginLiveOverlays = () => useContext(PluginLiveOverlaysContext)
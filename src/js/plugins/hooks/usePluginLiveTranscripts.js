import React, { createContext, useContext, useReducer } from "react"

const PluginLiveTranscriptsContext = createContext()

const defaultState = {
    partial: null,
    last: null
}

const SET_PARTIAL = "SET_PARTIAL"
const CLEAR_PARTIAL = "CLEAR_PARTIAL"
const SET_LAST = "SET_LAST"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_PARTIAL:
            newState = { ...state, partial: action.payload}
            break
        case CLEAR_PARTIAL:
            newState = { ...state, partial: null}
            break
        case SET_LAST:
            // Reset partial when receiving last transcript
            newState = { 
                ...state, 
                last: action.payload, 
                partial: null
            }
            break
        default: newState = state
    }
    console.log(state, action, newState)
    return newState
}

const usePluginLiveTranscriptsReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    const setPartial = payload => dispatch({ type: SET_PARTIAL, payload })
    const clearPartial = _payload => dispatch({ type: CLEAR_PARTIAL })
    const setLast = payload => dispatch({ type: SET_LAST, payload })

    const actions = {
        setPartial, clearPartial,
        setLast
    }

    return {state, actions}
}

const PluginLiveTranscriptsProvider = ({children}) => {
    const {state, actions} = usePluginLiveTranscriptsReducer()

    return (
        <PluginLiveTranscriptsContext.Provider value={{state, actions}}>
            {children}
        </PluginLiveTranscriptsContext.Provider>
    )
}

export default PluginLiveTranscriptsProvider

export const usePluginLiveTranscripts = () => useContext(PluginLiveTranscriptsContext)
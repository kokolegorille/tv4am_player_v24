import React, { createContext, useContext, useReducer } from "react"

const PluginLivePollsContext = createContext()

const defaultState = {
    // The live overlays
    livePolls: [],
}

const SET_LIVE_POLLS = "SET_LIVE_POLLS"
const CLEAR_LIVE_POLLS = "CLEAR_LIVE_POLLS"

const PUSH_LIVE_POLL = "PUSH_LIVE_POLL"
const PUSH_LIVE_POLLS = "PUSH_LIVE_POLLS"
const DELETE_LIVE_POLL = "DELETE_LIVE_POLL"

const UPDATE_RESULTS = "UPDATE_RESULTS"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_LIVE_POLLS:
            newState = { ...state, livePolls: action.payload }
            break
        case CLEAR_LIVE_POLLS:
            newState = { ...state, livePolls: defaultState.livePolls }
            break

        case PUSH_LIVE_POLLS:
            newState = { ...state, livePolls: action.payload.polls }
            break 
        case PUSH_LIVE_POLL:
            newState = { ...state, livePolls: [...state.livePolls, action.payload] }
            break 
        case DELETE_LIVE_POLL:
            newState = { 
                ...state, 
                livePolls: state.livePolls.filter(o => o.id !== action.payload.id) 
            }
            break 

        case UPDATE_RESULTS:
            newState = { 
                ...state, 
                livePolls: state.livePolls.map(o => {
                    if (o.id !== action.payload.id) {
                        return o
                    } else {
                        return {
                            ...o,
                            results: action.payload.results
                        }
                    }
                }) 
            }
            break

        default: newState = state
    }
    console.log(state, action, newState)

    return newState
}

const usePluginLivePollsReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    // Setters
    const setLivePolls = payload => dispatch({ type: SET_LIVE_POLLS, payload })
    const clearLivePolls = _payload => dispatch({ type: SET_LIVE_POLLS })

    const pushLivePoll = payload => dispatch({ type: PUSH_LIVE_POLL, payload })
    const pushLivePolls = payload => dispatch({ type: PUSH_LIVE_POLLS, payload })
    const deleteLivePoll = payload => dispatch({ type: DELETE_LIVE_POLL, payload })

    const updateResults = payload => dispatch({ type: UPDATE_RESULTS, payload })

    const actions = {
        setLivePolls, clearLivePolls,
        pushLivePoll, pushLivePolls, 
        deleteLivePoll,
        updateResults
    }

    return {state, actions}
}

const PluginLivePollsProvider = ({children}) => {
    const {state, actions} = usePluginLivePollsReducer()

    return (
        <PluginLivePollsContext.Provider value={{state, actions}}>
            {children}
        </PluginLivePollsContext.Provider>
    )
}

export default PluginLivePollsProvider

export const usePluginLivePolls = () => useContext(PluginLivePollsContext)
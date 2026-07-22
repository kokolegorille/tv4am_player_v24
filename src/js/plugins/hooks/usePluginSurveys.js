import React, { createContext, useContext, useReducer } from "react"

import fetchJson from "../../services/fetchJson"

const PluginSurveysContext = createContext()

const defaultState = {
    surveys: [],
    currentSurvey: null,
}

const SET_SURVEYS = "SET_SURVEYS"
const SET_CURRENT_SURVEY = "SET_CURRENT_SURVEY"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_SURVEYS:
            newState = { ...state, surveys: action.payload }
            break
        case SET_CURRENT_SURVEY:
            newState = { ...state, currentSurvey: action.payload }
            break
        default: newState = state
    }
    console.log(state, action, newState)

    return newState
}

const usePluginSurveysReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    const fetchSurveys = file => {
        fetchJson(file)
        .then(surveys => {
            if (surveys) {
                setSurveys(surveys)
            }
        })
    }

    // Setters
    const setSurveys = payload => dispatch({ type: SET_SURVEYS, payload })
    const setCurrentSurvey = payload => dispatch({ type: SET_CURRENT_SURVEY, payload })

    // Getters
    // get surveys by type, by start_msec, until end_msec
    // Add display position

    const findById = (surveys, id) => {
        if (surveys) {
            return surveys.find(survey => survey.id == id)
        } else {
            return null
        }
    }

    const actions = {
        fetchSurveys,
        setSurveys, 
        setCurrentSurvey,
        findById
    }

    return {state, actions}
}

const PluginSurveysProvider = ({children}) => {
    const {state, actions} = usePluginSurveysReducer()

    return (
        <PluginSurveysContext.Provider value={{state, actions}}>
            {children}
        </PluginSurveysContext.Provider>
    )
}

export default PluginSurveysProvider

export const usePluginSurveys = () => useContext(PluginSurveysContext)
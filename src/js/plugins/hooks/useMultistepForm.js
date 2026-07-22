import React, { createContext, useContext, useReducer } from "react"

const MultistepFormContext = createContext()

const defaultState = {
    steps: [],
    currentStepIndex: 0,
    currentElements: []
}

const SET_STEPS = "SET_STEPS"
const SET_CURRENT_STEP_INDEX = "SET_CURRENT_STEP_INDEX"
const SET_CURRENT_ELEMENTS = "SET_CURRENT_ELEMENTS"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_STEPS:
            newState = { ...state, steps: action.payload }
            break
        case SET_CURRENT_STEP_INDEX:
            newState = { ...state, currentStepIndex: action.payload }
            break
        case SET_CURRENT_ELEMENTS:
            newState = { ...state, currentElements: action.payload }
            break
        default: newState = state
    }
    console.log(state, action, newState)

    return newState
}

const useMultistepFormReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)
    const { steps, currentStepIndex } = state

    const setSteps = payload => dispatch({ type: SET_STEPS, payload })
    const setCurrentStepIndex = payload => dispatch({ type: SET_CURRENT_STEP_INDEX, payload })
    const setCurrentElements = payload => dispatch({ type: SET_CURRENT_ELEMENTS, payload })
    const next = () => {
        if (currentStepIndex >= steps.length - 1) return 
        setCurrentStepIndex(currentStepIndex + 1)
    }
    const back = () => {
        if (currentStepIndex === 0) return 
        setCurrentStepIndex(currentStepIndex - 1)
    }
    const isFirst = () => currentStepIndex === 0
    const isLast = () => currentStepIndex >= steps.length - 1

    const actions = {
        setSteps, setCurrentElements,
        next, back,
        isFirst, isLast
    }

    return {state, actions}
}

const MultistepFormProvider = ({children}) => {
    const {state, actions} = useMultistepFormReducer()

    return (
        <MultistepFormContext.Provider value={{state, actions}}>
            {children}
        </MultistepFormContext.Provider>
    )
}

export default MultistepFormProvider

export const useMultistepForm = () => useContext(MultistepFormContext)
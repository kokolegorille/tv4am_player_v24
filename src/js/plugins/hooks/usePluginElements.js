import React, { createContext, useContext, useReducer } from "react"

const PluginElementsContext = createContext()

const DEFAULT_LANG = "en"

const defaultState = {
    elements: [],
    currentId: null,
    //
    defaultLang: DEFAULT_LANG,
    currentLang: DEFAULT_LANG,
    //
    faces: [],
    recommendations: [],
    // fileDict is an object with files as keys, and element's id as values
    // It is used to get the id from a source file
    fileDict: {},
}

const SET_ELEMENTS = "SET_ELEMENTS"
const SET_CURRENT_ID = "SET_CURRENT_ID"
const SET_CURRENT_LANG = "SET_CURRENT_LANG"
const SET_FACES = "SET_FACES"
const SET_RECOMMENDATIONS = "SET_RECOMMENDATIONS"
const SET_FILE_DICT = "SET_FILE_DICT"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_ELEMENTS:
            newState = { ...state, elements: action.payload }
            break
        case SET_FILE_DICT:
            newState = { ...state, fileDict: action.payload }
            break
        case SET_CURRENT_LANG:
            newState = { ...state, currentLang: action.payload }
            break
        case SET_FACES:
            newState = { ...state, faces: action.payload }
            break
        case SET_RECOMMENDATIONS:
            newState = { ...state, recommendations: action.payload }
            break
        case SET_CURRENT_ID:
            newState = { ...state, currentId: action.payload }
            break
        default: newState = state
    }
    console.log(state, action, newState)

    return newState
}

const usePluginElementsReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)
    const { elements, currentId } = state

    const setElements = payload => dispatch({ type: SET_ELEMENTS, payload })

    const setFileDict = payload => dispatch({ type: SET_FILE_DICT, payload })

    const setCurrentLang = payload => dispatch({ type: SET_CURRENT_LANG, payload })

    const setCurrentId = payload => dispatch({ type: SET_CURRENT_ID, payload })

    const setFaces = payload => dispatch({ type: SET_FACES, payload })

    const setRecommendations = payload => dispatch({ type: SET_RECOMMENDATIONS, payload })

    const getCurrentElement = () => elements.find(el => el.id == currentId)

    const actions = {
        setElements, 
        setFileDict,
        setCurrentId, 
        setCurrentLang, 
        setFaces,
        setRecommendations,
        getCurrentElement,
    }

    return { state, actions }
}

const PluginElementsProvider = ({ children }) => {
    const { state, actions } = usePluginElementsReducer()

    return (
        <PluginElementsContext.Provider value={{ state, actions }}>
            {children}
        </PluginElementsContext.Provider>
    )
}

export default PluginElementsProvider

export const usePluginElements = () => useContext(PluginElementsContext)
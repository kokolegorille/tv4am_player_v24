import React, { createContext, useContext, useReducer } from "react"

import fetchJson from "../../services/fetchJson"

const PluginFacesContext = createContext()

const defaultState = {
    faces: [],
    currentFace: null,
    // Filtered faces, => Active faces!
    filteredFaces: [],
}

const SET_FACES = "SET_FACES"
const SET_CURRENT_FACE = "SET_CURRENT_FACE"
const SET_FILTERED_FACES = "SET_FILTERED_FACES"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_FACES:
            newState = { ...state, faces: action.payload }
            break
        case SET_CURRENT_FACE:
            newState = { ...state, currentFace: action.payload }
            break
        case SET_FILTERED_FACES:
            newState = { ...state, filteredFaces: action.payload }
            break
        default: 
            newState = state
            break
    }
    console.log(state, action, newState)

    return newState
}

const usePluginFacesReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    const fetchFaces = file => {
        fetchJson(file)
        .then(faces => {
            if (faces) {
                setFaces(faces)
            }
        })
    }

    // Setters
    const setFaces = payload => dispatch({ type: SET_FACES, payload })
    const setCurrentFace = payload => dispatch({ type: SET_CURRENT_FACE, payload })
    const setFilteredFaces = payload => dispatch({ type: SET_FILTERED_FACES, payload })

    // Getters
    // get faces by type, by start_msec, until end_msec
    // Add display position

    const findById = (faces, id) => {
        if (faces) {
            return faces.find(face => face.id == id)
        } else {
            return null
        }
    }

    const actions = {
        fetchFaces,
        setFaces, 
        setCurrentFace,
        setFilteredFaces,
        findById
    }

    return {state, actions}
}

const PluginFacesProvider = ({children}) => {
    const {state, actions} = usePluginFacesReducer()

    return (
        <PluginFacesContext.Provider value={{state, actions}}>
            {children}
        </PluginFacesContext.Provider>
    )
}

export default PluginFacesProvider

export const usePluginFaces = () => useContext(PluginFacesContext)
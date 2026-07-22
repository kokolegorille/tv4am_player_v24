import React, { createContext, useContext, useReducer } from "react"

import { MAX_TRANSCRIPTS } from "../config"

const TranscriptionsContext = createContext()

const defaultState = {
    // Stores transcripts with lang as key
    transcriptions: {},
    // Stores traductions with lang as key
    traductions: {},
    // NEW REQUEST, support for streaming
    // 20251027
    // Stores partial transcript with lang as key
    partialTranscription: {},
    // Stores partial traduction with lang as key
    partialTraduction: {},
}

const SET_TRANSCRIPTIONS = "SET_TRANSCRIPTIONS"
const SET_TRADUCTIONS = "SET_TRADUCTIONS"
const PUSH_TRANSCRIPTION = "PUSH_TRANSCRIPTION"
const PUSH_TRANSCRIPTIONS = "PUSH_TRANSCRIPTIONS"
const PUSH_TRADUCTION = "PUSH_TRADUCTION"
const PUSH_TRADUCTIONS = "PUSH_TRADUCTIONS"
const DELETE_TRANSCRIPTION = "DELETE_TRANSCRIPTION"
const DELETE_ALL_TRANSCRIPTIONS = "DELETE_ALL_TRANSCRIPTIONS"
const DELETE_TRADUCTION = "DELETE_TRADUCTION"
const DELETE_ALL_TRADUCTIONS = "DELETE_ALL_TRADUCTIONS"
// NEW REQUEST, support for streaming data
// 20251027
const PUSH_PARTIAL_TRANSCRIPTION = "PUSH_PARTIAL_TRANSCRIPTION"
const PUSH_PARTIAL_TRADUCTION = "PUSH_PARTIAL_TRADUCTION"
// Stream with traductions
const PUSH_FULL = "PUSH_FULL"
const PUSH_FULL_PARTIAL = "PUSH_FULL_PARTIAL"

// Helper to merge start_time and end_time from transcript to traduction
const mergeTimeAndId = (traduction, transcription) => (
    Object.assign(traduction, {
        // Overwrite the ID, to be able to delete by transcription id
        id: transcription.id,
        start_time: transcription.start_time,
        end_time: transcription.end_time,
    })
)

// Helper to convert transcript or traduction to vtt string
const toVtt = transcript => `${transcript.start_time} --> ${transcript.end_time}\n${transcript.content}\n\n`

const reducer = (state, action) => {
    let newState
    let copy = {}
    let copy_traductions = {}
    let lang
    switch (action.type) {
        case SET_TRANSCRIPTIONS:
            newState = { ...state, transcriptions: action.payload }
            break

        case PUSH_TRANSCRIPTION:
            if (action.payload.lang) {
                lang = action.payload.lang
                copy = Object.assign({}, state.transcriptions)
                // copy[lang] = [...(copy[lang] || []), action.payload]
                copy[lang] = [...(copy[lang] || []), action.payload].slice(-MAX_TRANSCRIPTS)

                newState = { 
                    ...state, 
                    transcriptions: copy, 
                    // Reset partial when a final version is received
                    // partialTranscription: {}
                }
            } else {
                console.log("Warning, no lang detected in the transcript")
                newState = state
            }
            break

        // Rehydrate data
        case PUSH_TRANSCRIPTIONS:
            // Receive many transcripts, maybe with transcriptions
            // The payload is an object with transcriptions key, 
            // which contasins a list of all data
            if ((action.payload.transcriptions || []).length > 0) {
                // Start with a fresh state
                copy = {}

                // Process each traductions
                action.payload.transcriptions.forEach(transcription => {
                    if (transcription.lang) {
                        // copy[transcription.lang] = [
                        //     ...(copy[transcription.lang] || []), 
                        //     transcription
                        // ]
                        copy[transcription.lang] = [
                            ...(copy[transcription.lang] || []), 
                            transcription
                        ].slice(-MAX_TRANSCRIPTS)
                    } else {
                        console.log("Warning, no lang detected in the transcript")
                    }

                    // if ((transcription.traductions.length || []) > 0) {
                    //     transcription.traductions.reduce((acc, traduction) => {
                    //         // acc[traduction.lang] = [
                    //         //     ...(acc[traduction.lang] || []), 
                    //         //     mergeTimeAndId(traduction, transcription)
                    //         // ]
                    //         acc[traduction.lang] = [
                    //             ...(acc[traduction.lang] || []), 
                    //             mergeTimeAndId(traduction, transcription)
                    //         ].slice(-MAX_TRANSCRIPTS)
                    //         return acc
                    //     }, copy)
                    // }
                })

                newState = { 
                    ...state, 
                    transcriptions: copy,
                    // Reset partial when a final version is received
                    // partialTranscription: {}
                }
            } else {
                newState = {
                    ...state,
                    // Reset partial when a final version is received
                    // partialTranscription: {}
                }
            }
            break

        case DELETE_TRANSCRIPTION:
            copy = Object.assign({}, state.transcriptions)
            // Delete in all transcriptions keys for payload.id
            Object.keys(copy).reduce((acc, key) => {
                acc[key] = (acc[key] || []).filter(el => el.id != action.payload.id)
                return acc
            }, copy)
            // newState = { ...state, transcriptions: copy }

            // NEW REQUEST, delete traductions wit the same id
            copy_traductions = Object.assign({}, state.traductions)
            // Delete in all traductions keys for payload.id
            Object.keys(copy_traductions).reduce((acc, key) => {
                acc[key] = (acc[key] || []).filter(el => el.id != action.payload.id)
                return acc
            }, copy_traductions)

            newState = { ...state, 
                transcriptions: copy,
                traductions: copy_traductions
            }

            break

        // case DELETE_ALL_TRANSCRIPTIONS:
        //     newState = { ...state, transcriptions: defaultState.transcriptions }
        //     break

        case DELETE_ALL_TRANSCRIPTIONS:
            // NEW REQUEST, also filter traductions, if it is the same id

            const firstKey = Object.keys(state.transcriptions)[0]
            const list = state.transcriptions[firstKey] || []

            const idSet = new Set(
              list
                .map(t => t.id)
                .filter(id => id != null) // optional: removes null/undefined
            )

            copy_traductions = Object.assign({}, state.traductions)
            Object.keys(copy_traductions).reduce((acc, key) => {
                acc[key] = (acc[key] || []).filter(el => ! idSet.has(el.id))
                return acc
            }, copy_traductions)


            newState = { ...state, 
                transcriptions: {},
                traductions: copy_traductions,
                partialTranscription: {}
            }
            break

        // Traductions
        case SET_TRADUCTIONS:
            newState = { ...state, traductions: action.payload }
            break

        case PUSH_TRADUCTION:
            // Receive one transcript or one traduction, with many embedded traductions
            if ((action.payload.traductions || []).length > 0) {
                copy_traductions = Object.assign({}, state.traductions)

                action.payload.traductions.reduce((acc, traduction) => {
                    // acc[traduction.lang] = [
                    //     ...(acc[traduction.lang] || []), 
                    //     mergeTimeAndId(traduction, action.payload)
                    // ]
                    acc[traduction.lang] = [
                        ...(acc[traduction.lang] || []), 
                        mergeTimeAndId(traduction, action.payload)
                    ].slice(-MAX_TRANSCRIPTS)
                    return acc
                }, copy_traductions)

                // newState = { ...state, transcriptions: copy_traductions }
                newState = { 
                    ...state, 
                    traductions: copy_traductions,
                    // Reset partial when a final version is received
                    // partialTraduction: {}  
                }
            } else {
                console.log("Warning, no traductions detected in the traduction")
                newState = state
            }            
            break

        // PREVIOUS WAY TO LOAD TRADUCTIONS FROM TRANSCRIPT

        // case PUSH_TRADUCTIONS:
        //     // Receive one transcript, with many traductions
        //     if ((action.payload.traductions || []).length > 0) {
        //         copy = Object.assign({}, state.transcriptions)

        //         action.payload.traductions.reduce((acc, traduction) => {
        //             // acc[traduction.lang] = [
        //             //     ...(acc[traduction.lang] || []), 
        //             //     mergeTimeAndId(traduction, action.payload)
        //             // ]
        //             acc[traduction.lang] = [
        //                 ...(acc[traduction.lang] || []), 
        //                 mergeTimeAndId(traduction, action.payload)
        //             ].slice(-MAX_TRANSCRIPTS)
        //             return acc
        //         }, copy)

        //         newState = { ...state, transcriptions: copy }
        //     } else {
        //         console.log("Warning, no traductions detected in the transcript")
        //         newState = state
        //     }
        //     break

        case PUSH_TRADUCTIONS:
            // Receive many traductions, maybe with traductions
            // The payload is an object with traductions key, 
            // which contasins a list of all data
            if ((action.payload.traductions || []).length > 0) {
                // Start with a fresh state
                copy = {}

                // Process each traductions
                action.payload.traductions.forEach(traduction => {
                    // if (traduction.lang) {
                    //     // copy[transcription.lang] = [
                    //     //     ...(copy[transcription.lang] || []), 
                    //     //     transcription
                    //     // ]
                    //     copy[traduction.lang] = [
                    //         ...(copy[traduction.lang] || []), 
                    //         traduction
                    //     ].slice(-MAX_TRANSCRIPTS)
                    // } else {
                    //     console.log("Warning, no lang detected in the traductions")
                    // }

                    if ((traduction.traductions || []).length > 0) {
                        traduction.traductions.reduce((acc, t) => {
                            // acc[traduction.lang] = [
                            //     ...(acc[traduction.lang] || []), 
                            //     mergeTimeAndId(traduction, transcription)
                            // ]
                            acc[t.lang] = [
                                ...(acc[t.lang] || []), 
                                mergeTimeAndId(t, traduction)
                            ].slice(-MAX_TRANSCRIPTS)
                            return acc
                        }, copy)
                    }
                })

                newState = { 
                    ...state, 
                    traductions: copy,
                    // Reset partial when a final version is received
                    // partialTraduction: {}  
                }
            } else {
                newState = {
                    ...state,
                    // Reset partial when a final version is received
                    // partialTraduction: {} 
                }
            }
            break

        case DELETE_TRADUCTION:
            copy = Object.assign({}, state.traductions)
            // Delete in all traductions keys for payload.id
            Object.keys(copy).reduce((acc, key) => {
                acc[key] = (acc[key] || []).filter(el => el.id != action.payload.id)
                return acc
            }, copy)
            newState = { ...state, traductions: copy }
            break

        case DELETE_ALL_TRADUCTIONS:
            newState = { ...state, traductions: {}, partialTraduction: {} }
            break

        case PUSH_PARTIAL_TRANSCRIPTION:
            // console.log("===> PUSH_PARTIAL_TRANSCRIPTION action.payload: ", action.payload)
            if (action.payload.lang) {
                lang = action.payload.lang

                copy = {}
                copy[lang] = action.payload

                newState = { 
                    ...state, 
                    partialTranscription: copy
                }

            } else {
                console.log("Warning, no lang detected in the partial transcript")
                newState = state
            }
            break

        case PUSH_PARTIAL_TRADUCTION:
            // console.log("===> PUSH_PARTIAL_TRADUCTION action.payload: ", action.payload)
            if ((action.payload.traductions || []).length > 0) {
                copy_traductions = {}
                action.payload.traductions.reduce((acc, traduction) => {
                    acc[traduction.lang] = traduction
                    return acc
                }, copy_traductions)

                newState = { 
                    ...state, 
                    partialTraduction: copy_traductions
                }

            } else {
                console.log("Warning, no partial traductions detected")
                newState = state
            }
            break
            
        case PUSH_FULL:
            console.log("===> PUSH_FULL action.payload: ", action.payload)

            // let tmpState

            if (action.payload.lang) {
                lang = action.payload.lang
                copy = Object.assign({}, state.transcriptions)
                // copy[lang] = [...(copy[lang] || []), action.payload]
                copy[lang] = [...(copy[lang] || []), action.payload].slice(-MAX_TRANSCRIPTS)
            } 

            if ((action.payload.traductions || []).length > 0) {
                copy_traductions = Object.assign({}, state.traductions)

                action.payload.traductions.reduce((acc, traduction) => {
                    // acc[traduction.lang] = [
                    //     ...(acc[traduction.lang] || []), 
                    //     mergeTimeAndId(traduction, action.payload)
                    // ]
                    acc[traduction.lang] = [
                        ...(acc[traduction.lang] || []), 
                        mergeTimeAndId(traduction, action.payload)
                    ].slice(-MAX_TRANSCRIPTS)
                    return acc
                }, copy_traductions)
            }  

            newState = { 
                ...state, 
                transcriptions: copy,
                traductions: copy_traductions,
                // Reset partial when a final version is received
                partialTranscription: {},
                // Reset partial when a final version is received
                partialTraduction: {}  
            }
            console.log("===> NEW STATE AFTER PUSH_FULL: ", newState)

            break

        case PUSH_FULL_PARTIAL:
            console.log("===> PUSH_FULL_PARTIAL action.payload: ", action.payload)

            if (action.payload.lang) {
                lang = action.payload.lang

                copy = {}
                copy[lang] = action.payload
            } else {
                copy = {}
            }

            if ((action.payload.traductions || []).length > 0) {
                copy_traductions = {}
                action.payload.traductions.reduce((acc, traduction) => {
                    acc[traduction.lang] = traduction
                    return acc
                }, copy_traductions)
            } else {
                copy_traductions = {}
            }

            newState = { 
                ...state, 
                partialTranscription: copy,
                partialTraduction: copy_traductions
            }
            console.log("===> NEW STATE AFTER PUSH_FULL_PARTIAL: ", newState)

            break


        default: newState = state
    }
    console.log(state, action, newState)

    return newState
}

const useTranscriptionsReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    // Setters
    const setTranscriptions = payload => dispatch({ type: SET_TRANSCRIPTIONS, payload })
    const setTraductions = payload => dispatch({ type: SET_TRADUCTIONS, payload })
    const pushTranscription = payload => dispatch({ type: PUSH_TRANSCRIPTION, payload })
    const pushTraduction = payload => dispatch({ type: PUSH_TRADUCTION, payload })

    // for collections
    const pushTranscriptions = payload => dispatch({ type: PUSH_TRANSCRIPTIONS, payload })
    const pushTraductions = payload => dispatch({ type: PUSH_TRADUCTIONS, payload })
    // for deletion
    const deleteTranscription = payload => dispatch({ type: DELETE_TRANSCRIPTION, payload })
    const deleteAllTranscriptions = payload => dispatch({ type: DELETE_ALL_TRANSCRIPTIONS, payload })
    const deleteTraduction = payload => dispatch({ type: DELETE_TRADUCTION, payload })
    const deleteAllTraductions = payload => dispatch({ type: DELETE_ALL_TRADUCTIONS, payload })

    // Stream
    const pushPartialTranscription = payload => dispatch({ type: PUSH_PARTIAL_TRANSCRIPTION, payload })
    const pushPartialTraduction = payload => dispatch({ type: PUSH_PARTIAL_TRADUCTION, payload })
    // Stream with traductions
    const pushFull = payload => dispatch({ type: PUSH_FULL, payload })
    const pushFullPartial = payload => dispatch({ type: PUSH_FULL_PARTIAL, payload })

    const getPartialForLang = lang => {
        if (state.partialTranscription || state.partialTraduction) {
            return state.partialTranscription[lang] || state.partialTraduction[lang] || null
        } else {
            return null
        }
    }

    // Getters
    // const getTranscriptionsForLang = lang => {
    //     if (state.transcriptions) {
    //         return (state.transcriptions[lang] || [])
    //     } else {
    //         return []
    //     }    
    // }

    const getTranscriptionsForLang = lang => {
        if (state.transcriptions || state.traductions) {
            // Select transcription first if it is available 
            // in the requested language
            return (state.transcriptions[lang] || state.traductions[lang] || [])
        } else {
            return []
        }    
    }

    const getLastTranscriptionForLang = lang => {
        const transcriptions = getTranscriptionsForLang(lang)
        return transcriptions.at(-1)
    }

    const getVttForLang = lang => {
        const data = getTranscriptionsForLang(lang)
        if (data.length > 0) {
            return data.reduce((acc, transcript) => acc.concat(toVtt(transcript)), "WEBVTT\n\n")
        }
    }

    const actions = {
        setTranscriptions, 
        setTraductions,
        pushTranscription,
        pushTranscriptions,
        pushTraduction,
        pushTraductions,
        getTranscriptionsForLang,
        getVttForLang,
        deleteTranscription,
        deleteAllTranscriptions,
        deleteTraduction,
        deleteAllTraductions,
        // Stream
        pushPartialTranscription,
        pushPartialTraduction,
        // Stream with traductions
        pushFull,
        pushFullPartial,
        getPartialForLang,
        getLastTranscriptionForLang,
    }

    return {state, actions}
}

const TranscriptionsProvider = ({children}) => {
    const {state, actions} = useTranscriptionsReducer()

    return (
        <TranscriptionsContext.Provider value={{state, actions}}>
            {children}
        </TranscriptionsContext.Provider>
    )
}

export default TranscriptionsProvider

export const useTranscriptions = () => useContext(TranscriptionsContext)

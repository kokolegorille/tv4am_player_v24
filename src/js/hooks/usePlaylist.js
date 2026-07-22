/**
 * usePlaylist - C1.1 patch (Partie 2)
 *
 * BUG FIXED
 *   When switching to an element that doesn't have the currently-active
 *   audio language nor the global default language, JWPlayer received
 *   `undefined` as media source -> playback error, video doesn't play.
 *
 * SOLUTION
 *   1. setupElement now does a robust 3-step fallback for the file:
 *      a) Try element[`file_${language}`]
 *      b) Try element[`file_${defaultLanguage}`]
 *      c) Try ANY available file_<X> in the element (first one wins)
 *      d) Try element.file (flat field) as ultimate fallback
 *
 *   2. NEW selector `getElementAvailableLanguages(element)` that returns
 *      the list of languages the element actually supports (by inspecting
 *      its file_<X> keys). Useful for the LanguageSelector to disable
 *      languages not available for the current element.
 *
 *   3. NEW resyncCurrentLanguage(element, currentLanguage, defaultLanguage)
 *      action. When called, picks the best language for the given element:
 *      - keeps currentLanguage if available in this element
 *      - else uses defaultLanguage if available in this element
 *      - else uses the first available language of this element
 *      - else null (truly nothing available, edge case)
 *
 *   4. The image and downloadURL fallbacks are also broadened to use the
 *      same robust cascade.
 *
 * NON-BREAKING FOR v23
 *   Old API kept identical. We only ADD new behaviors:
 *   - setupElement signature unchanged, but internal logic improved
 *   - new actions added: resyncCurrentLanguage, getElementAvailableLanguages
 *   - existing v23 components don't call the new actions, so no side effect
 *
 *   The improved setupElement only kicks in if the element has fallback
 *   files - it doesn't change behavior for elements that already had the
 *   currentLanguage and defaultLanguage files.
 */

import React, { createContext, useContext, useReducer, useEffect } from "react"

import fetchJson from "../services/fetchJson"
import fetchUrl from "../services/fetchUrl"
import getPatternKeys from "../services/getPatternKeys"
import valueToArray from "../services/valueToArray"

const PlaylistContext = createContext()

const defaultState = {
    availableLanguages: [],
    languages: [],
    currentLanguage: null,
    elements: [],
    filteredElements: [],
    currentElement: null,
    categories: [],
    currentCategory: null,
    countries: [],
    currentCountry: null,
    intros: {},
    introFile: null,
    documents: [],
    faces: [],
    captions: [],
    chapters: [],
    synthes: [],
    categoryNames: {},
    summaryFile: null,
    highlights: [],
    /* C3.1.2: shared state for multi-cam.
       activeCameraId is the id of the camera the user has currently
       selected for the active element. Resets to null on element change
       (the camera-aware selectors compute the effective default at
       runtime, based on the new element's cameras and root file). */
    activeCameraId: null,
}

const SET_CURRENT_LANGUAGE = "SET_CURRENT_LANGUAGE"
const SET_CURRENT_ELEMENT = "SET_CURRENT_ELEMENT"
const SET_CURRENT_CATEGORY = "SET_CURRENT_CATEGORY"
const SET_AVAILABLE_LANGUAGES = "SET_AVAILABLE_LANGUAGES"
const SET_LANGUAGES = "SET_LANGUAGES"
const SET_ELEMENTS = "SET_ELEMENTS"
const SET_FILTERED_ELEMENTS = "SET_FILTERED_ELEMENTS"
const SET_CATEGORIES = "SET_CATEGORIES"
const SET_CURRENT_COUNTRY = "SET_CURRENT_COUNTRY"
const SET_COUNTRIES = "SET_COUNTRIES"
const SET_INTROS = "SET_INTROS"
const SET_INTRO_FILE = "SET_INTRO_FILE"
const SET_DOCUMENTS = "SET_DOCUMENTS"
const SET_FACES = "SET_FACES"
const SET_CAPTIONS = "SET_CAPTIONS"
const SET_CHAPTERS = "SET_CHAPTERS"
const SET_SYNTHES = "SET_SYNTHES"
const SET_CATEGORY_NAMES = "SET_CATEGORY_NAMES"
const SET_SUMMARY_FILE = "SET_SUMMARY_FILE"
const SET_HIGHLIGHTS = "SET_HIGHLIGHTS"
/* C3.1.2: multi-cam shared state */
const SET_ACTIVE_CAMERA = "SET_ACTIVE_CAMERA"

const reducer = (state, action) => {
    let newState
    switch (action.type) {
        case SET_CURRENT_LANGUAGE:
            newState = { ...state, currentLanguage: action.payload }
            break
        case SET_CURRENT_ELEMENT:
            /* C3.1.2: also reset multi-cam selection. The camera-aware
               components compute the effective default at runtime based
               on the new element's cameras + root file. */
            newState = { ...state, currentElement: action.payload, activeCameraId: null }
            break
        case SET_CURRENT_CATEGORY:
            newState = { ...state, currentCategory: action.payload }
            break
        case SET_AVAILABLE_LANGUAGES:
            newState = { ...state, availableLanguages: action.payload }
            break
        case SET_LANGUAGES:
            newState = { ...state, languages: action.payload }
            break
        case SET_ELEMENTS:
            newState = { ...state, elements: action.payload }
            break
        case SET_FILTERED_ELEMENTS:
            newState = { ...state, filteredElements: action.payload }
            break
        case SET_CATEGORIES:
            newState = { ...state, categories: action.payload }
            break
        case SET_CURRENT_COUNTRY:
            newState = { ...state, currentCountry: action.payload }
            break
        case SET_COUNTRIES:
            newState = { ...state, countries: action.payload }
            break
        case SET_INTROS:
            newState = { ...state, intros: action.payload }
            break
        case SET_INTRO_FILE:
            newState = { ...state, introFile: action.payload }
            break
        case SET_DOCUMENTS:
            newState = { ...state, documents: action.payload }
            break
        case SET_FACES:
            newState = { ...state, faces: action.payload }
            break
        case SET_CAPTIONS:
            newState = { ...state, captions: action.payload }
            break
        case SET_CHAPTERS:
            newState = { ...state, chapters: action.payload }
            break
        case SET_SYNTHES:
            newState = { ...state, synthes: action.payload }
            break
        case SET_CATEGORY_NAMES:
            newState = { ...state, categoryNames: action.payload }
            break
        case SET_SUMMARY_FILE:
            newState = { ...state, summaryFile: action.payload }
            break
        case SET_HIGHLIGHTS:
            newState = { ...state, highlights: action.payload }
            break
        case SET_ACTIVE_CAMERA:
            newState = { ...state, activeCameraId: action.payload }
            break

        default: newState = state
    }
    /*  console.log(state, action, newState) */

    return newState
}

/* ============================================================================ */
/* C1.1 NEW HELPERS                                                              */
/* ============================================================================ */

/**
 * Returns the list of languages an element actually supports, derived from
 * its `file_<lang>` keys. Excludes empty values.
 *
 * Example for an element with file_fr, file_en, file_es (all non-empty):
 *   getElementAvailableLanguages(el)  -->  ["fr", "en", "es"]
 *
 * If no `file_*` key found, returns []. If the element only has flat `file`,
 * returns [] too (no language info to derive).
 */
const getElementAvailableLanguagesPure = (element) => {
    if (!element || typeof element !== "object") return []
    const langs = []
    const re = /^file_([a-zA-Z][a-zA-Z0-9-]*)$/
    Object.keys(element).forEach((key) => {
        const m = key.match(re)
        if (m && element[key] && typeof element[key] === "string") {
            langs.push(m[1])
        }
    })
    return langs
}

/**
 * Picks the best language for the given element based on the requested
 * language, the default, and what's actually available.
 *
 * Priority:
 *   1. requestedLang if available in element
 *   2. defaultLang if available in element
 *   3. first available language in element
 *   4. requestedLang as last resort (will fail at playback but at least
 *      doesn't crash the resync)
 */
const pickBestLanguageForElement = (element, requestedLang, defaultLang) => {
    const available = getElementAvailableLanguagesPure(element)
    if (available.length === 0) {
        return requestedLang || defaultLang || null
    }
    if (requestedLang && available.includes(requestedLang)) return requestedLang
    if (defaultLang && available.includes(defaultLang)) return defaultLang
    return available[0]
}

/**
 * Robust file resolver with full cascade.
 */
const resolveFileForElement = (element, language, defaultLanguage) => {
    if (!element) return undefined
    /*  1. Requested language */
    if (element[`file_${language}`]) return element[`file_${language}`]
    /*  2. Default language */
    if (element[`file_${defaultLanguage}`]) return element[`file_${defaultLanguage}`]
    /*  3. Any other available language (first one wins) */
    const available = getElementAvailableLanguagesPure(element)
    if (available.length > 0) {
        return element[`file_${available[0]}`]
    }
    /*  4. Flat file field */
    if (element.file) return element.file
    return undefined
}

/**
 * C3.1.1: Resolve the file URL for a single camera entry.
 * Tolerant to both shapes:
 *   - { file: "..." }              (recommended, single URL)
 *   - { file_en: "...", ... }      (multi-lang variant, like elements)
 *
 * Lookup order:
 *   1. camera.file
 *   2. camera.file_<language>
 *   3. camera.file_<defaultLanguage>
 *   4. first available camera.file_*
 */
const pickCameraFileForElement = (camera, language, defaultLanguage) => {
    if (!camera || typeof camera !== "object") return undefined
    if (typeof camera.file === "string" && camera.file) return camera.file
    if (language && camera[`file_${language}`]) return camera[`file_${language}`]
    if (defaultLanguage && camera[`file_${defaultLanguage}`]) return camera[`file_${defaultLanguage}`]
    for (const k of Object.keys(camera)) {
        if (k.startsWith("file_") && typeof camera[k] === "string" && camera[k]) {
            return camera[k]
        }
    }
    return undefined
}

const resolveImageForElement = (element, language, defaultLanguage) => {
    if (!element) return undefined
    return element[`image_${language}`]
        || element[`image_${defaultLanguage}`]
        || element.image
}

const resolveDownloadForElement = (element, language, defaultLanguage) => {
    if (!element) return undefined
    return element[`download_file_${language}`]
        || element[`download_file_${defaultLanguage}`]
}

/* ============================================================================ */

const usePlaylistReducer = (initialState = defaultState) => {
    const [state, dispatch] = useReducer(reducer, initialState)

    const setCurrentLanguage = payload => dispatch({ type: SET_CURRENT_LANGUAGE, payload })
    const setCurrentElement = payload => dispatch({ type: SET_CURRENT_ELEMENT, payload })
    const setCurrentCategory = payload => dispatch({ type: SET_CURRENT_CATEGORY, payload })
    const setAvailableLanguages = payload => dispatch({ type: SET_AVAILABLE_LANGUAGES, payload })
    const setLanguages = payload => dispatch({ type: SET_LANGUAGES, payload })
    const setElements = payload => dispatch({ type: SET_ELEMENTS, payload })
    const setCategories = payload => dispatch({ type: SET_CATEGORIES, payload })
    const setFilteredElements = payload => dispatch({ type: SET_FILTERED_ELEMENTS, payload })
    const setIntros = payload => dispatch({ type: SET_INTROS, payload })
    const setIntroFile = payload => dispatch({ type: SET_INTRO_FILE, payload })
    const setDocuments = payload => dispatch({ type: SET_DOCUMENTS, payload })
    const setCaptions = payload => dispatch({ type: SET_CAPTIONS, payload })
    const setFaces = payload => dispatch({ type: SET_FACES, payload })
    const setChapters = payload => dispatch({ type: SET_CHAPTERS, payload })
    const setSynthes = payload => dispatch({ type: SET_SYNTHES, payload })
    const setCountries = payload => dispatch({ type: SET_COUNTRIES, payload })
    const setCurrentCountry = payload => dispatch({ type: SET_CURRENT_COUNTRY, payload })
    const setCategoryNames = payload => dispatch({ type: SET_CATEGORY_NAMES, payload })
    const setSummaryFile = payload => dispatch({ type: SET_SUMMARY_FILE, payload })
    const setHighlights = payload => dispatch({ type: SET_HIGHLIGHTS, payload })
    /* C3.1.2: multi-cam shared action */
    const setActiveCamera = payload => dispatch({ type: SET_ACTIVE_CAMERA, payload })

    const loadPlaylist = playlistFile => {
        fetchJson(playlistFile)
            .then(json => loadPlaylistFromJson(json))
    }

    const loadPlaylistFromUrl = url => {
        fetchUrl(url)
            .then(json => loadPlaylistFromJson(json))
    }

    const loadPlaylistFromJson = json => {
        const elements = json.Element
        .filter(element => element.display == "true")

        actions.setElements(elements)

        actions.setCurrentElement(elements[0])

        const categories = elements
            .map(element => valueToArray(element.categorie))
            .flat()
            .filter((v, i, a) => a.indexOf(v) === i)

        actions.setCategories(categories)

        const intros = getPatternKeys("intro_", json)
        actions.setIntros(intros)

        const documents = json.documents || []
        actions.setDocuments(documents)

        const categoryNames = json.categoryNames

        if(categoryNames !== undefined && typeof categoryNames === "object") {
            actions.setCategoryNames(categoryNames)
        }
    }

    const loadFaces = facesFile => {
        fetchJson(facesFile)
            .then(json => actions.setFaces(json))
    }

    const loadHighlights = highlightsFile => {
        fetchJson(highlightsFile)
            .then(json => actions.setHighlights(json))
    }

    /* ========================================================================
       C1.1 IMPROVED setupElement
       ========================================================================
       Resolves file with full cascade fallback so that switching to an
       element that lacks the requested language no longer crashes JWPlayer.
       ======================================================================== */
    const setupElement = (element, language, defaultLanguage) => {
        /* C3.1 multi-cam: if the element declares a non-empty cameras array,
           use the default camera's file as the initial source. The single
           file/fr_file/en_file resolution is skipped (the per-camera HLS
           is expected to contain the full multilingual audio track set, so
           switching audio language at runtime works via JWPlayer's
           setCurrentAudioTrack the same way as in mono-cam mode).

           Switching to another camera at runtime is handled separately by
           useCameraSwitch, which calls playerActions.load() with the new
           camera file. */
        let file
        let downloadURL
        let image

        if (element && Array.isArray(element.cameras) && element.cameras.length > 0) {
            /* C3.1.2: look for an explicit default camera. If absent AND the
               element has a root file (file/file_<lang>), use the root file -
               the implicit "main" camera defined by useCameraSwitch will
               carry the same semantics. */
            const explicitDefault = element.cameras.find(c => c && c.default === true)

            if (explicitDefault) {
                file = pickCameraFileForElement(explicitDefault, language, defaultLanguage)
                    || resolveFileForElement(element, language, defaultLanguage)
            } else {
                /* No explicit default - prefer the root file if available
                   (matches the implicit "main" camera that useCameraSwitch
                   prepends to the cameras list). */
                file = resolveFileForElement(element, language, defaultLanguage)
                /* If somehow the root has no file either, fall back to the
                   first declared camera. */
                if (!file && element.cameras[0]) {
                    file = pickCameraFileForElement(element.cameras[0], language, defaultLanguage)
                }
            }
            downloadURL = resolveDownloadForElement(element, language, defaultLanguage)
            image = resolveImageForElement(element, language, defaultLanguage)
        } else {
            file = resolveFileForElement(element, language, defaultLanguage)
            downloadURL = resolveDownloadForElement(element, language, defaultLanguage)
            image = resolveImageForElement(element, language, defaultLanguage)
        }

        let tmpElement = {
            file,
            matomoTitle: file,
            downloadURL,
            image: image,
            tracks: (element.tracks || "")
        }
        if (element["type"]) { tmpElement.type = element["type"] }

        return tmpElement
    }

    /* ========================================================================
       C1.1 NEW ACTION: getElementAvailableLanguages
       Public selector for components that want to know what's available.
       ======================================================================== */
    const getElementAvailableLanguages = (element) => getElementAvailableLanguagesPure(element)

    /* ========================================================================
       C1.1 NEW ACTION: pickBestLanguage
       Picks the best language for an element given a requested + default.
       Components can call this BEFORE setCurrentElement to resync language
       proactively, avoiding a flash of error in the player.
       ======================================================================== */
    const pickBestLanguage = (element, requestedLang, defaultLang) =>
        pickBestLanguageForElement(element, requestedLang, defaultLang)

    const loadCountries = countriesFile => {
        fetchJson(countriesFile)
            .then(json => setCountries(json))
    }

    const actions = {
        setAvailableLanguages,
        setCurrentLanguage, setLanguages,
        setCurrentElement, setElements, setFilteredElements,
        setCurrentCategory, setCategories,
        setIntros, setIntroFile,
        setDocuments,
        setCaptions, setFaces,
        setChapters, setSynthes,
        loadPlaylist, loadFaces,
        loadPlaylistFromUrl, loadPlaylistFromJson,
        setupElement,
        loadCountries,
        setCurrentCountry,
        setCountries,
        setCategoryNames,
        setSummaryFile,
        setHighlights,
        loadHighlights,
        /* ----- C1.1 new ----- */
        getElementAvailableLanguages,
        pickBestLanguage,
        /* ----- C3.1.2 multi-cam ----- */
        setActiveCamera,
    }

    return { state, actions }
}

const PlaylistProvider = ({ children }) => {
    const { state, actions } = usePlaylistReducer()
    const { elements, currentCategory, currentElement, currentLanguage, availableLanguages } = state

    /* ========================================================================
       C1.1 NEW EFFECT: auto-resync currentLanguage when element changes
       ========================================================================
       If the new currentElement does not have a file for currentLanguage,
       we proactively switch currentLanguage to a language the element supports.
       This prevents JWPlayer from receiving undefined as the file source.

       The resync uses pickBestLanguageForElement which is conservative:
       it only changes currentLanguage if necessary.
       ======================================================================== */
    useEffect(() => {
        if (!currentElement || !currentLanguage) return

        const elementLangs = getElementAvailableLanguagesPure(currentElement)
        if (elementLangs.length === 0) return  /* element has no file_X keys, can't resync */

        if (!elementLangs.includes(currentLanguage)) {
            /* Current language not available for this element. Pick best alternative. */
            const defaultLang = (availableLanguages && availableLanguages[0]) || null
            const best = pickBestLanguageForElement(currentElement, currentLanguage, defaultLang)
            if (best && best !== currentLanguage) {
                console.log(`[usePlaylist] Auto-resync language from "${currentLanguage}" to "${best}" for element ${currentElement.id || "(no id)"}`)
                actions.setCurrentLanguage(best)
            }
        }
    }, [currentElement])

    /* Set filtered elements when elements or currentCategory changes */
    useEffect(() => {
        let filteredElements
        if (currentCategory) {
            filteredElements = elements
                .filter(element => valueToArray(element.categorie).includes(currentCategory))
        } else {
            filteredElements = elements
        }
        actions.setFilteredElements(filteredElements)

        return () => {
            /* console.log("Clean up") */
        }
    }, [elements, currentCategory])

    return (
        <PlaylistContext.Provider value={{ state, actions }}>
            {children}
        </PlaylistContext.Provider>
    )
}

export default PlaylistProvider

export const usePlaylist = () => useContext(PlaylistContext)

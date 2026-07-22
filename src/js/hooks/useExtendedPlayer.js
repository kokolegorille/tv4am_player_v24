// Custom hook to load of data for the extended player

import React, { createContext, useContext, useEffect, useRef, useState } from "react"
// Use i18n
import { useTranslation } from "react-i18next"

import { loadVtt } from "../services/vttTools"
import valueToArray from "../services/valueToArray"
// NEW REQUEST, use Matomo notifier
// 20250408
import matomoNotifier from "../services/matomoNotifier"

import { useConfig } from "./useConfig"
import { usePlaylist } from "./usePlaylist"
import { usePlayer } from "../hooks/usePlayer"
import useUrlSearchParams from "../hooks/useUrlSearchParams"

// NEW request, maybe scripts path from props
// 20250424
import { useScripts } from "../hooks/useScripts"

import { useOverlays } from "./useOverlays"

const ExtendedPlayerContext = createContext()

const DEFAULT_SETUP = {
    primary: "html5",
    preload: "none",
    // preload: "auto",
    width: "100%",
    aspectratio: "16:9",
    // autostart: true,
    autostart: false,
    // autostart: "viewable",
    startparam: "start",
    androidhls: "true",
    hlshtml: "true",
    abouttext: "4AM SA",
    aboutlink: "https://www.4am.ch",
    ga: {},
    // NEW REQUEST, L-1.6-406 Ajout lecture accéléré JWplayer
    // 20250405
    playbackRateControls: "true",

    // playlist is merged later!
}

const ExtendedPlayerProvider = ({children}) => {
    const { i18n } = useTranslation()
    const playerRef = useRef()
    
    const { state: config } = useConfig()
    const { state: playlistState, actions: playlistActions } = usePlaylist()
    const { state: playerState, actions: playerActions } = usePlayer()
    const { state: overlaysState } = useOverlays()
    const { overlays } = overlaysState
    // NEW request, maybe scripts path from props
    // 20250424
    const { state: scriptsState, actions: scriptsActions } = useScripts()
    const { liveScript, multiScript, livePlugin, multiPlugin } = scriptsState

    //
    // NEW tracks if You need to run some code in callbacks
    const [runPlayCallback, setRunPlayCallback] = useState(false)
    const [runAudioTrackChangedCallback, setRunAudioTrackChangedCallback] = useState(false)
    const [runFirstTimeSeekCallback, setRunFirstTimeSeekCallback] = useState(false)
    const [runCaptionsChangedCallback, setRunCaptionsChangedCallback] = useState(false)

    const { 
        currentElement, currentLanguage, intros,
        // languages, elements, customMenus
        languages, elements,
    } = playlistState

    const { jwplayer, ready } = playerState

    const urlSearchParams = useUrlSearchParams()

    // Helper to add type to vtt data
    const addDataType = (data, type) => (
        data.map(chapter => ({ ...chapter, type }))
    )

    // Helper to process chapters
    const processTracks = tracks => {
        // C7.5: if tracks is missing or not an array, RESET chapters.
        // Previously, an element with no `tracks` field at all (undefined)
        // skipped the whole block, leaving the PREVIOUS element's chapters
        // displayed. Now we always clear when there's nothing to load.
        if (!Array.isArray(tracks)) {
            playlistActions.setChapters([])
            return
        }

        console.log("Processing current element tracks...", tracks)

        // Load chapters, from tracks of type chapters, pointing to a vtt file
        const chapters = tracks.find(track => track.kind === "chapters")
        if (chapters) {
            loadVtt(chapters.file,
                data => playlistActions.setChapters(addDataType(data, "chapter"))
            )
        } else {
            playlistActions.setChapters([])
        }
    }

    // Helper to process captions
    const processCaptionsTracks = (tracks, language) => {
        // C7.5: reset captions when there's nothing to process (same fix as
        // processTracks - avoids the previous element's captions lingering).
        if (!Array.isArray(tracks)) {
            playlistActions.setCaptions([])
            return
        }
        {
            console.log("Processing current element captions tracks...", tracks)

            // NEW Request, support pour metadat captions 
            // 20250409
            // const captions = tracks.filter(track => track.kind === "captions")
            const metadata_captions = tracks.filter(track => track.kind === "metadata_captions")
            const captions = metadata_captions.length > 0 ? 
                metadata_captions :
                tracks.filter(track => track.kind === "captions")

            if(captions.length == 0) {
                playlistActions.setCaptions([])
            } else {
                if(captions.length == 1) {
                    loadVtt(captions[0].file, 
                        data => playlistActions.setCaptions(addDataType(data, "caption"))
                    )
                } else {
                    console.log("MORE THAN ONE CAPTIONS FILE: ", captions)

                    const captionsTrack = findCaptions(captions, language)

                    // The file should respect VTT standard!
                    // Check time are like this 00:00:08.000, and not like that 00:00:08,000
                    if(captionsTrack) {
                        loadVtt(captionsTrack.file, 
                            data => {
                                console.log("Loading Data from", captionsTrack.file, data)
                                playlistActions.setCaptions(addDataType(data, "caption"))
                            }
                        )
                    }
                }
            }
        }
    }

    // Helper to check if there is captions for the language
    // const findCaptions = (captions, language) => (
    //     captions.find(caption => {
    //         const fileLang = caption.file
    //             .split("_")
    //             .pop()
    //             .split(".")
    //             .shift()

    //         return fileLang == language
    //     })
    // )
    const findCaptions = (captions, language) => (
        captions.find(caption => caption.language == language)
    )

    // Helper to extract languages from file_ attributes of an element.
    const processLanguages = element => {
        let tmpLanguages = []
        for (const key of Object.keys(element)) {
            if (key.startsWith("file_")) {
                const code = key
                    .split("_")
                    .slice(-1)[0]

                // Push lang if presents in config availableLang
                if (config.availableLang.includes(code)) { tmpLanguages.push(code) }
            }
        }
        return tmpLanguages
    }

    // New request: Maybe changes captions when language changes
    const maybeChangeCaptions = language => {
        const listOfCaptions = playerActions.getCaptionsList()
        const currentCaptions = playerActions.getCurrentCaptions()

        if(listOfCaptions && currentCaptions) {
            const curr = listOfCaptions[currentCaptions]
            if (curr.id !== "off" && curr.language !== language) {
                const index = listOfCaptions.findIndex(caption => caption.language == language)

                if (index >= 0) playerActions.setCurrentCaptions(index)
            }
        } else {
            console.log("No captions detected")
        }
    }

    // Ensure the plugins are mounted and ready
    useEffect(() => {
        if (livePlugin) { console.log("Live Plugin is READY: ", livePlugin) }
        if (multiPlugin) [ console.log("Multi Plugin is READY: ", multiPlugin) ]
    }, [livePlugin, multiPlugin])

    // Triggerred by the audioTrackChanged callback
    useEffect(() => {
        // runAudioTrackChangedCallback is false, or is equal to a language
        if(runAudioTrackChangedCallback) {
            playlistActions.setCurrentLanguage(runAudioTrackChangedCallback)
            // try {
            //     _paq.push(['trackEvent', 'MediaLanguage', runAudioTrackChangedCallback, currentElement.id]);
            // } catch(error) {
            //     console.error(error)
            // }
            matomoNotifier({
                "type": "trackEvent",
                "args": ['trackEvent', 'MediaLanguage', runAudioTrackChangedCallback, currentElement.id]
            })
            // Run only once
            setRunAudioTrackChangedCallback(false)
        }

    }, [runAudioTrackChangedCallback])

    // Triggerred by the play callback
    // Check if we need to synchronize videao track with the current language
    useEffect(() => {
        if(runPlayCallback) {
            // Placeholder for code to run from callback play
            console.log(`Run Play callback : ${currentLanguage}`)

            const tracks = playerActions.getAudioTracks()
            const currentAudio = playerActions.getCurrentAudioTrack()

            if (currentAudio >= 0) {
				if (tracks[currentAudio].language != currentLanguage) {
					const found = tracks.findIndex(item => item.language == currentLanguage)

					if (found >= 0) {
						console.log(`Found audio track at ${found}, switching to ${currentLanguage}`)
						playerActions.setCurrentAudioTrack(found)
					} 

                    processCaptionsTracks(currentElement.tracks, currentLanguage)
				} else {
                    // try {
                    //     _paq.push(['trackEvent', 'MediaLanguage', currentLanguage, currentElement.id]);
                    // } catch(error) {
                    //     console.error(error)
                    // }
                    matomoNotifier({
                        "type": "trackEvent",
                        "args": ['trackEvent', 'MediaLanguage', currentLanguage, currentElement.id]
                    })
				}
            } else {
                // NEW REQUEST, 20251124, track event
                matomoNotifier({
                    "type": "trackEvent",
                    "args": ['trackEvent', 'MediaLanguage', currentLanguage, currentElement.id]
                })
            }

            // maybeChangeCaptions(currentLanguage)

            // Run only once
            setRunPlayCallback(false)
        }
    }, [runPlayCallback])

    // NEW Request, add t support in urlsearchparams
    useEffect(() => {
        if(runPlayCallback && runFirstTimeSeekCallback > 0) {
            playerActions.seek(runFirstTimeSeekCallback)
            setRunFirstTimeSeekCallback(false)
        }
    }, [runPlayCallback, runFirstTimeSeekCallback])



    // // New request: Maybe changes captions when language changes
    // const maybeChangeCaptions = language => {
    //     const listOfCaptions = playerActions.getCaptionsList()
    //     const currentCaptions = playerActions.getCurrentCaptions()

    //     if(listOfCaptions && currentCaptions) {
    //         const curr = listOfCaptions[currentCaptions]
    //         if (curr.id !== "off" && curr.language !== language) {
    //             const index = listOfCaptions.findIndex(caption => caption.language == language)

    //             if (index >= 0) playerActions.setCurrentCaptions(index)
    //         }
    //     } else {
    //         console.log("No captions detected")
    //     }
    // }


    // NEW REQUEST, 20251124, track captions changed
    useEffect(() => {
        if (runCaptionsChangedCallback) {
            const listOfCaptions = playerActions.getCaptionsList()
            const currentCaptions = playerActions.getCurrentCaptions()

            if(listOfCaptions && currentCaptions && listOfCaptions[currentCaptions]) {
                const curr = listOfCaptions[currentCaptions]

                console.log("CHANGING CAPTIONS: ", curr)

                matomoNotifier({
                    "type": "trackEvent",
                    "args": ['trackEvent', 'CaptionLanguage', curr.language, currentElement.id]
                })
            } else {
                console.log("No captions detected")

                matomoNotifier({
                    "type": "trackEvent",
                    "args": ['trackEvent', 'CaptionLanguage', "off", currentElement.id]
                })
            }

            setRunCaptionsChangedCallback(false)
        }
    }, [runCaptionsChangedCallback])

    // Change the language interface when the current language changes
    useEffect(() => {
        if (currentLanguage) {
            console.log("Changing language: ", currentLanguage)
            i18n.changeLanguage(currentLanguage)

            // Send null if undefined
            const elementId = currentElement?.id ?? null

            matomoNotifier({
                "type": "trackEvent",
                "args": ['trackEvent', 'PlayerLanguage', currentLanguage, elementId]
            })
        }
        
        return () => console.log("Clean up")
    }, [currentLanguage])

    // Change the language for summary and highlights when the current language changes
    // and currentElement is defined
    // New request: Change captions if needed
    useEffect(() => {
        if (currentLanguage && currentElement) {
            // Summary
            if (config.enableSummary) {
                console.log("ENABLE SUMMARY")
                const summaryFile = currentElement[`summary_${currentLanguage}`]
                if (summaryFile) { 
                    playlistActions.setSummaryFile(summaryFile) 
                } else {
                    playlistActions.setSummaryFile(null) 
                }
            }

            // Highlights
            if (config.enableHighlights) {
                console.log("ENABLE HIGHLIGHTS")
                const highlightsFile = currentElement[`highlights_${currentLanguage}`]
                if (highlightsFile) {
                    playlistActions.loadHighlights(highlightsFile)
                } else {
                    playlistActions.setHighlights([])
                }
            }
        }
        
        return () => console.log("Clean up")
    }, [currentLanguage, currentElement])

    useEffect(() => {
        if (currentLanguage && currentElement) {
            // Captions
            processCaptionsTracks(currentElement.tracks, currentLanguage)
            maybeChangeCaptions(currentLanguage)
        }
        
        return () => console.log("Clean up")
    }, [currentLanguage, currentElement])

    // Load intro when intros or current language changes
    useEffect(() => {
        // Set the source for the intro markdown file from currentLanguage
        // There is one per playlist
        // It won't be used if intro is not enable in the config
        if (config.enableIntro && currentLanguage && intros) {
            const introFile = intros[currentLanguage] || intros[config.defaultLang]
            playlistActions.setIntroFile(introFile)
        } else {
            playlistActions.setIntroFile(null)
        }
        
        return () => console.log("Clean up")
    }, [currentLanguage, intros])

    // Load player when current element change and exists
    // When the current element change, extract some data from it (languages, sprite...)
    useEffect(() => {
        if (currentElement) {
            console.log("TV4AM Player Setup: ", currentElement)

            // Load faces, from json file
            if (config.enableFaces && currentElement.faces && currentElement.faces !== "") {
                playlistActions.loadFaces(currentElement.faces) 
            } else if (config.enableFaces) {
                playlistActions.setFaces([])
            }

            // Load synthes, from vtt file
            // Synthes support Markdown rendering
            if (config.enableSynthes && currentElement.synthes && currentElement.synthes !== "") {
                loadVtt(currentElement.synthes, data => playlistActions.setSynthes(data)) 
            } else if (config.enableSynthes) {
                playlistActions.setSynthes([])
            }

            // Load countries, from file
            if (config.enableCountries && currentElement.countries && currentElement.countries !== "") {
                playlistActions.loadCountries(currentElement.countries)
            } else if (config.enableCountries) {
                playlistActions.setCountries([])
            }
            playlistActions.setCurrentCountry(null)

            // Summary
            if (config.enableSummary) {
                // console.log("ENABLE SUMMARY")
                const summaryFile = currentElement[`summary_${currentLanguage}`]
                if (summaryFile) { 
                    playlistActions.setSummaryFile(summaryFile) 
                } else {
                    playlistActions.setSummaryFile(null) 
                }
            }

            // Highlights
            if (config.enableHighlights) {
                // console.log("ENABLE HIGHLIGHTS")
                const highlightsFile = currentElement[`highlights_${currentLanguage}`]
                if (highlightsFile) {
                    playlistActions.loadHighlights(highlightsFile)
                } else {
                    playlistActions.setHighlights([])
                }
            }

            // Process tracks data
            processTracks(currentElement.tracks)

            processCaptionsTracks(currentElement.tracks, currentLanguage)

            // Process languages
            const tmpLanguages = processLanguages(currentElement)
            playlistActions.setLanguages(tmpLanguages)

            // Create element setup
            const element = playlistActions.setupElement(
                currentElement, 
                currentLanguage, 
                config.defaultLang
            )
            
            // Create or Reload Player
            if (ready) {
                playerActions.reloadPlayer(element)
            } else {
                const handleLivePluginReady = () => {
                    const livePlugin = jwplayer().getPlugin("liveScript")
                    scriptsActions.setLivePlugin(livePlugin)
                }

                const handleMultiPluginReady = () => {
                    const multiPlugin = jwplayer().getPlugin("multiScript")
                    scriptsActions.setMultiPlugin(multiPlugin)
                }

                let plugins
                if (config.enablePlugins) {
                    if (config.enableWebSocket) {
                        plugins = {
                            [multiScript]: {
                                callback: matomoNotifier,
                                elements: JSON.stringify(elements),
                                overlays: JSON.stringify(overlays || [])
                            },
                            [liveScript]: {
                                callback: matomoNotifier,
                                elements: JSON.stringify(elements),
                                socketUrl: config.socketUrl
                            },
                        }
                    } else {
                        plugins = {
                            [multiScript]: {
                                callback: matomoNotifier,
                                elements: JSON.stringify(elements),
                                overlays: JSON.stringify(overlays || [])
                            },
                        }
                    }
                } else {
                    plugins = {}
                }

                // console.log("PLUGINS: ", plugins)

                const setup = {
                    ...DEFAULT_SETUP,
                    playlist: [element],
                    plugins
                }

                // NEW Request, support shares
                // Maybe add share, shareList and shareLink
                if (config.enableShare) {                    
                    // Check if share list
                    const sites = valueToArray(config.shareList)
                    const link = config.shareLink

                    if(sites.length > 0) {
                        if(sites && sites.length > 0) {
                            setup.sharing = {sites, link}
                        } else {
                            setup.sharing = {sites}
                        }
                    }
                }

                // Available Callbacks
                // ready, play, pause, playAttemptFailed, buffer, idle, firstFrame, 
                // error, warning, audioTrackChanged, beforePlay, complete
                //
                // ONLY RUN SIMPLE CODE IN THE CALLBACK!
                // delegate complex code inside a useEffect
                const callbacks = {
                    // Catch the custom event sent from React plugin
                    liveScriptReady: handleLivePluginReady,
                    multiScriptReady: handleMultiPluginReady,
                    ready: () => {
                        console.log("READY callback")
                        // Start Matomo analytics when the player is ready
                        // try {
                        //     _paq.push(['MediaAnalytics::scanForMedia'])
                        // } catch(error) {
                        //     console.error(error)
                        // }
                        matomoNotifier({
                            "type": "MediaAnalytics::scanForMedia",
                            "args": ['MediaAnalytics::scanForMedia']
                        })
                    },
                    play: () => {
                        console.log("PLAY callback")
                        setRunPlayCallback(true)
                    },
                    complete: () => console.log("COMPLETE callback"),
                    // audioTrackChanged: language => {
                    //     console.log("AUDIO TRACK CHANGED callback", language)
                    //     playlistActions.setCurrentLanguage(language)
                    //     try {
                    //         _paq.push(['trackEvent', 'MediaLanguage', language, currentElement.id]);
                    //     } catch(error) {
                    //         console.error(error)
                    //     }
                    // }
                    audioTrackChanged: language => {
                        console.log("AUDIO TRACK CHANGED callback", language)
                        setRunAudioTrackChangedCallback(language)
                    },
                    captionsChanged: () => {
                        console.log("Captions CHANGED callback")
                        setRunCaptionsChangedCallback(true)
                    }
                }

                // console.log("CALLBACKS: ", callbacks)

                playerActions.createPlayer(setup, callbacks)
            }
        }
        
        return () => console.log("Clean up")
    }, [currentElement])

    // NEW REQUEST, standalone on time callback
    // 20250409
    const handleOnTime = (e, id) => {
        // console.log("ON TIME HOOK: ", e, " WITH ID: ", id)
        playerActions.setTime(e)

        // // Temps actuel en secondes
        // const baseURL = window.location.origin + window.location.pathname
        // // console.log("BASE URL: ", baseURL)
        // const t = Math.floor(e.position); 
        // const shareURL = `${baseURL}?media=${id}&t=${t}`
        // console.log("SHARE URL: ", shareURL)
        // const shareConfig = {
        //     sharing: { link: shareURL }
        // }
        // console.log("SHARING CONFIG: ", shareConfig)
        // playerActions.setConfig(shareConfig)
    }

    // Initialize player's events when player is ready
    useEffect(() => {
        // Pass the reference, to identify the right instance.
        if (ready) { 
            // UNCOMMENT TO DEBUG ALL EVENTS
            // jwplayer(playerRef.current).on("all", e => console.log("ALL EVENTS", e)) 

            // NEW REQUEST, Add additional to on time callback
            // 20250409
            // jwplayer(playerRef.current).on("time", e => playerActions.setTime(e)) 
            // jwplayer(playerRef.current).on("time", handleOnTime) 

            jwplayer(playerRef.current).on("seek", e => console.log("SEEK", e)) 

            // NEW REQUEST: Store env for os and browser detection
            const environment = jwplayer(playerRef.current).getEnvironment()
            console.log("LOAD PLAYER ENVIRONMENT : ", environment)
            playerActions.setEnvironment(environment)
        }

        return () => console.log("Clean up") 
    }, [ready])

    // NEW REQUEST, set on time callback when current element changes
    // 20250409
    useEffect(() => {
        // console.log("CHANGE ELEMENT")
        if (currentElement) { 
            // Use a wrapper to pass an additinal parameter to the callback
            const callbackWrapper = e => handleOnTime(e, currentElement.id)
            jwplayer(playerRef.current).off("time", callbackWrapper) 
            jwplayer(playerRef.current).on("time", callbackWrapper) 
        }
        return () => console.log("Clean up") 
    }, [currentElement])

    // // Custom code for Iphone
    // useEffect(() => {
    //     const buttonId = "custom-fullscreen"
    //     if (playerActions.isIphone()) {
    //         console.log("DEBUG OS IPHONE")
    //         jwplayer(playerRef.current).setAllowFullscreen(false)
    //         jwplayer(playerRef.current).removeButton(buttonId)
    //         jwplayer(playerRef.current).addButton(FULLSCREEN_ICON, 
    //             "custom fullscreen", 
    //             () => { playerActions.setIsFullscreen(!isFullscreen) }, 
    //             buttonId)

    //         // if(isFullscreen) {
    //         //     jwplayer(playerRef.current).addButton(FULLSCREEN_ICON, 
    //         //         "custom fullscreen", 
    //         //         () => { playerActions.setIsFullscreen(false) }, 
    //         //         buttonId)
    //         // } else {
    //         //     jwplayer(playerRef.current).addButton(FULLSCREEN_ICON, 
    //         //         "custom fullscreen", 
    //         //         () => { playerActions.setIsFullscreen(true) }, 
    //         //         buttonId)
    //         // }
    //     } else {
    //         console.log("DEBUG OS NOT AN IPHONE")
    //         jwplayer(playerRef.current).setAllowFullscreen(true)
    //         jwplayer(playerRef.current).removeButton(buttonId)
    //     }
    // }, [environment, isFullscreen])

    // Triggered when the player is ready, and some url parameters are available
    // In the original version, options were : media, lang, (tab)
    // NEW Request, add t params
    useEffect(() => {
        if(ready || urlSearchParams) {
            const lang = urlSearchParams.get("lang")
            const t = urlSearchParams.get("t")

            if(!ready && lang) {
                playlistActions.setCurrentLanguage(lang)
            }

            // If t is set and > 0, set the effect to seek on play
            if(t > 0) { 
                console.log(`Set initial time to ${t}`)
                setRunFirstTimeSeekCallback(t) 
            }
        }

        return () => console.log("Clean up") 
    }, [urlSearchParams, ready])

    useEffect(() => {
        if(config || urlSearchParams) {
            const lang = urlSearchParams && urlSearchParams.get("lang") ? 
                urlSearchParams.get("lang") : 
                config.defaultLang
            console.log("CHANGING CURRENT LANGUAGE", lang)
            playlistActions.setCurrentLanguage(lang)
        }
    }, [urlSearchParams, config])

    // NEW REQUEST, Support for media in url parameters
    // 20250526
    useEffect(() => {
        if(urlSearchParams) {
            const media = urlSearchParams && urlSearchParams.get("media") ?
                urlSearchParams.get("media") :
                null
            if(media) {
                const element = (elements || []).find(element => element.id == media) 
                if (element !== undefined) {
                    console.log(`Change current element from url params ${media}`)
                    playlistActions.setCurrentElement(element)
                }
            }
        }
    }, [urlSearchParams, elements])

    return (
        <ExtendedPlayerContext.Provider value={{playerRef}}>
            {children}
        </ExtendedPlayerContext.Provider>
    )
}

export default ExtendedPlayerProvider

export const useExtendedPlayer = () => useContext(ExtendedPlayerContext)

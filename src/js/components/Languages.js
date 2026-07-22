import { t } from "i18next"
import React from "react"
// Use i18n
import { useTranslation } from "react-i18next"

import { useConfig } from "../hooks/useConfig"
import { usePlaylist } from "../hooks/usePlaylist"
import { usePlayer } from "../hooks/usePlayer"

import { getLanguageLabel } from "../services/i18n"

const Language = ({language, callback, active}) => {
    // const { t, i18n } = useTranslation()
    const { t } = useTranslation()

    const handleClick = (e, language) => {
        e.preventDefault()
        // i18n.changeLanguage(language) // => moved to useExtendedPlayer
        callback(language)
    }

    // Request is to not translate non active language
    const label = active ? 
        t(`labels.${language}`) : 
        getLanguageLabel(language)

    // It is safe to use dangerouslySetInnerHTML here 
    // because labels are from i18n.js config file!
    return (
        <div onClick={e => handleClick(e, language)} className="language">
            <span dangerouslySetInnerHTML={{__html: label}} />
        </div>
    )
}

const Languages = () => {
    const { state: config } = useConfig()
    const { state: playlistState, actions: playlistActions } = usePlaylist()
    
    // const { state: playerState, actions: playerActions } = usePlayer()
    // const { status, time } = playerState
    // const { position } = time

    const { actions: playerActions } = usePlayer()

    const { 
        currentElement, currentLanguage, languages
    } = playlistState

    const languageClass = language => (currentLanguage === language ? "active" : "")
    const isActive = language => currentLanguage === language

    // This should switch element when language change from the languages button.
    // But it should not if language is changed from within player!
    const callback = language => {
        const status = playerActions.getState()
        const tracks = playerActions.getAudioTracks()
        const found = tracks.findIndex(element => element.language == language)

        playlistActions.setCurrentLanguage(language)

        // // Check if we can simply change the audio track, or we need to reload
        // if ((status == "playing" || status == "paused") && found >= 0) {
        //     playerActions.setCurrentAudioTrack(found)
        // } else {
        //     // Create element setup
        //     const element = playlistActions.setupElement(
        //         currentElement, 
        //         language, 
        //         config.defaultLang
        //     )
    
        //     playerActions.reloadPlayer(element)
        // }

        // NEW Request, avoid reload when same file
        // 20250207
        // Check if we can simply change the audio track, or we need to reload
        const previousFile = currentElement[`file_${currentLanguage}`] || currentElement[`file_${config.defaultLang}`]
        const currentFile = currentElement[`file_${language}`] || currentElement[`file_${config.defaultLang}`]
        
        if ((status == "playing" || status == "paused") && found >= 0) {
            playerActions.setCurrentAudioTrack(found)
        } else if (
            // Same video file between two different languages
            (status == "playing" || status == "paused") && 
            (currentFile == previousFile)
        ) {
            // Do nothing
            console.log("No ops")
        } else {
            // Create element setup
            const element = playlistActions.setupElement(
                currentElement,
                language,
                config.defaultLang
            )

            // playerActions.reloadPlayer(element)
            playerActions.loadPlayer(element)
        }
    }

    return (
        <div className="languages-wrapper">
            <span className="avl" dangerouslySetInnerHTML={{__html: t("avl")}} />
            <ul className="languages ">
            { 
                languages.map(language => 
                    <li key={language} className={languageClass(language)}>
                        <Language language={language} callback={callback} active={isActive(language)} />
                    </li>) 
            }
            </ul>
        </div>
    )
}

export default Languages

import React, { useEffect, useState } from "react"
import { renderMarkdown } from "../../services/safeMarkdown"
import { marked } from "marked"

import { usePlugin } from "../hooks/usePlugin"
import { usePluginElements } from "../hooks/usePluginElements"
import CloseWidget from "./CloseWidget"

// NEW REQUEST, support for sponsors, which is a clicakble link
// 20250322
// NEW REQUEST, Use callback, to notify main aplication
// 20250408
const Sponsor = ({sponsor, callback}) => {
    return (
        <div 
            className="card-face"
            onClick={() => callback(sponsor)} >
            <div>
                {
                    (sponsor.profile || sponsor.avatar) && 
                    <img 
                        className="profile" 
                        src={ sponsor.profile || sponsor.avatar } />
                }
            </div>
            <div>
                {
                    sponsor.name && 
                    <p className="sponsor-name">{sponsor.name}</p>
                }
            </div>
        </div>
    )
}

const FaceDetail = ({face, callback}) => {
    return (
        <div className="widget-face">
            <div className="face-top">
                <div>
                    {
                        (face.profile || face.avatar) && 
                        <img 
                            className="profile" 
                            src={ face.profile || face.avatar } />
                    }
                </div>
                <div className="top-right">
                    {
                        face.name &&
                        <p className="face-name">{face.name}</p>
                    }
                    {
                        /* C8.10: garde-fou anti-doublon. La regie remplit
                           parfois `role` avec la meme valeur que `name`
                           (bug donnees cote 4VS). On masque le role s il est
                           identique au nom (insensible casse/espaces) pour
                           eviter l affichage en double. Correction de fond a
                           faire cote 4VS (champ role). */
                        face.role &&
                        String(face.role).trim().toLowerCase() !==
                            String(face.name || "").trim().toLowerCase() &&
                        <p className="role">{face.role}</p>
                    }
                    {
                        face.slogan &&
                        <p className="slogan">{face.slogan}</p>
                    }
                </div>
                {
                    face.logo && (
                        <div className="logo-wrapper">
                            <img className="logo" src={face.logo} />
                        </div>
                    )
                }
            </div>
            <div className="bio">
                {
                    face.bio && 
                    <p dangerouslySetInnerHTML={renderMarkdown(face.bio)} />
                }
            </div>
            <div>
                <button 
                    type="button" 
                    className="btn"
                    onClick={() => callback(null)}
                >View all participants</button>
            </div>
        </div>
    )
}

// Show face as a clickable card
const Face = ({face, callback}) => {
    return (
        <div className="card-face" onClick={() => callback(face)}>
            <div>
                {
                    (face.profile || face.avatar) && 
                    <img 
                        className="profile" 
                        src={ face.profile || face.avatar } />
                }
            </div>
            <div>
                {
                    face.name && 
                    <p className="face-name">{face.name}</p>
                }
            </div>
        </div>
    )
}

const FaceWidget = (props) => {
    const { face, faces, onCloseCallback } = props

    const { state: pluginState } = usePlugin()
    const { config: pluginConfig } = pluginState

    const { state: pluginElementsState } = usePluginElements()
    const { currentId } = pluginElementsState

    const [selectedFace, setSelectedFace] = useState()
    // Handlers
    const [runCallback, setRunCallback] = useState()

    useEffect(() => {
        if(runCallback) {
            console.log(`RUN CALLBACK ${JSON.stringify(runCallback)}`)
            pluginConfig?.callback?.(runCallback)

            // Clear callback
            setRunCallback()
        }
    }, [runCallback, pluginConfig])

    // Run once
    useEffect(() => { if (face) setSelectedFace(face) }, [])

    // Handlers
    const handleFaceClick = face => {
        console.log(`FACE ${face}`)
        setRunCallback({
            "type": "trackEvent",
            "args": ["trackEvent", "FaceClick", currentId, face.name]
        })
        setSelectedFace(face)
    }

    const handleSponsorClick = sponsor => {
        console.log(`SPONSOR ${sponsor}`)
        setRunCallback({
            "type": "trackEvent",
            "args": ["trackEvent", "SponsorClick", currentId, sponsor.name]
        })
        window.open(sponsor.src, "_blank", "noopener,noreferrer")
    }

    // Guard clause
    if (! faces || faces.length == 0) { 
        onCloseCallback ? onCloseCallback() : null
        return null
    }

    if (selectedFace) {
        return (
            <div className="widget">
                {
                    onCloseCallback &&
                    <CloseWidget callback={() => onCloseCallback()} />
                }
                <div className="widget-content">
                    <FaceDetail 
                        face={selectedFace}
                        callback={setSelectedFace} />
                </div>
            </div>
        )
    }

    // return (
    //     <div className="widget">
    //         {
    //             onCloseCallback &&
    //             <CloseWidget callback={() => onCloseCallback()} />
    //         }
    //         <div className="widget-content">
    //             <div className="widget-faces">
    //                 {
    //                     faces.map(face => 
    //                         <Face key={`${face.id}_${face.name}`} 
    //                             face={face} 
    //                             callback={setSelectedFace} />
    //                     )
    //                 }
    //             </div>
    //         </div>
    //     </div>
    // )

    // NEW REQUEST, select between face or sponsor
    // 20250322
    return (
        <div className="widget">
            {
                onCloseCallback &&
                <CloseWidget callback={() => onCloseCallback()} />
            }
            <div className="widget-content">
                <div className="widget-faces">
                    {
                        faces.map(face => {
                            if (face.type && face.type == "link") {
                                return (
                                    <Sponsor key={`sponsor_${face.id}_${face.name}`}
                                        sponsor={face}
                                        callback={face => handleSponsorClick(face)} />
                                )
                            } else {
                                return (
                                    <Face key={`face_${face.id}_${face.name}`} 
                                        face={face} 
                                        callback={face => handleFaceClick(face)} />
                                )
                            }
                        })
                    }
                </div>
            </div>
        </div>
    )
}

export default FaceWidget
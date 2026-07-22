import React from "react"
// Use i18n
import { useTranslation } from "react-i18next"
// Icons
import { AiOutlineDownload } from "react-icons/ai"

import { usePlaylist } from "../hooks/usePlaylist"

const Document = ({document}) => {
    return (
        <a href={document} download={document} className="document-link">
            <AiOutlineDownload />
            { document }
        </a>        
    )
}

const Documents = () => {
    const { t } = useTranslation()
    const { state: playlistState } = usePlaylist()
    const { documents } = playlistState

    return (
        <div className="documents">
            {
                Array.isArray(documents) && documents.length > 0 && 
                <ul className="d-flex">
                    {
                        documents.map(document => <li key={document}><Document document={document}/></li>)
                    }
                </ul>
            }
        </div>
    )
}

export default Documents
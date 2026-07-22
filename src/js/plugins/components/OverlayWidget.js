import React from "react"

import getFileExtension from "../../services/getFileExtension"

import { usePluginPlayer  } from "../hooks/usePluginPlayer"

import CloseWidget from "../components/CloseWidget"
import PdfViewer from "./PdfViewer"
import Embed from "./Embed"

// const WIDTH = "100%"
// const HEIGHT = "100%"

const OverlayWidget = (props) => {
    const { overlay, onCloseCallback } = props
    const { src } = overlay
    const extension = src ? getFileExtension(src).toLowerCase() : null

    const { actions: pluginPlayerActions } = usePluginPlayer()

    // return (
    //     <div className="widget">
    //         {
    //             onCloseCallback &&
    //             <CloseWidget callback={() => onCloseCallback()} />
    //         }
    //         <div className="widget-embed">
    //             {
    //                 extension == ".pdf" && 
    //                 <PdfViewer src={src}/>
    //             }
    //             {
    //                 extension != ".pdf" && 
    //                 <embed src={src} 
    //                     width={WIDTH} 
    //                     height={HEIGHT} />
    //             }
    //         </div>
    //     </div>
    // )

    return (
        <div className="widget">
            {
                onCloseCallback &&
                <CloseWidget callback={() => onCloseCallback()} />
            }
            <div className="widget-embed">
                {
                    // Mobile PDF
                    extension == ".pdf" && pluginPlayerActions.isMobile() &&
                    <PdfViewer src={src}/>
                }
                {
                    // Desktop PDF
                    extension == ".pdf" && !pluginPlayerActions.isMobile() && 
                    <Embed src={src} extension={extension} />
                }
                {
                    extension != ".pdf" && 
                    <Embed src={src} />
                }
            </div>
        </div>
    )
}

export default OverlayWidget
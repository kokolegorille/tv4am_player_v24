// This module renders markdown intro_<lang>

// MARKED
import React, { useEffect, useState } from "react"
import { renderMarkdown } from "../services/safeMarkdown"

const Intro = ({src}) => {
    const [content, setContent ] = useState()
    useEffect(() => {
        if (src) {
            fetch(src)
                .then(response => {
                    if (response.ok) { return response.text() }
                    throw new Error("Something went wrong")
                })
                .then(text => setContent(text))
                .catch(() => console.log("Fetch error"))
        }
        return () => console.log("Clean up")
    }, [src])

    return (
        <div className="markdown-body intro">
        {
            content &&
            <div dangerouslySetInnerHTML={renderMarkdown(content)} />
        }
        </div>
    )
}

export default Intro

// // REACT-MARKDOWN
// import React, { useEffect, useState } from "react"
// // Render markdown
// import ReactMarkdown from "react-markdown"

// const Intro = ({src}) => {
//     const [content, setContent ] = useState()
//     useEffect(() => {
//         if (src) {
//             fetch(src)
//                 .then(response => {
//                     if (response.ok) { return response.text() }
//                     throw new Error("Something went wrong")
//                 })
//                 .then(text => setContent(text))
//                 .catch(() => console.log("Fetch error"))
//         }
//         return () => console.log("Clean up")
//     }, [src])

//     return (
//         <div className="markdown-body intro">
//         {
//             content &&
//             <ReactMarkdown>{content}</ReactMarkdown>
//         }
//         </div>
//     )
// }

// export default Intro

// ZERO-MD
//
// There is a problem with custom styling
//
// import React from "react"
// // Web component to render markdown
// import "zero-md"

// const Intro = ({src}) => {
//     return (
//         <zero-md src={src} />
//     )
// }

// export default Intro
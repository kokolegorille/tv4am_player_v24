import React from "react"

const WIDTH = "100%"
const HEIGHT = "100%"

const Embed = ({ src, extension }) => {
    return (
        <>
            {
                extension && extension == ".pdf" && (
                    <embed src={src} 
                        type="application/pdf"
                        width={WIDTH} 
                        height={HEIGHT} />
                )
            }
            {
                (!extension || extension != ".pdf") && (
                    <embed src={src} 
                        width={WIDTH} 
                        height={HEIGHT} />
                )
            }
        </>
    )
}

export default Embed
// EMBED MODE
// =======================================
// Does  not display all pages on iphone

// import React from "react"

// const WIDTH = "100%"
// const HEIGHT = "100%"

// const PdfViewer = ({ src }) => {
//     return (
//         <embed src={src} 
//             type="application/pdf"
//             width={WIDTH} 
//             height={HEIGHT} />
//     )
// }

// export default PdfViewer

// LINK MODE
// // =======================================
// import React from "react"

// const WIDTH = "100%"
// const HEIGHT = "100%"

// const PdfViewer = ({ src }) => {
//     return (
//         <a href={src} target="_blank" rel="noopener noreferrer">
//             Open PDF
//         </a>
//     )
// }

// export default PdfViewer

// OBJECT MODE
// =======================================
// Does  not display all pages on iphone

// import React from "react"

// const WIDTH = "100%"
// const HEIGHT = "100%"

// const PdfViewer = ({ src }) => {
//     return (
//         <object data={src} type="application/pdf" width={WIDTH} height={HEIGHT}>
//           <p>Your browser does not support PDFs. Please download the PDF to view it: <a href={src}>Download PDF</a>.</p>
//         </object>

//     )
// }

// export default PdfViewer


// IFRAME MODE
// =======================================
// Does  not display all pages on iphone

// import React from "react"

// const WIDTH = "100%"
// const HEIGHT = "100%"

// const PdfViewer = ({ src }) => {
//     return (
//         <div style={{ width: {WIDTH}, height: "100vh", border: "1px solid #ccc" }}>
//             <iframe
//                 src={src}
//                 title="PDF Viewer"
//                 style={{ width: {WIDTH}, height: {HEIGHT} }}
//             />
//         </div>
//     )
// }

// export default PdfViewer

// PDF.js
// =======================================
// require pdfsjs-dist

// import React, { useEffect, useRef } from "react"
// import * as pdfjsLib from "pdfjs-dist"

// // Set the worker source to the worker script, built with webpack
// pdfjsLib.GlobalWorkerOptions.workerSrc = './scripts/pdf.worker.js'

// const PdfViewer = ({ src }) => {
//     const canvasRef = useRef(null)

//     useEffect(() => {
//         const renderPDF = async () => {
//             try {
//                 // Load the PDF
//                 const pdf = await pdfjsLib.getDocument(src).promise

//                 // Get the first page
//                 const page = await pdf.getPage(3)

//                 console.log("DEBUG PAGE LOADED : ", page)

//                 // Get the viewport for the page
//                 const viewport = page.getViewport({ scale: 1.5 })

//                 console.log("DEBUG VIEWPORT LOADED : ", viewport)

//                 // Get the canvas and set its size
//                 const canvas = canvasRef.current
//                 const context = canvas.getContext("2d")
//                 canvas.width = viewport.width
//                 canvas.height = viewport.height
//                 // canvas.width = 1200
//                 // canvas.height = 800

//                 console.log("DEBUG CANVAS LOADED : ", canvas)

//                 // Render the page into the canvas
//                 const renderContext = {
//                     canvasContext: context,
//                     viewport: viewport,
//                 }
//                 const result = await page.render(renderContext).promise

//                 console.log("DEBUG RENDER PDF : ", result)


//             } catch (error) {
//                 console.error("Error rendering PDF:", error)
//             }
//         }

//         renderPDF()
//     }, [src])

//     return (
//             <canvas ref={canvasRef} style={{ border: "1px solid black" }} />
//     )
// }

// export default PdfViewer




import React, { useEffect, useRef, useState } from "react"
import * as pdfjsLib from "pdfjs-dist"

// Set the worker source to the worker script, built with webpack
pdfjsLib.GlobalWorkerOptions.workerSrc = './scripts/pdf.worker.js'

const PdfViewer = ({ src }) => {
    const canvasRef = useRef(null)

    // PDF States
    const [pdfDoc, setPdfDoc] = useState(null)
    const [numPages, setNumPages] = useState(0)
    const [currentPage, setCurrentPage] = useState(1)
    const [scale, setScale] = useState(0.8)
    const [thumbnails, setThumbnails] = useState([])
    const [height, setHeight] = useState()

    useEffect(() => {
        const loadPDF = async () => {
            try {
                // Load the PDF
                const loadedPdf = await pdfjsLib.getDocument(src).promise
                setPdfDoc(loadedPdf)
                setNumPages(loadedPdf.numPages)
                setCurrentPage(1)
            } catch (error) {
                console.error("Error loading PDF:", error)
            }
        }
        loadPDF()
    }, [src])

    useEffect(() => {
        const renderCurrentPage = async () => {
            if (!pdfDoc) return

            try {
                const page = await pdfDoc.getPage(currentPage)
                const viewport = page.getViewport({ scale })
                const canvas = canvasRef.current
                const context = canvas.getContext("2d")

                canvas.width = viewport.width
                canvas.height = viewport.height
                setHeight(viewport.height)

                await page.render({
                    canvasContext: context,
                    viewport: viewport
                }).promise
            } catch (error) {
                console.error("Error rendering PDF page:", error)
            }
        }

        renderCurrentPage()
    }, [pdfDoc, currentPage, scale])

    useEffect(() => {
        const generateThumbnails = async () => {
            if (!pdfDoc) return

            const thumbs = []
            for (let i = 1; i <= pdfDoc.numPages; i++) {
                const page = await pdfDoc.getPage(i)
                // On crée une miniature à petite échelle (ex: 0.2)
                const thumbScale = 0.2
                const viewport = page.getViewport({ scale: thumbScale })

                const thumbCanvas = document.createElement("canvas")
                const thumbContext = thumbCanvas.getContext("2d")

                thumbCanvas.width = viewport.width
                thumbCanvas.height = viewport.height

                await page.render({
                    canvasContext: thumbContext,
                    viewport
                }).promise

                // Convertir la miniature en dataURL pour affichage
                const dataUrl = thumbCanvas.toDataURL()
                thumbs.push({ pageNumber: i, dataUrl })
            }
            setThumbnails(thumbs)
        }

        generateThumbnails()
    }, [pdfDoc])

    const goPrevPage = () => {
        if (currentPage > 1) { setCurrentPage(currentPage - 1) }
    }
    const goNextPage = () => {
        if (currentPage < numPages) { setCurrentPage(currentPage + 1) }
    }
    const zoomIn = () => setScale(s => s + 0.2)
    const zoomOut = () => setScale(s => Math.max(0.2, s - 0.2))
    const handleSelectPage = pageNum => setCurrentPage(pageNum)
    const handleDownload = () => {
        const link = document.createElement("a")
        link.href = src
        link.download = "document.pdf"
        link.click()
    }

    return (
        <div className="pdf-wrapper" style={{height: `${height}px`}}>
            <div className="pdf-sidebar">
                {
                    thumbnails.map(thumb => (
                        <div 
                            className={thumb.pageNumber == currentPage ? "pdf-thumbnail active" : "pdf-thumbnail"}
                            key={thumb.pageNumber}
                            onClick={() => handleSelectPage(thumb.pageNumber)}>
                            <img src={thumb.dataUrl}
                                alt={`Page ${thumb.pageNumber}`} />
                            <div className="pdf-page-number">Page {thumb.pageNumber}</div>
                        </div>
                    ))
                }
            </div>
            <div className="pdf-main-content">
                <div className="pdf-toolbar">
                    <button onClick={goPrevPage} disabled={currentPage <= 1}>
                        &lt; Previous
                    </button>
                    <span className="pdf-page-number">
                        {currentPage} / {numPages || "?"}
                    </span>
                    <button onClick={goNextPage} disabled={currentPage >= numPages}>
                        Next &gt;
                    </button>
                    <button onClick={zoomOut}>
                        Zoom –
                    </button>
                    <button onClick={zoomIn}>Zoom +</button>
                    <button onClick={handleDownload}>
                        Download
                    </button>
                </div>
                <div className="pdf-canvas">
                    <canvas ref={canvasRef} />
                </div>
            </div>
        </div>
    )
}

export default PdfViewer



// LLM VERSION
// ==================================================

// import React, { useEffect, useRef, useState } from "react"
// import * as pdfjsLib from "pdfjs-dist"

// // Set the worker source to the worker script, buildé avec webpack.
// // Assure-toi que ce fichier "pdf.worker.js" existe dans /public/js/ ou au bon endroit.
// pdfjsLib.GlobalWorkerOptions.workerSrc = "./scripts/pdf.worker.js"

// /**
//  * PdfViewer
//  * ----------
//  * - Affiche un PDF multi-page avec navigation (suivant/précédent),
//  *   miniatures (thumbnails) cliquables, zoom, et téléchargement.
//  * - Conçu pour être utilisé dans OverlayWidget en cas d'extension ".pdf".
//  */
// const PdfViewer = ({ src }) => {
//   // Référence du canvas principal
//   const canvasRef = useRef(null)

//   // États pour le PDF
//   const [pdfDoc, setPdfDoc] = useState(null)
//   const [numPages, setNumPages] = useState(0)

//   // Page courante, facteur de zoom
//   const [currentPage, setCurrentPage] = useState(1)
//   const [scale, setScale] = useState(1.5)

//   // Miniatures (tableau d'objets { pageNumber, dataUrl })
//   const [thumbnails, setThumbnails] = useState([])

//   /**
//    * 1) Charger le document PDF dès que `src` change
//    */
//   useEffect(() => {
//     const loadPDF = async () => {
//       try {
//         const loadedPdf = await pdfjsLib.getDocument(src).promise
//         setPdfDoc(loadedPdf)
//         setNumPages(loadedPdf.numPages)
//         setCurrentPage(1) // se placer à la page 1
//       } catch (error) {
//         console.error("Error loading PDF:", error)
//       }
//     }

//     loadPDF()
//   }, [src])

//   /**
//    * 2) Afficher la page courante dans le <canvas>
//    */
//   useEffect(() => {
//     const renderCurrentPage = async () => {
//       if (!pdfDoc) return

//       try {
//         const page = await pdfDoc.getPage(currentPage)
//         const viewport = page.getViewport({ scale })
//         const canvas = canvasRef.current
//         const context = canvas.getContext("2d")

//         canvas.width = viewport.width
//         canvas.height = viewport.height

//         await page.render({
//           canvasContext: context,
//           viewport: viewport
//         }).promise
//       } catch (error) {
//         console.error("Error rendering PDF page:", error)
//       }
//     }

//     renderCurrentPage()
//   }, [pdfDoc, currentPage, scale])

//   /**
//    * 3) Générer toutes les miniatures (thumbnails) pour la navigation à gauche
//    */
//   useEffect(() => {
//     const generateThumbnails = async () => {
//       if (!pdfDoc) return

//       const thumbs = []
//       for (let i = 1; i <= pdfDoc.numPages; i++) {
//         const page = await pdfDoc.getPage(i)
//         // On crée une miniature à petite échelle (ex: 0.2)
//         const thumbScale = 0.2
//         const viewport = page.getViewport({ scale: thumbScale })

//         const thumbCanvas = document.createElement("canvas")
//         const thumbContext = thumbCanvas.getContext("2d")

//         thumbCanvas.width = viewport.width
//         thumbCanvas.height = viewport.height

//         await page.render({
//           canvasContext: thumbContext,
//           viewport
//         }).promise

//         // Convertir la miniature en dataURL pour affichage
//         const dataUrl = thumbCanvas.toDataURL()
//         thumbs.push({ pageNumber: i, dataUrl })
//       }
//       setThumbnails(thumbs)
//     }

//     generateThumbnails()
//   }, [pdfDoc])

//   /**
//    * Navigation : page suivante / page précédente
//    */
//   const goPrevPage = () => {
//     if (currentPage > 1) {
//       setCurrentPage(currentPage - 1)
//     }
//   }

//   const goNextPage = () => {
//     if (currentPage < numPages) {
//       setCurrentPage(currentPage + 1)
//     }
//   }

//   /**
//    * Zoom
//    */
//   const zoomIn = () => setScale(s => s + 0.2)
//   const zoomOut = () => setScale(s => Math.max(0.2, s - 0.2))

//   /**
//    * Sélection de page via clic sur une miniature
//    */
//   const handleSelectPage = (pageNum) => {
//     setCurrentPage(pageNum)
//   }

//   /**
//    * Téléchargement du fichier PDF (simple <a download>)
//    */
//   const handleDownload = () => {
//     const link = document.createElement("a")
//     link.href = src
//     link.download = "document.pdf"
//     link.click()
//   }

//   return (
//     <div style={{ display: "flex", height: "90vh" }}>
//       {/* ------------------ BARRE LATÉRALE : Miniatures ------------------ */}
//       <div
//         style={{
//           width: 120,
//           borderRight: "1px solid #ccc",
//           overflowY: "auto"
//         }}
//       >
//         {thumbnails.map((thumb) => (
//           <div
//             key={thumb.pageNumber}
//             onClick={() => handleSelectPage(thumb.pageNumber)}
//             style={{
//               margin: 8,
//               cursor: "pointer",
//               border:
//                 thumb.pageNumber === currentPage
//                   ? "2px solid blue"
//                   : "1px solid #ccc"
//             }}
//           >
//             <img
//               src={thumb.dataUrl}
//               alt={`Page ${thumb.pageNumber}`}
//               style={{ width: "100%" }}
//             />
//             <div style={{ textAlign: "center", fontSize: 12 }}>
//               Page {thumb.pageNumber}
//             </div>
//           </div>
//         ))}
//       </div>

//       {/* ------------------ ZONE PRINCIPALE : Outils & Canvas ------------------ */}
//       <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
//         {/* Barre d'outils (navigation, zoom, téléchargement) */}
//         <div
//           style={{
//             padding: 8,
//             borderBottom: "1px solid #ccc",
//             display: "flex",
//             alignItems: "center",
//             gap: 8
//           }}
//         >
//           <button onClick={goPrevPage} disabled={currentPage <= 1}>
//             Précédent
//           </button>
//           <span>
//             Page {currentPage} / {numPages || "?"}
//           </span>
//           <button onClick={goNextPage} disabled={currentPage >= numPages}>
//             Suivant
//           </button>

//           <button onClick={zoomOut} style={{ marginLeft: 16 }}>
//             Zoom –
//           </button>
//           <button onClick={zoomIn}>Zoom +</button>

//           <button onClick={handleDownload} style={{ marginLeft: 16 }}>
//             Télécharger
//           </button>
//         </div>

//         {/* Canvas principal pour la page courante */}
//         <div
//           style={{
//             flex: 1,
//             overflow: "auto",
//             display: "flex",
//             justifyContent: "center",
//             alignItems: "center"
//           }}
//         >
//           <canvas
//             ref={canvasRef}
//             style={{ border: "1px solid black", margin: 16 }}
//           />
//         </div>
//       </div>
//     </div>
//   )
// }

// export default PdfViewer
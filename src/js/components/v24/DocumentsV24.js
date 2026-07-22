/**
 * DocumentsV24 - v24 lot C2.1.4
 *
 * DATA RESOLUTION (priority order):
 *   1. currentElement.documents  (per-session, preferred new format)
 *   2. playlist.documents        (legacy global, kept for back-compat)
 *
 * DATA FORMAT (per item):
 *   - string:                 the URL itself. Name derived from last path segment.
 *   - { url, name? }:         enriched format. Name explicit if provided.
 *
 *   Mixed string/object arrays are supported - each item is normalized
 *   independently.
 *
 * FEATURES
 *   - Type detection by extension: PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX,
 *     image (PNG/JPG/etc), or generic "link" otherwise.
 *   - Typed colored badge per item.
 *   - Search field (filters on derived name).
 *   - Two buttons per item: "Open in new tab" (default click on the row)
 *     and a dedicated "Download" icon button.
 *   - Empty state if no documents.
 *
 * I18N
 *   Documents, "Search a document", "No content", "Open", Download
 */

import React, { useState, useMemo, useCallback } from "react"

let useTranslation
try { useTranslation = require("react-i18next").useTranslation } catch (_) { useTranslation = null }

import safeT from "../../services/safeT"
import { usePlaylist } from "../../hooks/usePlaylist"

/**
 * Normalize one document item (string or object) to { url, name, type }.
 * Returns null if no usable URL.
 */
const normalizeDoc = (raw) => {
    if (!raw) return null
    let url, explicitName
    if (typeof raw === "string") {
        url = raw
    } else if (typeof raw === "object" && typeof raw.url === "string") {
        url = raw.url
        explicitName = (typeof raw.name === "string" && raw.name.trim()) ? raw.name.trim() : ""
    } else {
        return null
    }
    if (!url) return null

    /* Derive name from the URL's last path segment if not explicit.
       Drop query string, strip extension, replace - and _ by spaces, trim. */
    let name = explicitName
    if (!name) {
        try {
            const u = new URL(url, "http://_relative_/")
            const path = u.pathname || url
            const lastSeg = path.split("/").pop() || url
            const noExt = lastSeg.replace(/\.[^.]+$/, "")
            name = noExt.replace(/[-_]+/g, " ").trim() || lastSeg
        } catch (_) {
            const fallback = url.split("/").pop() || url
            name = fallback.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || url
        }
    }

    /* Type detection from extension. */
    const lower = url.toLowerCase().split(/[?#]/)[0]
    let type = "link"
    if (/\.pdf$/.test(lower)) type = "pdf"
    else if (/\.(docx?|odt|rtf)$/.test(lower)) type = "doc"
    else if (/\.(xlsx?|ods|csv|tsv)$/.test(lower)) type = "xls"
    else if (/\.(pptx?|odp|key)$/.test(lower)) type = "ppt"
    else if (/\.(png|jpe?g|gif|webp|svg|bmp)$/.test(lower)) type = "img"
    else if (/\.(zip|rar|7z|tar|gz)$/.test(lower)) type = "zip"
    else if (/\.(mp4|webm|mov|m4v|avi|mkv)$/.test(lower)) type = "video"
    else if (/\.(mp3|wav|ogg|m4a|aac)$/.test(lower)) type = "audio"
    else if (/\.(txt|md|log)$/.test(lower)) type = "txt"

    return { url, name, type }
}

const TYPE_LABEL = {
    pdf: "PDF",
    doc: "DOC",
    xls: "XLS",
    ppt: "PPT",
    img: "IMG",
    zip: "ZIP",
    video: "VID",
    audio: "AUD",
    txt: "TXT",
    link: "LINK",
}

/* Normalize a string for accent-insensitive search. */
const normalize = (s) => {
    if (typeof s !== "string") return ""
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
}

const DocumentsV24 = () => {
    const { state: playlist } = usePlaylist()

    let t = null
    if (useTranslation) {
        try { t = useTranslation().t } catch (_) {}
    }

    /* Resolve source: currentElement first, then playlist root. */
    const rawDocs = useMemo(() => {
        const fromElement = playlist.currentElement && Array.isArray(playlist.currentElement.documents)
            ? playlist.currentElement.documents : null
        if (fromElement && fromElement.length > 0) return fromElement
        if (Array.isArray(playlist.documents) && playlist.documents.length > 0) return playlist.documents
        return []
    }, [playlist.currentElement, playlist.documents])

    const docs = useMemo(() => {
        return rawDocs.map(normalizeDoc).filter(Boolean)
    }, [rawDocs])

    const [query, setQuery] = useState("")

    const filtered = useMemo(() => {
        if (!query.trim()) return docs
        const q = normalize(query.trim())
        return docs.filter(d => normalize(d.name).includes(q))
    }, [docs, query])

    const openDoc = useCallback((doc) => {
        if (typeof window !== "undefined" && doc && doc.url) {
            window.open(doc.url, "_blank", "noopener,noreferrer")
        }
    }, [])

    if (docs.length === 0) {
        return (
            <div className="tv4am-documents tv4am-documents--empty">
                <p>{safeT(t, "No content", "Aucun document disponible")}</p>
            </div>
        )
    }

    return (
        <div className="tv4am-documents">

            {docs.length > 4 && (
                <div className="tv4am-documents__toolbar">
                    <div className="tv4am-documents__search">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.3-4.3" />
                        </svg>
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={safeT(t, "Search a document", "Rechercher un document…")}
                            aria-label={safeT(t, "Search a document", "Rechercher un document")}
                        />
                        {query && (
                            <button
                                type="button"
                                className="tv4am-documents__search-clear"
                                onClick={() => setQuery("")}
                                aria-label="Effacer"
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>
            )}

            {filtered.length === 0 ? (
                <p className="tv4am-documents__empty">
                    {safeT(t, "No result", "Aucun résultat")}
                </p>
            ) : (
                <ul className="tv4am-documents__list">
                    {filtered.map((doc, i) => (
                        <li key={`${doc.url}-${i}`} className={`tv4am-documents__item tv4am-documents__item--${doc.type}`}>
                            <button
                                type="button"
                                className="tv4am-documents__main"
                                onClick={() => openDoc(doc)}
                                title={doc.url}
                            >
                                <span className={`tv4am-documents__icon tv4am-documents__icon--${doc.type}`}>
                                    {TYPE_LABEL[doc.type] || "LINK"}
                                </span>
                                <span className="tv4am-documents__body">
                                    <span className="tv4am-documents__name">{doc.name}</span>
                                </span>
                            </button>
                            <a
                                href={doc.url}
                                download
                                className="tv4am-documents__dl"
                                aria-label={`${safeT(t, "Download", "Télécharger")} ${doc.name}`}
                                title={safeT(t, "Download", "Télécharger")}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                            </a>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

export default DocumentsV24

/**
 * LanguagePill - v24
 *
 * Compact dropdown for the UI language. Three sections internally
 * (interface / audio / captions) but for the lot B we only expose the
 * interface language; audio and captions remain controlled by JWPlayer
 * native menus until lot C unifies them here.
 */

import React, { useEffect, useRef, useState } from "react"
import { TbWorld, TbChevronDown } from "react-icons/tb"

import { usePlaylist } from "../../hooks/usePlaylist"
import { useConfig } from "../../hooks/useConfig"

const LanguagePill = () => {
    const { state: playlistState, actions: playlistActions } = usePlaylist()
    const { state: config } = useConfig()
    const { currentLanguage } = playlistState
    const availableLangs = config.availableLang || []

    const [open, setOpen] = useState(false)
    const containerRef = useRef(null)

    // Close on outside click
    useEffect(() => {
        if (!open) return
        const handler = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false)
            }
        }
        document.addEventListener("mousedown", handler)
        return () => document.removeEventListener("mousedown", handler)
    }, [open])

    const handleSelect = (lang) => {
        if (playlistActions?.setLanguage) {
            playlistActions.setLanguage(lang)
        }
        setOpen(false)
    }

    const labelFor = (lang) => {
        const labels = {
            en: "English",
            fr: "Français",
            de: "Deutsch",
            it: "Italiano",
            es: "Español",
            ar: "العربية",
            zh: "中文",
            ru: "Русский",
            fl: "Floor",
        }
        return labels[lang] || (lang || "").toUpperCase()
    }

    return (
        <div ref={containerRef} style={{ position: "relative" }}>
            <button
                type="button"
                className="tv4am-action-bar__language"
                onClick={() => setOpen((s) => !s)}
                aria-haspopup="listbox"
                aria-expanded={open}
            >
                <TbWorld className="tv4am-action-bar__language-icon" />
                <span className="tv4am-action-bar__language-label">
                    {labelFor(currentLanguage)}
                </span>
                <TbChevronDown className="tv4am-action-bar__language-chevron" />
            </button>

            {open && (
                <ul
                    role="listbox"
                    style={{
                        position: "absolute",
                        bottom: "calc(100% + 4px)",
                        left: 0,
                        minWidth: "160px",
                        background: "var(--p-surface)",
                        border: "1px solid var(--p-border)",
                        borderRadius: "var(--p-radius-md)",
                        boxShadow: "var(--p-elev-3)",
                        zIndex: "var(--p-z-tooltip)",
                        padding: "var(--p-space-1)",
                        margin: 0,
                        listStyle: "none",
                    }}
                >
                    {availableLangs.map((lang) => (
                        <li key={lang} role="option" aria-selected={lang === currentLanguage}>
                            <button
                                type="button"
                                onClick={() => handleSelect(lang)}
                                style={{
                                    width: "100%",
                                    textAlign: "left",
                                    padding: "var(--p-space-2) var(--p-space-3)",
                                    border: "none",
                                    background: lang === currentLanguage ? "var(--p-accent-soft)" : "transparent",
                                    color: lang === currentLanguage ? "var(--p-accent)" : "var(--p-text)",
                                    fontWeight: lang === currentLanguage ? "var(--p-weight-medium)" : "var(--p-weight-regular)",
                                    fontFamily: "inherit",
                                    fontSize: "var(--p-text-sm)",
                                    cursor: "pointer",
                                    borderRadius: "var(--p-radius-sm)",
                                }}
                                onMouseEnter={(e) => {
                                    if (lang !== currentLanguage) {
                                        e.currentTarget.style.background = "var(--p-accent-soft)"
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (lang !== currentLanguage) {
                                        e.currentTarget.style.background = "transparent"
                                    }
                                }}
                            >
                                {labelFor(lang)}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

export default LanguagePill

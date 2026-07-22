/**
 * SyntheContent - lower third broadcast (style vMix) - C8.12
 *
 * Composant PARTAGE pour le rendu des synthés (lower thirds).
 * Utilisé par le plugin VOD (multi). Le plugin LIVE possède encore sa
 * propre copie inline (js/plugins/live/Plugin.js) - volontairement NON
 * touchée (code de production validé). Unification DRY à faire dans un
 * futur lot d'entretien.
 *
 * Conventions de saisie du champ content (identiques au live) :
 *   [logo:URL] optionnel + ligne 1 = NOM + lignes suivantes = FONCTION
 *   (ou séparateur " | " sur une seule ligne)
 */

import React from "react"

export const parseSynthe = (raw) => {
    let content = String(raw || "").trim()
    let logo = null

    /* logo optionnel: [logo:URL] extrait où qu'il soit */
    const logoMatch = content.match(/\[logo:\s*([^\]]+)\]/i)
    if (logoMatch) {
        logo = logoMatch[1].trim()
        content = content.replace(logoMatch[0], "").trim()
    }

    /* séparation nom / fonction: saut de ligne prioritaire, sinon " | " */
    let name = content
    let role = ""
    if (content.includes("\n")) {
        const parts = content.split(/\r?\n/)
        name = (parts.shift() || "").trim()
        role = parts.join(" ").trim()
    } else if (content.includes("|")) {
        const parts = content.split("|")
        name = (parts.shift() || "").trim()
        role = parts.join(" ").trim()
    }

    return { name: name || "LINK", role, logo }
}

const SyntheContent = ({ overlay }) => {
    const { name, role, logo } = parseSynthe(overlay.content)
    return (
        <>
            {logo && (
                <div className="face-link__logo">
                    <img src={logo} alt="" />
                </div>
            )}
            <div className="face-link__body">
                <span className="face-link__name">{name}</span>
                {role && <span className="face-link__role">{role}</span>}
            </div>
        </>
    )
}

export default SyntheContent

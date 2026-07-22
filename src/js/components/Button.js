// import React from "react"
// import Icon from "./Icon"

// const Button = ({label, icon, callback}) => {
//     return (
//         <a 
//             className="btn-toolbar"
//             title={label}
//             onClick={callback}>

//             { !! icon && <Icon className={icon} /> }
//             { !icon && label }
//         </a>
//     )
// }

// export default Button

import React from "react"

const Button = ({label, src, callback}) => {
    return (
        <a 
            className="btn-toolbar"
            title={label}
            onClick={callback}>
            <img src={src} />
        </a>
    )
}

export default Button
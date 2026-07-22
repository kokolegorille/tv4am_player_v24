// import "./css/app.scss"

// import React from "react"
// import { createRoot } from "react-dom/client"
// import { v4 as uuidv4 } from "uuid"

// import App from "./js/App"

// let roots
// let id

// // document.getElementsByClassName() returns a NODE LIST, not an array!
// // https://stackoverflow.com/questions/3871547/js-iterating-over-result-of-getelementsbyclassname-using-array-foreach
// if (!roots) {
//     roots = Array.from(document.getElementsByClassName("tv4am-player"))
//     if (roots) {
//         roots.forEach(r => {
//             id = uuidv4()
//             console.log(`Loading TV4AM player with id: ${id}.`)
//             const root = createRoot(r)
//             root.render(<App id={id} {...r.dataset} />)
//         })
//     }

// } else {
//     roots.forEach(r => {
//         id = uuidv4()
//         console.log(`ReLoading TV4AM player with id: ${id}.`)
//         r.render(<App id={id} {...r.dataset} />)
//     })
// }


// import "./css/app.scss"

// import React from "react"
// import { createRoot } from "react-dom/client"

// import App from "./js/App"

// let container
// let root

// if (!container) {
//     console.log("Loading TV4AM player.")
//     container = document.getElementById("app")
//     if (container) {
//         root = createRoot(container)
//         root.render(
//             <App />
//         )
//     }
// } else {
//     root.render(
//         <App />
//     )
// }

import Tv4amPlayer from "./js/tv4am-player"

if (!customElements.get("tv4am-player")) {
  customElements.define("tv4am-player", Tv4amPlayer)
}

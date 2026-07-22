// const OPTIONS = {
//     // mode: "cors", // no-cors, *cors, same-origin
//     mode: "no-cors", // no-cors, *cors, same-origin
//     // cache: "no-cache", // *default, no-cache, reload, force-cache, only-if-cached
//     credentials: "same-origin", // include, *same-origin, omit
//     // credentials: "omit", // include, *same-origin, omit
//     // headers: {
//     //   "Content-Type": "application/json"
//     //   // "Content-Type": "application/x-www-form-urlencoded",
//     // },
// }

// const fetchUrl = url => (
//     fetch(url, OPTIONS)
//     .then(response => response.json())
//     .catch(error => console.log("Fetch error", error))
//     .then(json => json)
// )

// const OPTIONS = {
//     mode: "no-cors",
//     // mode: "cors",
//     headers: {
//         Accept: "application/json",
//         "Content-Type": "application/json",
//         "Access-Control-Allow-Origin": "http://localhost:8080"
//     },
//     // credentials: 'same-origin',
//     credentials: 'include',
// }

// const OPTIONS = {
//     mode: "cors", // no-cors, *cors, same-origin
//     // cache: "no-cache", // *default, no-cache, reload, force-cache, only-if-cached
//     headers: {
//         Accept: "application/json",
//         // "Content-Type": "application/json",
//         // "Access-Control-Allow-Origin": "http://localhost:8080"
//     },
//     credentials: 'same-origin', // include, *same-origin, omit
// }

// const OPTIONS = {
//     mode: "no-cors", // no-cors, *cors, same-origin
//     // cache: "no-cache", // *default, no-cache, reload, force-cache, only-if-cached
//     headers: {
//         Accept: "application/json",
//         // "Content-Type": "application/json",
//         // "Access-Control-Allow-Origin": "http://localhost:8080"
//     },
//     credentials: 'same-origin', // include, *same-origin, omit
// }

// You need to add CORS on the backend!
// Add cors_plug in the mix
const fetchUrl = url => {
    // return fetch(url, OPTIONS)
    return fetch(url)
    .then(response => response.json())
    .catch(error => console.log("Fetch error", error))
    .then(json => json)
}

export default fetchUrl
const fetchJson = file => (
    fetch(file)
    .then(response => response.json())
    .catch(() => console.log("Fetch error"))
    .then(json => json)
)

export default fetchJson
const fetchUtf16Xml = file => {
    const decoder = new TextDecoder("UTF-16")

    let parser = null
    if (window.DOMParser) {
        parser = new DOMParser()
    } else {
        parser = new ActiveXObject('Microsoft.XMLDOM')
        parser.async = false
    }

    const headers = new Headers()
    headers.append('Content-Type','text/plain; charset=UTF-16')

    return (
        fetch(file, headers)
        .then(response => response.arrayBuffer())
        .then(buffer => decoder.decode(buffer))
        .then(text => parser.parseFromString(text, "text/xml"))
        .then(xml => xml)
    )
}

export default fetchUtf16Xml
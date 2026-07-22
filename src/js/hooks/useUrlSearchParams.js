import {useState, useEffect} from "react"

const useUrlParams = () => {
    const [urlSearchParams, setUrlSearchParams] = useState()

    useEffect(() => {
        const params = new URL(document.location.href).searchParams

        setUrlSearchParams(params)

        return () => console.log("Clean up")
    }, [])

    return urlSearchParams
}

export default useUrlParams


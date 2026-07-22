// The Matomo's notification handler

const notify = args => {
    try {
        _paq.push(args);
    } catch(error) {
        console.error(error)
    }
}

// const matomoNotifier = message => {
//     console.log(`MATOMO NOTIFIER ${JSON.stringify(message)}`)

//     switch(message.type) {
//         case "trackEvent":
//             notify(message.args)
//             break
//         default: console.log(`unknown message ${JSON.stringify(message)}`)
//     }
// }

const matomoNotifier = message => {
    console.log(`MATOMO NOTIFIER ${JSON.stringify(message)}`)
    notify(message.args)
}

export default matomoNotifier
import { WebVTTParser } from 'webvtt-parser';

// webvtt-parser returns a tree of shape
// {cues: Array(927), errors: Array(0), time: 10, styles: Array(0)}
//
// CUE EXAMPLE
//
// {
//     alignment: "center",
//     direction: "horizontal",
//     endTime: 9,
//     id: "",
//     lineAlign: "start",
//     linePosition: "auto",
//     pauseOnExit: false,
//     positionAlign: "auto",
//     size: 100,
//     snapToLines: true,
//     startTime: 0,
//     text: "and the world's first global press conference for 2022 on COVID-19 and other health emergencies",
//     textPosition: "auto",
//     tree: {children: Array(1)}
// }

// export const loadVtt = (vtt, callback) => {
//   const parser = new WebVTTParser()
//   fetch(vtt)
//     .then(response => response.text())
//     // .then(text => parser.parse(text, "metadata"))
//     .then(text => {
//       // In case, replace SRT comma with VTT dot for the WebVTTParser
//       // as it only support vtt format!
//       const to_vtt = text.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2")
//       return parser.parse(to_vtt, "metadata")
//     })
//     .then(tree => callback(parseTree(tree)))
// }

export const loadVtt = (vtt, callback) => {
  const parser = new WebVTTParser()
  fetch(vtt)
    .then(response => response.text())
    .then(text => {
      // In case, replace SRT comma with VTT dot for the WebVTTParser
      // as it only support vtt format!
      const to_vtt = text.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2")

      // Check if results
      const tmpTree = parser.parse(to_vtt, "metadata")

      if (! tmpTree || ! tmpTree.cues || ! Array.isArray(tmpTree.cues)) {
        console.log("Could not parse vtt file: ", vtt)
      }

      return tmpTree
    })
    .then(tree => callback(parseTree(tree)))
}

const parseTree = tree => {
  if (tree.cues && Array.isArray(tree.cues)) {
    return tree.cues.map(cue => {
      return {
        begin: cue.startTime * 1000,
        end: cue.endTime * 1000,
        text: cue.text
      }
    })
  } else {
    return []
  }
}

// Tools to manipulate vtt files
// https://github.com/jwplayer/web-player-demos

// export const loadVtt = (vtt, callback) => {
//   fetch(vtt)
//     .then(response => response.text())
//     .then(text => text
//       .split("\n\n")
//       .splice(1)
//       .map(s => parse(s)))
//     .then(data => callback(data))
// }

// export const parse = d => {
//   d = d.trim()
//   if (d) {
//     console.log("D: ", d)

//     const a = d.split('\n');
//     const i = a[1].indexOf(' --> ');
//     let t = a[2];
//     if (a[3]) { t += " " + a[3]; }

//     if(t) {
//       t = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
//       console.log("T: ", t)
//     }

//     return {
//       begin: seconds(a[1].substr(0, i)),
//       btext: a[1].substr(3, i - 7),
//       end: seconds(a[1].substr(i + 5)),
//       text: t
//     }

//   }
// }
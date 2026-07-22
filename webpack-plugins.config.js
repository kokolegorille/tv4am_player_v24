/* 
Configuration for jwplayer plugins.
*/

const path = require("path")
const TerserPlugin = require("terser-webpack-plugin")

module.exports = (_env, options) => {
    const devMode = options.mode !== "production"
    const mode = options.mode ? options.mode : "none"
    return {
        // stats: "minimal",
        mode,
        devtool: devMode ? "eval-cheap-module-source-map" : undefined,
        optimization: {
            // https://github.com/webpack/webpack/issues/6357
            minimizer: [
                new TerserPlugin({}),
            ]
        },
        entry: {
            multiScript: "./src//js/plugins/multiScript.js",
            liveScript: "./src//js/plugins/liveScript.js",
            // PDF JS Worker
            "pdf.worker": "pdfjs-dist/build/pdf.worker.mjs",
        },
        output: {
            filename: "scripts/[name].js",
            path: path.resolve(__dirname, "./dist"),
            publicPath: "",
            clean: true
        },
        module: {
            rules: [
                // Load javascript
                {
                    test: /\.js$/,
                    exclude: /node_modules/,
                    use: {
                        loader: "babel-loader"
                    }
                },
            ]
        },
    }
}
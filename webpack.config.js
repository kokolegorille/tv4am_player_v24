const path = require("path")
// const Webpack = require("webpack")
const MiniCssExtractPlugin = require("mini-css-extract-plugin")
const CssMinimizerPlugin = require("css-minimizer-webpack-plugin")
const TerserPlugin = require("terser-webpack-plugin")
const CopyWebpackPlugin = require("copy-webpack-plugin")

// Dev server
const HtmlWebpackPlugin = require("html-webpack-plugin")

module.exports = (_env, options) => {
    const devMode = options.mode !== "production"
    const mode = options.mode ? options.mode : "none"

    return {
        // stats: "minimal",
        mode,
        devtool: devMode ? "eval-cheap-module-source-map" : undefined,
        optimization: {
            // UNCOMMENT FOR BUILDING VENDOR SPLIT
            //
            // splitChunks: {
            //     cacheGroups: {
            //         vendor: {
            //             test: /react|react-dom|marked|jwplayer/,
            //             chunks: "initial",
            //             name: "vendor",
            //             enforce: true
            //         }
            //     }
            // },
            minimizer: [
                new TerserPlugin({}),
                new CssMinimizerPlugin({})
            ]
        },
        // resolve jwplayer for easy import
        resolve: {
            alias: {
                jwplayer: path.resolve(__dirname, "./vendor/jwplayer-8.25.6/jwplayer")
            }
        },
        // UNCOMMENT TO USE EXTERNAL JWPLAYER
        // Using externals disallow cacheable.
        // https://stackoverflow.com/questions/35170397/webpack-external-not-cacheable
        // ./src/index.js + 276 modules 4.77 MiB [not cacheable] [built] [code generated]
        externals: {
            jwplayer: "jwplayer"
        },
        entry: {
            tv4am_player: "./src/index.js",
            // UNCOMMENT IF YOU WANT A Customcss pipeline
            // clientStyles: "./src/css/clientStyles.scss"
        },
        output: {
            filename: "js/[name].js",
            path: path.resolve(__dirname, "./dist"),
            // Use "" when relative, "/" when absolute
            publicPath: "",
            clean: true
        },
        module: {
            rules: [
                // Load javascript
                {
                    test: /\.m?js$/,
                    exclude: /node_modules/,
                    use: {
                        loader: "babel-loader"
                    }
                },
                // Load stylesheets
                {
                    test: /\.[s]?css$/,
                    use: [
                        MiniCssExtractPlugin.loader,
                        "css-loader",
                        "sass-loader",
                        "postcss-loader",
                    ],
                },
                // Load images
                {
                    test: /\.(png|svg|jpe?g|gif)(\?.*$|$)/,
                    type: "asset/resource",
                    generator: {
                        filename: "./images/[contenthash][ext][query]"
                    }
                },
                // Load fonts
                {
                    test: /\.(woff|woff2|eot|ttf|otf)$/,
                    type: "asset/resource",
                    generator: {
                        filename: "./fonts/[contenthash][ext][query]"
                    }
                }
            ]
        },
        plugins: [
            new CopyWebpackPlugin({
                patterns: [
                    { from: "./static", to: path.join(__dirname, "dist") }
                ]
            }),
            new HtmlWebpackPlugin({
                filename: "index.html",
                template: "./src/index.html",
                favicon: "./static/favicon.png",
                // inject: "body",
                inject: false,
            }),
            // new MiniCssExtractPlugin({ filename: "css/tv4am_player.css" }),
            new MiniCssExtractPlugin({ filename: "css/[name].css" }),
            // new Webpack.HotModuleReplacementPlugin(),
        ],
        // contentBase has been deprecated in favor of static
        // https://stackoverflow.com/questions/67926476/webpack-dev-server-config-contentbase-not-working-in-latest-version		
		devServer: {
            static: path.join(__dirname, "dist"),
            historyApiFallback: true,
            compress: true,
            open: true,
            // port: 8080,
		client: {
			overlay: {
			  errors: true,    // garder l'overlay pour les vraies erreurs
			  warnings: false, // mais pas pour les warnings
			}
		  }
        }
    }
}
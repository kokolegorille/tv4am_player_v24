# Tv4am player
Novembre 2022, tv4am/hf

Le player étendu pour tv4am.
React wrapper autour de jwplayer

## Maintenance du projet

L'application dépend de packages npm, qui changent très souvent.

Pour vérifier on utilise

```
$ npm outdated
Package                     Current      Wanted      Latest  Location                              Depended by
@babel/core                  7.20.2     7.20.12     7.20.12  node_modules/@babel/core              tv4am_player
babel-loader                  9.1.0       9.1.2       9.1.2  node_modules/babel-loader             tv4am_player
css-loader                    6.7.2       6.7.3       6.7.3  node_modules/css-loader               tv4am_player
eslint                       8.28.0      8.33.0      8.33.0  node_modules/eslint                   tv4am_player
eslint-plugin-react         7.31.11      7.32.2      7.32.2  node_modules/eslint-plugin-react      tv4am_player
framer-motion                7.6.19      7.10.3       9.0.1  node_modules/framer-motion            tv4am_player
i18next                      22.1.4      22.4.9      22.4.9  node_modules/i18next                  tv4am_player
marked                        4.2.5      4.2.12      4.2.12  node_modules/marked                   tv4am_player
mini-css-extract-plugin       2.7.0       2.7.2       2.7.2  node_modules/mini-css-extract-plugin  tv4am_player
phoenix                  1.7.0-rc.0  1.7.0-rc.2  1.7.0-rc.2  node_modules/phoenix                  tv4am_player
postcss                      8.4.19      8.4.21      8.4.21  node_modules/postcss                  tv4am_player
postcss-preset-env            7.8.3       7.8.3       8.0.1  node_modules/postcss-preset-env       tv4am_player
react-i18next                12.1.1      12.1.5      12.1.5  node_modules/react-i18next            tv4am_player
sass                         1.56.1      1.58.0      1.58.0  node_modules/sass                     tv4am_player
webpack-cli                   5.0.0       5.0.1       5.0.1  node_modules/webpack-cli              tv4am_player
```

il existe aussi un outil pour faciliter les mises à jour, ncu

https://www.npmjs.com/package/npm-check-updates
https://github.com/raineorshine/npm-check-updates

On peut l'installer globalement.

```
npm i -g npm-check-updates
```

Ensuite, on peut l'utiliser...

```
$ ncu
Checking /home/sqrt/DATA_2023/_4AM/code/_REACT/tv4am_player/package.json
[====================] 30/30 100%

 @babel/core                  ^7.20.2  →     ^7.20.12
 babel-loader                  ^9.1.0  →       ^9.1.2
 css-loader                    ^6.7.2  →       ^6.7.3
 eslint                       ^8.28.0  →      ^8.33.0
 eslint-plugin-react         ^7.31.11  →      ^7.32.2
 framer-motion                ^7.6.19  →       ^9.0.1
 i18next                      ^22.1.4  →      ^22.4.9
 marked                        ^4.2.5  →      ^4.2.12
 mini-css-extract-plugin       ^2.7.0  →       ^2.7.2
 phoenix                  ^1.7.0-rc.0  →  ^1.7.0-rc.2
 postcss                      ^8.4.19  →      ^8.4.21
 postcss-preset-env            ^7.8.3  →       ^8.0.1
 react-i18next                ^12.1.1  →      ^12.1.5
 sass                         ^1.56.1  →      ^1.58.0
 webpack-cli                   ^5.0.0  →       ^5.0.1

Run ncu -u to upgrade package.json
```

AVEC BEAUCOUP DE PRECAUTIONS, METTRE A JOUR LES PAQUETS NPM!

Une sauvegarde préliminaires du fichier package-lock.json permettrai de revenir à l'état précédent!

```
$ ncu -u
$ rm -rf node_modules
$ npm i
npm start
```

## Creation du projet

```
$ mkdir tv4am_player
$ cd tv4am_player

$ npm init -y
$ vim .gitignore
node_modules

$ git init
$ git add .
$ git commit -m "Initial commit"

$ mkdir -p src/css src/js src/fonts dist
$ touch src/index.js
$ touch src/index.html
$ touch src/css/app.scss
```

## Ajout de webpack

### dev dependencies

On installe les paquets suivants, pour webpack, babel, dev server, css, eslint

```
$ npm install -D webpack webpack-cli
$ npm install -D @babel/core @babel/preset-env @babel/preset-react babel-loader
$ npm install -D webpack-dev-server html-webpack-plugin
$ npm install -D css-loader css-minimizer-webpack-plugin mini-css-extract-plugin sass sass-loader terser-webpack-plugin
$ npm install -D eslint eslint-plugin-react
```

### dependencies

```
$ npm i react react-dom
$ npm i phoenix
```

## Scripts npm

Modifier la partie script de package.json

```
  "scripts": {
    "deploy": "webpack --mode production",
    "watch": "webpack --mode development --watch",
    "start": "webpack serve --mode development",
    "lint": "./node_modules/.bin/eslint src --fix"
  },
```

## Configuration de webpack, babel et eslint

### babel

* Ajouter le fichier webpack.config.js

```
const path = require("path")
const Webpack = require("webpack")
const MiniCssExtractPlugin = require("mini-css-extract-plugin")
const CssMinimizerPlugin = require("css-minimizer-webpack-plugin")
const TerserPlugin = require("terser-webpack-plugin")

// Dev server
const HtmlWebpackPlugin = require("html-webpack-plugin")

module.exports = (_env, options) => {
    const devMode = options.mode !== "production"
    const mode = options.mode ? options.mode : "none"

    return {
        stats: "minimal",
        mode,
        devtool: devMode ? "eval-cheap-module-source-map" : undefined,
        optimization: {
            splitChunks: {
                cacheGroups: {
                    defaultVendors: {
                        test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/,
                        name: "vendor",
                        chunks: "initial",
                    }
                }
            },
            minimizer: [
                new TerserPlugin({}),
                new CssMinimizerPlugin({})
            ]
        },
        entry: {
            bundle: "./src/index.js"
        },
        output: {
            filename: "js/[name].js",
            path: path.resolve(__dirname, "./dist"),
            publicPath: "/"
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
                // Load stylesheets
                {
                    test: /\.[s]?css$/,
                    use: [
                        MiniCssExtractPlugin.loader,
                        "css-loader",
                        "sass-loader",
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
            new HtmlWebpackPlugin({
                filename: "player.html",
                template: "./src/player.html",
                inject: "body",
            }),
            new MiniCssExtractPlugin({ filename: "./css/app.css" }),
            new Webpack.HotModuleReplacementPlugin(),
        ],
        devServer: {
            contentBase: path.join(__dirname, "dist"),
            historyApiFallback: true,
            compress: true,
            open: true,
            hot: true,
            overlay: true,
            // port: 8080,
        }
    }
}
```

* Ajouter le fichier babel.config.js

```
module.exports = api => {
    api.cache(true);
  
    const presets = [
      '@babel/preset-env',
      '@babel/preset-react',
    ]
    const plugins = []
  
    return {
      presets,
      plugins
    };
}
```

* Ajouter le fichier .eslintrc.js

```
module.exports = {
    "env": {
        "browser": true,
        "es2021": true
    },
    "extends": [
        "eslint:recommended",
        "plugin:react/recommended",
        "plugin:react/jsx-runtime"
    ],
    "parserOptions": {
        "ecmaFeatures": {
            "jsx": true
        },
        "ecmaVersion": 12,
        "sourceType": "module"
    },
    "settings": {
        "react": {
            "version": "detect"
        }
    },
    "plugins": [
        "react"
    ],
    "rules": {
    }
};
```

## JWPlayer demos

Available at https://demos.jwplayer.com/

## Design

* It should be possible to load config from file

old config

```
//LANGUAGES
defaultLang = "en";
availableLang ="en,fr"; //fl,ar,zh,en,fr,ru,es,de,pt,ja,hi,tr,ko,it,nl,th,id,zh-s,zh-t
enableSelectLanguage = true;
enableLangThumb = false;

//PLAYLIST
enablePlaylist = true;
playlistFile = "playlist.json";

//NEWS TICKER MODULE
enableNewsticker = true;
newstickerFile ="newsticker.json";
newstickerEffect = "slide-up"; /*fade slide-down slide-up slide-right slide-left typography*/

//ADDITIONAL INFO MODULE
enableSlido = false;
enableAdditionalInformation = false;

enableProgram = false;
programFile = "program.json";

/*enableSpeaker = false;
speakerFile = "speaker.json";
enableUpcomingSpeaker = false;*/
enableAddInfo = false;

//SHARE MODULE
enableShare = false;
ShareList = 'facebook,twitter,email,linkedin';
ShareLink = '';
```

=> maybe add

network
networkEndpoint
websocketEndpoint



* It should be possible to load playlist.json

=> check if the file change...
maybe use ? + time

=> maybe load data from network

There must be a list of displayable elements



* It should be possible...

=> to load data from props
=> to load data from external files
=> to load data from network

* If network is active, and websocket too

=> interact a la slido


## Error accessing vtt files

https://player.4am.ch/who/20221021-22_Rotary/sprite/who_20221022_101_01.vtt

Access to XMLHttpRequest at 'https://player.4am.ch/who/20221021-22_Rotary/sprite/who_20221022_101_01.vtt' from origin 'http://localhost:8080' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.


* Add react-icons and remove svg

### Changes

```
$ git status
Sur la branche main
Votre branche est en avance sur 'origin/main' de 1 commit.
  (utilisez "git push" pour publier vos commits locaux)

Modifications qui ne seront pas validées :
  (utilisez "git add/rm <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         package-lock.json
	modifié :         package.json
	modifié :         src/css/app.scss
	modifié :         src/css/styles.scss
	supprimé :        src/css/theme-variables.scss
	modifié :         src/js/components/Categories.js
	modifié :         src/js/components/ExtendedPlayer.js
	modifié :         src/js/components/Faces.js
	modifié :         src/js/components/Intro.js
	modifié :         src/js/components/Languages.js
	modifié :         src/js/components/Overlay.js
	modifié :         src/js/hooks/useConfig.js
	modifié :         src/js/hooks/usePlayer.js
	modifié :         src/js/hooks/usePlaylist.js
	modifié :         src/js/services/i18n.js
	supprimé :        src/svg/arrows_angle_contract.svg
	supprimé :        src/svg/arrows_angle_expand.svg
	supprimé :        src/svg/cloud_download.svg
	supprimé :        src/svg/download-black.svg
	supprimé :        src/svg/download.svg
	supprimé :        src/svg/index.svg
	supprimé :        src/svg/loupe-search.png
	supprimé :        src/svg/play-circle-regular.svg
	supprimé :        src/svg/play-circle-solid-LO.svg
	supprimé :        src/svg/play-circle-solid.svg
	supprimé :        src/svg/share-arrow.png
	supprimé :        src/svg/texture-repeat.jpg
	modifié :         static/faces.json
	modifié :         static/moduleVariable.json
	modifié :         webpack.config.js

Fichiers non suivis:
  (utilisez "git add <fichier>..." pour inclure dans ce qui sera validé)
	.browserslistrc
	postcss.config.js
	src/js/components/Documents.js
	src/js/components/Toolbar.js
	src/js/components/Transcript.js
	static/theodros.jpg
```

## Voir comment charger Matomo

```
		<!-- Matomo -->
		<script>
		  var _paq = window._paq = window._paq || [];
		  /* tracker methods like "setCustomDimension" should be called before "trackPageView" */
		  _paq.push(['trackPageView']);
		  _paq.push(['enableLinkTracking']);
		  (function() {
			var u="https://a.4am.ch/";
			_paq.push(['setTrackerUrl', u+'m.php']);
			_paq.push(['setSiteId', '4']);
			var d=document, g=d.createElement('script'), s=d.getElementsByTagName('script')[0];
			g.async=true; g.src=u+'m.js'; s.parentNode.insertBefore(g,s);
		  })();
		</script>
		<noscript><p><img src="https://a.4am.ch/m.php?idsite=4&amp;rec=1" style="border:0;" alt="" /></p></noscript>
		<!-- End Matomo Code -->
```

## Patch styles Julien

Dans src

```
$ diff -r src/ ../../../tv4am_player/Merge_Hung/src/
diff -r src/css/styles.scss ../../../tv4am_player/Merge_Hung/src/css/styles.scss
2,3c2,3
<     --background: #E8E8E8;
<     --text-primary: #282828;
---
>     --background: #FFFFFF;
>     --text-primary: #3c4245;
5c5
<     --active: #FFFF8F;
---
>     --active: #008dc9;
14a15,53
> 
> h2 {
>     font-size: 25px!important;
>     font-weight: 700;
>     font-family: Arial, Helvetica, sans-serif;
> 	margin-top: 20px!important;
> }
> 
> h3 {
>     margin-top: 25px!important;
>     font-family: Arial, Helvetica, sans-serif;
>     font-weight: bold;
>     font-size: 20px!important;
> }
> 
> text.period-label {
>     font-family: Arial, Helvetica, sans-serif!important;
>     text-transform: uppercase;
>     font-weight: bold;
>     font-size: 9px!important;
> 	font-color:#3c4245!important;
> }
> 
> .language {
>     font-size: 16px!important;
> }
> 
> .player-container ul li {
> 	
> 		&:hover {
> 		background-color: #2e94bf75;
> 		color: white;
> 		border-radius: 5px;
> 		cursor: pointer;
> 		color:black;
> 		}
> 	}
> 	
> 
20,21c59,63
<         padding: 0;
<         box-sizing: border-box;
---
> 		padding: 0;
> 		box-sizing: border-box;
> 		font-size: 15px;
> 		font-family: Arial, Helvetica, sans-serif;
> 		white-space: normal;
23c65
< 
---
> 	
36a79,89
> 	.horizontal-tab ul li {
>     padding: 5px 10px;
>     border-radius: 20px;
>     border-color: black;
>     margin-left: 10px;
>     border: 1px solid black;
>     margin-bottom: 30px;
>     font-family: Arial, Helvetica, sans-serif;
>     font-weight: bold;
> 	font-size:15px;
> 	}
41c94
< 
---
> 	
57c110,113
<         color: black;
---
>         color: white;
> 		border-radius: 5px;
> 		cursor: pointer;
> 		
59c115
< 
---
> 	
66a123
> 			cursor:pointer;
68a126,127
> 	
> 	
124a184,185
> 		font-weight:bold;
> 		font-size:16px;
145c206,210
< 
---
> 		
> 		.active {
> 		background:transparent;
> 		color:#008dc9;
> 		}
152a218,219
> 				cursor: pointer;
> 				font-weight: bold;
197a265
> 		margin-top:50px;
224a293,295
> 		.avatar .active {
> 			border:  #008dc9!important;
> 	}
231c302,312
<     }
---
>     
> 	
> 	&:hover {
> 	border: solid 3px #2e94bf75!important;
> 	cursor:pointer;
> 	}
> 	
> 	&:active {
> 	border: solid 3px #008dc9!important;
> 	}
> 	
232a314,315
> 	
> 	}
247,248c330,335
<         max-height: 400px;
<         overflow-y: auto;
---
> 		max-height: 400px;
> 		overflow-y: auto;
> 		background-color: #008dc9;
> 		color: white!important;
> 		/* margin-bottom: 10px; */
> 		margin-top: 5px;
251,253c338,342
<         font-size: x-small;
<         margin-right: 1rem;
<         color: blue;
---
> 		font-size: x-small;
> 		margin-right: 1rem;
> 		color: white;
> 		font-weight: bold;
> 		font-size: 14px;
269a359,372
> 
> .chapter {
>     background-color: #008dc9;
>     color: white;
> }
> 
> .player-container .elements ul {
>     list-style-type: none;
>     margin: 0;
>     padding: 0;
>     overflow-y: auto;
>     cursor: pointer;
> }
> 
diff -r src/js/components/Faces.js ../../../tv4am_player/Merge_Hung/src/js/components/Faces.js
212c212
<                 { line(0, 30, VIEWBOX_WIDTH, 30, "white") }
---
>                 { line(0, 30, VIEWBOX_WIDTH, 30, "#008dc9") }
diff -r src/js/components/Transcript.js ../../../tv4am_player/Merge_Hung/src/js/components/Transcript.js
5a6,8
> import { AiFillFolderOpen } from "react-icons/Ai"
> import { AiFillFolder } from "react-icons/Ai"
> import { AiOutlineDownload } from "react-icons/Ai"
60c63
<             <h3>{ t("Captions") }</h3>
---
>             <h3>{ t("Transcript") }</h3>
128c131
<             <h2>{ t("Transcript") }</h2>
---
>             <h2>{ t("Metadata") }</h2>
131,143c134
<                     <li>
<                         <a href="transcript.txt" download="transcript.txt">
<                             <MdFileDownload />
<                             { t("Transcript") }
<                         </a>
<                     </li>
<                     <li>
<                         <a href="audio.wav" download="audio.wav">
<                             <MdFileDownload />
<                             { t("Audio") }
<                         </a>
<                     </li>
<                     {
---
> 				{
146c137,138
<                             <a onClick={() => setShowCaptions(false)}>{t("Hide captions")}</a>
---
>                             <a onClick={() => setShowCaptions(false)}>{t("Hide transcript")}</a>
> 							<AiFillFolderOpen />
152c144,145
<                             <a onClick={() => setShowCaptions(true)}>{t("Show captions")}</a>
---
>                             <a onClick={() => setShowCaptions(true)}>{t("Click to open transcript  ")}</a>
> 							<AiFillFolder />
158a152
> 							<AiFillFolderOpen />
164c158,159
<                             <a onClick={() => setShowChapters(true)}>{t("Show chapters")}</a>
---
>                             <a onClick={() => setShowChapters(true)}>{t("Click to Show chapters  ")}</a>
> 							<AiFillFolder />
166a162,173
>                     <li>
>                         <a href="transcript.txt" download="transcript.txt">
>                             <AiOutlineDownload />
>                             { t("Transcript") }
>                         </a>
>                     </li>
>                     <li>
>                         <a href="audio.wav" download="audio.wav">
>                             <AiOutlineDownload />
>                             { t("Audio") }
>                         </a>
>                     </li>
```

Dans /static

```
$ diff -r static/ ../../../tv4am_player/Merge_Hung/static/
diff -r static/intro_en.md ../../../tv4am_player/Merge_Hung/static/intro_en.md
1,4c1,2
< # Hello Intro!
< lorem ipsum dolores...
< 
< **Bold**
\ Pas de fin de ligne à la fin du fichier
---
> # Press conferences on COVID-19 and other global health issues
> Globally, as of 4:54pm CET, 20 December 2022, there have been 649753806 confirmed cases of COVID-19, including 6 648 457 deaths, reported to WHO. As of 13 December 2022, a total of 13008560983 vaccine doses have been administered.
\ Pas de fin de ligne à la fin du fichier
diff -r static/intro_es.md ../../../tv4am_player/Merge_Hung/static/intro_es.md
1,4c1,2
< # Bold Intro!
< lorem ipsum dolores...
< 
< **Gordo**
\ Pas de fin de ligne à la fin du fichier
---
> # Press conferences on COVID-19 and other global health issues
> Globally, as of 4:54pm CET, 20 December 2022, there have been 649753806 confirmed cases of COVID-19, including 6 648 457 deaths, reported to WHO. As of 13 December 2022, a total of 13008560983 vaccine doses have been administered.
\ Pas de fin de ligne à la fin du fichier
diff -r static/intro_fr.md ../../../tv4am_player/Merge_Hung/static/intro_fr.md
1,4c1,2
< # Bonjour l'Intro!
< lorem ipsum dolores...
< 
< **Gras**
\ Pas de fin de ligne à la fin du fichier
---
> # Press conferences on COVID-19 and other global health issues
> Globally, as of 4:54pm CET, 20 December 2022, there have been 649753806 confirmed cases of COVID-19, including 6 648 457 deaths, reported to WHO. As of 13 December 2022, a total of 13008560983 vaccine doses have been administered.
\ Pas de fin de ligne à la fin du fichier
```

## Markdown pour Synthes

Les Synthes ne sont pas des composants React, mais des fonctions permettent de modifier le DOM.

=> Ajouter marked, pour styliser du texte.

```
WEBVTT

00:00:01.000 --> 00:00:10.000 
*Dr Tedros Adhanom Gebreyesus*\
lorem ipsum

00:00:12.000 --> 00:01:00.000 
**Dr Meli7**\
dolores

00:01:12.000 --> 00:02:00.000 
# Dr Oui Oui\
ad caetera
```

On peut faire du multiline simple (terminer la ligne avec \ ajoute des <br/>)

On remplace la méthode d'affichage des synthes

```
// DOM helper to add synthe nodes
// const appendSynthe = text => {
//     let node = document.createElement("div")
//     node.classList.add("synthe")
//     node.appendChild(document.createTextNode(text))

//     return node
// }

// Request is to use inline markdown text from VTT file
const appendSynthe = (element, text) => {
    element.innerHTML = `<div class="synthe">${marked.parse(text)}</div>`
}


...
            // filteredSynthes.forEach(synthe => overlay.appendChild(appendSynthe(synthe.text)))
            filteredSynthes.forEach(synthe => appendSynthe(overlay, synthe.text))
```

A voir pour remplacer React Markdown

## Example of render without web components

```
        <!--
        <div class="tv4am-player" data-playlist="playlist.json" data-config="moduleVariable.json"></div>
        -->

        <!--
        <div class="tv4am-player" data-url="https://localhost:8443/events/MTY3Mzc4MDY2MjgzMQ/get_playlist" data-config="moduleVariable2.json"></div>
        -->

        <!--
        <div class="tv4am-player" data-url="http://localhost:4000/api/players/1" data-config="moduleVariable2.json"></div>
        -->
```

## Countries

### list of names and codes

https://www.iban.com/country-codes

=> countries.json

### list of flags

https://github.com/smucode/react-world-flags

Clone the repo, find svgs flags in the source directory

## Page de test

https://www.who.int/emergencies/diseases/novel-coronavirus-2019

## Countries

### Changes

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/css/styles.scss
	modifié :         src/index.html
	modifié :         src/js/components/Categories.js
	modifié :         src/js/components/Elements.js
	modifié :         src/js/components/ExtendedPlayer.js
	modifié :         src/js/hooks/useConfig.js
	modifié :         src/js/hooks/useExtendedPlayer.js
	modifié :         src/js/hooks/usePlaylist.js
	modifié :         src/js/services/i18n.js
	modifié :         static/moduleVariable.json
	modifié :         static/moduleVariable2.json
	modifié :         static/playlist.json

Fichiers non suivis:
  (utilisez "git add <fichier>..." pour inclure dans ce qui sera validé)
	player.html
	src/css/previous_styles.css
	src/js/components/Countries.js
	src/js/components/Timeline.js
	src/js/services/fetchUtf16Xml.js
	static/countries.json
	static/flags/
	static/index.xml
```


```
{"Chairperson":[{"title":"Chairperson","start_msec":12015,"end_msec":265839},{"title":"Chairperson","start_msec":265839,"end_msec":397078},{"title":"Chairperson","start_msec":591888,"end_msec":599685},{"title":"Chairperson","start_msec":678951,"end_msec":732452},{"title":"Chairperson","start_msec":846291,"end_msec":982901},{"title":"Chairperson","start_msec":1125451,"end_msec":1137892},{"title":"Chairperson","start_msec":1273762,"end_msec":1348136},{"title":"Chairperson","start_msec":1440287,"end_msec":1448115},{"title":"Chairperson","start_msec":1558002,"end_msec":1769322},{"title":"Chairperson","start_msec":1792321,"end_msec":1950399},{"title":"Chairperson","start_msec":2037665,"end_msec":2051864},{"title":"Chairperson","start_msec":2136371,"end_msec":2143632},{"title":"Chairperson","start_msec":2221346,"end_msec":2231713},{"title":"Chairperson","start_msec":2331974,"end_msec":2343910},{"title":"Chairperson","start_msec":2492853,"end_msec":2501180},{"title":"Chairperson","start_msec":2540674,"end_msec":2548282},{"title":"Chairperson","start_msec":2577198,"end_msec":2707388},{"title":"Chairperson","start_msec":2779876,"end_msec":2790115},{"title":"Chairperson","start_msec":2940936,"end_msec":2947678},{"title":"Chairperson","start_msec":3072369,"end_msec":3081164},{"title":"Chairperson","start_msec":3179727,"end_msec":3188324},{"title":"Chairperson","start_msec":3219585,"end_msec":3236174},{"title":"Chairperson","start_msec":3328513,"end_msec":3350648},{"title":"Chairperson","start_msec":3416417,"end_msec":3422747},{"title":"Chairperson","start_msec":3533529,"end_msec":3540827},{"title":"Chairperson","start_msec":3647356,"end_msec":3650214},{"title":"Chairperson","start_msec":3798952,"end_msec":3811607},{"title":"Chairperson","start_msec":3911319,"end_msec":3922687},{"title":"Chairperson","start_msec":3959919,"end_msec":3971142},{"title":"Chairperson","start_msec":3995974,"end_msec":4019872},{"title":"Chairperson","start_msec":4075394,"end_msec":4134143},{"title":"Chairperson","start_msec":4135971,"end_msec":4147855},{"title":"Chairperson","start_msec":4254397,"end_msec":4279775},{"title":"Chairperson","start_msec":4553797,"end_msec":4571574},{"title":"Chairperson","start_msec":4704904,"end_msec":4723359},{"title":"Chairperson","start_msec":4839188,"end_msec":4855270},{"title":"Chairperson","start_msec":4968897,"end_msec":5004785},{"title":"Chairperson","start_msec":5088624,"end_msec":5108433},{"title":"Chairperson","start_msec":5132931,"end_msec":5246454},{"title":"Chairperson","start_msec":5247889,"end_msec":5525702},{"title":"Chairperson","start_msec":5566590,"end_msec":5575019},{"title":"Chairperson","start_msec":5623577,"end_msec":5631675},{"title":"Chairperson","start_msec":5648613,"end_msec":5651674},{"title":"Chairperson","start_msec":5685607,"end_msec":5714411},{"title":"Chairperson","start_msec":5754760,"end_msec":5759805},{"title":"Chairperson","start_msec":5864949,"end_msec":5886929},{"title":"Chairperson","start_msec":6018957,"end_msec":6084251},{"title":"Chairperson","start_msec":6812866,"end_msec":6839712},{"title":"Chairperson","start_msec":6979815,"end_msec":6988575},{"title":"Chairperson","start_msec":7027178,"end_msec":7033646},{"title":"Chairperson","start_msec":7223328,"end_msec":7231173},{"title":"Chairperson","start_msec":7372774,"end_msec":7378763},{"title":"Chairperson","start_msec":7415411,"end_msec":7424027},{"title":"Chairperson","start_msec":7543079,"end_msec":7569156},{"title":"Chairperson","start_msec":7615822,"end_msec":7620198},{"title":"Chairperson","start_msec":7717158,"end_msec":7732873},{"title":"Chairperson","start_msec":7864554,"end_msec":7913943},{"title":"Chairperson","start_msec":7959160,"end_msec":8081383},{"title":"Chairperson","start_msec":8197473,"end_msec":8230333},{"title":"Chairperson","start_msec":8358109,"end_msec":8515854},{"title":"Chairperson","start_msec":8566865,"end_msec":8708252},{"title":"Chairperson","start_msec":8782881,"end_msec":8801957},{"title":"Chairperson","start_msec":8812923,"end_msec":8832434},{"title":"Chairperson","start_msec":8863405,"end_msec":8875932},{"title":"Chairperson","start_msec":8908691,"end_msec":8965949},{"title":"Chairperson","start_msec":9034638,"end_msec":9059739},{"title":"Chairperson","start_msec":9131449,"end_msec":9159370},{"title":"Chairperson","start_msec":9181281,"end_msec":9198645},{"title":"Chairperson","start_msec":9268148,"end_msec":9369903}],"Ghana":[{"title":"Ghana","start_msec":397078,"end_msec":591888},{"title":"Ghana","start_msec":2143632,"end_msec":2221346}],"France":[{"title":"France","start_msec":599685,"end_msec":678951},{"title":"France","start_msec":1367894,"end_msec":1440287},{"title":"France","start_msec":2501180,"end_msec":2540674},{"title":"France","start_msec":2790115,"end_msec":2940936},{"title":"France","start_msec":7378763,"end_msec":7415411}],"Director of Evaluation":[{"title":"Director of Evaluation","start_msec":732452,"end_msec":846291}],"Guinea":[{"title":"Guinea","start_msec":982901,"end_msec":1125451}],"Brazil":[{"title":"Brazil","start_msec":1137892,"end_msec":1273762},{"title":"Brazil","start_msec":3540827,"end_msec":3647356},{"title":"Brazil","start_msec":8081383,"end_msec":8196615}],"Madagascar":[{"title":"Madagascar","start_msec":1448115,"end_msec":1558002}],"United States of America":[{"title":"United States of America","start_msec":1769322,"end_msec":1792321},{"title":"United States of America","start_msec":2343910,"end_msec":2492853},{"title":"United States of America","start_msec":2707388,"end_msec":2778560},{"title":"United States of America","start_msec":9059739,"end_msec":9131449}],"Ethiopia":[{"title":"Ethiopia","start_msec":1950399,"end_msec":2037665}],"Canada":[{"title":"Canada","start_msec":2051864,"end_msec":2136371},{"title":"Canada","start_msec":3811607,"end_msec":3911319}],"Denmark":[{"title":"Denmark","start_msec":2231713,"end_msec":2331974},{"title":"Denmark","start_msec":2947678,"end_msec":3072369}],"Peru":[{"title":"Peru","start_msec":2548282,"end_msec":2577198},{"title":"Peru","start_msec":3971142,"end_msec":3995974}],"Slovakia":[{"title":"Slovakia","start_msec":3081164,"end_msec":3179727},{"title":"Slovakia","start_msec":6988575,"end_msec":7027178}],"China":[{"title":"China","start_msec":3188324,"end_msec":3219585},{"title":"China","start_msec":3236174,"end_msec":3328513},{"title":"China","start_msec":5527289,"end_msec":5566590},{"title":"China","start_msec":7915695,"end_msec":7953879},{"title":"China","start_msec":8801957,"end_msec":8812923}],"Colombia":[{"title":"Colombia","start_msec":3350648,"end_msec":3416417}],"Russian Federation":[{"title":"Russian Federation","start_msec":3422747,"end_msec":3530068},{"title":"Russian Federation","start_msec":8965949,"end_msec":9034638},{"title":"Russian Federation","start_msec":9159370,"end_msec":9181281}],"Japan":[{"title":"Japan","start_msec":3650214,"end_msec":3798952},{"title":"Japan","start_msec":5631675,"end_msec":5648613}],"Syrian Arab Republic":[{"title":"Syrian Arab Republic","start_msec":3923429,"end_msec":3959919}],"Sudan":[{"title":"Sudan","start_msec":4019872,"end_msec":4075394}],"Chair of consultations":[{"title":"Chair of consultations","start_msec":4279775,"end_msec":4553797}],"Secretariat":[{"title":"Secretariat","start_msec":4571574,"end_msec":4704904},{"title":"Secretariat","start_msec":8230333,"end_msec":8358109},{"title":"Secretariat","start_msec":8515854,"end_msec":8566865},{"title":"Secretariat","start_msec":8711908,"end_msec":8781823},{"title":"Secretariat","start_msec":8832434,"end_msec":8846269},{"title":"Secretariat","start_msec":8846269,"end_msec":8863405},{"title":"Secretariat","start_msec":8879172,"end_msec":8897438}],"Australia":[{"title":"Australia","start_msec":4723359,"end_msec":4839188},{"title":"Australia","start_msec":7569156,"end_msec":7615822}],"Namibia":[{"title":"Namibia","start_msec":4856217,"end_msec":4968897}],"Legal":[{"title":"Legal","start_msec":5004785,"end_msec":5088624},{"title":"Legal","start_msec":5575019,"end_msec":5622394},{"title":"Legal","start_msec":5655794,"end_msec":5685607},{"title":"Legal","start_msec":5806122,"end_msec":5864031}],"Austria":[{"title":"Austria","start_msec":5108433,"end_msec":5132931}],"Senegal":[{"title":"Senegal","start_msec":5724195,"end_msec":5749687},{"title":"Senegal","start_msec":6839712,"end_msec":6978998}],"Director General":[{"title":"Director General","start_msec":5886929,"end_msec":5929746},{"title":"Director General","start_msec":5975705,"end_msec":6017931},{"title":"Director General","start_msec":7732873,"end_msec":7864554}],"President of Staff Association":[{"title":"President of Staff Association","start_msec":6084251,"end_msec":6812866}],"USA":[{"title":"USA","start_msec":7033646,"end_msec":7223328}],"Afghanistan":[{"title":"Afghanistan","start_msec":7231173,"end_msec":7371972}],"UK":[{"title":"UK","start_msec":7424027,"end_msec":7543079}],"Germany":[{"title":"Germany","start_msec":7620198,"end_msec":7717158}],"Director":[{"title":"Director","start_msec":9198645,"end_msec":9268148},{"title":"Director","start_msec":9370626,"end_msec":9402599}]}
```

https://www.swisstransfer.com/d/4ab618d1-de0b-4e42-b102-342b07172f7c


on transforme " en \", puis on ajoute " autour = str

json = Jason.decode! str 
list = Enum.reduce(json, [], fn {k, v}, acc -> [%{name: k, periods: v, type: ""} | acc] end)
json_str = Jason.encode! list, pretty: true
IO.puts json_str

## Modification de style

```
    .elements {
        overflow-y: auto;
        max-height: 600px;
```

Nouveau style synthe
```
    .synthe {
        color: black;
        background-color: #008dc9;
        opacity: 70%;
        padding: var(--padding);
        font-size: large;
		width:80%;
        margin-top: 60px;
        border-radius: 8px;
		font-family: Arial, Helvetica, sans-serif;
		border-top-right-radius: 15px 15px;
		border-top-left-radius: 0px 0px;
		border-bottom-left-radius: 0px 0px;
		background: linear-gradient(white, #008dc9);
		font-weight:bold;
		position: absolute;
		margin-bottom: 70px;
        //
        // animation-name: slidein;
	    left: -100%;
        -webkit-animation: slide 0.5s forwards;
        animation: slide 0.5s forwards;
    }

    @-webkit-keyframes slide { 100% { left: 0; }}
    @keyframes slide { 100% { left: 0; }}
```

### Changes

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/css/styles.scss
	modifié :         src/js/components/Elements.js
	modifié :         src/js/components/ExtendedPlayer.js
	modifié :         src/js/components/Overlay.js
	modifié :         src/js/components/Transcript.js
	modifié :         src/js/hooks/usePlayer.js
	modifié :         src/js/hooks/usePlaylist.js
	modifié :         static/playlist.json

Fichiers non suivis:
  (utilisez "git add <fichier>..." pour inclure dans ce qui sera validé)
	src/js/services/getPatternKeys.js
```

```
        .element {
            margin-bottom: .5rem;
            display: flex;
            justify-content: start;
            align-items: center;
            gap: .5rem;
            cursor: pointer;
            background-color: #e7e7e7;

            &.active {
                background-color: #008dc9;
            }

            .element-image {
                height: 80px;

                img {
                    max-height: 100%;
                }
            }

            .element-detail {
                display: flex;
                flex-direction: column;

                .element-title {
                    font-weight: bold;
                }

                .element-description {
                    font-size: x-small;
                }

                .element-date {
                    font-size: x-small;
                }
            }

            .status-live,
            .status-waiting {
                color: white;
                display: flex;
                justify-content: center;
                align-items: center;
                width: 80px;
                padding: .1rem;
                align-self: flex-start;
                margin-left: auto;
            }

            .status-live {
                background-color: red !important;
            }

            .status-waiting {
                background-color: blue !important;
            }

            &:hover {
                background-color: #ddd;
                color: black;
            }
```

## OLD RESPONSIVE.CSS

```
div.playerFULLiframe {
	min-width: 100%;
    *width: 100%;
	width: 100%;
	padding-bottom: 56.25%; /* 16/9 - 2/3 */
	position: relative;
	height: 600px;
	box-sizing: content-box;
}
/* WHO specific rules */
@media only screen and (max-width: 1559px) {
	.col-md-8 div.playerFULLiframe {
		padding-bottom: 56.25%;
		height: 320px;
	}
}
/* WHO specific rules */
@media only screen and (max-width: 1127px) {
	.col-md-9 div.playerFULLiframe,
	.col-md-8 div.playerFULLiframe {
		padding-bottom: 56.25%;
		height: 320px;
	}
	
	
}
/* WHO specific rules */
@media only screen and (max-width: 1049px) {
	.col-md-6 div.playerFULLiframe {
		padding-bottom: 56.25%;
		height: 320px;
	}
	
}

/* WHO specific rules */
@media only screen and (max-width: 1019px) {
	.col-md-9 div.playerFULLiframe,
	.col-md-8 div.playerFULLiframe,
	.col-md-6 div.playerFULLiframe {
		padding-bottom: 36.5%;
		height: 60px;
	}
	
	
}

/* Rules 1/2 - 1/2 display */
/*@media only screen and (max-width: 797px) {
	div.playerFULLiframe {
		padding-bottom: 28.125%; /* 16/9 - 1/2 *//*
		height: 1200px;
	}
}*/


/* Mobile display */
/*@media only screen and (max-width: 797px) {
	div.playerFULLiframe {
		padding-bottom: 56.25%; /* 16/9 *//*
		height: 1200px;
	}
}*/


div.iframediv {
	position: absolute;
	top: 0; bottom: 0; left: 0; right: 0;
}

.template_sidebar-marginal #content #primary {
	width: 96% !important;
}


#PageContent_C014_Col01 {
	width: 100%;
}
```

## Clientcss pipeline

On ajoute une feuille de style, et une entrée dans webpack

```
        entry: {
            tv4am_player: "./src/index.js",
            Clientcss: "./src/css/Clientcss.scss"
        },
```

Ceci crée la feuille de styles css/Clientcss.css

Ensuite on ajoute cela...

```
<link href="css/Clientcss.css" rel="stylesheet">
```
## Split chunks

Une option est de splitter les bundles en sortie. Par exemple... le code et les librairies.

Dans le cas d'un split chunk, on ajoute cela à webpack.config.js

```
            splitChunks: {
                cacheGroups: {
                    vendor: {
                        test: /react|react-dom|marked|jwplayer/,
                        chunks: "initial",
                        name: "vendor",
                        enforce: true
                    }
                }
            },
```

et cela à index.html

```
<script defer="defer" src="js/vendor.js">
```

## Externals

ASK CHAT GPT!

Q: how to access external js from webpack bundle?
A: module.exports = {
  externals: {
    './external.js': 'commonjs ./external.js'
  }
};

La requête est d'extraire jwplayer du bundle et d'utiliser les versions de l'environnement.

=> Définir jwplayer comme external.

https://webpack.js.org/configuration/externals/

The externals configuration option provides a way of excluding dependencies from the output bundles. Instead, the created bundle relies on that dependency to be present in the consumer's (any end-user application) environment. This feature is typically most useful to library developers, however there are a variety of applications for it.

```
        externals: {
            jwplayer: "jwplayer"
        },
```

Ensuite, on ajoute cela au template index.html

```
        <script type="text/javascript" src="https://player.4am.ch/player/jwplayer-8.last/jwplayer.js"></script>
        <script type="text/javascript" src="https://player.4am.ch/player/jwplayer-8.last/jwplayer.core.controls.js"></script>
        <script type="text/javascript" src="https://player.4am.ch/player/jwplayer-8.last/provider.hlsjs.js"></script>
        <script type="text/javascript" src="https://player.4am.ch/player/jwplayer-8.last/gapro.js"></script>
        <script type="text/javascript" src="https://player.4am.ch/player/jwplayer-8.last/jwpsrv.js"></script>
```

### Changes

Il y a aussi changement des assets de tests

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add/rm <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/css/responsive.css
	modifié :         src/css/styles.scss
	modifié :         src/index.html
	modifié :         src/js/components/Overlay.js
	modifié :         src/js/components/Transcript.js
	modifié :         static/faces_pressconf.json
	modifié :         static/intro_en.md
	modifié :         static/intro_es.md
	modifié :         static/intro_fr.md
	modifié :         static/moduleVariable.json
	modifié :         static/playlist.json
	supprimé :        static/speaker 1.jpg
	supprimé :        static/speaker 10.jpg
	supprimé :        static/speaker 11.jpg
	supprimé :        static/speaker 12.jpg
	supprimé :        static/speaker 13.jpg
	supprimé :        static/speaker 14.jpg
	supprimé :        static/speaker 15.jpg
	supprimé :        static/speaker 16.jpg
	supprimé :        static/speaker 17.jpg
	supprimé :        static/speaker 18.jpg
	supprimé :        static/speaker 19.jpg
	supprimé :        static/speaker 2.jpg
	supprimé :        static/speaker 20.jpg
	supprimé :        static/speaker 21.jpg
	supprimé :        static/speaker 22.jpg
	supprimé :        static/speaker 23.jpg
	supprimé :        static/speaker 24.jpg
	supprimé :        static/speaker 25.jpg
	supprimé :        static/speaker 26.jpg
	supprimé :        static/speaker 27.jpg
	supprimé :        static/speaker 28.jpg
	supprimé :        static/speaker 29.jpg
	supprimé :        static/speaker 3.jpg
	supprimé :        static/speaker 30.jpg
	supprimé :        static/speaker 31.jpg
	supprimé :        static/speaker 33.jpg
	supprimé :        static/speaker 34.jpg
	supprimé :        static/speaker 35.jpg
	supprimé :        static/speaker 4.jpg
	supprimé :        static/speaker 5.jpg
	supprimé :        static/speaker 6.jpg
	supprimé :        static/speaker 7.jpg
	supprimé :        static/speaker 8.jpg
	supprimé :        static/speaker 9.jpg
	modifié :         webpack.config.js

Fichiers non suivis:
  (utilisez "git add <fichier>..." pour inclure dans ce qui sera validé)
	src/css/Clientcss.scss
	static/1314.jpg
	static/1320.jpg
	static/1321.jpg
	static/1330.jpg
	static/164.jpg
	static/170.jpg
	static/176.jpg
	static/captions_pressconf.vtt
	static/chapters_20220530_001.vtt
	static/chapters_20220530_101.vtt
	static/chapters_pressconf.vtt
	static/countries_20220530_001.json
	static/countries_20220530_101.json
	static/intro_ar.md
	static/intro_ru.md
	static/intro_zh.md
	static/player_iframe_test.html
	static/playlist_fih.json
	static/pressconf.mp3
	static/pressconf.mp4
	static/responsive.css
	static/synthe.vtt
	static/synthes_pressconf.vtt
	static/transcript_20230119.txt
	static/transcript_pressconf.txt
	static/transcript_pressconf.vtt
```

## Port modifications Julien

* src/css/styles.scss

* src/js/components/ExtendedPlayer.js

enlever les logs

* src/js/components/Faces.js

enlever le label de la timeline

changer la couleur du cercle

Attention! Utilisation du dièse en préfixe du code couleur!

```
circle(cx, 30, RAYON, "#d8a55a")
```

* src/js/components/Languages.js

Attention! Mon code source est plus récent...

* src/js/components/Toolbar.js

ok

* src/js/components/Transcript.js

* useConfig

ma version est plus récente

* useExtendedPlayer

ma version est plus récente

* i18n.js

Importation des traductions.

### Changes

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/css/styles.scss
	modifié :         src/js/components/Faces.js
	modifié :         src/js/hooks/useExtendedPlayer.js
	modifié :         src/js/services/i18n.js
```

## Modifications

styles.scss, vers la ligne 573

```
    // SVG!
    svg {
        .period {
            cursor: pointer;
        }
    }
```

usePlayer, vers la ligne 74

```
    const seek = args => jwplayer(ref.current).seek(args)
```

## Support multiple catégorie

=> Check if array
Array.isArray()

=> if string
typeof myVar === 'string'

stringVar.split(";").map(s => s.trim())

=> Utiliser un set pour stocker les catégories

Ajout du service valueToArray
src/js/services/valueToArray.js

Il accepte un array ou une string et retourne un array

```
const valueToArray = value => {
    if (value && typeof value === "string") {
        return value.split(";").map(s => s.trim())
    } else if (value && Array.isArray(value)) {
        return value
    } else {
        return []
    }
}

export default valueToArray
```

src/js/hooks/usePlaylist.js

On importe le service, vers la ligne 7

```
import valueToArray from "../services/valueToArray"
```

On change la méthode d'import des catégories, vers la ligne 163

```
                // Set categories, keep only unique from displayable elements
                // const categories = elements
                //     .map(element => element.categorie)
                //     .filter((v, i, a) => a.indexOf(v) === i)

                const categories = elements
                    .map(element => valueToArray(element.categorie))
                    .flat()
                    .filter((v, i, a) => a.indexOf(v) === i)
```

On change le filtre, vers la ligne 356

```
    useEffect(() => {
        let filteredElements
        if (currentCategory) {
            filteredElements = elements
                // .filter(element => element.categorie === currentCategory)
                // REQUEST IS TO SUPPORT MULTIPLE CATEGORIES
                .filter(element => valueToArray(element.categorie).includes(currentCategory))
        } else {
            filteredElements = elements
        }
        actions.setFilteredElements(filteredElements)

        return () => {
            console.log("Cleanup")
        }
    }, [elements, currentCategory])
```

### Changes

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/css/styles.scss
	modifié :         src/js/components/Countries.js
	modifié :         src/js/hooks/useExtendedPlayer.js
	modifié :         src/js/hooks/usePlayer.js
	modifié :         src/js/hooks/usePlaylist.js

Fichiers non suivis:
  (utilisez "git add <fichier>..." pour inclure dans ce qui sera validé)
	src/js/services/valueToArray.js
```

## Start experimental 

## clientStyles.css

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add/rm <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         src/css/clientStyles.scss
	modifié :         src/css/styles.scss
	modifié :         src/index.html
	supprimé :        static/.gitkeep
	modifié :         static/css/clientStyles.css
	modifié :         webpack.config.js

Fichiers non suivis:
  (utilisez "git add <fichier>..." pour inclure dans ce qui sera validé)
	static/sprite/
```

## Requête, ajouter un système d'onglet

Ajouter un composant tabs

## Multiple timelines, avec d3

Ajouter le composant Timelines

## Supprimer les titres des panels de nav-tabs

dans Chapters et Documents

### Changes

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/css/styles.scss
	modifié :         src/js/components/Chapters.js
	modifié :         src/js/components/Documents.js
	modifié :         src/js/components/Tabs.js
	modifié :         src/js/components/Timelines.js
	modifié :         src/js/components/Transcript.js
```

## Fix next button in categories component

Le bouton showNext n'apparait pas au premier rendu, car crollWidth et clientWidth sont à 0.

=> Wrap dans requestAnimationFrame.

Premier test, qui ne marche pas...

```
    // // Try to fix scrollWidth when scroll value is not available!
    // useEffect(() => {
    //     const handleLoad = () => {
    //         console.log("DOM LOADED!")
    //         console.log("===================")
    //         console.log(maxScrollLeft, currentScrollLeft)
    //     }
    //     console.log(categories)
    //     if(current) {
    //         window.addEventListener("load", handleLoad)
    //     }
    //     return () => {
    //         window.removeEventListener("load", handleLoad)
    //     }
    // }, [categories, current, maxScrollLeft, currentScrollLeft])
```

2ème test, qui ne marche pas non plus...

```
    // Buttons state
    useEffect(() => {
        if(current) {
            // setShowPrevious(currentScrollLeft > 0)
            // // On first render, scrollWidth inside flex might return wrong value!
            // // So, the right arrow might not appear before a resize, or a wheel
            // setShowNext(maxScrollLeft > currentScrollLeft)

            requestAnimationFrame(() => {
                setShowPrevious(currentScrollLeft > 0)
                // On first render, scrollWidth inside flex might return wrong value!
                // So, the right arrow might not appear before a resize, or a wheel
                setShowNext(maxScrollLeft > currentScrollLeft)
                console.log("=================== IN LOOP")
                console.log(maxScrollLeft, currentScrollLeft)
            })

            console.log("===================")
            console.log(maxScrollLeft, currentScrollLeft) 
        }

        // return () => console.log("Cleanup")
    }, [current, currentScrollLeft, maxScrollLeft])
```


Voir: https://stackoverflow.com/questions/68250396/why-is-my-scrollwidth-showing-wrong-number-react-js

Pour le correctif, on supprime maxScrollLeft, car on calcul showNext différemment.

On wrap le calcul dans requestAnimationFrame, depuis current

```
            // setTimeout(() => {
            //     setShowNext((current.scrollWidth - current.clientWidth) > current.scrollLeft)
            // }, 100)

            requestAnimationFrame(() => {
                setShowNext((current.scrollWidth - current.clientWidth) > current.scrollLeft)
            })
```

Voici la modification complète.

```
    // CALCULATE FROM current INSTEAD
    // const [maxScrollLeft, setMaxScrollLeft] = useState(0)

    ...

        const applyChange = () => {
            // setMaxScrollLeft(current.scrollWidth - current.clientWidth)
            setCurrentScrollLeft(current.scrollLeft)
        }
    
    ...

    // // Buttons state
    // useEffect(() => {
    //     if(current) {
    //         setShowPrevious(currentScrollLeft > 0)
    //         // On first render, scrollWidth inside flex might return wrong value!
    //         // So, the right arrow might not appear before a resize, or a wheel
    //         setShowNext(maxScrollLeft > currentScrollLeft)
    //     }

    //     // return () => console.log("Cleanup")
    // }, [current, currentScrollLeft, maxScrollLeft])


    useEffect(() => {
        if(current) {
            setShowPrevious(currentScrollLeft > 0)

            // On first render, scrollWidth inside flex might return wrong value!
            // So, the right arrow might not appear before a resize, or a wheel
            // => Add a small timeout, or use requestAnimationFrame
            // https://stackoverflow.com/questions/68250396/why-is-my-scrollwidth-showing-wrong-number-react-js

            // setTimeout(() => {
            //     setShowNext((current.scrollWidth - current.clientWidth) > current.scrollLeft)
            // }, 100)

            requestAnimationFrame(() => {
                setShowNext((current.scrollWidth - current.clientWidth) > current.scrollLeft)
            })
        }

        return () => console.log("Cleanup")
    }, [current, currentScrollLeft])
```

## Utilisation dans dictionnaire pour les labels des catégories

La demande est de traduire le label des catégories quand la langue change.

1. Définir un nouvel attribut
2. Charger les labels avec la playlist
3. Maybe utiliser les tradutions

Anciennement...

```
"tabNames_LIVE": "LIVE;Plenary;Committee_A;Committee_B;TB",
"tabNames_LIVE_en": "LIVE;Plenary;Committee_A;Committee_B;TB",
"tabNames_LIVE_fr": "LIVE;Plénière;Comité A;Comité B;TB",
"tabNames_LIVE_zh": "直播;全体会议;甲委员会;乙委员会;癆病",
"tabNames_LIVE_ar": "مباشر;الجلسات العامة;اللجنة أ;اللجنة ب;لسات",
"tabNames_LIVE_ru": "Трансляция;пленарное;Комитета_A;Комитета_B;ТБ",
"tabNames_LIVE_es": "En directo;Plenaria;Comisión_A;Comisión_B;TB",
```

Il n'est pas recommandé de garder l'ancienne structure, pour faire le break avec l'ancien système.

Voici la nouvelle mouture

```
"categoryNames": {
    "All": {
        "en": "All",
        "fr": "Toutes"
    },
    "LIVE": {
        "en": "LIVE",
        "fr": "LIVE",
        "zh": "直播",
        "ar": "لسات",
        "ru": "Трансляция",
        "es": "En directo"
    },
    "Plenary": {
        "en": "Plenary",
        "fr": "Plénières",
        "zh": "全体会议",
        "ar": "اللجنة ب",
        "ru": "пленарное",
        "es": "Plenaria"
    },
    "Committee A": {
        "en": "Committee A",
        "fr": "Comité A",
        "zh": "甲委员会",
        "ar": "اللجنة أ",
        "ru": "Комитета A",
        "es": "Comisión A"
    },
    "Committee B": {
        "en": "Committee B",
        "fr": "Comité B",
        "zh": "乙委员会",
        "ar": "الجلسات العامة",
        "ru": "Комитета B",
        "es": "Comisión B"
    },
    "TB": {
        "en": "TB",
        "fr": "TB",
        "zh": "癆病",
        "ar": "مباشر",
        "ru": "ТБ",
        "es": "TB"
    }
}
```

Modification du hook usePlaylist.js

Ajout du chargement des category names. Il faut charger la langue courante, ou par défaut


```
    // Helper to translate category name
    const categoryName = category => {
        const lang = currentLanguage || config.defaultLang
        if(lang && categoryNames[category] && categoryNames[category][lang]) {
            return categoryNames[category][lang]
        } else {
            return category
        }
    }
```

### Changes

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/js/components/Categories.js
	modifié :         src/js/components/ExtendedPlayer.js
	modifié :         src/js/components/Tabs.js
	modifié :         src/js/hooks/usePlaylist.js
	modifié :         static/playlist.json
```

## Importation des modifications barre des catégories

Modifications des fichiers suivants...

src/js/components/Categories.js
src/css/styles.scss
static/playlist.json

La modification principale dans Categories est l'effet qui calcule la visibilité des boutons Previous et Next.

```
    useEffect(() => {
        if(current) {
            setShowPrevious(currentScrollLeft > 0)

            // On first render, scrollWidth inside flex might return wrong value!
            // So, the right arrow might not appear before a resize, or a wheel
            // => Add a small timeout, or use requestAnimationFrame. Both methods are working.
            // https://stackoverflow.com/questions/68250396/why-is-my-scrollwidth-showing-wrong-number-react-js

            if (!initCategories) {
                setTimeout(() => {
                    // console.log("SET SHOW NEXT", current.scrollWidth, current.clientWidth, current.scrollLeft)
                    setShowNext((current.scrollWidth - current.clientWidth) > current.scrollLeft)
                }, 100)
                setInitCategories(true)
            } else {
                requestAnimationFrame(() => {
                    // console.log("SET SHOW NEXT", current.scrollWidth, current.clientWidth, current.scrollLeft)
                    setShowNext((current.scrollWidth - current.clientWidth) > current.scrollLeft)
                })
            }
        }

        // return () => console.log("Clean up")
    }, [current, currentScrollLeft, currentLanguage, maxScrollLeft, categories])
```


## Slide on mobile

Il n'y a pas d'event wheel sur mobile...

=> Utiliser touchstart, touchmove, touchend

dans src/js/components/Categories.js

```
// Setup this variable outside the component.
// Because it is used in a callback of an event listener.
let lastX

...

    // Scroll events
    useEffect(() => {
        const applyChange = () => {
            setMaxScrollLeft(current.scrollWidth - current.clientWidth)
            setCurrentScrollLeft(current.scrollLeft)
        }
        const handleResize = () => applyChange()

        const handleWheel = event => {
            // Prevent wheel to scroll main window!!!
            event.preventDefault()
            current.scrollBy({left: event.deltaY < 0 ? -scrollAmount : scrollAmount})
            applyChange()
        }

        const handleTouchStart = () => {
            current.addEventListener("touchend", handleTouchEnd)
            current.addEventListener("touchmove", handleTouchMove)
        }

        const handleTouchEnd = () => {
            current.removeEventListener("touchend", handleTouchEnd)
            current.removeEventListener("touchmove", handleTouchMove)
        }

        const handleTouchMove = event => {
            const currentX = event.touches[0].clientX

            if(currentX > lastX) {
                current.scrollBy({left: scrollAmount})
            } else if(currentX < lastX) {
                current.scrollBy({left: -scrollAmount})
            }

            lastX = currentX
            applyChange()
        }

        if (current) {
            window.addEventListener("resize", handleResize)
            current.addEventListener("wheel", handleWheel)
            current.addEventListener("touchstart", handleTouchStart)
            applyChange()
        }
        return () => {
            window.removeEventListener("resize", handleResize)
            current && current.removeEventListener("wheel", handleWheel)
            current && current.removeEventListener("touchstart", handleTouchStart)
        }
    }, [current])
```

### Changes

Suite à la modification de certains logs, il y a beaucoup de fichiers, mais seulement 3 contiennent importants.

(Categories.js, playlist.json, styles.scss)

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/css/styles.scss
	modifié :         src/js/components/Categories.js
	modifié :         src/js/components/Elements.js
	modifié :         src/js/components/ExtendedPlayer.js
	modifié :         src/js/components/Intro.js
	modifié :         src/js/components/Overlay.js
	modifié :         src/js/hooks/useConfig.js
	modifié :         src/js/hooks/useExtendedPlayer.js
	modifié :         src/js/hooks/usePlaylist.js
	modifié :         src/js/hooks/useUrlSearchParams.js
	modifié :         static/playlist.json
```

## Ajout du support StreamText
12/05/2023

La requête est de pouvoir afficher un iframe si l'élément contient l'attribut iframe_src.
L'attribut dépend de la langue courante.

Exemple dans static/playlist.json

```
	"Element" : [{

        ...

		"iframe_src_en": "https://www.streamtext.net/text.aspx?event=NetcaptionDemonstration&chat=false&header=false&footer=false&fs=18&ff=verdana&bgc=000000&fgc=ffffff&indicator=false&language=en",
		"iframe_src_fr": "https://www.streamtext.net/text.aspx?event=NetcaptionDemonstration&chat=false&header=false&footer=false&fs=18&ff=verdana&bgc=000000&fgc=ffffff&indicator=false&language=fr"
	}]
```

* Ajouter le composant Iframe

dans src/js/components/Iframe.js

```
import React from "react"
import { useConfig } from "../hooks/useConfig";
import { usePlaylist } from "../hooks/usePlaylist"
import getPatternKeys from "../services/getPatternKeys"

const IFrame = () => {
    const { state: config } = useConfig()
    const { state: playlistState } = usePlaylist()
    const { currentElement, currentLanguage } = playlistState
    const srcs = getPatternKeys("iframe_src", currentElement)
    const src = srcs[currentLanguage] || srcs[config.defaultLang] || srcs["en"]

    if (!src) { return null}
    return (
        <iframe class="iframe-text" src={src}></iframe>
    )
}

export default IFrame
```

* Modifier src/css/styles.scss

Ajouter la classe suivante.

```
.iframe-text {
    overflow: 0;
    height: 150px;
    width: 100%;
}
```

* Modifier src/js/components/ExtendedPlayer.js

Importer Iframe et l'tiliser en dessous de la Toolbar

```
import IFrame from "./IFrame"

...

                    <div className="player">
                        <div id={playerId} ref={playerRef}></div>
                        <Overlay id={playerId} />
                        <Toolbar />
                        <IFrame />
                    </div>
```

* Modifier le README.md

### Changes

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/css/styles.scss
	modifié :         src/js/components/ExtendedPlayer.js
	modifié :         static/playlist.json

Fichiers non suivis:
  (utilisez "git add <fichier>..." pour inclure dans ce qui sera validé)
	src/js/components/IFrame.js
```

## Fix helper function

src/js/services/msecToHhMmSs.js

=> replace deprecated substr with substring

## Fix typos

Cleanup some comments...

### Changes
```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/index.html
	modifié :         src/js/components/Timelines.js
```

## Fix IFrame component

Une erreur de classe... il faut remplacer class par className.

```
const IFrame = () => {
    const { state: config } = useConfig()
    const { state: playlistState } = usePlaylist()
    const { currentElement, currentLanguage } = playlistState
    const srcs = getPatternKeys("iframe_src", currentElement)
    const src = srcs[currentLanguage] || srcs[config.defaultLang] || srcs["en"]

    if (!src) {return null}
    return (
        <iframe className="iframe-text" src={src}></iframe>
    )
}
```

## Add custom layer

Voici un exemple pour l'option 

Plus de videos 

```
<div id="73683423-171c-4225-b8b6-584181cf1b14_related" class="jw-plugin jw-reset jw-plugin-related jw-plugin-related-open"><div class="jw-reset jw-related jw-overlay"><div class="jw-reset jw-icon jw-icon-inline jw-related-close jw-button-color" role="button" tabindex="0" aria-label="Fermer"><svg xmlns="http://www.w3.org/2000/svg" class="jw-svg-icon jw-svg-icon-close" viewBox="0 0 240 240" focusable="false"><path d="M134.8,120l48.6-48.6c2-1.9,2.1-5.2,0.2-7.2c0,0-0.1-0.1-0.2-0.2l-7.4-7.4c-1.9-2-5.2-2.1-7.2-0.2c0,0-0.1,0.1-0.2,0.2L120,105.2L71.4,56.6c-1.9-2-5.2-2.1-7.2-0.2c0,0-0.1,0.1-0.2,0.2L56.6,64c-2,1.9-2.1,5.2-0.2,7.2c0,0,0.1,0.1,0.2,0.2l48.6,48.7l-48.6,48.6c-2,1.9-2.1,5.2-0.2,7.2c0,0,0.1,0.1,0.2,0.2l7.4,7.4c1.9,2,5.2,2.1,7.2,0.2c0,0,0.1-0.1,0.2-0.2l48.7-48.6l48.6,48.6c1.9,2,5.2,2.1,7.2,0.2c0,0,0.1-0.1,0.2-0.2l7.4-7.4c2-1.9,2.1-5.2,0.2-7.2c0,0-0.1-0.1-0.2-0.2L134.8,120z"></path></svg></div><div class="jw-reset jw-icon jw-icon-inline jw-related-page jw-related-page-left jw-button-color" role="button" tabindex="0" aria-label="Précédent"><svg xmlns="http://www.w3.org/2000/svg" class="jw-svg-icon jw-svg-icon-arrow-left" viewBox="0 0 240 240" focusable="false"><path d="M55.4,104.4c-1.1,1.1-2.2,2.3-3.1,3.6c-6.9,9.9-4.4,23.5,5.5,30.4L159.7,240l33.9-33.9l-84.9-84.9l84.9-84.9L157.3,0L55.4,104.4L55.4,104.4z"></path></svg></div><div class="jw-related-title jw-reset-text" aria-label="Plus de Vidéos" dir="auto">Plus de Vidéos</div><div class="jw-reset jw-related-container"><div class="jw-related-item jw-related-item-next-up jw-reset" aria-label="Next-up: Video - Acraze" role="button" aria-describedby="nextup-description" tabindex="0"><div class="jw-related-item-container jw-reset"><div class="jw-related-item-content jw-color-active-hover jw-reset"><div class="jw-related-item-content-container jw-color-inactive jw-color-active-hover jw-reset"><div class="jw-related-item-poster jw-reset" style="background-image: url(&quot;assets/acraze.jpg&quot;);"><div class="jw-related-item-poster-content jw-reset"><div class="jw-related-item-duration jw-reset"></div><div class="jw-related-item-play jw-icon jw-icon-inline jw-reset"><svg xmlns="http://www.w3.org/2000/svg" class="jw-svg-icon jw-svg-icon-play" viewBox="0 0 240 240" focusable="false"><path d="M62.8,199.5c-1,0.8-2.4,0.6-3.3-0.4c-0.4-0.5-0.6-1.1-0.5-1.8V42.6c-0.2-1.3,0.7-2.4,1.9-2.6c0.7-0.1,1.3,0.1,1.9,0.4l154.7,77.7c2.1,1.1,2.1,2.8,0,3.8L62.8,199.5z"></path></svg></div></div></div><div class="jw-related-item-title jw-reset"><div class="jw-related-item-title-content jw-reset"><strong class="jw-related-next-up-text jw-reset-text" dir="auto">Prochaine Vidéo</strong><span class="jw-item-index-text jw-related-item-title-text jw-reset-text" dir="auto">Acraze</span></div></div><div class="jw-related-item-description jw-reset"><div class="jw-related-item-description-content jw-reset-text" id="nextup-description" dir="auto">MC Acraze</div></div></div><div class="jw-related-item-countdown jw-reset" id="countdown"></div></div></div></div><div class="jw-reset jw-related-item-group"><div class="jw-reset jw-related-item" aria-label="Video - 3.  Chandelier" role="button" tabindex="0"><div class="jw-reset jw-related-item-container"><div class="jw-reset jw-related-item-content jw-color-active-hover"><div class="jw-reset jw-related-item-content-container jw-color-inactive jw-color-active-hover"><div class="jw-reset jw-related-item-poster" style="background-image: url(&quot;assets/chandelier.jpg&quot;);"><div class="jw-reset jw-related-item-poster-content"><div class="jw-reset jw-related-item-duration"></div><div class="jw-reset jw-related-item-play jw-icon jw-icon-inline"><svg xmlns="http://www.w3.org/2000/svg" class="jw-svg-icon jw-svg-icon-play" viewBox="0 0 240 240" focusable="false"><path d="M62.8,199.5c-1,0.8-2.4,0.6-3.3-0.4c-0.4-0.5-0.6-1.1-0.5-1.8V42.6c-0.2-1.3,0.7-2.4,1.9-2.6c0.7-0.1,1.3,0.1,1.9,0.4l154.7,77.7c2.1,1.1,2.1,2.8,0,3.8L62.8,199.5z"></path></svg></div></div></div><div class="jw-reset jw-related-item-title"><div class="jw-reset jw-related-item-title-content"><span class="jw-reset-text jw-item-index-text jw-related-item-title-text" dir="auto">3. <em>Chandelier</em></span></div></div></div></div></div></div><div class="jw-reset jw-related-item" aria-label="Video - 4.  Calm down" role="button" tabindex="0"><div class="jw-reset jw-related-item-container"><div class="jw-reset jw-related-item-content jw-color-active-hover"><div class="jw-reset jw-related-item-content-container jw-color-inactive jw-color-active-hover"><div class="jw-reset jw-related-item-poster" style="background-image: url(&quot;assets/rema.jpg&quot;);"><div class="jw-reset jw-related-item-poster-content"><div class="jw-reset jw-related-item-duration"></div><div class="jw-reset jw-related-item-play jw-icon jw-icon-inline"><svg xmlns="http://www.w3.org/2000/svg" class="jw-svg-icon jw-svg-icon-play" viewBox="0 0 240 240" focusable="false"><path d="M62.8,199.5c-1,0.8-2.4,0.6-3.3-0.4c-0.4-0.5-0.6-1.1-0.5-1.8V42.6c-0.2-1.3,0.7-2.4,1.9-2.6c0.7-0.1,1.3,0.1,1.9,0.4l154.7,77.7c2.1,1.1,2.1,2.8,0,3.8L62.8,199.5z"></path></svg></div></div></div><div class="jw-reset jw-related-item-title"><div class="jw-reset jw-related-item-title-content"><span class="jw-reset-text jw-item-index-text jw-related-item-title-text" dir="auto">4. <em>Calm down</em></span></div></div></div></div></div></div></div></div><div class="jw-reset jw-icon jw-icon-inline jw-related-page jw-related-page-right jw-button-color jw-hidden" role="button" tabindex="0" aria-label="Suite"><svg xmlns="http://www.w3.org/2000/svg" class="jw-svg-icon jw-svg-icon-arrow-right" viewBox="0 0 240 240" focusable="false"><path d="M183.6,104.4L81.8,0L45.4,36.3l84.9,84.9l-84.9,84.9L79.3,240l101.9-101.7c9.9-6.9,12.4-20.4,5.5-30.4C185.8,106.7,184.8,105.4,183.6,104.4L183.6,104.4z"></path></svg></div></div></div>
```

Le principe semble le même que pour overlay, mais avec un bouton dans les controls.

=> Lors de la création du player, on peu ajouter un bouton.

https://docs.jwplayer.com/players/reference/addbutton_img-tooltip-callback-id-btnclass_

Le premier paramètre est une url, ou un svg sous forme de string.

Il faut ajouter le style jw-svg-icon pour blanc/noir

Il est recommandé d'avoir des icones 24x24 en noir et blanc.

J'utilise Material Design Icons, on peut télécharger le svg... 

https://pictogrammers.com/library/mdi/

Par exemple...

```
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M16,20H20V16H16M16,14H20V10H16M10,8H14V4H10M16,8H20V4H16M10,14H14V10H10M4,14H8V10H4M4,20H8V16H4M10,20H14V16H10M4,8H8V4H4V8Z" /></svg>
```

Il faut remplacer " PAR ' car le svg sera utilisé comme string!
Il faut ajouter la classe 

class='jw-svg-icon'

pour que l'icône ressorte en blanc sur fond noir.


```
            // Add custom button
            .addButton(
                "<svg class='jw-svg-icon' xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><title>abacus</title><path d='M5 5H7V11H5V5M10 5H8V11H10V5M5 19H7V13H5V19M10 13H8V19H10V17H15V15H10V13M2 21H4V3H2V21M20 3V7H13V5H11V11H13V9H20V15H18V13H16V19H18V17H20V21H22V3H20Z' /></svg>",
                "Custom",
                () => console.log("Custom click"),
                "custom"
            )
```

### Définir le json

On modifie moduleVariable.json

```
{
    "defaultLang": "en",
    "availableLang": ["en", "fr", "es", "zh", "ru",  "ar",  "hi",  "pt"],
    "enablePlaylist": true,
    "playlistFile": "playlist.json",
    "enableNetwork": true,
    "enableWebSocket": true,
	"enableLanguages": true,
    "enableFaces": true,
    "enableTranscript": true,
    "enableCountries": true,
    "enableIntro": true,
    "enableDocuments": true,
    "enableSynthes": true,
    "enableCustomMenus": true
}
```

et le hook useConfig.js
```
const defaultState = {
    defaultLang: null,
    availableLang: [],
    enablePlaylist: false,
    playlistFile: null,
    enableNetwork: false,
    enableWebSocket: false,
    enableLanguages: false,
    enableFaces: false,
    enableTranscript: false,
    enableCountries: false,
    enableIntro: false,
    enableDocuments: false,
    enableSynthes: false,
    enableCustomMenus: true
}
```

### Modifier la playlist

Voici un exemple non complet...

```
	"customMenus" : [
		{
			"id": "myMenu",
			"type": "menu",
			"img": "<svg class='jw-svg-icon' xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><title>abacus</title><path d='M5 5H7V11H5V5M10 5H8V11H10V5M5 19H7V13H5V19M10 13H8V19H10V17H15V15H10V13M2 21H4V3H2V21M20 3V7H13V5H11V11H13V9H20V15H18V13H16V19H18V17H20V21H22V3H20Z' /></svg>",
			"tooltip_en": "My Menu",
			"tooltip_fr": "Mon Menu"
		},
		{
			"id": "mySecondMenu",
			"type": "full",
			"img": "<svg class='jw-svg-icon' xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><title>abacus</title><path d='M5 5H7V11H5V5M10 5H8V11H10V5M5 19H7V13H5V19M10 13H8V19H10V17H15V15H10V13M2 21H4V3H2V21M20 3V7H13V5H11V11H13V9H20V15H18V13H16V19H18V17H20V21H22V3H20Z' /></svg>",
			"tooltip_en": "My second Menu",
			"tooltip_fr": "Mon deuxième Menu"
		}
	],
```

Modifier le hook usePlaylist pour charger les menus dans l'état de la playlist.

LA GESTION DES MENUS EST NETTEMENT SIMPLIFIEE S'IL N'Y A PAS BESOIN DE CHANGER LA LANGUE!

Mais, c'est possible... 

Il faut ajouter un useEffect quand la langue change...

### Charger/Enlever des menus.

Ajouter loadCustomMenus, removeCustomMenus...

dans usePlayer

```
    const loadCustomMenus = menus => {
        menus.forEach(menu => {
            jwplayer(ref.current)
                .addButton(menu.img, menu.tooltip, () => console.log("CLICK"), menu.id)
        })
    }

    const removeCustomMenus = menus => {
        menus.forEach(menu => {
            jwplayer(ref.current)
                .removeButton(menu.img)
        })
    }

    const actions = {
        setTime, setReady, setMode, setRef,
        play, stop, pause, seek,
        reloadPlayer, createPlayer,
        loadCustomMenus, removeCustomMenus
    }
```

=> VOIR COMMENT CREER LE CALLBACK!

On peut essayer selon le type de menu...

full => 
    pause the player
    open a dialog

    onclose close dialog
    restart player

menu => open a menu

### Ajouter le composant CustomMenus

* Il faut pouvoir afficher un composant React dans une div DOM...

```
import { createRoot } from "react-dom/client"

    const root = createRoot(container)

    queueMicrotask(() => {
        root.render(<Content text={text} />)
    })

    // root.render(<Content text={text} />)
```

* Voir comment activer le click dans la zone

* Voir comment le faire via plugin

### Intermediate Changes


```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         README.md
	modifié :         src/css/styles.scss
	modifié :         src/js/components/ExtendedPlayer.js
	modifié :         src/js/components/IFrame.js
	modifié :         src/js/components/Overlay.js
	modifié :         src/js/hooks/useConfig.js
	modifié :         src/js/hooks/useExtendedPlayer.js
	modifié :         src/js/hooks/usePlayer.js
	modifié :         src/js/hooks/usePlaylist.js
	modifié :         static/moduleVariable.json
	modifié :         static/playlist.json

Fichiers non suivis:
  (utilisez "git add <fichier>..." pour inclure dans ce qui sera validé)
	src/js/components/CustomMenus.js
```

## Pour tester les flux m3u8

Réf: http://stream-tester.jwplayer.com/

A voir si on peut lancer le player pour la régie, en mode live

autostart et sans contrôles?!

```
{
  "playlist": [
    {
      "sources": [
        {
          "default": false,
          "type": "hls",
          "file": "https://content.jwplatform.com/manifests/yp34SRmf.m3u8",
          "label": "0",
          "preload": "metadata"
        }
      ]
    }
  ],
  "primary": "html5",
  "hlshtml": true
}
```

## Modification des hooks avec Jérémie

```
% git status
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   src/js/components/Languages.js
	modified:   src/js/hooks/useExtendedPlayer.js
	modified:   src/js/hooks/usePlayer.js
	modified:   src/js/hooks/usePlaylist.js
	modified:   static/playlist.json
```

## Styles

Ajout d'un breakpoint pour grand écran

```
@media (min-width: 1201px) {
    .sidebar {
        max-width: 30rem;
    }
}
```

Images responsive

```
            .element-image {
                height: 80px;

                img {
                    height: 100%;
                    width: auto;
                }
            }
```

Images preload

Dans le composant Elements

```
                <img 
                    src={element.image} 
                    className="element-playlist-image" 
                    loading="lazy" />
```

## Multilingue

Quand on switche de vidéo, et que l'on retourne sur une vidéo multilingue, le callback ne peut pas être utilisé, car il n'a pas les bonnes informations. 

=> Utilié un useEffect

Dans useExtendedPlayer

* Ajouter useState

```
import React, { createContext, useContext, useEffect, useRef, useState } from "react"
```

* Définir runPlayCallback

```
    // NEW tracks if You need to run some code in callbacks
    const [runPlayCallback, setRunPlayCallback] = useState(false)
```

* Définir un useEffect

```
    useEffect(() => {
        if(runPlayCallback) {
            // Placeholder for code to run from callback play
            console.log(`Run Play callback : ${currentLanguage}`)

            const tracks = playerActions.getAudioTracks()
            const currentAudio = playerActions.getCurrentAudioTrack()

            if (currentAudio >= 0 && tracks[currentAudio].language != currentLanguage) {
                const found = tracks.findIndex(item => item.language == currentLanguage)

                if (found) {
                    console.log(`Found audio track at ${found}, switching to ${currentLanguage}`)
                    playerActions.setCurrentAudioTrack(found)
                } 
            }

            // Run only once
            setRunPlayCallback(false)
        }
    }, [runPlayCallback])
```

* Modifier le callback

```
                    play: () => {
                        // handlePlay()
                        console.log("PLAY callback")
                        setRunPlayCallback(true)
                    },
```

### Changes

```
% git status
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   README.md
	modified:   src/css/app.scss
	modified:   src/css/layout.scss
	modified:   src/css/styles.scss
	modified:   src/js/components/Elements.js
	modified:   src/js/components/ExtendedPlayer.js
	modified:   src/js/hooks/useConfig.js
	modified:   src/js/hooks/useExtendedPlayer.js
	modified:   src/js/hooks/usePlayer.js
	modified:   src/js/hooks/usePlaylist.js
	modified:   static/playlist.json
```

## Modification du layout, à voir avec Julien

Dans assets assets/css/layout.scss

=> Voir le mode cinema!
=> Enlever la max-width de la sidebar dans le mode cinema, ou moins de 780

```
    &.cinema {
        // .player {
        //     grid-column: 1 / span 3;
        //     grid-row: 1;
        // }
        // .sidebar {
        //     grid-column: 3 / span 1;
        //     grid-row: 2 / span 2;
        // }
        .player {
            grid-column: 1 / span 3;
            grid-row: 1 /span 1;
        }
        .sidebar {
            grid-column: 1 / span 3;
            grid-row: 2 /span 1;
            max-width: none;
        }
        .under-player {
            grid-column: 1 / span 3;
            grid-row: 3 /span 1;
        }
        .footer {
            grid-column: 1 / span 3;
            grid-row: 4 /span 1;
        }
    }

    @media (max-width: 780px) {
        .player-wrapper,
        .player-wrapper.cinema {
            .player {
                grid-column: 1 / span 3;
                grid-row: 1 /span 1;
            }
            .sidebar {
                grid-column: 1 / span 3;
                grid-row: 2 /span 1;
                max-width: none;
            }
            .under-player {
                grid-column: 1 / span 3;
                grid-row: 3 /span 1;
            }
            .footer {
                grid-column: 1 / span 3;
                grid-row: 4 /span 1;
            }
        }
    }
```

### Changes

```
% git status
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   README.md
	modified:   src/css/layout.scss
	modified:   src/js/components/Languages.js
	modified:   src/js/hooks/useExtendedPlayer.js
	modified:   src/js/hooks/usePlayer.js
	modified:   src/js/hooks/usePlaylist.js
```

## Fix chapters in prem_player

La fonction substr est deprecated, et est remplacée par substring.

MAIS LES PARAMETRES SONT DIFFöRENTS!!!

=> Modifier assets/js/services/msecToHhMmSs.js

remplacer 11, 8 par 11, 19

```
const msecToHhMmSs = msec => new Date(msec).toISOString().substring(11, 19)
```

### Changes

```
% git status
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   README.md
	modified:   src/css/layout.scss
	modified:   src/js/hooks/useExtendedPlayer.js
	modified:   src/js/services/msecToHhMmSs.js
```

## Request is to set medium from url params

* Modifier le hook usePlayer, vers la ligne 184

Ajouter loadPlayer, qui ne relance pas le player...

```
    // NEW Load player, without play
    const loadPlayer = element => {
        jwplayer(ref.current).stop()
        jwplayer(ref.current).load(element)
    }
```

* Modifier le hook useExtendedPlayer, vers la ligne 251

Ajouter le code qui change ou reload le current element

```
            if(lang && languages.includes(lang.toLowerCase())) {
                console.log(`Change language from url params ${lang}`)
                playlistActions.setCurrentLanguage(lang)

                // Check if we can simply change the audio track, or we need to reload
                if ((status == "playing" || status == "paused") && found >= 0) {
                    playerActions.setCurrentAudioTrack(found)
                } else {
                    // Create element setup
                    const element = playlistActions.setupElement(
                        currentElement, 
                        lang, 
                        config.defaultLang
                    )
            
                    playerActions.loadPlayer(element)
                }
            }
```

* Correction d'un typo dans les commentaires du composant Language.js

* Suppression de .DS_Store

git rm -f .DS_Store

### Changes

```
% git status         
On branch main
Your branch is up to date with 'origin/main'.

Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
	deleted:    .DS_Store

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   README.md
	modified:   src/js/components/Languages.js
	modified:   src/js/hooks/useExtendedPlayer.js
	modified:   src/js/hooks/usePlayer.js
```

## Modifications de traduction
2023-12-07

v20.1.1

Références

```
A procéder à l'occasion à la modification suivante dans le code source du player :

lenguas disponibles => idiomas disponibles
traduction en espagnole à corriger
```

=> Modification dans le fichier 
src/js/services/i18n.js

ligne 157

```
            avl: "Idiomas disponibles:",
```

## Merge styles and language

Merge styles and language (i18n) from VAJ

## update useExtendedPlayer

Update callback with matomo calls from ROJ

### Changes

```
% git status
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   README.md
	modified:   src/css/clientStyles.scss
	modified:   src/css/styles.scss
	modified:   src/js/hooks/useExtendedPlayer.js
	modified:   src/js/services/i18n.js
```

## Add support for time in url params
Février 2024

```
% npm audit fix

changed 53 packages, and audited 843 packages in 2s

172 packages are looking for funding
  run `npm fund` for details
```

=> Modifier le hook useExtendedPlayer

### Changes

% git status
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   README.md
	modified:   package-lock.json
	modified:   src/js/hooks/useExtendedPlayer.js
	modified:   src/js/services/i18n.js

### Diff
 Sauf les modifications de package-lock.json!

```
 diff --git a/src/js/hooks/useExtendedPlayer.js b/src/js/hooks/useExtendedPlayer.js
index c5aab3c..b1ed44c 100644
--- a/src/js/hooks/useExtendedPlayer.js
+++ b/src/js/hooks/useExtendedPlayer.js
@@ -39,6 +39,7 @@ const ExtendedPlayerProvider = ({children}) => {
     //
     // NEW tracks if You need to run some code in callbacks
     const [runPlayCallback, setRunPlayCallback] = useState(false)
+    const [runFirstTimeSeekCallback, setRunFirstTimeSeekCallback] = useState(false)
 
     const { 
         currentElement, currentLanguage, intros,
@@ -139,6 +140,14 @@ const ExtendedPlayerProvider = ({children}) => {
         }
     }, [runPlayCallback])
 
+    // NEW Request, add t support in urlsearchparams
+    useEffect(() => {
+        if(runPlayCallback && runFirstTimeSeekCallback > 0) {
+            playerActions.seek(runFirstTimeSeekCallback)
+            setRunFirstTimeSeekCallback(false)
+        }
+    }, [runPlayCallback, runFirstTimeSeekCallback])
+
     // Change the language interface when the current language changes
     useEffect(() => {
         if (currentLanguage) {
@@ -317,10 +326,13 @@ const ExtendedPlayerProvider = ({children}) => {
 
     // Triggered when the player is ready, and some url parameters are available
     // In the original version, options were : media, lang, (tab)
+    // NEW Request, add t params
     useEffect(() => {
+        console.log("===========================================")
         if(ready || urlSearchParams) {
             const lang = urlSearchParams.get("lang")
             const media = urlSearchParams.get("media")
+            const t = urlSearchParams.get("t")
 
             if(lang && languages.includes(lang.toLowerCase())) {
                 console.log(`Change language from url params ${lang}`)
@@ -352,6 +364,9 @@ const ExtendedPlayerProvider = ({children}) => {
                     playlistActions.setCurrentElement(element)
                 }
             }
+
+            // If t is set and > 0, set the effect to seek on play
+            if(t > 0) { setRunFirstTimeSeekCallback(t) }
         }
 
         return () => console.log("Clean up") 
diff --git a/src/js/services/i18n.js b/src/js/services/i18n.js
index dba14df..8236c16 100644
--- a/src/js/services/i18n.js
+++ b/src/js/services/i18n.js
@@ -134,11 +134,7 @@ const resources = {
                        "timeline-help": "Sélectionnez l'élément souhaité dans la liste pour afficher les différentes séquences d'intervention (uniquement VOD  et vidéo en lecture).",
             Metadata: "Métadonnées",
             Summary: "Résumé",
-<<<<<<< HEAD
-            Highlights: "Soulignements"
-=======
             Highlights: "Temps fort"
->>>>>>> main
         }
     },
     es: {
@@ -223,13 +219,8 @@ const resources = {
             "Hide stats": "&#x96B1;&#x85CF;&#x7D71;&#x8A08;&#x6578;&#x64DA;",
                        "timeline-help": "&#x4ECE;&#x5217;&#x8868;&#x4E2D;&#x9009;&#x62E9;&#x6240;&#x9700;&#x7684;&#x9879;&#x76EE;&#xFF0C;&#x4EE5;&#x663E;&#x793A;&#x4E0D;&#x540C;&#x7684;&#x5E72;&#x9884;&#x5E8F;&#x5217;&#xFF08;&#x53EA;&#x6709;VOD&#x548C;&#x89C6;&#x9891;&#x64AD;&#x653E;&#xFF09;&#x3002;",
             Metadata: "&#x5143;&#x6578;&#x64DA;",
-<<<<<<< HEAD
-            Summary: "概括",
-            Highlights: "強調"
-=======
             Summary: "&#x6982;&#x62EC;",
             Highlights: "&#x5F37;&#x8ABF;"
->>>>>>> main
         }
     },
     "zh-s": {
@@ -271,17 +262,10 @@ const resources = {
             "Show chapters": "&#x986F;&#x793A;&#x7AE0;&#x7BC0;",
             "Show stats": "&#x986F;&#x793A;&#x7D71;&#x8A08;&#x6578;&#x64DA;",
             "Hide stats": "&#x96B1;&#x85CF;&#x7D71;&#x8A08;&#x6578;&#x64DA;",
-<<<<<<< HEAD
-                       "timeline-help": "&#x4ECE;&#x5217;&#x8868;&#x4E2D;&#x9009;&#x62E9;&#x6240;&#x9700;&#x7684;&#x9879;&#x76EE;&#xFF0C;&#x4EE5;&#x663E;&#x793A;&#x4E0D;&#x540C;&#x7684;&#x5E72;&#x9884;&#x5E8F;&#x5217;&#xFF08;&#x53EA;&#x6709;VOD&#x548C;&#x89C6;&#x9891;&#x64AD;&#x653E;&#xFF09;&#x3002;",
-            Metadata: "&#x5143;&#x6578;&#x64DA;",
-            Summary: "概括",
-            Highlights: "强调"
-=======
                        "timeline-help": "&#x5F9E;&#x5217;&#x8868;&#x4E2D;&#x9078;&#x64C7;&#x6240;&#x9700;&#x7684;&#x9805;&#x76EE;&#x4EE5;&#x986F;&#x793A;&#x4E0D;&#x540C;&#x7684;&#x5E72;&#x9810;&#x5E8F;&#x5217;&#xFF08;&#x50C5; VOD &#x548C;&#x8996;&#x983B;&#x64AD;&#x653E;&#xFF09;&#x3002;",
             Metadata: "&#x5143;&#x6578;&#x64DA;",
             Summary: "&#x6982;&#x62EC;",
             Highlights: "&#x5F3A;&#x8C03;"
->>>>>>> main
         }        
     },
     "zh-t": {
@@ -325,13 +309,8 @@ const resources = {
             "Hide stats": "&#x96B1;&#x85CF;&#x7D71;&#x8A08;&#x6578;&#x64DA;",
                        "timeline-help": "&#x5F9E;&#x5217;&#x8868;&#x4E2D;&#x9078;&#x64C7;&#x6240;&#x9700;&#x7684;&#x9805;&#x76EE;&#x4EE5;&#x986F;&#x793A;&#x4E0D;&#x540C;&#x7684;&#x5E72;&#x9810;&#x5E8F;&#x5217;&#xFF08;&#x50C5; VOD &#x548C;&#x8996;&#x983B;&#x64AD;&#x653E;&#xFF09;&#x3002;",
             Metadata: "&#x5143;&#x6578;&#x64DA;",
-<<<<<<< HEAD
-            Summary: "概括",
-            Highlights: "強調"
-=======
             Summary: "&#x6982;&#x62EC;",
             Highlights: "&#x5F37;&#x8ABF;"
->>>>>>> main
         }
     },
     ar: {
@@ -374,13 +353,8 @@ const resources = {
             "Hide stats": "&#x625;&#x62E;&#x641;&#x627;&#x621;&#x627;&#x644;&#x625;&#x62D;&#x635;&#x627;&#x626;&#x64A;&#x627;&#x62A;",
                        "timeline-help": "&#x62D;&#x62F;&#x62F; &#x627;&#x644;&#x639;&#x646;&#x635;&#x631; &#x627;&#x644;&#x645;&#x637;&#x644;&#x648;&#x628; &#x645;&#x646; &#x627;&#x644;&#x642;&#x627;&#x626;&#x645;&#x629; &#x644;&#x639;&#x631;&#x636; &#x62A;&#x633;&#x644;&#x633;&#x644;&#x627;&#x62A; &#x627;&#x644;&#x62A;&#x62F;&#x62E;&#x644; &#x627;&#x644;&#x645;&#x62E;&#x62A;&#x644;&#x641;&#x629; (&#x641;&#x642;&#x637; VOD &#x648;&#x62A;&#x634;&#x63A;&#x64A;&#x644; &#x627;&#x644;&#x641;&#x64A;&#x62F;&#x64A;&#x648;).",
             Metadata: "&#x627;&#x644;&#x628;&#x64A;&#x627;&#x646;&#x627;&#x62A;&#x627;&#x644;&#x648;&#x635;&#x641;&#x64A;&#x629;",
-<<<<<<< HEAD
-            Summary: "ملخص",
-            Highlights: "تسليط الضوء"
-=======
             Summary: "&#x645;&#x644;&#x62E;&#x635;",
             Highlights: "&#x62A;&#x633;&#x644;&#x64A;&#x637; &#x627;&#x644;&#x636;&#x648;&#x621;"
->>>>>>> main
         }
     },
     ru: {
@@ -424,13 +398,8 @@ const resources = {
             "Hide stats": "&#x421;&#x43A;&#x440;&#x44B;&#x442;&#x44C; &#x441;&#x442;&#x430;&#x442;&#x438;&#x441;&#x442;&#x438;&#x43A;&#x443;",
                        "timeline-help": "&#x412;&#x44B;&#x431;&#x435;&#x440;&#x438;&#x442;&#x435; &#x43D;&#x443;&#x436;&#x43D;&#x44B;&#x439; &#x43F;&#x443;&#x43D;&#x43A;&#x442; &#x438;&#x437; &#x441;&#x43F;&#x438;&#x441;&#x43A;&#x430;, &#x447;&#x442;&#x43E;&#x431;&#x44B; &#x43E;&#x442;&#x43E;&#x431;&#x440;&#x430;&#x437;&#x438;&#x442;&#x44C; &#x440;&#x430;&#x437;&#x43B;&#x438;&#x447;&#x43D;&#x44B;&#x435; &#x43F;&#x43E;&#x441;&#x43B;&#x435;&#x434;&#x43E;&#x432;&#x430;&#x442;&#x435;&#x43B;&#x44C;&#x43D;&#x43E;&#x441;&#x442;&#x438; &#x432;&#x43C;&#x435;&#x448;&#x430;&#x442;&#x435;&#x43B;&#x44C;&#x441;&#x442;&#x432;&#x430; (&#x442;&#x43E;&#x43B;&#x44C;&#x43A;&#x43E; VOD &#x438; &#x432;&#x43E;&#x441;&#x43F;&#x440;&#x43E;&#x438;&#x437;&#x432;&#x435;&#x434;&#x435;&#x43D;&#x438;&#x435; &#x432;&#x438;&#x434;&#x435;&#x43E;).",
             Metadata: "&#x41C;&#x435;&#x442;&#x430;&#x434;&#x430;&#x43D;&#x43D;&#x44B;&#x435;",
-<<<<<<< HEAD
-            Summary: "краткое содержание",
-            Highlights: "Выделять"
-=======
             Summary: "&#x43A;&#x440;&#x430;&#x442;&#x43A;&#x43E;&#x435; &#x441;&#x43E;&#x434;&#x435;&#x440;&#x436;&#x430;&#x43D;&#x438;&#x435;",
             Highlights: "&#x412;&#x44B;&#x434;&#x435;&#x43B;&#x44F;&#x442;&#x44C;"
->>>>>>> main
         }
     },
     de: {
@@ -563,13 +532,8 @@ const resources = {
             "Hide stats": "&#x7D71;&#x8A08;&#x60C5;&#x5831;&#x3092;&#x96A0;&#x3059;",
                        "timeline-help": "&#x30EA;&#x30B9;&#x30C8;&#x304B;&#x3089;&#x5FC5;&#x8981;&#x306A;&#x9805;&#x76EE;&#x3092;&#x9078;&#x629E;&#x3059;&#x308B;&#x3068;&#x3001;&#x3055;&#x307E;&#x3056;&#x307E;&#x306A;&#x4ECB;&#x5165;&#x624B;&#x9806;&#x304C;&#x8868;&#x793A;&#x3055;&#x308C;&#x307E;&#x3059;&#xFF08;VOD&#x3068;&#x30D3;&#x30C7;&#x30AA;&#x518D;&#x751F;&#x306E;&#x307F;&#xFF09;&#x3002;",
             Metadata: "&#x30E1;&#x30BF;&#x30C7;&#x30FC;&#x30BF;",
-<<<<<<< HEAD
-            Summary: "まとめ",
-            Highlights: "ハイライト"
-=======
             Summary: "&#x307E;&#x3068;&#x3081;",
             Highlights: "&#x30CF;&#x30A4;&#x30E9;&#x30A4;&#x30C8;"
->>>>>>> main
         }
     },
     hi: {
@@ -613,13 +577,8 @@ const resources = {
             "Hide stats": "&#x906;&#x902;&#x915;&#x921;&#x93C;&#x947; &#x91B;&#x941;&#x92A;&#x93E;&#x90F;&#x902;",
                        "timeline-help": "&#x935;&#x93F;&#x92D;&#x93F;&#x928;&#x94D;&#x928; &#x939;&#x938;&#x94D;&#x924;&#x915;&#x94D;&#x937;&#x947;&#x92A; &#x905;&#x928;&#x941;&#x915;&#x94D;&#x930;&#x92E;&#x94B;&#x902; (&#x915;&#x947;&#x935;&#x932; &#x935;&#x940;&#x913;&#x921;&#x940; &#x914;&#x930; &#x935;&#x940;&#x921;&#x93F;&#x92F;&#x94B; &#x92A;&#x94D;&#x932;&#x947;&#x92C;&#x948;&#x915;) &#x915;&#x94B; &#x92A;&#x94D;&#x930;&#x926;&#x930;&#x94D;&#x936;&#x93F;&#x924; &#x915;&#x930;&#x928;&#x947; &#x915;&#x947; &#x932;&#x93F;&#x90F; &#x938;&#x942;&#x91A;&#x940; &#x938;&#x947; &#x906;&#x935;&#x936;&#x94D;&#x92F;&#x915; &#x906;&#x907;&#x91F;&#x92E; &#x915;&#x93E; &#x91A;&#x92F;&#x928; &#x915;&#x930;&#x947;&#x902;&#x964;",
             Metadata: "&#x92E;&#x947;&#x91F;&#x93E;&#x921;&#x93E;&#x91F;&#x93E;",
-<<<<<<< HEAD
-            Summary: "सारांश",
-            Highlights: "प्रमुखता से दिखाना"
-=======
             Summary: "&#x938;&#x93E;&#x930;&#x93E;&#x902;&#x936;",
             Highlights: "&#x92A;&#x94D;&#x930;&#x92E;&#x941;&#x916;&#x924;&#x93E; &#x938;&#x947; &#x926;&#x93F;&#x916;&#x93E;&#x928;&#x93E;"
->>>>>>> main
         }
     },
     tr: {
@@ -706,13 +665,8 @@ const resources = {
             "Hide stats": "&#xD1B5;&#xACC4; &#xC228;&#xAE30;&#xAE30;",
                        "timeline-help": "&#xBAA9;&#xB85D;&#xC5D0;&#xC11C; &#xD544;&#xC694;&#xD55C; &#xD56D;&#xBAA9;&#xC744; &#xC120;&#xD0DD;&#xD558;&#xBA74; &#xB2E4;&#xC591;&#xD55C; &#xAC1C;&#xC785; &#xC2DC;&#xD000;&#xC2A4;&#xAC00; &#xD45C;&#xC2DC;&#xB429;&#xB2C8;&#xB2E4;(VOD &#xBC0F; &#xBE44;&#xB514;&#xC624; &#xC7AC;&#xC0DD;&#xB9CC; &#xD574;&#xB2F9;).",
             Metadata: "&#xBA54;&#xD0C0;&#xB370;&#xC774;&#xD130;",
-<<<<<<< HEAD
-            Summary: "요약",
-            Highlights: "가장 밝은 부분"
-=======
             Summary: "&#xC694;&#xC57D;",
             Highlights: "&#xAC00;&#xC7A5; &#xBC1D;&#xC740; &#xBD80;&#xBD84;"
->>>>>>> main
         }
     },
     it: {
@@ -843,13 +797,8 @@ const resources = {
             "Hide stats": "&#xE0B;&#xE48;&#xE2D;&#xE19;&#xE2A;&#xE16;&#xE34;&#xE15;&#xE34;",
                        "timeline-help": "&#xE40;&#xE25;&#xE37;&#xE2D;&#xE01;&#xE23;&#xE32;&#xE22;&#xE01;&#xE32;&#xE23;&#xE17;&#xE35;&#xE48;&#xE15;&#xE49;&#xE2D;&#xE07;&#xE01;&#xE32;&#xE23;&#xE08;&#xE32;&#xE01;&#xE23;&#xE32;&#xE22;&#xE01;&#xE32;&#xE23;&#xE40;&#xE1E;&#xE37;&#xE48;&#xE2D;&#xE41;&#xE2A;&#xE14;&#xE07;&#xE25;&#xE33;&#xE14;&#xE31;&#xE1A;&#xE01;&#xE32;&#xE23;&#xE41;&#xE17;&#xE23;&#xE01;&#xE41;&#xE0B;&#xE07;&#xE15;&#xE48;&#xE32;&#xE07;&#xE46; (&#xE40;&#xE09;&#xE1E;&#xE32;&#xE30; VOD &#xE41;&#xE25;&#xE30;&#xE01;&#xE32;&#xE23;&#xE40;&#xE25;&#xE48;&#xE19;&#xE27;&#xE34;&#xE14;&#xE35;&#xE42;&#xE2D;)",
             Metadata: "&#xE02;&#xE49;&#xE2D;&#xE21;&#xE39;&#xE25;&#xE40;&#xE21;&#xE15;&#xE32;",
-<<<<<<< HEAD
-            Summary: "สรุป",
-            Highlights: "ไฮไลท์"
-=======
             Summary: "&#xE2A;&#xE23;&#xE38;&#xE1B;",
             Highlights: "&#xE44;&#xE2E;&#xE44;&#xE25;&#xE17;&#xE4C;"
->>>>>>> main
         }
     },
     id: {
```

## Ajout de la langue malgache
Février 2024

Mettre à jour le fichier i18n.js

```
% git diff
diff --git a/src/js/services/i18n.js b/src/js/services/i18n.js
index 8236c16..c813891 100644
--- a/src/js/services/i18n.js
+++ b/src/js/services/i18n.js
@@ -24,6 +24,7 @@ const resources = {
                 "zh": "Chinese",
                 "zh-s": "Simplified Chinese",
                 "zh-t": "Traditional Chinese",
+                               "mg" : "Malagasy",
             },
             avl: "Available languages:",
             prog1: "Program",
@@ -69,6 +70,7 @@ const resources = {
                 "zh": "Chinese",
                 "zh-s": "Simplified Chinese",
                 "zh-t": "Traditional Chinese",
+                               "mg" : "Malagasy",
             },
             avl: "Available languages:",
             prog1: "Program",
@@ -114,6 +116,7 @@ const resources = {
                 "zh":  "Chinois",
                 "zh-s": "Chinois Simplifié",
                 "zh-t": "Chinois Traditionnel",
+                               "mg" : "Malgache",
             },
             avl: "Langues disponibles:",
             prog1: "Programme",
@@ -159,6 +162,7 @@ const resources = {
                 "zh": "Chino",
                 "zh-s": "Chino simplificado",
                 "zh-t": "Chino tradicional",
+                               "mg": "Malgache",
             },
             avl: "Idiomas disponibles:",
             prog1: "Programa",
@@ -201,6 +205,7 @@ const resources = {
                 "zh": "&#x4E2D;&#x6587;",
                 "zh-s": "&#x6C49;&#x8BED;",
                 "zh-t": "&#x6F22;&#x8A9E;",
+                               "mg": "馬爾加什",
             },
             avl: "&#x53EF;&#x7528;&#x8BED;&#x8A00;",
             prog1: "&#x7A0B;&#x5E8F;",
@@ -245,6 +250,7 @@ const resources = {
                 "zh": "&#x4E2D;&#x6587;",
                 "zh-s": "&#x6C49;&#x8BED;",
                 "zh-t": "&#x4E2D;&#x6587;",
+                               "mg": "马尔加什",
             },
             avl: "&#36873;&#25321;&#35821;&#35328;:",
             prog1: "&#x65E5;&#x7A0B;",
@@ -290,6 +296,7 @@ const resources = {
                 "zh": "&#x4E2D;&#x6587;",
                 "zh-s": "&#x6C49;&#x8BED;",
                 "zh-t": "&#x4E2D;&#x6587;",
+                               "mg": "馬爾加什",
             },
             avl: "&#36873;&#25321;&#35821;&#35328;:",
             prog1: "&#x65E5;&#x7A0B;",
@@ -335,6 +342,7 @@ const resources = {
                 "zh": "&#x635;&#x64A;&#x646;&#x649;",
                 "zh-s": "&#x627;&#x644;&#x635;&#x64A;&#x646;&#x64A;&#x629; &#x627;&#x644;&#x645;&#x628;&#x633;&#x637;&#x629;",
                 "zh-t": "&#x627;&#x644;&#x635;&#x64A;&#x646;&#x64A;&#x629; &#x627;&#x644;&#x62A;&#x642;&#x644;&#x64A;&#x62F;&#x64A;&#x629;",
+                               "mg":"الملغاشيه",
             },
             avl: "&#1575;&#1604;&#1604;&#1594;&#1575;&#1578;:",
             prog1: "&#x627;&#x644;&#x628;&#x631;&#x646;&#x627;&#x645;&#x62C;",
@@ -379,6 +387,7 @@ const resources = {
                 "zh": "&#x41A;&#x438;&#x442;&#x430;&#x439;&#x441;&#x43A;&#x438;&#x439; ",
                 "zh-s": "&#x423;&#x43F;&#x440;&#x43E;&#x449;&#x435;&#x43D;&#x43D;&#x44B;&#x439; &#x43A;&#x438;&#x442;&#x430;&#x439;&#x441;&#x43A;&#x438;&#x439;",
                 "zh-t": "&#x422;&#x440;&#x430;&#x434;&#x438;&#x446;&#x438;&#x43E;&#x43D;&#x43D;&#x44B;&#x439; &#x43A;&#x438;&#x442;&#x430;&#x439;&#x441;&#x43A;&#x438;&#x439;",
+                               "mg": "Малагасийский",
             },
             avl: "&#1071;&#1079;&#1099;&#1082;&#1080;:",
             prog1: "&#x41F;&#x440;&#x43E;&#x433;&#x440;&#x430;&#x43C;&#x43C;&#x430;",
@@ -423,7 +432,8 @@ const resources = {
                 "tr": "T&#xFC;rkisch",
                 "zh": "Chinesisch",
                 "zh-s": "Vereinfachtes Chinesisch",
-                "zh-t": "Traditionelles Chinesisch",                
+                "zh-t": "Traditionelles Chinesisch", 
+                               "mg": "Madagassisch",
             },
             avl: "Verfügbare Sprachen:",
             prog1: "Programm",
@@ -468,7 +478,8 @@ const resources = {
                 "tr": "Turco",
                 "zh": "Chin&#xEA;s",
                 "zh-s": "Chin&#xEA;s simplificado",
-                "zh-t": "Chin&#xEA;s tradicional",                
+                "zh-t": "Chin&#xEA;s tradicional",
+                               "mg": "Malgaxe",                
             },
             avl: "Idiomas dispon&#xED;veis:",
             prog1: "Programa",
@@ -513,7 +524,8 @@ const resources = {
                 "tr": "&#x30C8;&#x30EB;&#x30B3;&#x8A9E;",
                 "zh": "&#x4E2D;&#x56FD;&#x8A9E; ",
                 "zh-s": "&#x7C21;&#x4F53;&#x5B57;&#x4E2D;&#x56FD;&#x8A9E;",
-                "zh-t": "&#x7E41;&#x4F53;&#x5B57;&#x4E2D;&#x56FD;&#x8A9E;",                
+                "zh-t": "&#x7E41;&#x4F53;&#x5B57;&#x4E2D;&#x56FD;&#x8A9E;",
+                               "mg": "マダガスカル",                           
             },
             avl: "&#x5229;&#x7528;&#x53EF;&#x80FD;&#x306A;&#x8A00;&#x8A9E;:",
             prog1: "&#x30D7;&#x30ED;&#x30B0;&#x30E9;&#x30E0;",
@@ -558,6 +570,7 @@ const resources = {
                 "zh": "&#x91A;&#x940;&#x928;&#x940; ",
                 "zh-s": "&#x938;&#x930;&#x932;&#x940;&#x915;&#x943;&#x924; &#x91A;&#x940;&#x928;&#x940;",
                 "zh-t": "&#x92A;&#x930;&#x902;&#x92A;&#x930;&#x93E;&#x917;&#x924; &#x91A;&#x940;&#x928;&#x940;",
+                               "mg": "मालागासी",
             },
             avl: "&#x909;&#x92A;&#x932;&#x92C;&#x94D;&#x927; &#x92D;&#x93E;&#x937;&#x93E;:",
             prog1: "&#x915;&#x93E;&#x930;&#x94D;&#x92F;&#x915;&#x94D;&#x930;&#x92E;",
@@ -602,7 +615,8 @@ const resources = {
                 "tr": "T&#xFC;rk",
                 "zh": "&#xC7;ince ",
                 "zh-s": "Basitle&#x15F;tirilmi&#x15F; &#xC7;ince",
-                "zh-t": "Geleneksel &#xE7;ince",
+                "zh-t": "Geleneksel &#xE7;ince",                               
+                               "mg": "Madagaskarca",
             },
             avl: "Mevcut diller:",
             prog1: "program",
@@ -647,6 +661,7 @@ const resources = {
                 "zh": "&#xC911;&#xAD6D;&#xB9D0; ",
                 "zh-s": "&#xC911;&#xAD6D;&#xC5B4; &#xAC04;&#xCCB4;",
                 "zh-t": "&#xC911;&#xAD6D;&#xC5B4; &#xBC88;&#xCCB4;",
+                               "mg": "마다가스카르어",
             },
             avl: "&#xC0AC;&#xC6A9; &#xAC00;&#xB2A5;&#xD55C; &#xC5B8;&#xC5B4;:",
             prog1: "&#xD504;&#xB85C;&#xADF8;&#xB7A8;",
@@ -690,7 +705,8 @@ const resources = {
                 "tr": "Turco",
                 "zh": "Cinese",
                 "zh-s": "Cinese semplificato",
-                "zh-t": "Cinese tradizionale",
+                "zh-t": "Cinese tradizionale",                         
+                               "mg": "malgascio",
             },
             avl: "Lingue disponibili:",
             prog1: "Programma",
@@ -734,7 +750,8 @@ const resources = {
                 "tr": "Turks",
                 "zh": "Chinese",
                 "zh-s": "Vereenvoudigd Chinees",
-                "zh-t": "Traditioneel Chinees",   
+                "zh-t": "Traditioneel Chinees", 
+                               "mg": "Malagasi",                               
             },
             avl: "Beschikbare talen:",
             prog1: "Programma",
@@ -778,7 +795,8 @@ const resources = {
                 "tr": "&#xE15;&#xE38;&#xE23;&#xE01;&#xE35;",
                 "zh": "&#xE0A;&#xE32;&#xE27;&#xE08;&#xE35;&#xE19;",
                 "zh-s": "&#xE20;&#xE32;&#xE29;&#xE32;&#xE08;&#xE35;&#xE19;&#xE15;&#xE31;&#xE27;&#xE22;&#xE48;&#xE2D;",
-                "zh-t": "&#xE20;&#xE32;&#xE29;&#xE32;&#xE08;&#xE35;&#xE19;&#xE41;&#xE1A;&#xE1A;&#xE14;&#xE31;&#xE49;&#xE07;&#xE40;&#xE14;&#xE34;&#xE21;",                
+                "zh-t": "&#xE20;&#xE32;&#xE29;&#xE32;&#xE08;&#xE35;&#xE19;&#xE41;&#xE1A;&#xE1A;&#xE14;&#xE31;&#xE49;&#xE07;&#xE40;&#xE14;&#xE34;&#xE21;",                          
+                               "mg": "มาลากาซี",
             },
             avl: "&#xE20;&#xE32;&#xE29;&#xE32;&#xE17;&#xE35;&#xE48;&#xE43;&#xE0A;&#xE49;&#xE44;&#xE14;&#xE49;:",
             prog1: "&#xE42;&#xE1B;&#xE23;&#xE41;&#xE01;&#xE23;&#xE21;",
@@ -822,7 +840,8 @@ const resources = {
                 "tr": "Turki",
                 "zh": "Cina",
                 "zh-s": "Cina Sederhana",
-                "zh-t": "Cina tradisional",
+                "zh-t": "Cina tradisional",                            
+                               "mg": "Malagasi",
             },
             avl: "Bahasa yang tersedia:",
             prog1: "Program",
@@ -844,6 +863,52 @@ const resources = {
             Summary: "Ringkasan",
             Highlights: "Menyorot"
         }
+    },
+    mg: {
+        translation: {
+            labels: {
+                "fl": "Tamin'ny fototra",
+                "ar": "Arabo",
+                "de": "Anarana",
+                "en": "Anglisy",
+                "es": "Fikarohana",
+                "fr": "Frantsay",
+                "hi": "tsy misy",
+                "id": "Indonezia",
+                "it": "Italianina",
+                "ja":  "Anarana",
+                "ko":  "Cor&#xE9;en",
+                "nl": "Downlandais",
+                "pt": "Portugais",
+                "ru": "Portogey",
+                "th": "Thai",
+                "tr": "Tiorka",
+                "zh":  "Sinoa",
+                "zh-s": "Sinoa tsotra",
+                "zh-t": "Sinoa nentim-paharazana",
+                               "mg" : "Malagasy",
+            },
+            avl: "Fiteny misy:",
+            prog1: "FANDAHARAM-POTOANA",
+            detail1: "Fampahalalam-baovao",
+            search1: "Fikarohana..",
+            // New translations
+            Documents: "Docs",
+            Audio: "Teny",
+            Transcript: "Transcription",
+            Speakers: "Mpandahateny",
+            Countries: "Firenena",
+            Positions: "Asa",
+            Chapters: "Toko",
+            "Show transcript": "Jereo ny transcript",
+            "Show chapters": "Asehoy toko",
+            "Show stats": "Asehoy ny antontan'isa",
+            "Hide stats": "Afeno ny antontan'isa",
+                       "timeline-help": "Safidio ny zavatra tiana ao amin'ny lisitra hanehoana ny filaharan'ny fitsabahana samihafa (VOD sy ny famerenan-dahatsary ihany).",
+            Metadata: "Metadata",
+            Summary: "Famintinana",
+            Highlights: "Misongadina"
+        }
     }
 }
```

## Add support for multilingue captions
mars 2024

Double changements de captions

=> Find all captions

=> Check if one is active

=> Utiliser les fonctions captions de usePlayer

setCaptions, getCaptionsList, getCurrentCaptions, setCurrentCaptions,

Ajouter captionsTracks, currentCaptionsTrack

### Changes

```
% git status
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   README.md
	modified:   src/js/hooks/useExtendedPlayer.js
	modified:   static/playlist.json

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	static/metadata/captions_pressconf_es.vtt
	static/metadata/faai_20240312_201_02_en.vtt
	static/metadata/faai_20240312_201_02_es.vtt
	static/metadata/faai_20240312_201_02_fl.vtt
	static/metadata/faai_20240312_201_02_fr.vtt
```

## Cacher la playlist selon config
20240430

Utilisation de l'option enablePlaylist de la config...

### Changes

```
% git status
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   README.md
	modified:   src/css/layout.scss
	modified:   src/js/components/ExtendedPlayer.js
	modified:   static/moduleVariable.json
```

### Diff

* moduleVariable

Pour les tests, passer enablePlaylist à false

```
    "enablePlaylist": false,
```

* layout.scss

Ajouter la classe no-playlist, définir comme une grille à 2 colonnes

```
    &.no-playlist {
        grid-template-columns: 1fr 1fr;
        .player {
            grid-column: 1 / span 2;
            grid-row: 1;
        }
    }


    .player-wrapper.no-playlist {
        grid-template-columns: 1fr 1fr;
        .player {
            grid-column: 1 / span 2;
            grid-row: 1;
        }
        .under-player {
            grid-column: 1 / span 2;
            grid-row: 3 /span 1;
        }
        .footer {
            grid-column: 1 / span 2;
            grid-row: 4 /span 1;
        }
    }
```

* Extended player

```
            if(!config.enablePlaylist) {
                tmpClass = tmpClass + " no-playlist"
            }

                    {
                        config.enablePlaylist &&
                        <div className="sidebar">
                            <Sidebar />
                        </div>
                    }
```

## Shares
20240617

Il faut pouvoir gérer les shares...

ref: https://docs.jwplayer.com/players/reference/sharing-config-ref

Voici un exemple de config

```
    "sharing": {
        "sites": ["reddit", "facebook", "twitter"]
    }
```

* Modification de la config moduleVariable.json

On ajoute les 3 dernières lignes...

```
{
    "defaultLang": "en",
    "availableLang": ["en", "fr", "es", "zh", "ru",  "ar",  "hi",  "pt"],
    "enablePlaylist": true,
    "playlistFile": "playlist.json",
    "enableNetwork": true,
    "enableWebSocket": true,
	"enableLanguages": true,
    "enableFaces": true,
    "enableTranscript": true,
    "enableCountries": true,
    "enableIntro": true,
    "enableDocuments": true,
    "enableSynthes": true,
    "enableCustomMenus": true,
    "enableSummary": true,
    "enableHighlights": true,
    "enableShare": true,
    "shareList": ["facebook", "twitter", "email", "linkedin", "pinterest"],
    "shareLink": ""
}
```

### Changes

```
% git status
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   README.md
	modified:   package-lock.json
	modified:   src/js/hooks/useConfig.js
	modified:   src/js/hooks/useExtendedPlayer.js
	modified:   static/moduleVariable.json
```

### Changes
20250312

Mise à jour du style, intégration overlays Julien

```
$ git status
Sur la branche main
Votre branche est à jour avec 'origin/main'.

Modifications qui ne seront pas validées :
  (utilisez "git add <fichier>..." pour mettre à jour ce qui sera validé)
  (utilisez "git restore <fichier>..." pour annuler les modifications dans le répertoire de travail)
	modifié :         src/css/overlays.scss
	modifié :         src/css/styles.scss
	modifié :         src/index.html
	modifié :         static/moduleVariable.json
	modifié :         static/overlays.json
	modifié :         static/playlist.json

Fichiers non suivis:
  (utilisez "git add <fichier>..." pour inclure dans ce qui sera validé)
	static/20250228_moduleVariable.json
	static/20250228_overlays.json
	static/20250228_playlist.json
```
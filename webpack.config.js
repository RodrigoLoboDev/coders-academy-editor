const path = require('path');
const webpack = require('webpack');

// Plugins
const CopyWebpackPlugin = require('copy-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');

const ScratchWebpackConfigBuilder = require('scratch-webpack-configuration');

// const STATIC_PATH = process.env.STATIC_PATH || '/static';

const commonHtmlWebpackPluginOptions = {
    // Google Tag Manager ID
    // Looks like 'GTM-XXXXXXX'
    gtm_id: process.env.GTM_ID || '',

    // Google Tag Manager env & auth info for alterative GTM environments
    // Looks like '&gtm_auth=0123456789abcdefghijklm&gtm_preview=env-00&gtm_cookies_win=x'
    // Taken from the middle of: GTM -> Admin -> Environments -> (environment) -> Get Snippet
    // Blank for production
    gtm_env_auth: process.env.GTM_ENV_AUTH || ''
};

const baseConfig = new ScratchWebpackConfigBuilder(
    {
        rootPath: path.resolve(__dirname),
        enableReact: true,
        shouldSplitChunks: false,
        publicPath: 'auto'
    })
    .setTarget('browserslist')
    .merge({
        output: {
            assetModuleFilename: 'static/assets/[name].[hash][ext][query]',
            library: {
                name: 'GUI',
                type: 'umd2'
            }
        },
        resolve: {
            fallback: {
                Buffer: require.resolve('buffer/'),
                stream: require.resolve('stream-browserify')
            }
        }
    })
    .addModuleRule({
        // Recorta las traducciones de scratch-l10n a pocos idiomas, solo donde el import lleva
        // `?subset` (reproductor de /jugar/:id). Ver scripts/l10n-subset-loader.js.
        test: /scratch-l10n[\\/]locales[\\/].*-msgs\.js$/,
        resourceQuery: /subset/,
        enforce: 'pre',
        use: path.resolve(__dirname, 'scripts/l10n-subset-loader.js')
    })
    .addModuleRule({
        test: /\.(svg|png|wav|mp3|gif|jpg)$/,
        resourceQuery: /^$/, // reject any query string
        type: 'asset' // let webpack decide on the best type of asset
    })
    .addPlugin(new webpack.DefinePlugin({
        'process.env.DEBUG': Boolean(process.env.DEBUG),
        'process.env.GA_ID': `"${process.env.GA_ID || 'UA-000000-01'}"`,
        'process.env.GTM_ENV_AUTH': `"${process.env.GTM_ENV_AUTH || ''}"`,
        'process.env.GTM_ID': process.env.GTM_ID ? `"${process.env.GTM_ID}"` : null,
        // API privada de Coders Academy (apps/api). Sin prefijo NEXT_PUBLIC_ porque esto no es
        // Next.js — es la misma idea que las env vars NEXT_PUBLIC_API_URL del resto del monorepo.
        'process.env.API_URL': `"${process.env.API_URL || 'http://localhost:3001/api/v1'}"`
        // ACCESS_CODE (Fase 2) sacado acá — Fase 6: hallazgo de la auditoría de seguridad, ese
        // valor fijo (con fallback hardcodeado) quedaba de conocimiento público en este repo
        // (AGPL). Reemplazado por un código rotativo validado contra la API, ver
        // access-gate.jsx/editor-access-code-session.js.
    }))
    .addPlugin(new CopyWebpackPlugin({
        patterns: [
            {
                from: 'node_modules/scratch-blocks/media',
                to: 'static/blocks-media/default'
            },
            {
                from: 'node_modules/scratch-blocks/media',
                to: 'static/blocks-media/high-contrast'
            },
            {
                // overwrite some of the default block media with high-contrast versions
                // this entry must come after copying scratch-blocks/media into the high-contrast directory
                from: 'src/lib/themes/high-contrast/blocks-media',
                to: 'static/blocks-media/high-contrast',
                force: true
            },
            {
                context: 'node_modules/scratch-vm/dist/web',
                from: 'extension-worker.{js,js.map}',
                noErrorOnMissing: true
            },
            {
                // scratch-storage carga este worker en runtime desde 'chunks/fetch-worker.<hash>.js'
                // (ver dist/web/scratch-storage.js) — sin copiarlo, el archivo no existe en el build
                // estático y el navegador recibe el index.html del rewrite de SPA en su lugar
                // (Vercel), que al ejecutarse como JS tira "Unexpected token '<'". No se notaba en
                // el dev server local porque ahí webpack sirve node_modules igual sin este paso.
                context: 'node_modules/scratch-storage/dist/web/chunks',
                from: 'fetch-worker.*.js',
                to: 'chunks/',
                noErrorOnMissing: true
            }
        ]
    }));

if (!process.env.CI) {
    baseConfig.addPlugin(new webpack.ProgressPlugin());
}

// build the shipping library in `dist/`
const distConfig = baseConfig.clone()
    .merge({
        entry: {
            'scratch-gui': path.join(__dirname, 'src/index.js')
        },
        output: {
            path: path.resolve(__dirname, 'dist')
        }
    })
    .addExternals(['react', 'react-dom'])
    .addPlugin(
        new CopyWebpackPlugin({
            patterns: [
                {
                    from: 'src/lib/libraries/*.json',
                    to: 'libraries',
                    flatten: true
                }
            ]
        })
    );

// Los entries blocksonly/compatibilitytesting/player son herramientas internas de dev de
// `scratch-gui` que no se sirven en producción. Cada uno es un bundle de ~19 MB que Terser minifica
// con su source map — compilarlos en el build de producción llevaba el pico de memoria a ~8.6 GB
// y Vercel mataba el proceso (SIGKILL, OOM). Siguen disponibles en `npm start`.
const buildDevTools = process.env.NODE_ENV !== 'production';

// build the examples and debugging tools in `build/`
const buildConfig = baseConfig.clone()
    .enableDevServer(process.env.PORT || 8601)
    .merge({
        // Fase 5 — la vista pública /jugar/:projectId no usa react-router: render-gui.jsx lee
        // window.location.pathname en el primer render. Sin este fallback, abrir esa URL directo
        // (o refrescarla) en el dev server tira 404 porque no existe ningún archivo real en esa
        // ruta — el mismo criterio va a hacer falta en Vercel (Fase 7, rewrite a index.html).
        devServer: {
            historyApiFallback: true
        },
        entry: {
            gui: './src/playground/index.jsx',
            // 29/11/2026 — reproductor liviano de /jugar/:id (ver playground/jugar.jsx).
            jugar: './src/playground/jugar.jsx',
            ...(buildDevTools ? {
                blocksonly: './src/playground/blocks-only.jsx',
                compatibilitytesting: './src/playground/compatibility-testing.jsx',
                player: './src/playground/player.jsx'
            } : {})
        },
        output: {
            path: path.resolve(__dirname, 'build')
        }
    })
    .addPlugin(new HtmlWebpackPlugin({
        ...commonHtmlWebpackPluginOptions,
        chunks: ['gui'],
        template: 'src/playground/index.ejs',
        // Sesión 32 (pendiente), cerrado acá — mismo criterio de nombre que el resto de las apps
        // (apps/actividades: "Coders Academy — Actividades", apps/web: "Coders Academy"). Los
        // otros 3 entries (blocksonly/compatibilitytesting/player) son herramientas internas de
        // dev, no se sirven en producción — quedan con su título descriptivo tal cual estaba.
        title: 'Coders Academy — Crear'
    }))
    .addPlugin(new HtmlWebpackPlugin({
        ...commonHtmlWebpackPluginOptions,
        chunks: ['jugar'],
        filename: 'jugar.html',
        template: 'src/playground/index.ejs',
        title: 'Coders Academy — Crear'
    }))
    .addPlugin(new CopyWebpackPlugin({
        patterns: [
            {
                from: 'static',
                to: 'static'
            },
            {
                from: 'extensions/**',
                to: 'static',
                context: 'src/examples'
            }
        ]
    }));

if (buildDevTools) {
    buildConfig
        .addPlugin(new HtmlWebpackPlugin({
            ...commonHtmlWebpackPluginOptions,
            chunks: ['blocksonly'],
            filename: 'blocks-only.html',
            template: 'src/playground/index.ejs',
            title: 'Coders Academy Editor: Blocks Only Example'
        }))
        .addPlugin(new HtmlWebpackPlugin({
            ...commonHtmlWebpackPluginOptions,
            chunks: ['compatibilitytesting'],
            filename: 'compatibility-testing.html',
            template: 'src/playground/index.ejs',
            title: 'Coders Academy Editor: Compatibility Testing'
        }))
        .addPlugin(new HtmlWebpackPlugin({
            ...commonHtmlWebpackPluginOptions,
            chunks: ['player'],
            filename: 'player.html',
            template: 'src/playground/index.ejs',
            title: 'Coders Academy Editor: Player Example'
        }));
}

// Skip building `dist/` unless explicitly requested
// It roughly doubles build time and isn't needed for `scratch-gui` development
// If you need non-production `dist/` for local dev, such as for `scratch-www` work, you can run something like:
// `BUILD_MODE=dist npm run build`
// A diferencia del original, `NODE_ENV=production` ya no lo activa: `dist/` es el paquete npm
// de `scratch-gui` (librería para scratch-www), esta app no lo usa — Vercel solo sirve `build/`.
// Compilar las dos configs a la vez duplicaba el pico de memoria y el build de Vercel moría
// con SIGKILL (OOM).
const buildDist = process.env.BUILD_MODE === 'dist';

module.exports = buildDist ?
    [buildConfig.get(), distConfig.get()] :
    buildConfig.get();

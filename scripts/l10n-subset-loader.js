/*
 * 29/11/2026 — loader de webpack que recorta un archivo de traducciones de scratch-l10n
 * (`locales/*-msgs.js`, `export default {<idioma>: {...}}`) a unos pocos idiomas. Solo se aplica a los
 * imports que llevan `?subset` en la ruta (ver webpack.config.js), o sea al reproductor de
 * `/jugar/:id`: el editor sigue cargando todos los idiomas. Sin esto, el reproductor descargaba
 * ~4,4 MB de traducciones de 60 idiomas que nunca muestra (el idioma sale del navegador y los textos
 * del reproductor son pocos: cargando, pantalla completa, errores).
 */
const KEEP_LOCALES = ['en', 'es', 'es-419'];

module.exports = function l10nSubsetLoader (source) {
    const literal = source.replace(/^[\s\S]*?export\s+default\s+/, '').replace(/;\s*$/, '');
    // El archivo es generado por scratch-l10n y su contenido es un objeto literal (JSON), no código.
    const all = JSON.parse(literal);
    const subset = {};
    KEEP_LOCALES.forEach(locale => {
        if (all[locale]) subset[locale] = all[locale];
    });
    return `export default ${JSON.stringify(subset)};`;
};

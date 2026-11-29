/*
 * 29/11/2026 — loader de webpack que recorta un archivo de traducciones de scratch-l10n
 * (`locales/*-msgs.js`, `export default {<idioma>: {...}}`) a inglés y español (`es` = español de
 * España; `es-419`, el latinoamericano, queda afuera a pedido de Rodrigo). Decisión de producto: la
 * academia solo usa esos dos idiomas y los otros ~58 pesaban ~4,4 MB sin comprimir en cada carga.
 * Para volver a ofrecer un idioma, agregarlo a KEEP_LOCALES (y revisar `supportedLocales` en
 * src/reducers/locales.js, que sale de las claves que quedan).
 */
const KEEP_LOCALES = ['en', 'es'];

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

// Preprocesamiento para produccion.
// IMPORTANTE: estas reglas son identicas a las del laboratorio
// (proyecto_pln/js/preprocesar.js). Si cambian aqui, tambien deben
// cambiar alla, porque el modelo aprendio a leer las preguntas asi.

const STOPWORDS = new Set([
    "a", "al", "algo", "algun", "alguna", "algunas", "algunos", "como", "con",
    "cual", "cuales", "cualquier", "de", "del", "desde", "el", "ella", "ellas",
    "ellos", "en", "es", "esta", "estaba", "estan", "estas", "este", "estos",
    "esto", "fue", "han", "hasta", "hay", "la", "las", "le", "les", "lo", "los",
    "me", "mi", "mis", "muy", "nos", "o", "para", "pero", "por", "que", "se",
    "si", "sin", "sobre", "son", "su", "sus", "te", "tu", "tus", "un", "una",
    "unas", "unos", "usted", "ustedes", "y", "ya"
]);

function normalizar(texto) {
    return texto
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9ñ\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function tokenizar(texto) {
    if (!texto) return [];
    return texto.split(" ").filter(token => token.length > 0);
}

function eliminarStopwords(tokens) {
    return tokens.filter(token => !STOPWORDS.has(token));
}

function preprocesar(texto) {
    const normalizado = normalizar(texto);
    const tokens = tokenizar(normalizado);
    const tokensLimpios = eliminarStopwords(tokens);

    return {
        original: texto,
        normalizado,
        tokens,
        tokensLimpios
    };
}

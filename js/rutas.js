// Traduce un dominio a una pagina concreta del sitio.
// La red neuronal solo predice el dominio; JavaScript decide que archivo abrir.

const RUTAS_DOMINIO = {
    servicios: "servicios.html",
    casos: "casos.html",
    nosotros: "nosotros.html",
    contacto: "contacto.html"
};

const UMBRAL_NAVEGACION = 0.60;

function obtenerRutaDominio(dominio) {
    return RUTAS_DOMINIO[dominio] ?? null;
}

function puedeNavegar(resultado) {
    return (
        resultado &&
        resultado.dominio &&
        (resultado.confianza >= UMBRAL_NAVEGACION || resultado.criterio === "respaldo_lexico") &&
        obtenerRutaDominio(resultado.dominio)
    );
}

function navegarADominio(dominio) {
    const ruta = obtenerRutaDominio(dominio);

    if (!ruta) {
        throw new Error(
            `No existe una pagina configurada para: ${dominio}`
        );
    }

    window.location.href = ruta;
}

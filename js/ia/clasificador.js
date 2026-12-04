// Capa de IA: carga el modelo exportado, el vocabulario y la configuracion,
// y expone la funcion que clasifica una pregunta del visitante.
// Este archivo NO conoce las rutas del sitio ni redirige a ninguna pagina.

let modeloClinica = null;
let vocabularioClinica = [];
let configuracionClinica = null;
let metadataClinica = null;
let indiceVocabulario = new Map();

const RUTA_MODELO = "ia/clasificador-dominios/model.json?v=unit4-chat-4";
const RUTA_VOCABULARIO = "ia/clasificador-dominios/vocabulario.json?v=unit4-chat-4";
const RUTA_CONFIGURACION = "ia/clasificador-dominios/configuracion.json?v=unit4-chat-4";
const RUTA_METADATA = "ia/clasificador-dominios/metadata.json?v=unit4-chat-4";

async function cargarJSON(ruta, nombre) {
    const respuesta = await fetch(ruta);

    if (!respuesta.ok) {
        throw new Error(
            `No fue posible cargar ${nombre}. HTTP ${respuesta.status}`
        );
    }

    return respuesta.json();
}

function conTiempoLimite(promesa, nombre, milisegundos = 20000) {
    let temporizador;
    const limite = new Promise((_, reject) => {
        temporizador = setTimeout(
            () => reject(new Error(`Tiempo agotado al cargar ${nombre}.`)),
            milisegundos
        );
    });
    return Promise.race([promesa, limite]).finally(() => clearTimeout(temporizador));
}

async function cargarClasificador() {
    actualizarEstado("Cargando el modelo de la clínica…");

    try {
        const [modelo, vocabulario, configuracion, metadata] = await Promise.all([
            conTiempoLimite(
                tf.setBackend("cpu").then(() => tf.ready()).then(() => tf.loadLayersModel(RUTA_MODELO)),
                "model.json y weights.bin"
            ),
            conTiempoLimite(cargarJSON(RUTA_VOCABULARIO, "vocabulario.json"), "vocabulario.json"),
            conTiempoLimite(cargarJSON(RUTA_CONFIGURACION, "configuracion.json"), "configuracion.json"),
            conTiempoLimite(cargarJSON(RUTA_METADATA, "metadata.json"), "metadata.json")
        ]);

        modeloClinica = modelo;
        vocabularioClinica = vocabulario;
        configuracionClinica = configuracion;
        metadataClinica = metadata;

        if (!Array.isArray(vocabularioClinica) || !Array.isArray(configuracionClinica.dominios) ||
            !Number.isInteger(configuracionClinica.entrada) ||
            configuracionClinica.entrada !== vocabularioClinica.length) {
            throw new Error(
                "El vocabulario no coincide con la dimension de entrada."
            );
        }

        const formaEntrada = modeloClinica.inputs[0].shape;
        const formaSalida = modeloClinica.outputs[0].shape;
        if (formaEntrada[1] !== vocabularioClinica.length ||
            formaSalida[formaSalida.length - 1] !== configuracionClinica.dominios.length) {
            throw new Error("La arquitectura exportada no coincide con su vocabulario o dominios.");
        }
        if (metadataClinica.vocabulario_size !== vocabularioClinica.length ||
            metadataClinica.representacion !== configuracionClinica.representacion ||
            metadataClinica.dominios.join("|") !== configuracionClinica.dominios.join("|")) {
            throw new Error("metadata.json no corresponde a la configuración y vocabulario cargados.");
        }

        indiceVocabulario = new Map();
        vocabularioClinica.forEach((palabra, posicion) => {
            indiceVocabulario.set(palabra, posicion);
        });

        actualizarEstado("Asistente listo.");
        habilitarInterfaz();

    } catch (error) {
        console.error(error);
        actualizarEstado(`No se pudo cargar el modelo. ${error.message} Revisa que la app esté servida por HTTP.`);
    }
}

// Bag of Words binario: 1 si la palabra aparece, 0 si no.
function vectorizarPregunta(tokens) {
    const vector = new Array(vocabularioClinica.length).fill(0);

    tokens.forEach(token => {
        const posicion = indiceVocabulario.get(token);

        if (posicion !== undefined) {
            vector[posicion] = 1;
        }
    });

    return vector;
}

// Respaldo léxico para consultas claras. Se usa cuando el modelo no reconoce
// palabras o tiene baja confianza, y permite que frases legítimas con
// sinónimos fuera del vocabulario (consulta, turno, dolor) sí se resuelvan.
function dominioPorIndicadores(tokens, dominioPredicho) {
    const palabras = new Set(tokens);
    const coincide = lista => lista.some(palabra => palabras.has(palabra));
    const indicadores = {
        contacto: ["telefono", "whatsapp", "correo", "email", "direccion", "ubicacion", "ubicados", "horario", "hora", "agendar", "agenda", "cita", "citas", "consulta", "consultar", "turno", "reservar", "reservacion", "solicitar", "pedir", "programar", "contacto", "contactar", "llegar", "abren", "cierran", "abierto", "atencion", "urgencia", "emergencia", "dolor", "duele", "urgente", "valoracion", "revision", "chequeo", "lastime", "lastimar", "golpe", "fractura", "sangra", "hinchada", "inflamacion", "infeccion"],
        casos: ["caso", "casos", "clinico", "clinicos", "antes", "despues", "galeria", "imagenes", "fotos", "testimonios", "resultados", "trabajos", "terminados", "exito"],
        servicios: ["tratamiento", "tratamientos", "servicio", "servicios", "limpieza", "blanqueamiento", "blanquear", "ortodoncia", "brackets", "frenos", "endodoncia", "conducto", "implante", "implantes", "extraccion", "extraer", "sacar", "resina", "resinas", "empaste", "empastes", "caries", "corona", "protesis", "puente", "ninos", "infantil", "rehabilitacion"],
        nosotros: ["doctora", "doctor", "dentista", "dentistas", "quien", "quienes", "equipo", "historia", "experiencia", "especialidad", "especialista", "personal", "trayectoria", "estudio", "curriculum", "nombre"]
    };

    // Si el modelo ya tiene apoyo suficiente, su decisión permanece intacta.
    if (dominioPredicho && coincide(indicadores[dominioPredicho] || [])) {
        return dominioPredicho;
    }
    for (const dominio of ["contacto", "casos", "servicios", "nosotros"]) {
        if (coincide(indicadores[dominio])) return dominio;
    }
    return null;
}

async function clasificarPregunta(texto) {
    if (!modeloClinica) {
        throw new Error("El modelo todavia no esta cargado.");
    }

    const procesamiento = preprocesar(texto);
    const tokens = procesamiento.tokensLimpios;
    const vector = vectorizarPregunta(tokens);

    const palabrasReconocidas = tokens.filter(token => indiceVocabulario.has(token));
    const palabrasDesconocidas = tokens.filter(token => !indiceVocabulario.has(token));

    // Respaldo léxico: resuelve sinónimos fuera del vocabulario aunque el
    // modelo no los conozca.
    const respaldoGlobal = dominioPorIndicadores(tokens, null);

    // Sin palabras reconocidas, se usa el respaldo léxico o se abstiene.
    if (palabrasReconocidas.length === 0) {
        if (respaldoGlobal) {
            return {
                dominio: respaldoGlobal,
                confianza: 0,
                probabilidades: [],
                procesamiento,
                motivo: "clasificado",
                criterio: "respaldo_lexico",
                palabrasDesconocidas: tokens
            };
        }
        return {
            dominio: null,
            confianza: 0,
            probabilidades: [],
            procesamiento,
            motivo: "fuera_de_distribucion",
            palabrasDesconocidas: tokens
        };
    }

    const tensorEntrada = tf.tensor2d([vector], [1, vocabularioClinica.length]);
    let prediccion = null;

    try {
        prediccion = modeloClinica.predict(tensorEntrada);
        const probabilidades = Array.from(await prediccion.data());

        if (probabilidades.length !== configuracionClinica.dominios.length ||
            probabilidades.some(valor => !Number.isFinite(valor))) {
            throw new Error("El modelo devolvio una salida invalida.");
        }

        let posicionMayor = 0;
        for (let i = 1; i < probabilidades.length; i++) {
            if (probabilidades[i] > probabilidades[posicionMayor]) {
                posicionMayor = i;
            }
        }

        const dominioPredicho = configuracionClinica.dominios[posicionMayor];
        const confianza = probabilidades[posicionMayor];

        // Filtro OOD por cobertura sobre las consultas de referencia.
        let coberturaReferencia = 1;
        if (palabrasDesconocidas.length > 0) {
            const palabrasConsulta = new Set(tokens);
            coberturaReferencia = Math.max(0, ...configuracionClinica.consultasReferencia
                .filter(referencia => referencia.dominio === dominioPredicho)
                .map(referencia => {
                    const palabrasReferencia = new Set(
                        preprocesar(referencia.texto).tokensLimpios
                    );
                    let coincidencias = 0;
                    palabrasConsulta.forEach(palabra => {
                        if (palabrasReferencia.has(palabra)) coincidencias++;
                    });
                    return coincidencias / Math.max(1, palabrasConsulta.size);
                }));

            if (coberturaReferencia < configuracionClinica.umbralCoberturaDominio) {
                // Antes de abstenerse, dar chance al respaldo léxico.
                const respaldo = dominioPorIndicadores(tokens, dominioPredicho);
                if (respaldo) {
                    return {
                        dominio: respaldo,
                        confianza,
                        probabilidades,
                        procesamiento,
                        motivo: "clasificado",
                        criterio: "respaldo_lexico",
                        palabrasDesconocidas,
                        coberturaReferencia
                    };
                }
                return {
                    dominio: null,
                    confianza,
                    probabilidades,
                    procesamiento,
                    motivo: "fuera_de_distribucion",
                    palabrasDesconocidas,
                    coberturaReferencia
                };
            }
        }

        const dominioRespaldo = confianza < 0.60
            ? dominioPorIndicadores(tokens, dominioPredicho)
            : null;
        const dominioFinal = dominioRespaldo || dominioPredicho;

        return {
            dominio: dominioFinal,
            confianza,
            probabilidades,
            procesamiento,
            motivo: "clasificado",
            criterio: dominioRespaldo ? "respaldo_lexico" : "modelo",
            palabrasDesconocidas,
            coberturaReferencia
        };

    } finally {
        tensorEntrada.dispose();

        if (prediccion) {
            prediccion.dispose();
        }
    }
}

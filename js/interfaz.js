// Interfaz conversacional del sitio. El modelo clasifica el dominio y este
// módulo presenta contenido de la clínica, recomendaciones y navegación.

const formulario = document.getElementById("formularioConsulta");
const inputPregunta = document.getElementById("pregunta");
const botonConsultar = document.getElementById("botonConsultar");
const botonVoz = document.getElementById("botonVoz");
const estado = document.getElementById("estado");
const conversacion = document.getElementById("conversacion");
const tituloDinamico = document.getElementById("tituloDinamico");
const contenidoDinamico = document.getElementById("contenidoDinamico");
const recomendaciones = document.getElementById("recomendaciones");
const reconocimientoDisponible = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

const CONTENIDO = {
    servicios: {
        titulo: "Tratamientos dentales",
        resumen: "La clínica presenta opciones de atención dental general, estética y restaurativa. El tratamiento adecuado se define con una valoración profesional.",
        ruta: "servicios.html",
        relacionadas: ["¿Hacen limpieza dental?", "¿Tienen ortodoncia?", "¿Colocan implantes dentales?"],
        detalles: [
            ["Limpieza dental", "Eliminación de sarro y placa para ayudar a mantener las encías sanas.", ["limpieza", "higiene", "sarro", "placa"]],
            ["Blanqueamiento", "Aclaramiento dental con valoración y supervisión profesional.", ["blanqueamiento", "blanquear", "manchas"]],
            ["Ortodoncia", "Brackets y opciones para alinear la sonrisa.", ["ortodoncia", "brackets", "frenos", "alinear"]],
            ["Endodoncia", "Tratamiento de conducto para atender piezas dentales dañadas.", ["endodoncia", "conducto"]],
            ["Implantes", "Alternativa para reemplazar piezas dentales perdidas.", ["implante", "implantes"]],
            ["Extracciones", "Retiro de muelas o dientes cuando la valoración lo indica.", ["extraccion", "muela", "sacar"]],
            ["Resinas y empastes", "Reparación de caries con materiales estéticos.", ["resina", "empaste", "caries"]],
            ["Atención infantil", "Cuidado dental orientado a niñas y niños.", ["ninos", "infantil", "hijos", "bebe"]]
        ]
    },
    casos: {
        titulo: "Casos clínicos",
        resumen: "El sitio muestra ejemplos de blanqueamiento, ortodoncia e implante. La información se presenta sin nombres de pacientes.",
        ruta: "casos.html",
        relacionadas: ["¿Tienen fotos de antes y después?", "Quiero conocer al equipo", "¿Qué tratamientos ofrecen?"],
        detalles: [
            ["Blanqueamiento en dos sesiones", "Caso descrito en el sitio: limpieza profunda y dos sesiones para aclarar manchas.", ["blanqueamiento", "manchas", "cafe"]],
            ["Ortodoncia", "Caso descrito en el sitio: corrección de apiñamiento y mordida con brackets.", ["ortodoncia", "brackets", "mordida"]],
            ["Implante unitario", "Caso descrito en el sitio: sustitución de un molar con implante y corona.", ["implante", "molar", "corona"]]
        ]
    },
    nosotros: {
        titulo: "Conoce a la clínica",
        resumen: "La Dra. Janet Maldonado es cirujana dentista con más de 12 años de experiencia y especialidad en ortodoncia y rehabilitación oral. El equipo de apoyo acompaña desde la cita hasta el tratamiento.",
        ruta: "nosotros.html",
        relacionadas: ["¿Quién es la doctora?", "¿Qué especialidad tiene?", "¿Cómo agendo una cita?"],
        detalles: [["Atención personal", "La clínica busca explicar cada tratamiento y acompañar al paciente durante su atención.", ["doctora", "dentista", "equipo", "historia", "experiencia", "especialidad"]]]
    },
    contacto: {
        titulo: "Contacto y citas",
        resumen: "Puedes comunicarte al 55 1234 5678 o escribir a contacto@clinicamaldonado.mx. El sitio indica atención de lunes a viernes de 9:00 a 19:00 y sábados de 9:00 a 14:00.",
        ruta: "contacto.html",
        relacionadas: ["¿Cuál es su teléfono?", "¿Cuál es el horario?", "¿Dónde están ubicados?"],
        detalles: [["Agenda tu cita", "Consulta ubicación, horario y medios de contacto en la sección de contacto.", ["telefono", "whatsapp", "correo", "direccion", "ubicacion", "horario", "cita", "contacto"]]]
    }
};

function actualizarEstado(mensaje) {
    estado.textContent = mensaje;
}

function habilitarInterfaz() {
    inputPregunta.disabled = false;
    botonConsultar.disabled = false;
    botonVoz.disabled = !reconocimientoDisponible;
    inputPregunta.focus();
}

function agregarMensaje(texto, tipo) {
    const burbuja = document.createElement("div");
    burbuja.className = `mensaje mensaje-${tipo}`;
    burbuja.textContent = texto;
    conversacion.appendChild(burbuja);
    conversacion.scrollTop = conversacion.scrollHeight;
}

function palabrasDe(texto) {
    return preprocesar(texto).tokensLimpios;
}

function crearTarjeta(detalle, ruta) {
    const articulo = document.createElement("article");
    articulo.className = "recomendacion";
    const titulo = document.createElement("h3");
    titulo.textContent = detalle[0];
    const descripcion = document.createElement("p");
    descripcion.textContent = detalle[1];
    const enlace = document.createElement("a");
    enlace.href = ruta;
    enlace.className = "enlace-tarjeta";
    enlace.textContent = "Ver sección →";
    articulo.append(titulo, descripcion, enlace);
    return articulo;
}

function mostrarDominio(respuesta, pregunta) {
    const datos = CONTENIDO[respuesta.dominio];
    if (!datos) return;

    tituloDinamico.textContent = datos.titulo;
    contenidoDinamico.replaceChildren();

    if (respuesta.dominio === "servicios" || respuesta.dominio === "casos") {
        const tokens = new Set(palabrasDe(pregunta));
        const coincidencias = datos.detalles.filter(detalle =>
            detalle[2].some(palabra => tokens.has(palabra))
        );
        const seleccion = coincidencias.length ? coincidencias : datos.detalles;
        seleccion.forEach(detalle => contenidoDinamico.appendChild(crearTarjeta(detalle, datos.ruta)));
    } else {
        const resumen = document.createElement("article");
        resumen.className = "recomendacion recomendacion-destacada";
        const titulo = document.createElement("h3");
        titulo.textContent = datos.titulo;
        const texto = document.createElement("p");
        texto.textContent = datos.resumen;
        const enlace = document.createElement("a");
        enlace.href = datos.ruta;
        enlace.className = "enlace-tarjeta";
        enlace.textContent = "Ver sección →";
        resumen.append(titulo, texto, enlace);
        contenidoDinamico.appendChild(resumen);
    }

    recomendaciones.replaceChildren();
    const etiqueta = document.createElement("p");
    etiqueta.className = "etiqueta";
    etiqueta.textContent = "También puede interesarte";
    recomendaciones.appendChild(etiqueta);
    datos.relacionadas.forEach(texto => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "chip-recomendacion";
        boton.textContent = texto;
        boton.addEventListener("click", () => {
            inputPregunta.value = texto;
            formulario.requestSubmit();
        });
        recomendaciones.appendChild(boton);
    });
    recomendaciones.classList.remove("oculto");
}

function mensajePara(respuesta, pregunta) {
    if (respuesta.dominio === "servicios" && /precio|cuesta|costo|vale/.test(palabrasDe(pregunta).join(" "))) {
        return "Puedo orientarte sobre los tratamientos, pero el sitio no publica precios. Para una cotización es necesaria una valoración; consulta la sección de contacto para agendar.";
    }
    const mensajes = {
        servicios: "Encontré información sobre los servicios de la clínica. Te muestro opciones relacionadas abajo.",
        casos: "Encontré casos clínicos publicados por la clínica. Te muestro los ejemplos relacionados.",
        nosotros: "Aquí tienes información de la doctora y del equipo de la clínica.",
        contacto: "Te comparto los medios y horarios de contacto que aparecen en el sitio."
    };
    return mensajes[respuesta.dominio] || "Puedo ayudarte con servicios, casos, información de la clínica o contacto.";
}

async function consultar(pregunta) {
    const texto = pregunta.trim();
    if (!texto) {
        actualizarEstado("Escribe una consulta para comenzar.");
        return;
    }

    agregarMensaje(texto, "usuario");
    inputPregunta.value = "";
    botonConsultar.disabled = true;
    tituloDinamico.textContent = "Tu salud dental en buenas manos";
    const introduccion = document.createElement("article");
    introduccion.className = "recomendacion";
    const introduccionTitulo = document.createElement("h3");
    introduccionTitulo.textContent = "Explora la clínica";
    const introduccionTexto = document.createElement("p");
    introduccionTexto.textContent = "Pregunta por tratamientos, casos clínicos, el equipo o cómo agendar una cita.";
    introduccion.append(introduccionTitulo, introduccionTexto);
    contenidoDinamico.replaceChildren(introduccion);
    recomendaciones.replaceChildren();
    recomendaciones.classList.add("oculto");
    actualizarEstado("Analizando con el modelo de la clínica…");

    try {
        const respuesta = await clasificarPregunta(texto);
        console.log("Predicción del modelo:", respuesta);

        if (respuesta.motivo === "fuera_de_distribucion") {
            agregarMensaje("No pude relacionar esa consulta con la clínica. Prueba con servicios, casos clínicos, la doctora o contacto.", "asistente");
            actualizarEstado("Consulta fuera de los temas conocidos; el modelo se abstuvo.");
            return;
        }

        if (!puedeNavegar(respuesta)) {
            agregarMensaje("No tengo suficiente confianza para identificar el tema. ¿Puedes reformular la pregunta?", "asistente");
            actualizarEstado(`Confianza insuficiente (${(respuesta.confianza * 100).toFixed(1)} %). No se cambió la página.`);
            return;
        }

        mostrarDominio(respuesta, texto);
        agregarMensaje(mensajePara(respuesta, texto), "asistente");
        const respaldo = respuesta.criterio === "respaldo_lexico" ? " · tema confirmado por palabras clave" : "";
        actualizarEstado(`Tema: ${respuesta.dominio} · Confianza del modelo: ${(respuesta.confianza * 100).toFixed(1)} %${respaldo}`);
        document.querySelector(".contenido-inicio").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
        console.error(error);
        agregarMensaje("Ocurrió un problema al analizar la consulta. Inténtalo de nuevo.", "asistente");
        actualizarEstado("Error al procesar la consulta; revisa la conexión del modelo.");
    } finally {
        botonConsultar.disabled = false;
        inputPregunta.focus();
    }
}

formulario.addEventListener("submit", event => {
    event.preventDefault();
    consultar(inputPregunta.value);
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
    botonVoz.addEventListener("click", () => {
        const reconocimiento = new SpeechRecognition();
        reconocimiento.lang = "es-MX";
        reconocimiento.interimResults = false;
        reconocimiento.maxAlternatives = 1;
        botonVoz.disabled = true;
        actualizarEstado("Escuchando… habla ahora.");
        reconocimiento.onresult = event => {
            const transcripcion = event.results[0][0].transcript;
            inputPregunta.value = transcripcion;
            consultar(transcripcion);
        };
        reconocimiento.onerror = event => {
            actualizarEstado(event.error === "not-allowed" ? "Permite el micrófono en el navegador e inténtalo de nuevo." : "No pude entender el audio. Puedes escribir tu consulta.");
        };
        reconocimiento.onend = () => { botonVoz.disabled = false; };
        try { reconocimiento.start(); }
        catch (error) {
            console.error(error);
            botonVoz.disabled = false;
            actualizarEstado("No se pudo iniciar el micrófono. Escribe tu consulta.");
        }
    });
} else {
    botonVoz.disabled = true;
    botonVoz.title = "El reconocimiento de voz no está disponible en este navegador.";
    botonVoz.setAttribute("aria-label", "Reconocimiento de voz no disponible; escribe tu consulta");
}

cargarClasificador();

# Funcionalidad del clasificador de dominios — Clínica Dental

Sitio web de la Clínica Dental Dra. Janet Maldonado con un asistente que
clasifica consultas en lenguaje natural y responde con contenido del sitio.

## 1. Qué hace el sistema

El visitante escribe (o dicta por voz) una pregunta. El sistema:

1. Clasifica la consulta en uno de 4 dominios: servicios, casos, nosotros o contacto.
2. Muestra el contenido correspondiente del sitio, tarjetas y recomendaciones.
3. Si la consulta es ajena a la clínica o de baja confianza, se abstiene y pide reformular.

## 2. Arquitectura (sistema híbrido: IA + reglas)

Combina una red neuronal con reglas de respaldo, siguiendo los apuntes de la
Unidad 4 (sistemas híbridos: la IA interpreta el lenguaje variable y las
reglas controlan los casos claros).

| Componente | Descripción |
|---|---|
| Modelo IA | TensorFlow.js LayersModel, arquitectura `[86, 32, 4]`, Bag of Words binario, salida softmax |
| Vocabulario | 86 palabras, construido solo con los datos de entrenamiento |
| metadata.json | Documenta entrada, salidas, representación y arquitectura |
| configuracion.json | Dominios, umbral de cobertura (0.8) y 53 consultas de referencia |
| reporte_evaluacion.json | Pruebas funcionales y limitaciones |
| Respaldo léxico | Lista de palabras clave por dominio (reglas) |
| Interfaz | Chat conversacional, contenido dinámico, recomendaciones y voz |

## 3. Flujo de clasificación (paso a paso)

1. `preprocesar(texto)`: minúsculas, sin acentos, sin signos, tokenizar y quitar stopwords.
2. `vectorizarPregunta(tokens)`: Bag of Words binario (1 si la palabra está en el vocabulario).
3. Si no hay palabras reconocidas: se intenta el respaldo léxico; si no hay, se abstiene.
4. `modelo.predict()`: devuelve probabilidades por dominio y se toma la mayor.
5. Filtro OOD: si hay palabras fuera del vocabulario, se calcula la cobertura contra las consultas de referencia del dominio predicho. Si es menor a 0.8, se intenta el respaldo léxico; si no, se abstiene.
6. Si la confianza es menor a 0.60, el respaldo léxico puede confirmar o corregir el dominio.
7. La interfaz muestra el contenido del dominio, las recomendaciones y el estado.

## 4. Estado actual

- Dominios: servicios, casos, nosotros, contacto.
- Paquete exportado completo: `model.json`, `weights.bin`, `vocabulario.json`, `configuracion.json`, `metadata.json` y `reporte_evaluacion.json`.
- Pruebas funcionales del reporte: 7 ejecutadas, 7 aprobadas.
- Voz integrada con Web Speech API (es-MX).
- Mensaje especial para consultas de precio (se pide cotización por contacto).
- Repositorio: `Alan19250012/clinica-dental-pnl`. Despliegue: `clinica-dental-pnl.pages.dev`.

### Verificación reciente en navegador (2026-12-04)

| Consulta | Resultado |
|---|---|
| "necesito una consulta" | contacto (respaldo léxico) |
| "quisiera una consulta" | contacto (respaldo léxico) |
| "¿Cuánto cuesta una limpieza?" | servicios (86.0 %) |
| "¿Hacen limpieza dental?" | servicios (94.6 %) |
| "me duele una muela" | contacto (respaldo léxico) |
| "¿Venden pizza aquí?" | abstención |
| "¿Cuánto cuesta un coche?" | abstención |

## 5. Últimos cambios realizados

1. (2026-12-03) Paleta de colores a tonos verdes: verde esmeralda y verde menta (commit `353ddb0`).
2. (2026-12-03) Contenido e imágenes del sitio (`index.html`, `nosotros.html`, `servicios.html` e `img/`).
3. (2026-12-04) Corrección del respaldo léxico:
   - Se amplió la lista de palabras clave: consulta, consultar, turno, reservar, solicitar, pedir, valoracion, revision, chequeo y palabras de urgencia (dolor, duele, urgencia, emergencia, lastime, fractura, sangra, hinchada).
   - El respaldo léxico ahora se revisa ANTES de abstenerse, tanto en el caso de "sin palabras reconocidas" como en el filtro de cobertura.
   - Se quitaron palabras ambiguas (muela, muelas, diente, dientes) de servicios, para que "me duele una muela" vaya a contacto y no a servicios.

## 6. Cómo evitar que el chat diga "no puedo relacionar esa consulta"

El respaldo léxico ya cubre sinónimos comunes. Si aparece una consulta
legítima que sigue sin relacionarse, las opciones son:

1. Agregar la palabra clave al arreglo `indicadores` del dominio correcto en `js/ia/clasificador.js`.
2. Agregar la consulta al dataset y reentrenar el modelo (así entra al vocabulario).
3. Agregar una consulta de referencia en `configuracion.json` (sube la cobertura).

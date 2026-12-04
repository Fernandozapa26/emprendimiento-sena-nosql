# Registro E06 — Agregaciones y reportes verificables

## Información general

- Aprendiz: Fernando José Zapa Portillo.
- Institución: Servicio Nacional de Aprendizaje (SENA).
- Programa: Análisis y Desarrollo de Software.
- Fecha: 03/12/2026.
- MongoDB Server: 8.0.11.
- Mongosh: 2.5.3.
- Base de datos: emprendimiento_sena_s06.
- Escenarios: referencia, control y demostración.
- Repositorio: emprendimiento-sena-nosql.
- Rama: feat/semana-06-agregaciones.
- Commit: pendiente de publicación.

## 1. Continuidad de la Semana 5

Se utilizan los datos P05 de referencia proporcionados por el instructor en los archivos p05_asesorias.ejson.json y p05_iniciativas.ejson.json.

La información se carga en una base independiente para conservar la integridad de las bases de datos anteriores.

Como mejora propuesta se establece el tratamiento correcto de los límites temporales, utilizando un corte exclusivo y la zona horaria America/Bogota.

La prueba de regresión compara los operadores $lte y $lt para identificar la inclusión incorrecta de asesorías programadas exactamente en el instante del corte.

Esta prueba se realiza sobre la copia S06. La corrección específica del trabajo original P05 queda pendiente de verificación.

## 2. Objetivo del laboratorio

Desarrollar pipelines de agregación en MongoDB que permitan transformar documentos en reportes verificables para apoyar la gestión de la Unidad de Emprendimiento del SENA.

Los resultados deben contrastarse con predicciones independientes, conservar la unidad de análisis y aplicar criterios temporales consistentes.

Todos los datos utilizados son simulados.

## 3. Preparación del entorno

Se recuperó el funcionamiento del servidor local MongoDB utilizando el directorio de datos existente.

Se verificó la autenticación del usuario aprendiz_nosql y se asignaron permisos de lectura y escritura sobre la base emprendimiento_sena_s06, conservando los permisos anteriores.

La autenticación quedó habilitada.

### Datos cargados

| Escenario | Iniciativas | Asesorías |
|---|---:|---:|
| Referencia | 15 | 30 |
| Control | 2 | 8 |
| Demostración | 1 | 3 |
| Total | 18 | 41 |

Se cargaron 59 documentos mediante el script 01_preparar.js.

## 4. Fichas de indicadores

### R01 — Asesorías realizadas por mes y sector histórico

- Pregunta de negocio: ¿Cuántas asesorías se realizaron por mes y sector histórico?
- Fuente: colección de asesorías.
- Campo temporal: fecha_realizacion.
- Población: asesorías con estado realizada.
- Unidad: una asesoría.
- Inicio: 01/09/2026 a las 00:00, inclusive.
- Corte: 06/10/2026 a las 08:00, exclusivo.
- Zona horaria: America/Bogota.
- Agrupación: mes local y sector histórico.
- Orden: mes y sector ascendentes.
- Fórmula: suma de una unidad por asesoría.
- Denominador: no aplica.
- Ausencias: clasificar sectores ausentes como sin_sector.
- Salida: mes, sector y cantidad.
- Limitación: mide volumen de atención, no impacto institucional.

### R02 — Ranking de iniciativas

- Pregunta de negocio: ¿Cuáles son las cinco iniciativas con mayor cantidad de asesorías programadas o realizadas?
- Fuente: colecciones de asesorías e iniciativas.
- Campo temporal: fecha_programada.
- Población: asesorías programadas o realizadas.
- Unidad: una asesoría.
- Inicio: 01/09/2026 a las 00:00, inclusive.
- Corte: 06/10/2026 a las 08:00, exclusivo.
- Zona horaria: America/Bogota.
- Agrupación: identificador de iniciativa.
- Orden: cantidad descendente e identificador ascendente.
- Fórmula: suma de asesorías por iniciativa.
- Límite: cinco iniciativas.
- Denominador: no aplica.
- Ausencias: conservar referencias sin coincidencia.
- Salida: identificador, nombre actual, coincidencia y cantidad.
- Limitación: el volumen de asesorías no determina el éxito de una iniciativa.

### R03 — Asesorías pendientes vencidas

- Pregunta de negocio: ¿Cuáles asesorías programadas han superado su fecha de atención?
- Fuente: colección de asesorías.
- Campo temporal: fecha_programada.
- Población: asesorías programadas antes del corte.
- Unidad: una asesoría.
- Inicio: sin límite inferior.
- Corte: 06/10/2026 a las 08:00, exclusivo.
- Zona horaria: America/Bogota.
- Orden: fecha programada e identificador ascendentes.
- Fórmula: atraso en horas = (corte - fecha_programada) / 3600000.
- Denominador: no aplica.
- Ausencias: excluir fechas no válidas.
- Salida: identificador, iniciativa, fecha programada y atraso.
- Limitación: representa el estado de los datos al corte, sin reconstruir estados históricos.

### R04 — Duración promedio de asesorías

- Pregunta de negocio: ¿Cuál es la duración promedio de las asesorías realizadas con cierres válidos?
- Fuente: colección de asesorías.
- Campos temporales: fecha_realizacion y fecha_fin.
- Población: asesorías elegibles de R01 con cierre válido.
- Unidad: minutos por asesoría.
- Inicio: 01/09/2026 a las 00:00, inclusive.
- Corte de realización: 06/10/2026 a las 08:00, exclusivo.
- Zona horaria: America/Bogota.
- Condición de cierre: fecha_fin igual o posterior a fecha_realizacion e igual o anterior al corte.
- Fórmula individual: (fecha_fin - fecha_realizacion) / 60000.
- Fórmula promedio: suma de minutos / cantidad válida.
- Denominador: número de asesorías con duración válida.
- Ausencias: excluir cierres ausentes, incorrectos, negativos o posteriores al corte.
- Salida: cantidad válida, minutos totales y promedio.
- Limitación: los cierres de referencia son ficticios.
- Sin observaciones válidas: interpretar como ausencia de datos, no como promedio cero.

## 5. Predicción manual previa

El corte corresponde al 6 de octubre de 2026 a las 13:00 UTC, equivalente a las 08:00 en Colombia.

| ID | R01 mes y sector o motivo | R02 aporte o motivo | R03 decisión y atraso | R04 minutos o motivo |
|---|---|---|---|---|
| CTL-01 | 2026-09 alimentos | CTL-I-A +1 | No, realizada | 30 |
| CTL-02 | 2026-10 alimentos | CTL-I-A +1 | No, realizada | 60 |
| CTL-03 | 2026-10 economia_circular | CTL-I-B +1 | No, realizada | Cierre ausente |
| CTL-04 | 2026-10 tecnologia | CTL-I-X +1 | No, realizada | Cierre negativo |
| CTL-05 | Programada | CTL-I-B +1 | Sí, 1 segundo | Programada |
| CTL-06 | Programada | Igual al corte | No, igual al corte | Programada |
| CTL-07 | Cancelada | Cancelada | No, cancelada | Cancelada |
| CTL-08 | Programada | Posterior al corte | No, posterior al corte | Programada |

### Interpretación de casos especiales

CTL-01 pertenece a septiembre porque su fecha UTC corresponde al 30 de septiembre a las 23:30 en Colombia.

CTL-04 conserva la referencia CTL-I-X aunque no exista una iniciativa correspondiente. Su duración se excluye por presentar un cierre anterior a la realización.

CTL-05 está vencida por un segundo.

CTL-06 no está vencida porque coincide exactamente con el corte.

### Cálculo esperado de R04

Escenario control:

- Población inicial: 4.
- Observaciones válidas: 2.
- Exclusiones: CTL-03 y CTL-04.
- Duraciones: 30 y 60 minutos.
- Suma: 90 minutos.
- Promedio: 90 / 2 = 45 minutos.

Escenario referencia:

- Población inicial: 15.
- Observaciones válidas: 14.
- Exclusión: ASE-015, sin cierre.
- Suma: 615 minutos.
- Promedio: 615 / 14 = 43.928571 minutos.

## 6. Comparaciones esperado/obtenido

Los resultados esperados se calculan a partir de los datos originales. El script 04_validar.js contrasta las predicciones con los resultados reales.

| Reporte y escenario | Esperado con cálculo | Obtenido con ruta de salida | Coincide o diferencia | Causa y prueba posterior |
|---|---|---|---|---|
| R01 control | 2026-09 alimentos: 1; 2026-10 alimentos: 1; economia_circular: 1; tecnologia: 1 | Verificado: salidas/resultados_control.ejson.json | Coincide | Contraste automatizado en validacion_E06.ejson.json |
| R02 control | CTL-I-A: 2; CTL-I-B: 2; CTL-I-X: 1, sin coincidencia | Verificado: salidas/resultados_control.ejson.json | Coincide | Contraste automatizado en validacion_E06.ejson.json |
| R03 control | CTL-05, atraso de 0.0002777778 horas | Verificado: salidas/resultados_control.ejson.json | Coincide | Contraste automatizado en validacion_E06.ejson.json |
| R04 control | n=2; suma=90; promedio=45 | Verificado: salidas/resultados_control.ejson.json | Coincide | Contraste automatizado en validacion_E06.ejson.json |
| R01 ref | 2026-09 alimentos: 6; economia_circular: 4; tecnologia: 5 | Verificado: salidas/resultados_ref.ejson.json | Coincide | Contraste automatizado en validacion_E06.ejson.json |
| R02 ref | INI-001, INI-002, INI-003, INI-004 e INI-005, con 2 asesorías cada una | Verificado: salidas/resultados_ref.ejson.json | Coincide | Contraste automatizado en validacion_E06.ejson.json |
| R03 ref | ASE-016: 120 h; ASE-017: 96 h; ASE-018: 72 h; ASE-019: 48 h; ASE-020: 24 h | Verificado: salidas/resultados_ref.ejson.json | Coincide | Contraste automatizado en validacion_E06.ejson.json |
| R04 ref | n=14; suma=615; promedio=43.928571 | Verificado: salidas/resultados_ref.ejson.json | Coincide | Contraste automatizado en validacion_E06.ejson.json |

## 7. Contrastes

### Cambio de unidad de conteo

El escenario de demostración contiene tres asesorías. Después de aplicar $unwind al arreglo de temas se obtienen seis filas.

Contar estas filas como asesorías produciría una sobreestimación del indicador.

### Referencias sin coincidencia

La demostración contiene dos grupos de iniciativas, uno de ellos sin coincidencia.

Eliminar las referencias ausentes ocasionaría la pérdida de un grupo y una asesoría.

Por esta razón, R02 conserva las referencias sin coincidencia.

### Igualdad con el corte

Se utiliza el operador $lt para excluir las asesorías programadas exactamente en el corte.

El operador $lte incluiría incorrectamente CTL-06.

### Promedio sin observaciones válidas

Cuando no existen duraciones válidas, el pipeline devuelve una salida vacía.

Esta situación debe interpretarse como ausencia de observaciones y no como duración promedio de cero minutos.

### Agrupación antes del cruce

| Escenario | Documentos antes de agrupar | Grupos | Documentos después del límite |
|---|---:|---:|---:|
| Demo | 3 | 2 | 2 |
| Control | 5 | 3 | 3 |
| Referencia | 20 | 15 | 5 |

Agrupar antes de ejecutar $lookup reduce la cantidad de documentos que llegan al cruce.

Estas cantidades representan cardinalidades, no mediciones de latencia ni pruebas de rendimiento.

## 8. Bitácora de errores y correcciones

### Incidencia 01 — Servidor MongoDB detenido

- Problema: error ECONNREFUSED.
- Causa: servidor local no iniciado.
- Corrección: iniciar mongod con el directorio de datos existente.
- Resultado: operación ping con ok: 1.

### Incidencia 02 — Permisos insuficientes

- Problema: usuario sin permisos sobre la base S06.
- Causa: rol readWrite limitado a la base anterior.
- Corrección: asignar readWrite sobre emprendimiento_sena_s06.
- Resultado: connectionStatus confirmó ambos roles.

### Incidencia 03 — Límite temporal

- Defecto reproducible: utilizar $lte en lugar de $lt para identificar pendientes vencidas.
- Corrección: aplicar un límite superior exclusivo.
- Prueba ejecutada: $lte devuelve CTL-05 y CTL-06; $lt devuelve únicamente CTL-05.

## 9. Revisión externa y mejora

- Revisor externo: pendiente de revisión real por otro aprendiz.
- Instrucción comprobada: pendiente.
- Diferencia encontrada: pendiente.
- Aporte individual: preparación del entorno, ejecución de scripts, carga de datos y verificación de resultados.
- Fuentes y ayudas: guía del instructor, material de estudio y asistencia de ChatGPT.
- Validación local: ocho comparaciones coincidentes.

### Consulta candidata para la Semana 7

Se propone utilizar R03 como consulta candidata para evaluar índices y rendimiento.

Debe conservarse el filtro por dataset, estado y fecha_programada, así como el orden por fecha_programada e identificador.

Será necesario utilizar explain antes de afirmar una mejora de rendimiento.

## 10. Reproducción del laboratorio

Requisitos:

- MongoDB Server 8.0.11.
- Mongosh 2.5.3.
- Usuario autorizado sobre emprendimiento_sena_s06.
- Servidor local activo.

Desde la carpeta del laboratorio:

1. Conectarse a MongoDB utilizando las credenciales autorizadas.
2. Ejecutar scripts/01_preparar.js una sola vez.
3. Ejecutar scripts/02_demostracion.js.
4. Ejecutar scripts/04_validar.js.

No se deben publicar contraseñas ni eliminar las bases anteriores.

Los resultados se almacenan en la carpeta salidas mediante archivos EJSON.

## 11. Evidencias

- ../evidencias/semana_06/01_carga_datos.png
- ../evidencias/semana_06/02_demostracion.png

Las evidencias respaldan la preparación de los escenarios y la demostración de los operadores de agregación.

Los archivos EJSON respaldarán los resultados de los reportes.

## 12. Conclusiones

El laboratorio permite comprender la construcción de indicadores mediante pipelines de agregación en MongoDB.

La definición previa de la población, la unidad de conteo y los límites temporales es fundamental para evitar interpretaciones incorrectas.

El tratamiento de referencias ausentes y duraciones inválidas contribuye a la calidad de los resultados.

La comparación entre predicciones y resultados ejecutados permite verificar la consistencia de los reportes.

La información generada podrá utilizarse posteriormente en procesos de análisis de datos con Python.

## 13. Sustentación individual D06

Pendiente de sustentación individual observada por el instructor.

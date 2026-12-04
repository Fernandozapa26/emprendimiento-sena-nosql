
# Registro E07

## Informacion general

- Aprendiz: Fernando Jose Zapa Portillo.
- Programa: Analisis y Desarrollo de Software.
- Institucion: SENA - CTMA.
- Instructor: Wilson Castro Gil.
- Fecha: 2026-12-04.
- MongoDB: 8.0.11.
- Mongosh: 2.5.3, verificado previamente.
- Base: emprendimiento_sena_s07.
- Coleccion: s07_carga_asesorias.
- Dataset: S07_UE_EMULADA.
- Documentos: 12000.
- Semilla determinista: BEN-00000 a BEN-11999.
- Fecha inicial: 2026-10-01T13:00:00Z.
- Indice inicial: _id_.
- Rama: feat/semana-07-indices.

## 1. Objetivo

Evaluar indices simples, compuestos y multikey,
comparando los planes de ejecucion y la equivalencia
de los resultados antes y despues de su creacion.

## 2. Regresion de Semana 6

Se reejecuto el pipeline original R03 del escenario
ref, conservando su filtro, dataset, corte exclusivo,
orden y calculo de atraso.

- Corte: 2026-10-06T13:00:00.000Z.
- Comparacion inicial: true.
- Comparacion final: true.

| ID | Fecha programada UTC | Atraso en horas |
|---|---|---:|
| ASE-016 | 2026-10-01T13:00:00.000Z | 120 |
| ASE-017 | 2026-10-02T13:00:00.000Z | 96 |
| ASE-018 | 2026-10-03T13:00:00.000Z | 72 |
| ASE-019 | 2026-10-04T13:00:00.000Z | 48 |
| ASE-020 | 2026-10-05T13:00:00.000Z | 24 |

La carga de rendimiento se mantuvo en una base
independiente. No se modificaron datos de S06.

## 3. Fichas de indicadores e hipotesis


# Hipotesis previas - E07

## Consulta A: agenda

- Igualdades: dataset y estado.
- Rango: fecha_programada.
- Orden: fecha_programada e _id ascendentes.
- Proyeccion: _id, fecha_programada e iniciativa_id.
- Candidato: ix_agenda.
- Alternativa: ix_fecha.
- Prediccion: el compuesto puede reducir los
  documentos examinados y evitar un orden adicional.
- Costo: espacio y mantenimiento durante escrituras.
- Cantidad prevista: 194 asesorias.

## Consulta B: temas

- Igualdades: dataset y temas.
- Orden: _id ascendente.
- Rango: no aplica.
- Proyeccion: _id, iniciativa_id y temas.
- Candidato: ix_temas.
- Prediccion: el indice multikey puede reducir
  los documentos examinados.
- Puede requerir orden explicito.
- Costo: espacio y mantenimiento de claves
  correspondientes a los valores del arreglo.
- Cantidad prevista: 124 asesorias.

Buscar un tema dentro del arreglo conserva una
unidad por asesoría, sin utilizar unwind.


## 4. Matriz de mediciones

| Corrida | Modo | Plan | Indice | Devueltos | Docs | Claves | ms | Igual salida y orden |
|---|---|---|---|---:|---:|---:|---:|---|
| A_antes_libre | libre | SORT / PROJECTION_SIMPLE / COLLSCAN | Ninguno | 194 | 12000 | 0 | 7 | Si |
| B_antes_libre | libre | PROJECTION_SIMPLE / FETCH / IXSCAN | _id_ | 124 | 12000 | 12000 | 14 | Si |
| A_antes_natural | forzado | SORT / PROJECTION_SIMPLE / COLLSCAN | Ninguno | 194 | 12000 | 0 | 7 | Si |
| B_antes_natural | forzado | SORT / PROJECTION_SIMPLE / COLLSCAN | Ninguno | 124 | 12000 | 0 | 7 | Si |
| A_despues_libre | libre | PROJECTION_SIMPLE / FETCH / IXSCAN | ix_agenda | 194 | 194 | 194 | 1 | Si |
| A_simple_forzado | forzado | SORT / PROJECTION_SIMPLE / FETCH / IXSCAN | ix_fecha | 194 | 768 | 768 | 1 | Si |
| A_compuesto_forzado | forzado | PROJECTION_SIMPLE / FETCH / IXSCAN | ix_agenda | 194 | 194 | 194 | 0 | Si |
| B_despues_libre | libre | SORT / PROJECTION_SIMPLE / FETCH / IXSCAN | ix_temas | 124 | 124 | 124 | 2 | Si |
| B_multikey_forzado | forzado | SORT / PROJECTION_SIMPLE / FETCH / IXSCAN | ix_temas | 124 | 124 | 124 | 1 | Si |

Los planes completos, documentos proyectados y
resultados se conservan en los archivos EJSON.

## 5. Interpretacion

Consulta A:

- Documentos examinados antes: 12000.
- Con indice simple: 768.
- Con indice compuesto: 194.

Consulta B:

- Documentos examinados antes: 12000.
- Con multikey: 124.

nReturned indica resultados devueltos.
totalDocsExamined indica examenes de documentos.
totalKeysExamined indica entradas del indice examinadas.

COLLSCAN representa un recorrido de coleccion.
IXSCAN representa un recorrido de indice.
FETCH recupera documentos.
SORT indica una operacion de ordenamiento.

El modo libre permite al planificador elegir.
El modo forzado utiliza hint para evaluar un candidato.

Una reduccion de documentos examinados no garantiza
una reduccion proporcional de latencia en produccion.

## 6. Espacio ocupado por indices

Antes:

{
  "totalIndexSize": 4096,
  "indexSizes": {
    "_id_": 4096
  }
}

Despues:

{
  "totalIndexSize": 417792,
  "indexSizes": {
    "_id_": 4096,
    "ix_fecha": 151552,
    "ix_agenda": 184320,
    "ix_temas": 77824
  }
}

Los indices ocupan espacio y requieren mantenimiento
al insertar, actualizar o eliminar documentos.

## 7. Paginacion

- Tamano de pagina: 7.
- Ultimo ID de pagina 1: BEN-05401.
- Fecha del token: 2026-10-15T14:30:00.000Z.
- Primer ID de pagina 2: BEN-05402.
- Fechas empatadas: true.
- Equivalencia con skip: true.
- Sin duplicados: true.

## 8. Hallazgo, causa y correccion

Defecto: utilizar exclusivamente la fecha como cursor.

Causa: varias asesorias comparten la misma fecha.

Registros perdidos: BEN-05402, BEN-05403.

Correccion: utilizar un token compuesto por fecha e ID,
conservando el filtro original.

Prueba posterior: la segunda pagina por rango coincide
con skip y no contiene duplicados.

## 9. Recomendaciones

- ix_agenda: Conservar como candidato preferente.
- ix_fecha: No priorizar para A; revisar otras consultas.
- ix_temas: Conservar como candidato para la consulta B.

El compuesto beneficia la consulta por dataset,
estado, intervalo temporal y orden de agenda.

El multikey beneficia la busqueda de temas sin
expandir los arreglos.

Antes de un despliegue operativo se recomienda medir
una carga representativa, distintas selectividades,
costos de escritura y ejecuciones repetidas.

No se trasladaran hints del laboratorio al servicio
sin una justificacion adicional.

## 10. Reproduccion

1. Iniciar MongoDB con autenticacion.
2. Ubicarse en la raiz del repositorio.
3. Conectarse a emprendimiento_sena_s06.
4. Contar con permisos autorizados en S07.
5. Ejecutar el archivo scripts/laboratorio_s07.js
   de la carpeta Guia semana 07 - NoSQL.
6. Revisar los archivos EJSON generados.

No eliminar bases ni modificar datos entre corridas.

## 11. Revision externa y sustentacion

- Revisor externo: pendiente de revision real.
- Corrida reproducida por otra pareja: pendiente.
- D07: pendiente de observacion por el instructor.
- Ayudas: material de estudio y asistencia de ChatGPT.
- Verificaciones: ejecucion local y resultados EJSON.

## 12. Conclusiones

La eleccion de indices debe responder a filtros,
ordenamientos y selectividad de las consultas.

La equivalencia funcional debe comprobarse antes de
recomendar una optimizacion.

La paginacion por fecha e ID permite conservar
registros empatados dentro de una carga fija.

Las mediciones corresponden a datos ficticios y no
constituyen garantias de rendimiento en produccion.

## 13. Referencias

- Guia de aprendizaje S07, Wilson Castro Gil.
- Material de estudio y laboratorio S07, SENA.
- https://www.mongodb.com/docs/manual/tutorial/equality-sort-range-guideline/
- https://www.mongodb.com/docs/manual/core/indexes/index-types/index-multikey/
- https://www.mongodb.com/docs/manual/reference/explain-results/
- https://www.mongodb.com/docs/manual/reference/method/cursor.hint/
- https://www.mongodb.com/docs/manual/reference/method/cursor.skip/

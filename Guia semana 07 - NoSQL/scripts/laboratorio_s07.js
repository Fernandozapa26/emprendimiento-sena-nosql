// Semana 07 - Bases de Datos NoSQL
// Indices, diagnostico y consultas eficientes
// Fernando Jose Zapa Portillo
// SENA - ADSO - CTMA

(() => {
    const fs = require("fs");

    const ruta = "Guia semana 07 - NoSQL";
    const rutaS06 = "Guia semana 06 - NoSQL";

    const guardar = (nombre, contenido) => {
        fs.writeFileSync(
            `${ruta}/salidas/${nombre}.ejson.json`,
            EJSON.stringify(
                contenido, null, 2, { relaxed: false }
            ),
            "utf8"
        );
    };

    function verificar(condicion, mensaje) {
        if (!condicion) {
            throw new Error(mensaje);
        }
    }

    function iguales(a, b) {
        return EJSON.stringify(
            a, null, 0, { relaxed: false }
        ) === EJSON.stringify(
            b, null, 0, { relaxed: false }
        );
    }

    fs.mkdirSync(`${ruta}/salidas`, {
        recursive: true
    });

    // ==========================================
    // A1. REGRESION DEL REPORTE R03 DE SEMANA 6
    // ==========================================

    verificar(
        db.getName() === "emprendimiento_sena_s06",
        "Conectarse primero a la base S06."
    );

    load(`${rutaS06}/scripts/00_contexto.js`);
    load(`${rutaS06}/scripts/03_mis_pipelines.js`);

    const contextoS06 = S06.contexto("ref");

    const esperadoR03 = EJSON.parse(
        fs.readFileSync(
            `${rutaS06}/salidas/resultados_ref.ejson.json`,
            "utf8"
        ),
        { relaxed: false }
    ).resultados.R03;

    function normalizarR03(filas) {
        return filas.map(x => ({
            _id: x._id,
            iniciativa_id: x.iniciativa_id,
            fecha_programada: x.fecha_programada,
            atraso_horas: x.atraso_horas
        }));
    }

    function ejecutarR03() {
        return db.getCollection(contextoS06.asesorias)
            .aggregate(
                MisReportesS06(contextoS06).R03
            ).toArray();
    }

    const obtenidoR03 = ejecutarR03();

    const regresion = iguales(
        normalizarR03(esperadoR03),
        normalizarR03(obtenidoR03)
    );

    guardar("regresion_R03", {
        contexto: contextoS06,
        esperado: esperadoR03,
        obtenido: obtenidoR03,
        coincide: regresion
    });

    verificar(
        regresion,
        "R03 no coincide con la salida de S06."
    );

    print("A1 - Regresion R03: CORRECTA");

    // ==========================================
    // A2. HIPOTESIS PREVIAS
    // ==========================================

    const hipotesis = `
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
`;

    fs.writeFileSync(
        `${ruta}/hipotesis_E07.md`,
        hipotesis,
        "utf8"
    );

    print("A2 - Hipotesis registradas");

    // ==========================================
    // A3. PREPARAR CARGA INDEPENDIENTE
    // ==========================================

    const lab = db.getSiblingDB(
        "emprendimiento_sena_s07"
    );

    const nombre = "s07_carga_asesorias";

    verificar(
        !lab.getCollectionNames().includes(nombre),
        "La coleccion ya existe. Revisar el intento anterior."
    );

    lab.createCollection(nombre);

    const c = lab.getCollection(nombre);
    const ds = "S07_UE_EMULADA";
    const volumen = 12000;
    const base = ISODate(
        "2026-10-01T13:00:00Z"
    ).getTime();

    for (
        let desde = 0;
        desde < volumen;
        desde += 1000
    ) {
        const lote = [];

        for (
            let i = desde;
            i < Math.min(desde + 1000, volumen);
            i++
        ) {
            lote.push({
                _id: "BEN-" +
                    String(i).padStart(5, "0"),

                dataset: ds,

                iniciativa_id: "INI-" +
                    String(1 + i % 15)
                        .padStart(3, "0"),

                fecha_programada: new Date(
                    base +
                    Math.floor(i / 4) * 900000
                ),

                estado: i % 20 < 5
                    ? "programada"
                    : i % 20 < 17
                        ? "realizada"
                        : "cancelada",

                temas: i % 97 === 0
                    ? [
                        "modelo_negocio",
                        "flujo_de_caja"
                    ]
                    : ["modelo_negocio"]
            });
        }

        c.insertMany(lote, { ordered: true });
    }

    const cantidad = c.countDocuments({
        dataset: ds
    });

    verificar(
        cantidad === volumen,
        "Carga incompleta"
    );

    const indicesIniciales = c.getIndexes();

    verificar(
        indicesIniciales.length === 1 &&
        indicesIniciales[0].name === "_id_",
        "La linea base debe tener solo el indice _id."
    );

    guardar("carga_inicial", {
        base: lab.getName(),
        coleccion: nombre,
        dataset: ds,
        documentos: cantidad,
        fechaBase: new Date(base),
        indices: indicesIniciales,
        versionMongoDB: db.version()
    });

    print("A3 - Documentos cargados: " + cantidad);

    // ==========================================
    // DEFINICION DE CONSULTAS
    // ==========================================

    const filtroA = {
        dataset: ds,
        estado: "programada",
        fecha_programada: {
            $gte: ISODate(
                "2026-10-15T13:00:00Z"
            ),
            $lt: ISODate(
                "2026-10-17T13:00:00Z"
            )
        }
    };

    const ordenA = {
        fecha_programada: 1,
        _id: 1
    };

    const proyA = {
        _id: 1,
        fecha_programada: 1,
        iniciativa_id: 1
    };

    function qA(filtro = filtroA) {
        return c.find(filtro, proyA)
            .sort(ordenA);
    }

    function qB() {
        return c.find(
            {
                dataset: ds,
                temas: "flujo_de_caja"
            },
            {
                _id: 1,
                iniciativa_id: 1,
                temas: 1
            }
        ).sort({ _id: 1 });
    }

    function normalizarA(filas) {
        return filas.map(x => ({
            _id: x._id,
            fecha_programada: x.fecha_programada,
            iniciativa_id: x.iniciativa_id
        }));
    }

    function normalizarB(filas) {
        return filas.map(x => ({
            _id: x._id,
            iniciativa_id: x.iniciativa_id,
            temas: x.temas
        }));
    }

    function obtenerPlan(plan) {
        const etapas = new Set();
        const indices = new Set();

        function recorrer(x) {
            if (!x || typeof x !== "object") {
                return;
            }

            if (x.stage) etapas.add(x.stage);
            if (x.indexName) indices.add(x.indexName);

            Object.values(x).forEach(recorrer);
        }

        recorrer(plan);

        return {
            etapas: [...etapas],
            indices: [...indices]
        };
    }

    const matriz = [];

    function medir(
        etiqueta,
        consulta,
        normalizar,
        referencia,
        indice
    ) {
        let cursor = consulta();

        if (indice !== undefined) {
            cursor = cursor.hint(indice);
        }

        const plan = cursor.explain(
            "executionStats"
        );

        let cursorDatos = consulta();

        if (indice !== undefined) {
            cursorDatos = cursorDatos.hint(indice);
        }

        const datos = cursorDatos.toArray();

        const s = plan.executionStats;

        verificar(
            !!s,
            "No se encontraron executionStats."
        );

        const detalle = obtenerPlan(
            plan.queryPlanner.winningPlan
        );

        const coincide = iguales(
            normalizar(datos),
            normalizar(referencia)
        );

        const fila = {
            corrida: etiqueta,
            modo: indice === undefined
                ? "libre"
                : "forzado",
            hint: indice ?? null,
            plan: detalle.etapas.join(" / "),
            indices: detalle.indices.join(", "),
            devueltos: s.nReturned,
            documentos: s.totalDocsExamined,
            claves: s.totalKeysExamined,
            milisegundos: s.executionTimeMillis,
            coincide
        };

        matriz.push(fila);

        guardar(etiqueta, {
            resumen: fila,
            plan,
            datos
        });

        printjson(fila);

        verificar(
            coincide,
            "Salida diferente en " + etiqueta
        );

        return fila;
    }

    function espacio() {
        try {
            const s = c.stats({ scale: 1 });

            return {
                totalIndexSize: s.totalIndexSize,
                indexSizes: s.indexSizes
            };
        } catch (error) {
            return {
                disponible: false,
                motivo: String(error)
            };
        }
    }

    // ==========================================
    // MEDICIONES ANTES DE CREAR INDICES
    // ==========================================

    const antesA = qA().toArray();
    const antesB = qB().toArray();

    verificar(
        antesA.length === 194,
        "Cantidad inesperada para A."
    );

    verificar(
        antesB.length === 124,
        "Cantidad inesperada para B."
    );

    const espacioAntes = espacio();

    guardar("linea_base", {
        A: antesA,
        B: antesB,
        espacio: espacioAntes
    });

    medir(
        "A_antes_libre",
        qA, normalizarA, antesA
    );

    medir(
        "B_antes_libre",
        qB, normalizarB, antesB
    );

    medir(
        "A_antes_natural",
        qA, normalizarA, antesA,
        { $natural: 1 }
    );

    medir(
        "B_antes_natural",
        qB, normalizarB, antesB,
        { $natural: 1 }
    );

    // ==========================================
    // CREAR LOS TRES INDICES
    // ==========================================

    c.createIndex(
        { fecha_programada: 1 },
        { name: "ix_fecha" }
    );

    c.createIndex(
        {
            dataset: 1,
            estado: 1,
            fecha_programada: 1,
            _id: 1
        },
        { name: "ix_agenda" }
    );

    c.createIndex(
        { temas: 1 },
        { name: "ix_temas" }
    );

    const espacioDespues = espacio();

    guardar("indices_creados", {
        indices: c.getIndexes(),
        espacioAntes,
        espacioDespues
    });

    // ==========================================
    // MEDICIONES DESPUES
    // ==========================================

    medir(
        "A_despues_libre",
        qA, normalizarA, antesA
    );

    medir(
        "A_simple_forzado",
        qA, normalizarA, antesA,
        "ix_fecha"
    );

    medir(
        "A_compuesto_forzado",
        qA, normalizarA, antesA,
        "ix_agenda"
    );

    medir(
        "B_despues_libre",
        qB, normalizarB, antesB
    );

    medir(
        "B_multikey_forzado",
        qB, normalizarB, antesB,
        "ix_temas"
    );

    guardar("matriz_E07", matriz);

    print("A3 - Comparaciones funcionales: CORRECTAS");

    // ==========================================
    // A4. PAGINACION POR RANGO
    // ==========================================

    const tam = 7;

    const pagina1 = qA()
        .limit(tam).toArray();

    const ultimo = pagina1[
        pagina1.length - 1
    ];

    const siguiente = {
        $and: [
            filtroA,
            {
                $or: [
                    {
                        fecha_programada: {
                            $gt: ultimo.fecha_programada
                        }
                    },
                    {
                        fecha_programada:
                            ultimo.fecha_programada,

                        _id: {
                            $gt: ultimo._id
                        }
                    }
                ]
            }
        ]
    };

    const pagina2 = qA(siguiente)
        .limit(tam).toArray();

    const pagina2Skip = qA()
        .skip(tam).limit(tam).toArray();

    const paginaIncorrecta = qA({
        $and: [
            filtroA,
            {
                fecha_programada: {
                    $gt: ultimo.fecha_programada
                }
            }
        ]
    }).limit(tam).toArray();

    const perdidas = pagina2.filter(x =>
        x.fecha_programada.getTime() ===
        ultimo.fecha_programada.getTime()
    ).map(x => x._id);

    const coincideConSkip = iguales(
        normalizarA(pagina2),
        normalizarA(pagina2Skip)
    );

    const sinDuplicados =
        new Set(
            [...pagina1, ...pagina2]
                .map(x => x._id)
        ).size ===
        pagina1.length + pagina2.length;

    const empate =
        ultimo.fecha_programada.getTime() ===
        pagina2[0].fecha_programada.getTime();

    const paginacion = {
        tam,
        token: {
            fecha: ultimo.fecha_programada,
            id: ultimo._id
        },
        pagina1,
        pagina2,
        pagina2Skip,
        paginaIncorrecta,
        perdidas,
        empate,
        coincideConSkip,
        sinDuplicados
    };

    guardar("paginacion", paginacion);

    verificar(
        coincideConSkip &&
        sinDuplicados &&
        empate &&
        perdidas.length > 0,
        "Error en la validacion de paginacion."
    );

    printjson({
        ultimoPagina1: ultimo._id,
        primeroPagina2: pagina2[0]._id,
        empate,
        perdidas,
        coincideConSkip,
        sinDuplicados
    });

    print("A4 - Paginacion: CORRECTA");

    // ==========================================
    // REGRESION FINAL DE R03
    // ==========================================

    const R03Final = ejecutarR03();

    const regresionFinal = iguales(
        normalizarR03(esperadoR03),
        normalizarR03(R03Final)
    );

    guardar("regresion_R03_final", {
        esperado: esperadoR03,
        obtenido: R03Final,
        coincide: regresionFinal
    });

    verificar(
        regresionFinal,
        "La regresion final de R03 fallo."
    );

    verificar(
        c.countDocuments({}) === volumen,
        "El volumen de datos cambio."
    );

    // ==========================================
    // A6. DOCUMENTACION AUTOMATICA
    // ==========================================

    const tabla = matriz.map(x =>
        `| ${x.corrida} | ${x.modo} | ` +
        `${x.plan} | ${x.indices || "Ninguno"} | ` +
        `${x.devueltos} | ${x.documentos} | ` +
        `${x.claves} | ${x.milisegundos} | ` +
        `${x.coincide ? "Si" : "No"} |`
    ).join("\n");

    const tablaR03 = obtenidoR03.map(x =>
        `| ${x._id} | ` +
        `${x.fecha_programada.toISOString()} | ` +
        `${x.atraso_horas} |`
    ).join("\n");

    const buscar = etiqueta =>
        matriz.find(x => x.corrida === etiqueta);

    const aInicial = buscar("A_antes_libre");
    const aSimple = buscar("A_simple_forzado");
    const aCompuesto = buscar("A_compuesto_forzado");
    const bInicial = buscar("B_antes_libre");
    const bMulti = buscar("B_multikey_forzado");

    const decisionAgenda =
        aCompuesto.documentos < aInicial.documentos
        ? "Conservar como candidato preferente."
        : "Volver a medir antes de recomendar.";

    const decisionFecha =
        aCompuesto.documentos <= aSimple.documentos
        ? "No priorizar para A; revisar otras consultas."
        : "Conservar como candidato para comparar.";

    const decisionTemas =
        bMulti.documentos < bInicial.documentos
        ? "Conservar como candidato para la consulta B."
        : "Volver a medir antes de recomendar.";

    const documento = `
# Registro E07

## Informacion general

- Aprendiz: Fernando Jose Zapa Portillo.
- Programa: Analisis y Desarrollo de Software.
- Institucion: SENA - CTMA.
- Instructor: Wilson Castro Gil.
- Fecha: ${new Date().toISOString().slice(0, 10)}.
- MongoDB: ${db.version()}.
- Mongosh: 2.5.3, verificado previamente.
- Base: ${lab.getName()}.
- Coleccion: ${nombre}.
- Dataset: ${ds}.
- Documentos: ${cantidad}.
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

- Corte: ${contextoS06.corte.toISOString()}.
- Comparacion inicial: ${regresion}.
- Comparacion final: ${regresionFinal}.

| ID | Fecha programada UTC | Atraso en horas |
|---|---|---:|
${tablaR03}

La carga de rendimiento se mantuvo en una base
independiente. No se modificaron datos de S06.

## 3. Fichas de indicadores e hipotesis

${hipotesis}

## 4. Matriz de mediciones

| Corrida | Modo | Plan | Indice | Devueltos | Docs | Claves | ms | Igual salida y orden |
|---|---|---|---|---:|---:|---:|---:|---|
${tabla}

Los planes completos, documentos proyectados y
resultados se conservan en los archivos EJSON.

## 5. Interpretacion

Consulta A:

- Documentos examinados antes: ${aInicial.documentos}.
- Con indice simple: ${aSimple.documentos}.
- Con indice compuesto: ${aCompuesto.documentos}.

Consulta B:

- Documentos examinados antes: ${bInicial.documentos}.
- Con multikey: ${bMulti.documentos}.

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

${JSON.stringify(espacioAntes, null, 2)}

Despues:

${JSON.stringify(espacioDespues, null, 2)}

Los indices ocupan espacio y requieren mantenimiento
al insertar, actualizar o eliminar documentos.

## 7. Paginacion

- Tamano de pagina: ${tam}.
- Ultimo ID de pagina 1: ${ultimo._id}.
- Fecha del token: ${ultimo.fecha_programada.toISOString()}.
- Primer ID de pagina 2: ${pagina2[0]._id}.
- Fechas empatadas: ${empate}.
- Equivalencia con skip: ${coincideConSkip}.
- Sin duplicados: ${sinDuplicados}.

## 8. Hallazgo, causa y correccion

Defecto: utilizar exclusivamente la fecha como cursor.

Causa: varias asesorias comparten la misma fecha.

Registros perdidos: ${perdidas.join(", ")}.

Correccion: utilizar un token compuesto por fecha e ID,
conservando el filtro original.

Prueba posterior: la segunda pagina por rango coincide
con skip y no contiene duplicados.

## 9. Recomendaciones

- ix_agenda: ${decisionAgenda}
- ix_fecha: ${decisionFecha}
- ix_temas: ${decisionTemas}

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
`;

    fs.writeFileSync(
        `${ruta}/entrega_E07.md`,
        documento,
        "utf8"
    );

    print("");
    print("======================================");
    print("SEMANA 07 - VALIDACION COMPLETADA");
    print("Regresion R03: CORRECTA");
    print("Documentos: " + cantidad);
    print("Consulta A: " + antesA.length);
    print("Consulta B: " + antesB.length);
    print("Indices candidatos: 3");
    print("Comparaciones: " + matriz.length);
    print("Paginacion: CORRECTA");
    print("Resultados EJSON: GENERADOS");
    print("Documento E07: GENERADO");
    print("======================================");

})();

// Validación automática de la Semana 06.
// Compara predicciones con resultados reales.

load("scripts/00_contexto.js");
load("scripts/03_mis_pipelines.js");

(() => {

    const fs = require("fs");

    const esperado = {
        control: {
            R01: [
                {
                    mes: "2026-09",
                    sector: "alimentos",
                    asesorias: 1
                },
                {
                    mes: "2026-10",
                    sector: "alimentos",
                    asesorias: 1
                },
                {
                    mes: "2026-10",
                    sector: "economia_circular",
                    asesorias: 1
                },
                {
                    mes: "2026-10",
                    sector: "tecnologia",
                    asesorias: 1
                }
            ],
            R02: [
                {
                    iniciativa_id: "CTL-I-A",
                    asesorias: 2,
                    nombre: "Laboratorio Circular",
                    coincidencia: true
                },
                {
                    iniciativa_id: "CTL-I-B",
                    asesorias: 2,
                    nombre: "Huerta Urbana",
                    coincidencia: true
                },
                {
                    iniciativa_id: "CTL-I-X",
                    asesorias: 1,
                    nombre: "Sin coincidencia",
                    coincidencia: false
                }
            ],
            R03: [
                {
                    _id: "CTL-05",
                    iniciativa_id: "CTL-I-B",
                    fecha_programada:
                        "2026-10-06T12:59:59.000Z",
                    atraso_horas: 1 / 3600
                }
            ],
            R04: [
                {
                    n_valida: 2,
                    total_minutos: 90,
                    promedio_minutos: 45
                }
            ]
        },

        ref: {
            R01: [
                {
                    mes: "2026-09",
                    sector: "alimentos",
                    asesorias: 6
                },
                {
                    mes: "2026-09",
                    sector: "economia_circular",
                    asesorias: 4
                },
                {
                    mes: "2026-09",
                    sector: "tecnologia",
                    asesorias: 5
                }
            ],
            R02: [
                {
                    iniciativa_id: "INI-001",
                    asesorias: 2,
                    nombre: "EcoEmpaque",
                    coincidencia: true
                },
                {
                    iniciativa_id: "INI-002",
                    asesorias: 2,
                    nombre: "Sabores Locales",
                    coincidencia: true
                },
                {
                    iniciativa_id: "INI-003",
                    asesorias: 2,
                    nombre: "Turno Ágil",
                    coincidencia: true
                },
                {
                    iniciativa_id: "INI-004",
                    asesorias: 2,
                    nombre: "ReUso Taller",
                    coincidencia: true
                },
                {
                    iniciativa_id: "INI-005",
                    asesorias: 2,
                    nombre: "Cocina Cercana",
                    coincidencia: true
                }
            ],
            R03: [
                {
                    _id: "ASE-016",
                    iniciativa_id: "INI-001",
                    fecha_programada:
                        "2026-10-01T13:00:00.000Z",
                    atraso_horas: 120
                },
                {
                    _id: "ASE-017",
                    iniciativa_id: "INI-002",
                    fecha_programada:
                        "2026-10-02T13:00:00.000Z",
                    atraso_horas: 96
                },
                {
                    _id: "ASE-018",
                    iniciativa_id: "INI-003",
                    fecha_programada:
                        "2026-10-03T13:00:00.000Z",
                    atraso_horas: 72
                },
                {
                    _id: "ASE-019",
                    iniciativa_id: "INI-004",
                    fecha_programada:
                        "2026-10-04T13:00:00.000Z",
                    atraso_horas: 48
                },
                {
                    _id: "ASE-020",
                    iniciativa_id: "INI-005",
                    fecha_programada:
                        "2026-10-05T13:00:00.000Z",
                    atraso_horas: 24
                }
            ],
            R04: [
                {
                    n_valida: 14,
                    total_minutos: 615,
                    promedio_minutos: 615 / 14
                }
            ]
        }
    };

    // Normalizar fechas y tipos numéricos BSON.
    function normalizar(valor) {

        if (valor instanceof Date) {
            return valor.toISOString();
        }

        if (
            valor &&
            typeof valor === "object" &&
            typeof valor.toNumber === "function"
        ) {
            return valor.toNumber();
        }

        if (Array.isArray(valor)) {
            return valor.map(normalizar);
        }

        if (valor && typeof valor === "object") {
            return Object.fromEntries(
                Object.keys(valor)
                    .sort()
                    .map(clave => [
                        clave,
                        normalizar(valor[clave])
                    ])
            );
        }

        return valor;
    }

    // Comparación con tolerancia numérica.
    function iguales(a, b) {

        a = normalizar(a);
        b = normalizar(b);

        if (
            typeof a === "number" &&
            typeof b === "number"
        ) {
            return Math.abs(a - b) < 1e-9;
        }

        if (
            a && b &&
            typeof a === "object" &&
            typeof b === "object"
        ) {
            const claves = Object.keys(a);

            return (
                claves.length === Object.keys(b).length &&
                claves.every(clave =>
                    Object.hasOwn(b, clave) &&
                    iguales(a[clave], b[clave])
                )
            );
        }

        return a === b;
    }

    const filas = [];
    const resultados = {};
    let todoCorrecto = true;

    // Ejecutar los ocho reportes.
    for (const escenario of ["control", "ref"]) {

        const obtenido = S06.ejecutar(
            MisReportesS06,
            escenario
        );

        resultados[escenario] = obtenido;

        for (const reporte of ["R01", "R02", "R03", "R04"]) {

            const coincide = iguales(
                obtenido[reporte],
                esperado[escenario][reporte]
            );

            todoCorrecto = todoCorrecto && coincide;

            filas.push({
                escenario,
                reporte,
                coincide,
                esperado: esperado[escenario][reporte],
                obtenido: obtenido[reporte]
            });

            print(
                escenario + " " + reporte + ": " +
                (coincide ? "COINCIDE" : "DIFERENCIA")
            );
        }
    }

    // Prueba de regresión del límite temporal.
    const contexto = S06.contexto("control");

    const coleccion = db.getCollection(
        contexto.asesorias
    );

    const filtro = {
        dataset: contexto.dataset,
        estado: "programada"
    };

    const antes = coleccion.find(
        {
            ...filtro,
            fecha_programada: {
                $lte: contexto.corte
            }
        },
        { _id: 1 }
    ).sort({ _id: 1 }).toArray();

    const despues = coleccion.find(
        {
            ...filtro,
            fecha_programada: {
                $lt: contexto.corte
            }
        },
        { _id: 1 }
    ).sort({ _id: 1 }).toArray();

    const regresion =
        iguales(
            antes.map(x => x._id),
            ["CTL-05", "CTL-06"]
        ) &&
        iguales(
            despues.map(x => x._id),
            ["CTL-05"]
        );

    printjson({
        regresion,
        antes,
        despues
    });

    // Generar archivos de resultados.
    fs.mkdirSync("salidas", {
        recursive: true
    });

    for (const escenario of ["control", "ref"]) {

        const ruta =
            "salidas/resultados_" +
            escenario +
            ".ejson.json";

        fs.writeFileSync(
            ruta,
            EJSON.stringify(
                {
                    contexto: S06.contexto(escenario),
                    resultados: resultados[escenario]
                },
                null,
                2,
                { relaxed: false }
            ),
            "utf8"
        );
    }

    fs.writeFileSync(
        "salidas/validacion_E06.ejson.json",
        EJSON.stringify(
            {
                filas,
                regresion,
                antes,
                despues
            },
            null,
            2,
            { relaxed: false }
        ),
        "utf8"
    );

    // Detenerse si existen diferencias.
    if (!todoCorrecto || !regresion) {
        throw new Error(
            "Hay diferencias. Revisar " +
            "salidas/validacion_E06.ejson.json"
        );
    }

    // Actualizar automáticamente el documento E06.
    let documento = fs.readFileSync(
        "entrega_E06.md",
        "utf8"
    );

    for (const fila of filas) {

        const clave =
            "| " + fila.reporte +
            " " + fila.escenario + " |";

        documento = documento
            .split(/\r?\n/)
            .map(linea => {

                if (!linea.startsWith(clave)) {
                    return linea;
                }

                return linea
                    .replace(
                        "Pendiente: salidas/",
                        "Verificado: salidas/"
                    )
                    .replace(
                        "| Pendiente | Pendiente |",
                        "| Coincide | " +
                        "Contraste automatizado en " +
                        "validacion_E06.ejson.json |"
                    );
            })
            .join("\n");
    }

    documento = documento.replace(
        "Validación local pendiente.",
        "Validación local: ocho comparaciones coincidentes."
    );

    documento = documento.replace(
        "Prueba automatizada prevista en 04_validar.js.",
        "Prueba ejecutada: $lte devuelve CTL-05 y CTL-06; " +
        "$lt devuelve únicamente CTL-05."
    );

    fs.writeFileSync(
        "entrega_E06.md",
        documento,
        "utf8"
    );

    print("");
    print("==========================================");
    print("VALIDACION SEMANA 06 COMPLETADA");
    print("Reportes coincidentes: 8/8");
    print("Prueba de regresion: CORRECTA");
    print("Archivos EJSON: GENERADOS");
    print("Documento E06: ACTUALIZADO");
    print("==========================================");

})();

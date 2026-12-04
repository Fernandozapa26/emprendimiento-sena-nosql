// Semana 06 - MongoDB
// Agregaciones y reportes verificables
// Fernando José Zapa Portillo

globalThis.MisReportesS06 = ({
    inicio,
    corte,
    zona,
    dataset,
    iniciativas
}) => {

    // Población común de asesorías realizadas.
    const realizadas = {
        dataset,
        estado: "realizada",
        fecha_realizacion: {
            $type: "date",
            $gte: inicio,
            $lt: corte
        }
    };

    return {

        // R01: realizadas por mes y sector histórico.
        R01: [
            {
                $match: realizadas
            },
            {
                $project: {
                    mes: {
                        $dateToString: {
                            format: "%Y-%m",
                            date: "$fecha_realizacion",
                            timezone: zona
                        }
                    },
                    sector: {
                        $ifNull: [
                            "$iniciativa_snapshot.sector",
                            "sin_sector"
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: {
                        mes: "$mes",
                        sector: "$sector"
                    },
                    asesorias: { $sum: 1 }
                }
            },
            {
                $sort: {
                    "_id.mes": 1,
                    "_id.sector": 1
                }
            },
            {
                $project: {
                    _id: 0,
                    mes: "$_id.mes",
                    sector: "$_id.sector",
                    asesorias: 1
                }
            }
        ],

        // R02: ranking de las cinco iniciativas.
        R02: [
            {
                $match: {
                    dataset,
                    estado: {
                        $in: ["programada", "realizada"]
                    },
                    fecha_programada: {
                        $type: "date",
                        $gte: inicio,
                        $lt: corte
                    }
                }
            },
            {
                $group: {
                    _id: "$iniciativa_id",
                    asesorias: { $sum: 1 }
                }
            },
            {
                $sort: {
                    asesorias: -1,
                    _id: 1
                }
            },
            {
                $limit: 5
            },
            {
                $lookup: {
                    from: iniciativas,
                    localField: "_id",
                    foreignField: "_id",
                    as: "ini"
                }
            },
            {
                $project: {
                    _id: 0,
                    iniciativa_id: "$_id",
                    asesorias: 1,
                    nombre: {
                        $ifNull: [
                            {
                                $arrayElemAt: [
                                    "$ini.nombre", 0
                                ]
                            },
                            "Sin coincidencia"
                        ]
                    },
                    coincidencia: {
                        $gt: [
                            { $size: "$ini" },
                            0
                        ]
                    }
                }
            }
        ],

        // R03: asesorías pendientes vencidas.
        R03: [
            {
                $match: {
                    dataset,
                    estado: "programada",
                    fecha_programada: {
                        $type: "date",
                        $lt: corte
                    }
                }
            },
            {
                $sort: {
                    fecha_programada: 1,
                    _id: 1
                }
            },
            {
                $project: {
                    _id: 1,
                    iniciativa_id: 1,
                    fecha_programada: 1,
                    atraso_horas: {
                        $divide: [
                            {
                                $subtract: [
                                    corte,
                                    "$fecha_programada"
                                ]
                            },
                            3600000
                        ]
                    }
                }
            }
        ],

        // R04: duración promedio de asesorías.
        R04: [
            {
                $match: realizadas
            },
            {
                $match: {
                    fecha_fin: {
                        $type: "date",
                        $lte: corte
                    },
                    $expr: {
                        $gte: [
                            "$fecha_fin",
                            "$fecha_realizacion"
                        ]
                    }
                }
            },
            {
                $project: {
                    minutos: {
                        $divide: [
                            {
                                $subtract: [
                                    "$fecha_fin",
                                    "$fecha_realizacion"
                                ]
                            },
                            60000
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    n_valida: { $sum: 1 },
                    total_minutos: {
                        $sum: "$minutos"
                    },
                    promedio_minutos: {
                        $avg: "$minutos"
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    n_valida: 1,
                    total_minutos: 1,
                    promedio_minutos: 1
                }
            }
        ]
    };
};

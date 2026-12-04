from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from uuid import uuid4
from pathlib import Path
from bson import json_util
from ue_s08.conexion import abrir

cliente, base = abrir()

def ensayo(condicional):
    coleccion = base.atomic_demo
    identificador = "DEMO-" + uuid4().hex

    coleccion.insert_one({
        "_id": identificador,
        "estado": "disponible"
    })

    antes = coleccion.find_one({
        "_id": identificador
    })

    barrera = Barrier(2)

    def solicitar(numero):
        lectura = coleccion.find_one({
            "_id": identificador
        })

        barrera.wait(timeout=5)

        filtro = {"_id": identificador}

        if condicional:
            filtro["estado"] = "disponible"

        resultado = coleccion.update_one(
            filtro,
            {
                "$set": {
                    "estado": "reservado",
                    "ganador": numero
                }
            }
        )

        return {
            "solicitante": numero,
            "estado_leido": lectura["estado"],
            "modificados": resultado.modified_count
        }

    with ThreadPoolExecutor(max_workers=2) as pool:
        resultados = list(pool.map(solicitar, [1, 2]))

    return {
        "antes": antes,
        "solicitudes": resultados,
        "confirmaciones": sum(
            r["modificados"] for r in resultados
        ),
        "despues": coleccion.find_one({
            "_id": identificador
        })
    }

try:
    defectuoso = ensayo(False)
    corregido = ensayo(True)

    assert defectuoso["confirmaciones"] == 2
    assert corregido["confirmaciones"] == 1

    resultados = {
        "defectuoso": defectuoso,
        "corregido": corregido
    }

    Path("salidas").mkdir(exist_ok=True)

    Path(
        "salidas/contraste_atomicidad.ejson.json"
    ).write_text(
        json_util.dumps(resultados, indent=2),
        encoding="utf-8"
    )

    print(json_util.dumps(resultados, indent=2))

    print("\nCONTRASTE DE ATOMICIDAD CORRECTO")
    print("Sin condicion: 2 confirmaciones")
    print("Con condicion: 1 confirmacion")

finally:
    cliente.close()

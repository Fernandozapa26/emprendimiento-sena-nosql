# E08 - Integración, atomicidad y concurrencia en MongoDB

## 1. Información general

- Aprendiz: Fernando José Zapa Portillo.
- Institución: SENA.
- Centro: Centro de Tecnología y Manufactura Avanzada (CTMA).
- Programa: Análisis y Desarrollo de Software.
- Instructor: Wilson Castro Gil.
- Asignatura: Bases de Datos NoSQL.
- Semana: 08.
- Fecha: 4 de diciembre de 2026.

## 2. Introducción

El laboratorio desarrolla un servicio de reserva y cancelación
de asesorías para la Unidad de Emprendimiento del SENA.

La aplicación integra Python y MongoDB mediante PyMongo,
implementando mecanismos para proteger la consistencia
de los datos frente a solicitudes concurrentes, fallos
durante las transacciones y repetición de operaciones.

Los datos utilizados son ficticios y tienen fines académicos.

## 3. Objetivos

### Objetivo general

Implementar y verificar un servicio de persistencia documental
que garantice las reglas de reserva y cancelación de asesorías.

### Objetivos específicos

- Integrar Python con MongoDB mediante PyMongo.
- Aplicar atomicidad y transacciones entre documentos.
- Prevenir reservas simultáneas sobre un mismo cupo.
- Implementar operaciones idempotentes.
- Verificar la reversión de escrituras ante fallos.
- Diferenciar replicación, sharding y consistencia distribuida.

## 4. Ambiente de desarrollo

| Componente | Configuración |
|---|---|
| Sistema operativo | Windows |
| Editor | Visual Studio Code |
| Python | 3.12.2 |
| MongoDB | 8.0.11 |
| Mongosh | 2.5.3 |
| PyMongo | 4.18.0 |
| Python-dotenv | 1.2.1 |
| Replica set | rsS08 |
| Puerto | 27018 |
| Base de datos | ue_s08_equipo01 |
| Autenticación | Habilitada |
| Repositorio | emprendimiento-sena-nosql |
| Rama | feat/semana-08-integracion |

Se configuró una instancia local independiente para S08.

El replica set contiene un único nodo primario. Permite
realizar pruebas funcionales de transacciones, pero no
demuestra alta disponibilidad ante la caída del servidor.

Las bases de datos de E06 y E07 se conservaron separadas.

El uso del entorno local queda sujeto a la autorización
del instructor para la entrega académica.

## 5. Arquitectura de la aplicación

    Usuario
       |
       v
    CLI
       |
       v
    Dominio y servicio
       |
       v
    Repositorio y transacciones
       |
       v
    MongoDB

| Archivo | Responsabilidad |
|---|---|
| conexion.py | Configuración del cliente y conexión |
| dominio.py | Validación de solicitudes y reglas |
| servicio.py | Coordinación de operaciones |
| repositorio.py | Consultas y escrituras |
| transacciones.py | Sesiones, commit y reintentos |
| cli.py | Entrada y presentación de resultados |
| preparar.py | Creación de colecciones e índices |
| consultas_e07.py | Consultas heredadas de E07 |
| regresion_e07.py | Recuperación de resultados anteriores |
| contraste_atomicidad.py | Comparación de filtros concurrentes |
| tests/ | Pruebas unitarias y de integración |

La separación de responsabilidades facilita el mantenimiento,
la reutilización y la comprobación independiente de reglas.

## 6. Reglas de negocio

1. Una iniciativa debe existir antes de solicitar una reserva.
2. Solo se puede reservar un cupo disponible.
3. Un cupo admite una única asesoría programada.
4. Una reserva genera un identificador de asesoría.
5. La misma operación repetida no genera otra reserva.
6. Una clave reutilizada con datos distintos debe rechazarse.
7. La cancelación conserva el historial de la asesoría.
8. Una cancelación solo puede liberar el cupo correspondiente.
9. Un fallo transaccional no debe dejar cambios parciales.
10. Las fechas deben conservar el tipo BSON Date.
11. Un resultado pendiente no equivale a una operación fallida.

## 7. Diccionario de datos

### Colección iniciativas

| Campo | Tipo | Descripción |
|---|---|---|
| _id | String | Identificador único |
| nombre | String | Nombre de la iniciativa |

### Colección cupos

| Campo | Tipo | Descripción |
|---|---|---|
| _id | String | Identificador del cupo |
| estado | String | disponible o reservado |
| fecha_programada | Date | Fecha de atención |
| temas | Array | Temas de asesoría |
| asesoria_id | String | Referencia opcional a la reserva |

### Colección asesorias

| Campo | Tipo | Descripción |
|---|---|---|
| _id | String | Identificador de asesoría |
| id_operacion | String | Clave de la operación de reserva |
| dataset | String | Identificación del conjunto de datos |
| cupo_id | String | Referencia al cupo |
| iniciativa_id | String | Referencia a la iniciativa |
| estado | String | programada o cancelada |
| fecha_programada | Date | Fecha de atención |
| fecha_creacion | Date | Fecha de registro |
| fecha_cancelacion | Date | Fecha opcional de cancelación |
| temas | Array | Temas asociados |
| schema_version | Integer | Versión del documento |

### Colección operaciones

| Campo | Tipo | Descripción |
|---|---|---|
| _id | String | Clave única de idempotencia |
| solicitud | Object | Datos originales de la intención |
| resultado | Object | Comprobante de la operación |
| fecha | Date | Fecha de registro |

### Colección atomic_demo

| Campo | Tipo | Descripción |
|---|---|---|
| _id | String | Identificador de prueba |
| estado | String | Estado del recurso |
| ganador | Integer | Solicitud que realizó la actualización |

Esta colección se utiliza exclusivamente para la demostración
didáctica de atomicidad local.

## 8. Índices y validadores

### Inventario de índices

| Colección | Índice | Propósito |
|---|---|---|
| Todas | _id_ | Identificación única |
| asesorias | uq_id_operacion | Impedir duplicación de una operación |
| asesorias | uq_cupo_activo | Impedir dos asesorías programadas por cupo |
| asesorias | ix_agenda_s08 | Facilitar consultas de agenda |

El índice uq_cupo_activo es único y parcial. Su condición
se aplica únicamente a asesorías con estado programada.

El índice ix_agenda_s08 contiene:

- dataset.
- estado.
- fecha_programada.
- _id.

Los índices ocupan espacio y agregan trabajo de mantenimiento
durante las escrituras.

### Validadores

Los validadores JSON Schema comprueban campos obligatorios,
tipos de datos, estados permitidos y estructura de documentos.

La colección cupos exige fechas BSON Date y un arreglo
de temas con máximo diez elementos de tipo string.

La colección asesorias admite los estados programada
y cancelada.

La colección operaciones exige solicitud y resultado
como objetos y fecha como Date.

La colección atomic_demo no tiene un validador adicional.

Los validadores no garantizan por sí solos la integridad
de las relaciones entre diferentes documentos.

## 9. Pruebas unitarias

Comando:

    python -m unittest discover -s tests -p "test_*.py" -v

Resultado obtenido:

- Pruebas ejecutadas: 10.
- Pruebas exitosas: 10.
- Fallos: 0.
- Tiempo observado: 0.004 segundos.

Se comprobaron identificadores, entradas inválidas,
comparación de solicitudes, errores de negocio y límites
de la política de reintentos.

Estas pruebas utilizan dobles de sesión y no constituyen
por sí solas una prueba de las garantías de MongoDB.

## 10. Pruebas de integración

Comando:

    python -m unittest tests.integracion -v

Resultado obtenido:

- Pruebas ejecutadas: 10.
- Pruebas exitosas: 10.
- Fallos: 0.
- Tiempo observado: 0.825 segundos.

### Matriz E08

| Prueba | Estado inicial o entrada | Resultado comprobado |
|---|---|---|
| Reserva y repetición | Cupo disponible | Una asesoría y mismo identificador |
| Dos solicitudes concurrentes | Un cupo disponible | Un éxito y un rechazo en cada una de cinco rondas |
| Misma clave en dos hilos | Solicitudes equivalentes | Mismo ID y una operación registrada |
| Clave con otra carga | Misma clave, otra iniciativa | Rechazo de negocio |
| Rollback de reserva | Fallo después de reservar el cupo | Disponible, cero asesorías y ninguna operación |
| Cancelar y reservar | Asesoría programada | Cancelación y nueva reserva con otro ID |
| Rollback de cancelación | Fallo antes de liberar el cupo | Cupo reservado y asesoría programada |
| Índice y validador | Duplicado y fecha string | Ambas inserciones rechazadas |
| Atomicidad local | Dos actualizaciones simultáneas | Una modificación exitosa |
| Iniciativa ausente | Referencia inexistente | Rechazo y cupo disponible |

Los resultados corresponden a las aserciones verificadas
por la suite de integración ejecutada localmente.

Los identificadores individuales de todos los fixtures
no se exportaron durante esta ejecución.

## 11. Demostración mediante CLI

Se utilizaron las iniciativas ficticias INI-001 e INI-002
y el cupo C-001.

### Reserva inicial

Operación: RES-001.

    python -m ue_s08.cli reservar --operacion RES-001 --cupo C-001 --iniciativa INI-001

Resultado: asesoría programada.

### Repetición

La misma operación devolvió el mismo identificador
de asesoría con repetida igual a true.

### Reutilización incorrecta

Al utilizar RES-001 con INI-002, el sistema respondió:

    Clave reutilizada con una solicitud diferente

El rechazo confirma la protección del contrato idempotente.

### Cancelación

La operación CAN-001 canceló la asesoría inicial.

Repetir CAN-001 devolvió el comprobante histórico,
sin realizar nuevamente la modificación.

### Nueva reserva

La operación RES-002 reservó C-001 para INI-002.

Se generó un identificador diferente al de la reserva original.

### Consulta histórica

Consultar RES-001 devolvió el resultado de la primera
reserva, aunque posteriormente hubiera sido cancelada.

El comprobante idempotente no representa necesariamente
el estado actual de la asesoría.

## 12. Contraste de atomicidad

Archivo: contraste_atomicidad.py.

Comando:

    python contraste_atomicidad.py

Dos solicitudes leen simultáneamente el estado disponible.

### Variante defectuosa

Filtro:

    {"_id": identificador}

Ambas solicitudes pueden modificar el documento.

Resultado observado: 2 confirmaciones.

El documento final conserva un solo ganador, pero esto
no significa que únicamente una solicitud haya recibido éxito.

### Variante corregida

Filtro:

    {"_id": identificador, "estado": "disponible"}

MongoDB comprueba el estado esperado durante la actualización.

Resultado observado: 1 confirmación.

El solicitante 1 modificó el documento y el solicitante 2
no consiguió modificarlo.

| Variante | Confirmaciones |
|---|---:|
| Sin condición | 2 |
| Con condición | 1 |

### Hallazgo y corrección

- Defecto: confiar en una lectura previa de disponibilidad.
- Causa: las solicitudes concurrentes pueden leer el mismo estado.
- Corrección: incluir el estado esperado en el filtro.
- Prueba posterior: una única modificación exitosa.
- Evidencia: salidas/contraste_atomicidad.ejson.json.

## 13. Continuidad con E07

Se conservan los contratos de las consultas A y B mediante
los archivos consultas_e07.py y regresion_e07.py.

### Consulta A

- Dataset: S07_UE_EMULADA.
- Estado: programada.
- Inicio: 2026-10-15T13:00:00Z, inclusive.
- Fin: 2026-10-17T13:00:00Z, exclusivo.
- Proyección: _id, fecha_programada e iniciativa_id.
- Orden: fecha_programada e _id.
- Resultados de referencia E07: 194.

### Consulta B

- Dataset: S07_UE_EMULADA.
- Tema: flujo_de_caja.
- Proyección: _id, iniciativa_id y temas.
- Orden: _id ascendente.
- Resultados de referencia E07: 124.

La paginación conserva la fecha y el identificador para
evitar la pérdida de documentos con fechas empatadas.

No se utilizan hints en el servicio.

La ejecución de la regresión desde Python está pendiente
de disponer de acceso autorizado de solo lectura a E07.

La guía permite programar esta comprobación con el
instructor cuando dicho acceso todavía no está disponible.

Los conteos anteriores pertenecen a E07; no se presentan
como resultados de una nueva ejecución desde Python.

La regresión R03 de E06 permanece documentada y validada
en los archivos originales de las semanas 6 y 7.

## 14. Cuestionario formativo

### 1. ¿Cómo se producen dos confirmaciones erróneas?

Dos solicitudes leen el mismo cupo disponible antes de
que alguna lo modifique. Si ambas actualizan únicamente
por ID, las dos pueden confirmar una modificación.

La solución consiste en incluir estado disponible
dentro del filtro de actualización.

### 2. ¿Qué ocurre si se modifica el cupo y falla la asesoría?

Una actualización individual es atómica sobre su documento,
pero no garantiza la consistencia entre varios documentos.

La reserva completa exige una transacción que incluya
el cupo, la asesoría y el registro de operación.

Si una escritura falla antes del commit, debe revertirse
el conjunto de cambios transaccionales.

### 3. ¿Qué hacer si una reserva pierde su respuesta?

No se debe generar otra clave para la misma intención.

Se consulta la operación original y, si corresponde,
se repite exactamente la misma solicitud.

Si no es posible confirmar el resultado, se mantiene
como pendiente hasta realizar la conciliación.

### 4. ¿Qué sucede si dos iniciativas utilizan la misma clave?

La segunda solicitud con una carga diferente debe rechazarse.

El servicio compara acción, cupo, iniciativa e identificador
de asesoría cuando corresponde.

La coincidencia de una clave no autoriza cambiar su intención.

### 5. ¿Qué diferencia existe entre los errores de transacción?

TransientTransactionError permite repetir el cuerpo completo
de la transacción con la misma intención.

UnknownTransactionCommitResult requiere repetir únicamente
el commit de la misma sesión y transacción.

El kit limita a tres ejecuciones del cuerpo y tres intentos
de commit por cuerpo, con pausas de 50 y 100 milisegundos.

Los errores de negocio no se reintentan automáticamente.

### 6. ¿Qué ocurre al repetir una cancelación antigua?

Debe devolverse el comprobante histórico si la clave y
la solicitud corresponden a la operación original.

No debe liberarse el cupo si ya pertenece a otra asesoría.

Una nueva solicitud de cancelación sobre la asesoría antigua
también debe rechazarse si ya no es cancelable.

### 7. ¿Por qué un cursor necesita fecha e ID?

Varias asesorías pueden compartir la misma fecha.

En E07, BEN-05402 y BEN-05403 se perderían al utilizar
solamente una fecha mayor que la del último registro.

El token compuesto por fecha e ID conserva el desempate.

### 8. ¿Qué garantiza un validador Date?

Garantiza que el campo contiene una fecha del tipo BSON
establecido, en lugar de una cadena de texto.

No garantiza que una iniciativa exista ni que dos
documentos mantengan referencias coherentes.

Estas reglas requieren controles adicionales.

### 9. ¿Qué diferencia existe entre replicación y sharding?

La replicación mantiene copias de un conjunto de datos
para facilitar redundancia y disponibilidad según la topología.

El sharding distribuye datos entre varios servidores
para ampliar capacidad y distribuir carga.

Una réplica no reemplaza un respaldo, porque también
puede propagar eliminaciones y modificaciones incorrectas.

### 10. ¿Qué hacer durante una partición de red?

Si dos sedes desean reservar el último cupo y no pueden
comunicarse con el sistema que confirma la operación,
no se debe garantizar una reserva sin confirmación.

La solicitud puede registrarse como pendiente y conciliarse
cuando se restablezca la comunicación.

Se prioriza la consistencia de la reserva, aceptando que
temporalmente no sea posible confirmar algunas solicitudes.

## 15. Nota de arquitectura

### Replicación, sharding y CAP

La replicación permite mantener copias de información
y realizar elecciones de un nodo primario cuando la
topología dispone de los miembros necesarios.

En este laboratorio se utilizó un replica set de un nodo.
Aunque permite ejecutar transacciones, no ofrece tolerancia
a la pérdida de ese único servidor.

El sharding responde a una necesidad diferente: distribuir
datos y carga entre múltiples servidores. Su implementación
requiere seleccionar una clave de distribución adecuada.

Para el sistema de asesorías se prioriza la confirmación
consistente de una reserva. Durante una partición de red,
no se debe afirmar que una operación se completó si no
existe una confirmación suficiente.

Una intención pendiente puede conservarse para conciliación,
pero no representa una reserva exitosa.

La política transaccional utiliza lectura snapshot,
preferencia primary y confirmación majority.

Estas decisiones protegen las reglas del ejemplo dentro
de los límites de su topología y configuración.

Para un ambiente operativo se necesitarían varios nodos,
respaldos verificables, monitoreo y pruebas de recuperación.

## 16. Seguridad y preparación para S09

Se utilizó una cuenta administrativa para configurar
el laboratorio y una cuenta aprendiz_s08 limitada
a la base de datos S08 mediante readWrite.

La aplicación no utiliza las credenciales administrativas.

Como mejora para S09 se propone separar:

- Cuenta administrativa.
- Cuenta de preparación de colecciones e índices.
- Cuenta de aplicación con permisos mínimos.
- Cuenta de lectura para reportes.
- Cuenta de respaldo según responsabilidades.

Las colecciones que deben incluirse en una estrategia
de recuperación son iniciativas, cupos, asesorias y
operaciones, junto con sus índices y validadores.

El registro de operaciones es importante para preservar
las garantías de idempotencia después de una recuperación.

No se publicarán contraseñas, archivos .env ni claves internas.

## 17. Reproducción del laboratorio

Desde PowerShell, dentro de esta carpeta:

    python -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    Copy-Item .env.example .env

Configurar localmente las credenciales autorizadas.

Se requiere un replica set MongoDB autenticado y una
base nueva autorizada cuyo nombre comience por ue_s08_.

Preparar una sola vez:

    .\.venv\Scripts\python.exe preparar.py

No ejecutar nuevamente la preparación sobre colecciones
existentes. El script no elimina datos.

Ejecutar pruebas:

    .\.venv\Scripts\python.exe -m unittest discover -s tests -p "test_*.py" -v
    .\.venv\Scripts\python.exe -m unittest tests.integracion -v
    .\.venv\Scripts\python.exe contraste_atomicidad.py

Las pruebas de integración y atomicidad generan fixtures
nuevos en la base de laboratorio.

Para recuperar E07, configurar su URI de solo lectura:

    .\.venv\Scripts\python.exe regresion_e07.py

Comparar los documentos completos, tipos y orden con
las salidas conservadas de E07.

## 18. Bitácora de incidencias

### Incidencia 1: conexión rechazada

Causa: servidor no iniciado en el puerto 27018.

Corrección: iniciar la instancia independiente de MongoDB.

### Incidencia 2: archivo de seguridad inválido

Causa: la clave inicial contenía caracteres incompatibles.

Corrección: generar una nueva clave codificada en Base64.

Resultado: servidor iniciado y replica set configurado.

### Incidencia 3: autenticación administrativa fallida

Causa exacta no determinada; se rechazaron las credenciales
introducidas durante varios intentos.

Corrección: verificar el acceso con la contraseña válida.

Resultado: conexión administrativa exitosa y posterior
preparación autenticada de la base del laboratorio.

### Incidencia 4: condición de carrera

Causa: actualización sin verificar el estado esperado.

Corrección: incluir estado disponible en el filtro.

Resultado: una confirmación en lugar de dos.

## 19. Evidencias

Las capturas se conservan en:

    ../evidencias/semana_08/

Incluyen las pruebas unitarias, configuración del replica set,
pruebas de integración, operaciones CLI y contraste de atomicidad.

Resultado estructurado adicional:

    salidas/contraste_atomicidad.ejson.json

## 20. Estado de la entrega

- Configuración de Python: completada.
- Replica set: configurado.
- Pruebas unitarias: 10/10.
- Pruebas de integración: 10/10.
- Demostración CLI: realizada.
- Contraste de atomicidad: realizado.
- Cuestionario: respuestas preparadas para estudio y revisión.
- Regresión E07 desde Python: pendiente de acceso de lectura.
- Variante individual asignada por el instructor: pendiente.
- Sustentación y revisión externa: pendientes.

El contraste de atomicidad constituye una práctica
de corrección comprobada, pero no sustituye automáticamente
la variante individual asignada por el instructor.

## 21. Conclusiones

La integración entre Python y MongoDB permite implementar
reglas de negocio sobre documentos con estructuras flexibles.

Las transacciones permiten coordinar las escrituras
relacionadas, mientras los filtros condicionales ayudan
a prevenir asignaciones concurrentes incompatibles.

La idempotencia permite recuperar resultados históricos
sin duplicar los efectos de una intención.

Las veinte pruebas ejecutadas finalizaron correctamente
en el ambiente local del laboratorio.

Los resultados no representan una garantía general de
rendimiento ni de alta disponibilidad en producción.

## 22. Referencias

- Castro Gil, W. (2026). Guía de aprendizaje de Bases
  de Datos NoSQL. Semana 8. SENA.
- Castro Gil, W. (2026). Material de estudio y laboratorio
  de Bases de Datos NoSQL. Semana 8. SENA.
- Código de referencia del kit Semana 8.
- MongoDB. https://www.mongodb.com/docs/
- PyMongo. https://pymongo.readthedocs.io/

## 23. Declaración de apoyo

Se utilizó ChatGPT como apoyo para comprender los
conceptos, configurar el ambiente, diagnosticar errores,
adaptar la demostración de atomicidad y preparar
la documentación.

Las pruebas se ejecutaron en el equipo del aprendiz.

Las respuestas teóricas deben revisarse y comprenderse
para la sustentación individual.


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

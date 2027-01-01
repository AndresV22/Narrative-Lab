# Escaleta y CSV

[Manual de usuario](../../../USER_MANUAL.md#escaleta-y-csv) · [Todas las funciones](../../../docs/features/README.md)

La Escaleta ajusta las seis columnas iniciales al espacio disponible para que puedas ver el recuento de palabras junto a las acciones. Cuando falta ancho, cada fila se presenta como una ficha. El estado y las acciones tienen etiquetas independientes. Los botones de la cabecera siguen ordenando las filas.

Usa **Capítulos y escenas → Escaleta** para comparar filas sin abrir cada ficha. Avanza con Tab o retrocede con Mayús + Tab. La tabla se desplaza para que Acciones no tape el campo seleccionado.

1. Elige las columnas. Empieza por capítulo, escena, estado, POV (punto de vista), lugar y palabras. En **Columnas** también puedes activar fecha, resumen, objetivo, conflicto, resultado, tensión, emoción, etiquetas y notas. El navegador recuerda la selección por libro.
2. Filtra por texto y estado. Pulsa un encabezado para ordenar la tabla. Este orden de consulta es independiente del orden del manuscrito.
3. Edita las celdas disponibles o usa **Abrir** para volver al texto. Añade una escena desde la fila del capítulo.
4. Marca filas o selecciona las visibles. Asigna un estado al grupo. Si seleccionas exclusivamente escenas también puedes moverlas juntas a otro capítulo.
5. **Exportar CSV** descarga las filas filtradas con las columnas visibles. Revisa los filtros y oculta notas privadas antes de compartirlo. Abre el CSV en una hoja de cálculo.

## Implementación

- [ui/views/outline.js](../../../src/ui/views/outline.js)
- [narrative/csv.js](../../../src/narrative/csv.js)

# Revisión previa a la fase 4 · 1.2.1

Base revisada `60a8941`. Inspección del código y recorrido manual en navegador integrado con un respaldo ficticio v7 en una biblioteca vacía. El libro incluye 120 capítulos, nueve personajes, tres eventos y 129 relaciones. Las regresiones reproducibles se ejecutan por separado en Chrome con perfiles aislados.

## Hallazgos antes de corregir

| Prioridad | Sección y reproducción | Causa y resultado esperado |
| --- | --- | --- |
| Alta | Tramas. Escribir un objetivo, añadir un hito y después editarlo y añadir otro. Se pierden el objetivo y los cambios del hito anterior. | En `bindings/plots.js` se reconstruye la vista sin recoger el formulario. Conservar los campos al editar, añadir o quitar hitos. |
| Alta | Línea de tiempo. Renombrar Niebla y vincular a Clara. Reaparece el título anterior. Al desvincular se usa el mismo flujo. | En `bindings/timeline.js` solo Guardar lee el formulario. Sincronizar también al editar para proteger el borrador frente a cambios de vista. |
| Alta | Línea de tiempo. Abrir un evento con la fecha antigua «Invierno» y guardar. La fecha desaparece. | El selector de fecha vacía las etiquetas que no puede representar. Mostrarlas y preservarlas salvo cambio explícito. |
| Media | Reglas, Extras y Notas. Cambiar el título y guardar sin salir del campo. | En `bindings/sections.js` el modelo espera a que el campo pierda el foco. El autoguardado debe recibir el título mientras se escribe. |
| Media | Frases destacadas. Tras eliminar un extra, la frase conserva un botón que lleva a una lista vacía. También afecta a otros orígenes eliminados. | `highlight-source.js` comprueba el identificador pero no siempre su existencia. Mantener el extracto y las notas, indicar que falta el origen e impedir el salto. |
| Media | Análisis. Úrsula figura sin vínculos aunque participa en Tormenta. | `analysis.js` solo cuenta algunos tipos. Considerar ambos extremos y distinguir la visibilidad en el mapa de la existencia del vínculo. |
| Media | Análisis. Colocar 22/05/1990, una fecha textual y 12/05/1990 en ese orden. El análisis no detecta el retroceso. | Comparar fechas consecutivas interpretables sin inventar fechas para etiquetas libres. |
| Media | Mapa / grafo. Con Clara como raíz, las tarjetas de Clara y Daniel se solapan unos 42 píxeles. | El centrado familiar en `graph-network.js` no comprueba la separación final entre todas las cajas de una generación. |
| Media | Relaciones. Hay cuatro formularios por encima de la lista y 129 tarjetas abiertas sin búsqueda. | En `renderRelations` se genera toda la lista y se buscan sus controles uno por uno. Dar prioridad al listado, buscar por nombres y descripción, filtrar por tipo y visibilidad y limitar las filas simultáneas. |
| Media | Relaciones. Al repetir un vínculo desde el asistente se cierra el formulario sin explicar que no se añadió nada. También hay selecciones incompletas sin aviso. | En `bindings/relations.js` comprobar el resultado y permitir corregir las opciones sin perder la descripción. |

## Alcance

No se utilizaron libros reales. Se priorizaron los recorridos de edición, conservación de datos, navegación entre secciones y consulta con muchas relaciones. No se evaluó la fase 4. No se cambia el esquema de respaldo.

## Hallazgo adicional durante la verificación

El mapa iniciaba la vista centrada en la raíz incluso cuando desplazaba fuera del panel parte del árbol. En la prueba con ocho personajes se recortó la generación inferior. Abrir la red completa y conservar la posibilidad de centrar la raíz y de restablecer el encuadre.

Al cambiar de raíz mientras se carga el módulo del mapa, una carga anterior puede desmontar la vista más reciente. Chrome mostró un panel vacío con Clara seleccionada. Ignorar el resultado si el contenedor ya fue reemplazado.

## Comprobación de eliminaciones

- Tramas. Eliminar una trama desde su editor dejaba «Vista no disponible» al borrar el identificador sin volver a la lista.
- Línea de tiempo. Borrar el segundo evento de tres y añadir otro repetía la posición 2. Calcular la siguiente posición a partir de la mayor existente y mantener el orden personalizado.

## Teclado

El asistente «Nueva relación» dejaba el foco en el botón de apertura y no respondía a Esc. Se comprobó manualmente en el navegador integrado. El foco debe pasar a la primera opción, continuar dentro del asistente con Tab y Mayús+Tab y regresar al botón al cerrar.

## Resultado y trazabilidad

Se corrigieron los hallazgos anteriores en la rama `bugfix/correcciones-generales`. Cada grupo de filas apunta a los commits individuales que lo resuelven.

| Sección | Correcciones | Verificación |
| --- | --- | --- |
| Tramas | `cee687a`, `8235765` | Editar y quitar hitos conserva el objetivo y las casillas. Borrar desde el editor devuelve a la lista. |
| Línea de tiempo | `dfa32aa`, `c9d7bc0`, `bb1cd86` | Vincular y desvincular conserva título y cuerpo. La fecha libre se conserva o se reemplaza de forma explícita. Tras eliminar un evento intermedio se usa la siguiente posición libre al final. |
| Reglas, Extras y Notas | `b80debb` | Cambiar cada título, guardar con el teclado sin salir del campo y recargar. |
| Frases destacadas | `0675119`, `e434235` | Al eliminar cada uno de los tres orígenes, la frase se puede consultar y el botón de navegación queda deshabilitado. |
| Análisis | `a9fa4a1`, `42775f6` | Comprobar personajes asociados a eventos, lugares y tramas, vínculos ocultos y cronología con etiquetas libres. |
| Mapa / grafo | `d762ae1`, `6bee11a`, `b905a63` | Comprobar ocho cajas en varias generaciones, separación y límites del mapa, centrado y restauración. Simular que se reemplaza la vista durante la carga. |
| Relaciones | `54b58be`, `fb54ac2`, `2e7b2e8` | Buscar «ursula» sin tilde, combinar filtros, editar, ocultar, borrar, paginar, corregir duplicados y navegar con teclado. |

La búsqueda y edición de relaciones se comprobaron en Chrome con Lino, Grafito, Brasas y Salvia. En la importación y reexportación del respaldo ficticio se verificaron el esquema v7, las 129 relaciones, la etiqueta «Invierno» y las tres frases destacadas. La prueba de volumen se limita a este conjunto de datos.

Las regresiones de interfaz están en [revision.spec.js](../e2e/revision.spec.js). Las de lógica y carga del mapa están en [analysis.test.js](../src/narrative/analysis.test.js), [graph-network.test.js](../src/narrative/graph-network.test.js) y [graph.test.js](../src/ui/bindings/graph.test.js).

Resultado final en la rama local: 182 pruebas unitarias y de integración, 51 pruebas de Chrome, lint y compilación correctos. Tras actualizar caniuse-lite y baseline-browser-mapping, la compilación ya no muestra el aviso de Browserslist.

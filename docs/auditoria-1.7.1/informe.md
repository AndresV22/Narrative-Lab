# Auditoría de Chrome para la 1.7.1

31 de diciembre de 2026 · Aplicación 1.7.0 · `develop` en `37c1dfe` · Rama `bugfix/estabilizacion-1.7.1`

[Protocolo del editor](pruebas-editor.md) · [Prueba de carga](carga.mjs) · [Mediciones de las dos rondas](resultados.json)

## Qué atender primero

Priorizaría **las listas**. Una acción normal de escritura puede dejar las palabras en otro orden. Después revisaría la navegación con Tab y el formato de los comentarios. En libros largos, la mayor espera con la interfaz bloqueada se produjo al preparar la publicación. En el editor, concentrar el texto en pocos capítulos penalizó especialmente el modo página.

No observé cierres de Chrome, errores de consola ni pérdidas de contenido en los ocho recorridos de carga. Eso no descarta fallos en otros manuscritos. Este informe registra la situación anterior a las correcciones. Las prioridades son propuestas para decidir el alcance de la 1.7.1.

## Problemas reproducidos

### 1. Alta · Convertir un párrafo en lista altera dónde se escribe a continuación

**E07 · Ambas vistas · Viñetas y numeración.** En una escena nueva, escribe «Mar», deja el cursor al final, pulsa el botón de lista, presiona Enter y escribe «Luz». Se espera «Mar» en el primer elemento y «Luz» en el segundo. El primero queda vacío y el segundo contiene **«LuzMar»**. Al seguir escribiendo, «Mar» se desplaza al final de los elementos posteriores. Se reprodujo con ambas listas en cada vista.

**Alternativa temporal comprobada** — activa la lista en una línea vacía antes de escribir «Mar». Así se obtienen dos elementos correctos y Enter en el elemento vacío permite salir.

**Qué comprobar al corregir** — conservar el extremo de la selección al convertir el párrafo y probar también el cursor en medio de una palabra. Revisar [inserción de listas](../../src/editor/editor-list-behavior.js) y restauración de selección. Hay una vía nativa y otra que colapsa el rango al inicio. Falta aislar cuál mueve el cursor en Chrome.

### 2. Media · Tab abandona el editor en vez de anidar el elemento

**E07 · Ambas vistas · Viñetas y numeración.** Activa una lista vacía, escribe «Mar», Enter, «Luz» y pulsa Tab. Chrome enfoca **Contraer panel**. Mayús+Tab devuelve el foco al texto. «Luz» permanece al nivel de «Mar» en los cuatro casos. Este recorrido evita el fallo anterior.

**Qué comprobar al corregir** — [el manejador de Tab](../../src/editor/editor.js) busca el elemento de lista desde el destino del evento, que puede ser el contenedor editable. Verificar la posición real de la selección, anidar y desanidar «Luz» y comprobar que Tab fuera de las listas sigue permitiendo recorrer la interfaz.

### 3. Media · Borrar formato conserva la negrita en un comentario

**E08 y E10 · Ambas vistas.** Escribe «Mar de invierno», selecciona todo, comenta «Revisar», vuelve a seleccionar todo, aplica negrita, selecciona otra vez y pulsa **Borrar formato**. El comentario permanece, como corresponde, pero la frase sigue en negrita. Chrome mostró un peso de 700 y el atributo `font-weight: bold` en la marca. Ocurrió también con destacado y comentario superpuestos.

**Qué comprobar al corregir** — [la limpieza de estilos](../../src/editor/clear-format.js) omite el nodo completo de anotación. Conservar la referencia al comentario y retirar el formato del texto seleccionado. Probar una selección parcial, Deshacer y la reapertura de la escena.

### 4. Media · La búsqueda global oculta el contexto de la coincidencia

Escribe una palabra única después de los primeros 120 caracteres de un capítulo y búscala en la barra superior. En el libro de 300 000 palabras se usó `ruta119x24x4`. La búsqueda encontró el capítulo, pero el extracto solo mostró el principio. Ocurrió en **8 de 8 recorridos**. Con títulos parecidos cuesta decidir qué resultado abrir.

[La búsqueda](../../src/narrative/search.js) construye el extracto con [los primeros caracteres](../../src/core/utils.js). Mostrar unas palabras alrededor de la coincidencia y comprobar búsquedas en títulos, texto con estilos y escenas. Además, [el cuadro de búsqueda](../../src/ui/ui-modals.js) vuelve a buscar en cada pulsación. Medir el coste de esa operación por separado antes de cambiarla.

### 5. Alta · El modo página se ralentiza en capítulos muy largos

**E01 y E13.** Compara dos libros de 100 000 palabras, uno con 40 capítulos y otro con 4. Abre el primer capítulo, activa modo página, ve al final, pulsa Enter, escribe «El viento cambia de rumbo.» y espera 900 ms.

- Con 2 500 palabras por capítulo, 6 hojas y 134–136 ms para la secuencia. No se registraron tareas largas durante la escritura ni la pausa.
- Con 25 000 palabras, 51 hojas y 468–504 ms para la misma secuencia. Hubo una tarea de 129–138 ms en la ventana de escritura y pausa. Activar las hojas produjo otra de 154–159 ms. La escritura continua de ese mismo capítulo tardó 214–217 ms.

**Qué comprobar al corregir** — perfilar [la repaginación tras 450 ms](../../src/editor/editor.js) y [las mediciones de las hojas](../../src/editor/editor-paginate.js). Probar si puede evitarse recalcular páginas anteriores a la edición. Medir por separado la escritura y el trabajo diferido, preservando la posición del cursor y el HTML al guardar.

### 6. Media · Lectura y publicación bloquean la interfaz en libros extensos

Abre el libro de 300 000 palabras, entra en **Modo lectura**, cierra y abre la preparación de publicación. La tarea más larga del hilo principal duró **495–498 ms** en lectura y **530–544 ms** en publicación, con 1 207 páginas de interior. Durante esas tareas el navegador no puede despachar otras interacciones de la página. Con 100 000 palabras y capítulos cortos, los máximos fueron 164–165 y 181–185 ms respectivamente.

**Qué comprobar al corregir** — perfilar la creación del [contenido de lectura](../../src/ui/reading-content.js) y el [cálculo del interior](../../src/ui/publication-layout.js). Evaluar trabajo por lotes y que se pueda cerrar o cancelar durante el cálculo. Antes de aceptarlo, comparar índice, páginas, posición de lectura y agradecimientos.

### 7. Media · A 480 px la página deja solo 64 px para el texto

**E15.** Abre una escena con la barra lateral desplegada, tamaño Carta y zoom al 100 %. Escribe «El bosque», Enter y «Cae la tarde en la isla.». Reduce la ventana a 480 × 760. En continua quedan 150 px de ancho de párrafo. En modo página son **64,25 px** y «El bosque» ocupa dos líneas. Se repitió midiendo el rectángulo del párrafo. La prueba previa de altura mínima de 200 px pasa incluso en este estado.

![Escena en una ventana de 480 píxeles con el texto repartido casi palabra por palabra](escena-480.png)

**Alternativa temporal comprobada** — contraer la barra lateral libera 184 px. El párrafo pasa a 248,25 px en página y «El bosque» vuelve a caber en una línea. Evaluar la barra [plegada en ventanas estrechas](../../src/ui/ui-shell.js) y añadir una comprobación del ancho útil, sin cambiar los márgenes guardados.

## Mediciones en Chrome

Chrome 159.0.8154.113 sin interfaz gráfica, macOS arm64, 1280 × 800, preferencias iniciales, compilación de producción. Dos rondas secuenciales, un contexto aislado nuevo por obra, sin ejecutar otras pruebas durante la medición. Cada celda muestra el mínimo y el máximo de las dos observaciones en milisegundos. Los encabezados indican palabras totales y palabras por capítulo.

| Acción | 10 000 / 2 500 | 100 000 / 2 500 | 300 000 / 2 500 | 100 000 / 25 000 |
|---|---:|---:|---:|---:|
| Confirmar importación | 89–102 | 93–100 | 93–94 | 86–90 |
| Abrir libro | 62–64 | 81 | 115 | 82–83 |
| Abrir texto del capítulo | 115–116 | 149 | 215–217 | 182–183 |
| Escribir en continua | 102–118 | 136–152 | 201–202 | 214–217 |
| Activar hojas | 61–62 | 62–78 | 76–77 | 193–195 |
| Escribir en hoja | 119–122 | 134–136 | 204–221 | 468–504 |
| p95 de entrada en continua | 14 | 17–18 | 28–31 | 17–18 |
| p95 de entrada en hoja | 14–15 | 17–18 | 27–30 | 16–25 |
| Guardar | 45–46 | 62 | 61–62 | 45–46 |
| Recargar biblioteca | 81 | 81–98 | 81–82 | 82 |
| Buscar la última referencia | 45–60 | 192–194 | 545–561 | 178–179 |
| Modo lectura | 96–97 | 230 | 580 | 230 |
| Abrir Análisis | 59–62 | 65–67 | 89–90 | 56–62 |
| Abrir Continuidad | 63–65 | 62–63 | 82–83 | 59–65 |
| Revisión de estilo | 98–99 | 314–315 | 965–966 | 247–249 |
| Preparar publicación | 265–267 | 415–416 | 785–799 | 416–432 |

### Cómo interpretar las cifras

- Las acciones incluyen la interacción de Playwright y dos fotogramas. Importar empieza al confirmar el reemplazo en un perfil desechable. Abrir capítulo incluye dos clics. Buscar incluye escribir toda la referencia, que cambia de longitud. Análisis y Continuidad miden apertura. Estilo espera a que aparezcan las categorías y Publicación a que se habilite el botón de salida.
- El p95 resume 27 eventos por vista y recorrido, desde el evento de entrada hasta el siguiente fotograma solicitado. No mide toda la latencia de una tecla. Las tareas largas de Chrome se registraron por separado a partir de 50 ms. Esperar 966 ms para ver las categorías de estilo no implica un bloqueo continuo de 966 ms.
- Cada párrafo sintético tiene 100 palabras con vocabulario repetido y referencias únicas. Se aislaron el volumen total y la longitud del capítulo. No se simularon miles de personajes, escenas, imágenes o relaciones. No se midieron memoria sostenida, escritura durante horas ni generación de archivos completos de 300 000 palabras.
- Al recargar y exportar, el HTML del primer capítulo coincidió exactamente con el original más las dos frases añadidas. Los demás capítulos conservaron sus identificadores y su contenido. Se obtuvieron 4, 40, 120 y 4 capítulos respectivamente en cada ronda.

## Ejecución del protocolo

Se recorrieron los 17 casos con Chrome y Playwright. El teclado se automatizó carácter a carácter con Enter y pausas. No hubo transcripción humana ante el equipo. Solo se usó el portapapeles para comprobar copiar y pegar en el editor. Los libros sintéticos se cargaron por la interfaz de importación. Las comprobaciones combinaron la suite existente y recorridos adicionales sobre la compilación local.

La tabla recoge los resultados observados por caso. **Pasa** se limita a los recorridos descritos. **Parcial** indica que falta una comprobación concreta. Se alternaron capítulos y escenas sin repetir todas las combinaciones de vista, tema y tamaño para cada acción.

| Caso | Resultado | Evidencia |
|---|---|---|
| E01 | Pasa | 24 párrafos en cada vista, cuatro hojas A5, acentos, diálogo, pausas de más de un segundo, unión tras Enter, Supr, Retroceso y salto simple. Además, 40 párrafos en capítulo y escena con barra fija y comprobación de exportación. |
| E02 | Pasa con observación | Barra, atajos, guardado y cambio inmediato de escena. El reemplazo de «entre» por «sobre» necesitó cinco acciones para deshacerse y cinco para rehacerse. Se confirmó el resultado en el JSON. |
| E03 | Pasa | Botón y ambos atajos. En mitad de «MarLuz» se obtuvieron «Mar—Sol» y, después de Enter y una pausa, «—Fin—Luz» en ambas vistas. |
| E04 | Pasa | Crimson Pro, Inter, Arial y Georgia, tamaño escrito y con botones, estilos, atajos, color y cierre de paleta. Se midió el tamaño efectivo del texto. |
| E05 | Pasa | Títulos, subtítulos y párrafo. En ambas vistas se obtuvo una cita con dos líneas y «Narrador» fuera. También se comprobó la cita en cursiva al 80 % en A5. |
| E06 | Pasa | Cuatro alineaciones, tres interlineados y sangría. Al reabrir, los dos párrafos conservaron Cómodo, justificado y 32 px de sangría. |
| E07 | Falla | Conversión con cursor al final y anidación con Tab. Ver problemas 1 y 2. Crear la lista en vacío y salir con Enter funcionó. |
| E08 | Falla | La limpieza de citas, títulos y listas funcionó. Persistió la negrita dentro de un comentario. Ver problema 3. |
| E09 | Pasa | Copia y pegado real de cita entre escenas, listas entre capítulos y párrafo entre hojas. Una frase comentada y destacada conservó la cursiva sin duplicar marcas. |
| E10 | Pasa | Destacado y comentario sobre dos párrafos, navegación, edición, resolución, panel y eliminación sin perder texto. La interacción con Borrar formato se registra en E08. |
| E11 | Pasa | Consultar, @, diccionario, notas y diario. En ambas vistas Estilo detectó una repetición y al abrir el aviso seleccionó «ventana». |
| E12 | Pasa | Versión previa, papelera, restauración y vista previa. Al desmarcar la segunda de dos escenas idénticas, solo la primera pasó de «El bosque» a «El puerto» en ambas vistas. |
| E13 | Pasa con demora | Carta, Legal, A4, A5, márgenes de 2 cm, zoom por teclado y botones, retorno a continua y barra fija. Ver problema 5. |
| E14 | Pasa | Papel cálido, concentración, pantalla completa, máquina de escribir, Enter, pausas y reanudación con controles. La prueba de centrado se mantuvo dentro de 2 px. |
| E15 | Falla | 11 contextos en ambas vistas a 1024 × 640, 750 × 600 y 480 × 760 con al menos 200 px de alto. Cuatro temas y recorrido de 36 controles con Tab a 1280 × 800. Se revisaron capturas en ambas vistas. El ancho del párrafo es insuficiente a 480 px. Ver problema 7. |
| E16 | Parcial | Fragmento, capítulo y libro, opciones y perfiles. TXT, Markdown, estructura de Word y EPUB, impresión, PDF directo, índice, KDP y agradecimientos. Falta revisar visualmente en lectores externos y cruzar cada formato con cada alcance. |
| E17 | Pasa en las muestras | Dos pestañas con aviso de conflicto, respaldo previo, esquema 7 y copia sintética de esquema 6 reexportada en 7 con identificadores, cita y cursiva intactos. En perfiles separados coincidieron los capítulos y escenas con texto anotado en ambas vistas. |

### Observación de usabilidad

Deshacer retrocede una letra por pulsación en la sustitución probada. El [historial](../../src/editor/editor.js) tiene un límite de 120 entradas. Conviene decidir si agrupar escritura continua por palabra o pausa. La prueba recuperó el texto completo al deshacer todas las letras. No se contabiliza como pérdida de datos.

## Cómo repetir la auditoría

Con las dependencias del proyecto y Chrome instalados, ejecuta desde la raíz los siguientes comandos, uno después de otro. Deja libres los puertos 5178 y 5196.

```sh
npm test
npm run lint
npm run build
npm run test:e2e
node docs/auditoria-1.7.1/carga.mjs
```

Repite el último comando para obtener la segunda ronda. Acepta un total opcional, por ejemplo `100000` para comparar las dos distribuciones del mismo libro. Emite la versión y una línea JSON por libro. Revisa `fallo`, `errores`, `respaldo` y `bloqueos`. El programa registra observaciones y no aplica umbrales de aprobación. Sigue el [protocolo](pruebas-editor.md) y las reproducciones 1–4 y 7 para las comprobaciones adicionales, que no están en la suite existente.

**Verificación** — 256 pruebas unitarias en 51 archivos y 139 pruebas de Chrome aprobadas. Lint y compilación correctos. Vite advierte que el módulo de PDF pesa 1 155,10 kB minificado y 511,49 kB comprimido. El aviso por sí solo no permite atribuirle las demoras observadas.

Quedan pendientes de revisión las prioridades y la revisión externa de exportaciones. No se modificaron el editor, la aplicación, el modelo de respaldo ni la versión publicada.

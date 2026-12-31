# Protocolo de pruebas del editor

Versión de referencia 1.7.0 · Auditoría para 1.7.1 · Chrome

## Preparación

1. Usa un perfil de Chrome aislado, sin libros personales. Anota versión, sistema, tamaño de ventana, tema y revisión de Git. Crea un libro ficticio, dos capítulos y dos escenas. Reserva un capítulo para escribir sin escenas.
2. Ejecuta los casos en **vista continua y modo página**, en capítulo y escena. Alterna la vista durante la edición. Usa primero una ventana de escritorio y después una estrecha. En Mac usa ⌘ donde se indica Ctrl.
3. **Escribe manualmente, letra por letra, como mínimo cuatro párrafos diferentes.** No pegues texto, no rellenes el editor de golpe ni inyectes HTML. Pulsa **Enter** entre párrafos. Usa acentos, eñes, comillas y diálogo. Por ejemplo, describe la llegada al puerto, una carta, la reacción del protagonista y su respuesta. Sigue hasta llenar tres hojas A5. Haz pausas de al menos un segundo al final de una línea y después de Enter. La automatización complementaria debe enviar pulsaciones individuales y Enter.
4. Para las pruebas de carga puedes importar libros sintéticos de 100 000 y 300 000 palabras. Edita los libros ya cargados con teclado. Solo en E09 usa el portapapeles.
5. En cada caso registra vista, pasos, resultado esperado y observado, y estado (pasa, falla, parcial o sin ejecutar). Ante un fallo de guardado conserva el perfil de prueba y una copia del JSON. Comprueba el texto después de recargar, no solo el indicador de guardado.

## Escritura y navegación

- **E01 · Edición.** Escribe los cuatro párrafos. Sustituye una palabra seleccionada, borra con Retroceso y Supr, divide un párrafo por la mitad con Enter, vuelve a unirlo y prueba Mayús+Enter. Comprueba contenido, posición del cursor y diferencias entre párrafo y salto simple. Repite en un párrafo partido entre hojas.
- **E02 · Historial y teclado.** Cambia una palabra, usa Deshacer y Rehacer en la barra, Ctrl+Z, Ctrl+Mayús+Z y Ctrl+Y. Verifica texto y formato tras cada paso. Pulsa Ctrl+S, cambia de escena inmediatamente después de escribir, vuelve, recarga y comprueba que sigue la última letra.
- **E03 · Diálogos.** Inserta la raya con el botón —, Alt+M y Ctrl+Mayús+menos. Escribe detrás, pulsa Enter, espera y repite en medio de una frase. Debe aparecer una sola raya donde estaba el cursor.

## Formato

- **E04 · Tipografía.** Cambia la fuente entre Crimson Pro, Inter y una del sistema. Prueba tamaño escrito y botones + y − antes de escribir y en una selección. Compara 16 y 32 px. Deben cambiar los caracteres y respetarse los límites de la selección. Prueba negrita, cursiva, subrayado, sus atajos Ctrl+B/I/U, tachado, superíndice, subíndice y color. Cierra la paleta con Esc. Comprueba que al desactivar un estilo deja de aplicarse.
- **E05 · Bloques.** Alterna Párrafo, Título, Subtítulo y Cita. Escribe dentro de la cita y pulsa Enter con texto para continuar en el mismo bloque. En una línea vacía, Enter debe salir. Comprueba el final de página con cursiva y zoom al 80 %.
- **E06 · Distribución.** Aplica alineación izquierda, centrada, derecha y justificada. Prueba interlineado Compacto, Cómodo y Amplio. Aumenta y reduce sangría. Verifica un párrafo y varios seleccionados. Comprueba que cada control modifica únicamente su propiedad y que al reabrir se conserva el resultado.
- **E07 · Listas.** Crea listas con viñetas y numeradas, escribe tres elementos con Enter, anida el segundo con Tab y vuelve con Mayús+Tab. Pulsa Enter en un elemento vacío para salir. Comprueba numeración, niveles y párrafo posterior.
- **E08 · Borrar formato.** Combina estilos de letra, cita, listas, interlineado, sangría y alineación. Prueba borrar con selección y con cursor. Deben quedar párrafos normales sin perder palabras, comentarios ni destacados. Deshaz y revisa.
- **E09 · Portapapeles.** Solo aquí copia y pega de verdad con Ctrl+C/V entre escenas y entre capítulos. Incluye cita, tipografía, énfasis, listas, interlineado y sangría. Copia también un párrafo que cruce páginas. Verifica que conserva estilos y orden sin añadir cortes ni duplicar anotaciones.

## Revisión y herramientas

- **E10 · Comentarios y destacados.** Selecciona varias palabras y después dos párrafos. Destaca, abre Frases destacadas y elimina la marca. Crea un comentario, oculta y muestra el panel, navega al fragmento, edita, resuelve y elimina. Verifica que al borrar cada marca permanece el relato.
- **E11 · Ayudas.** Prueba Consultar, menciones con @, diccionario y revisión de estilo con subrayados opcionales. Abre una sugerencia y vuelve al texto. Crea una nota y una entrada de diario desde la barra. Comprueba que se guardan en su sección y puedes continuar en el mismo punto.
- **E12 · Buscar y recuperar.** Desde el manuscrito busca una frase, previsualiza un reemplazo y confirma solo una coincidencia. Comprueba versiones, restauración y papelera en una copia desechable. Verifica que no cambia otra escena.

## Vistas y salida

- **E13 · Papel.** Alterna Carta, A4, Legal y A5. Cambia márgenes horizontal y vertical a 2 cm con teclado, confirma con Enter e inserta una raya. Cambia zoom con los controles y Ctrl+menos, Ctrl+más y Ctrl+0. Comprueba tamaño de hoja, texto visible, barra fija, posición de inserción, ausencia de recortes y conservación del texto al volver a vista continua.
- **E14 · Modos.** Activa y desactiva papel cálido, concentración, pantalla completa y máquina de escribir. Prueba los botones de salida y Esc en concentración. Escribe en medio y al final, pulsa Enter, espera, escribe una letra y espera de nuevo. La línea debe permanecer centrada durante las pausas. Mide la variación de posición en píxeles, con tolerancia de 2 px cuando no cambian los saltos de página.
- **E15 · Adaptación.** Prueba Lino, Grafito, Brasas y Salvia, ventanas de 1280 × 800, 750 × 600 y 480 × 760. Recorre la barra con teclado. Comprueba legibilidad, foco, paneles y desplazamiento. Revisa capítulos, escenas, prólogo, epílogo, sinopsis, contexto, reglas, notas, extras, lugares y tramas. Busca al menos 200 px de alto para escribir y comprueba la primera línea.
- **E16 · Exportación.** Desde Exportar prueba fragmento, capítulo y libro, con y sin perfil, títulos y objetivos. Comprueba TXT, Markdown, impresión, PDF directo, Word y EPUB. Revisa principio, cambio de capítulo, párrafo entre hojas, cierre, índice y agradecimientos. No deben faltar frases ni aparecer saltos visuales como párrafos nuevos. Verifica que el perfil no altera el original.
- **E17 · Persistencia.** Exporta el respaldo JSON, importa en otro perfil aislado y vuelve a exportarlo. Compara identificadores, cantidades, contenido de cada capítulo y escena, formatos y anotaciones. Prueba una copia antigua y dos pestañas. Ninguna debe sobrescribir en silencio una versión más reciente.

## Rendimiento y registro

Usa la compilación de producción, sin otras pruebas simultáneas. Compara libros de diferente extensión y longitud de capítulo. Mide importación, apertura, escritura, paginación, lectura, análisis y publicación. Registra los tiempos de las acciones, el percentil 95 de las pulsaciones, tareas largas del hilo principal, errores de consola y diferencias tras recargar. Distingue el tiempo del navegador del tiempo del controlador de pruebas. Repite cada fallo antes de atribuirlo a una causa.

Para complementar el recorrido, ejecuta `npm run test:e2e` con Chrome instalado. Una prueba automática solo acredita las acciones que ejecuta. Adjunta al informe la cobertura real y las partes que requieren revisión visual o manual adicional.

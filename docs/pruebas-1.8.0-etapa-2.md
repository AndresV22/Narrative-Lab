# Pruebas manuales de Rinconcito narrativo 1.8.0 · Fase 9, etapa 2

Revisa la [vista previa local](http://127.0.0.1:5198/) en Chrome. Usa perfiles temporales vacíos, con las protecciones habituales del navegador. Si aparecen obras reales, detente. Trabaja solo con los datos ficticios del paquete. No publiques, cambies el código ni importes en tu perfil habitual.

Comprueba en **Ajustes** que figura 1.8.0. Anota sistema, versión de Chrome, resolución, orientación y zoom. Prioriza Mac y Windows en escritorio a 1440 × 900 o 1366 × 768 y tabletas grandes a 1366 × 1024 y 1024 × 1366. Usa el equipo disponible y distingue emulación de dispositivo físico. No hace falta comprobar teléfonos.

## Recorrido principal

1. **Bienvenida.** En la biblioteca vacía abre **Primeros pasos**. Usa Siguiente, Anterior, las flechas y Esc. Repite hasta Terminar. Comprueba que el recuadro señala el control correcto, no lo tapa y no crea libros. Importa **ejemplo-etapa-2-v6.json** en este perfil vacío. Debes ver dos libros.
2. **Fondos y logo.** En **Fondo**, activa **Según el tema** para Biblioteca e inicio. Comprueba Lino con Patio de luz, Grafito con Biblioteca, Brasas con Chimenea y Salvia con Bosque. Revisa logo, pestaña del navegador, legibilidad de títulos y gráficos. Fija Escritorio para escribir y cambia el tema. La elección fija debe mantenerse tras recargar. Prueba Cancelar y Sin fondo.
3. **Inicio y ayuda.** Abre **Ecos de Marte** por su portada. Inicia el recorrido desde Inicio y desde Guía. Sal a mitad y comprueba que conservas tu vista y el desplazamiento. En **Manual de usuario** busca «Vista dividida», abre el tema y vuelve al índice.
4. **Pestañas.** En **Capítulos y escenas** abre **El puerto → La señal**. Con **+ Abrir** busca «clara» y pulsa Enter. Abre también **Correo del faro** y Sinopsis. Comprueba que volver a abrir la misma ficha no la duplica. Cambia el título de la nota. Recorre las pestañas con Tab, flechas y Enter. Cierra una inactiva y otra activa con ×. Verifica que el texto sigue disponible y que las pestañas de un libro no aparecen en el otro. Recarga, vuelve a abrir el libro y comprueba la lista.
5. **Escritura.** En La señal escribe tres párrafos largos letra por letra con Enter entre ellos. Incluye diálogo con raya y una cita. Deja el cursor en medio de una frase, cambia de pestaña y vuelve. Escribe una palabra para confirmar la posición. Copia la cita con ⌘/Ctrl+C y pégala en **La llegada** con ⌘/Ctrl+V. Comprueba el formato y repite en modo página A5, con márgenes y zoom del editor ajustados. Confirma el guardado al recargar.
6. **Vista dividida.** Mientras escribes, consulta la ficha de Clara. Desplaza la consulta y sigue tecleando. **Abrir ficha** debe intercambiar ambos documentos. Vuelve a la escena y usa **Cambiar** para consultar una nota y el capítulo El puerto. Deben verse su texto y las dos escenas en orden. Comprueba que el panel es de solo lectura. Prueba × y Esc con el foco dentro de la consulta.
7. **Paneles.** Mueve la navegación a la derecha. Ocúltala, recupérala con las tres líneas y vuelve a ocultarla. Comprueba después de recargar que la Biblioteca sigue accesible. En escritorio ajusta separadores con ratón, Tab y flechas. Comprueba el doble clic. Prueba **Restablecer** seguido de Esc y luego de **Aplicar**. Solo la segunda vez deben volver los anchos iniciales. Abre progreso y comentarios y comprueba que puedes cerrarlos sin perder el texto.
8. **Zoom y teclado.** A 100 %, 125 % y 150 % de zoom de Chrome repite los puntos 4, 6 y 7. En Escaleta, recorre cabeceras y filas con Tab y Mayús+Tab. Acciones no debe tapar Lugar ni Palabras. Revisa el foco y que la barra del editor no requiera desplazamiento lateral. En tableta usa también toques y cambia la orientación.

## Libro extenso y respaldo

9. En otro perfil vacío importa **biblioteca-ficticia-v6.json**. Espera 50 libros y 150.000 palabras. Abre **Ecos de Marte**, con 60 capítulos y 300 escenas. Abre al menos nueve pestañas de capítulos distintos. Alterna entre la primera y la última, consulta el capítulo 60 y vuelve a escribir solo en el ejemplo pequeño. Anota pausas perceptibles, bloqueos y recortes.
10. Sin editar la biblioteca extensa, expórtala en JSON. Vuelve a importarla en un perfil vacío independiente. Compara títulos, orden y contenido de las escenas. Si solo comprobaste una muestra, identifica cuáles. No esperes que el JSON transfiera pestañas, fondos ni paneles.

## Entrega

Devuelve una tabla por punto con **Correcto**, **Fallo** o **Pendiente** y la cobertura real. Para cada fallo indica gravedad, pasos mínimos, resultado esperado y observado, frecuencia y captura. Prioriza pérdida de texto, bloqueos y acciones inaccesibles. Indica expresamente las plataformas que no pudiste probar.

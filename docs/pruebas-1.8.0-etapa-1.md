# Retest manual de Rinconcito narrativo 1.8.0 · Fase 9, etapa 1

Revisa en Chrome la [vista previa local](http://127.0.0.1:5198/). Usa un perfil temporal vacío. Comprueba en **Ajustes** que indica 1.8.0. Si aparecen obras reales, detente y cambia de perfil. Usa solo datos ficticios. No publiques, edites código ni borres datos del navegador habitual.

Empieza en escritorio a 100 %. Repite las comprobaciones visuales con 125 % y 150 % de zoom del navegador y con una ventana estrecha de unos 390 × 680 px. Anota tamaño, zoom, tema y fondo. Prueba también Tab, Mayús + Tab, Enter y Esc. Comprueba que el foco se vea y que puedas alcanzar los controles sin desplazarte lateralmente por la barra de edición.

## Recorrido

1. **Biblioteca vacía.** Comprueba el fondo Biblioteca, el botón para empezar y la alineación de Manual de usuario con los otros accesos. Contrae la barra y abre el manual desde el icono. Busca «fondos», entra al tema y vuelve al índice. Descarta con × el aviso de respaldo. Cambia de vista y recarga. Debe seguir oculto y no debe descargarse nada.

2. **Aspecto.** Crea tres libros ficticios con nombres distintos, uno largo y otro con portada. Prueba Lino, Grafito, Brasas y Salvia. En **Fondo**, alterna Biblioteca, Escritorio, Bosque, una imagen propia de prueba y Sin fondo. Ajusta opacidad y luminosidad. Comprueba Cancelar, Aplicar y recarga. Verifica que el fondo de Escritura sea independiente, que «Palabras por libro» se lea sobre el bosque y que ningún selector pegue la flecha al borde o tape el valor.

3. **Favoritos y colecciones.** Pulsa la estrella de una portada. Debe cambiar sin abrir el libro. Filtra Favoritos, alterna lista y portadas, ordena y recarga. Quita la estrella y comprueba el filtro vacío. En **Colecciones → +**, crea «Misterio» con dos libros. Con **•••** en una portada añade otra colección sin perder la primera. Cancela una edición y comprueba que se descarta. Al crear una colección, los nombres vacíos o duplicados deben rechazarse. En **•••** junto a «Misterio» prueba Todos, Ninguno y Guardar cambios. Deben seguir los tres libros en Todos y conservarse la otra colección.

4. **Inicio y navegación.** Abre un libro existente desde la portada y desde la barra lateral. Ambos deben llevar a Inicio. Comprueba el progreso, la meta, los pendientes y los accesos rápidos. Fija Notas y Exportar libro, pliega sus grupos y quita un acceso desde arriba. Desfija el otro en su grupo. Repite tras recargar. Reduce el ancho y verifica el logo del libro, la búsqueda y el espacio útil de la barra lateral.

5. **Escritura.** Crea un capítulo con dos escenas. En la primera escribe letra por letra al menos tres párrafos largos, con Enter entre ellos. Incluye diálogo con raya, una cita y una lista. Prueba fuente, tamaño, negrita, alineación, interlineado, sangría, borrar formato, deshacer y rehacer. Copia una cita y pégala en la segunda escena con el teclado. Comprueba el formato al recargar y el destino de **Continuar escribiendo** desde Inicio y Biblioteca.

6. **Espacio del editor.** Repite la escritura en modo página, elige A5 y cambia márgenes y zoom. Abre comentarios, comenta una selección, guarda una frase destacada y prueba Concentración. Verifica que el cursor, el texto y las herramientas sigan accesibles. En ancho reducido prueba **Texto**, **Párrafo**, **Revisión** y **Página**, incluida Exportar. Comprueba también Sinopsis, Notas, Extras, Lugares y Tramas.

7. **Modo lectura.** Abre una escena desde el índice. Selecciona texto y pulsa dentro del lector. Debe permanecer abierto. Pulsa fuera y vuelve a abrirlo. Comprueba la posición y prueba búsqueda, Aa, revisión, pantalla completa y salida. Verifica que Esc cierre primero el panel o modo activo cuando corresponda.

8. **Otras vistas.** Busca una frase y un término inexistente. Revisa la Escaleta en ancho reducido, las secciones de Personajes, el mapa de relaciones, las explicaciones de Análisis y la comparación de dos versiones. Recorre los pasos de Publicación y su vista previa sin publicar. Anota cualquier botón ambiguo, solapamiento, recorte o estado vacío sin orientación.

9. **Compatibilidad y fluidez.** En otro perfil vacío importa el archivo **biblioteca-ficticia-v6.json** del paquete de pruebas. Comprueba que aparezcan 50 libros y «Ecos de Marte» con 60 capítulos, 300 escenas y 150.000 palabras. Ordena, filtra y abre la primera y la última escena. Exporta un JSON y vuelve a importarlo en un perfil vacío. Compara títulos, orden y texto. Las preferencias visuales son locales. Si falta el archivo de prueba, marca este punto como pendiente.

## Entrega

Devuelve una tabla por punto con **Correcto**, **Fallo** o **Pendiente** y las condiciones realmente probadas. Para cada fallo indica gravedad, pasos mínimos, resultado esperado y observado, frecuencia y captura. Destaca primero pérdida de datos, bloqueos y controles inaccesibles. Separa observaciones visuales de errores reproducibles y señala las áreas sin cobertura.

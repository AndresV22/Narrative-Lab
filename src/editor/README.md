# Editor de texto

[Manual de usuario](../../USER_MANUAL.md#editor-de-texto) · [Todas las funciones](../../docs/features/README.md)

Abre un fragmento y coloca el cursor donde quieras escribir. Selecciona caracteres para cambiar su aspecto o deja el cursor dentro de un párrafo para modificar el bloque. Puedes seleccionar varios párrafos de una vez. La barra permanece visible al desplazar el documento. Las herramientas se agrupan en filas. En ventanas estrechas pulsa **Texto** para cambiar la letra, **Párrafo** para usar citas o listas, **Revisión** para comentar o guardar frases y **Página** para ajustar la hoja, el zoom o exportar.

Pasa el puntero sobre un botón de alineación para ver una muestra del primer bloque. Pulsa para aplicar. La alineación se aplica al bloque completo y conserva los saltos de línea dentro de citas y párrafos.

**Letra y énfasis**

- Elige la fuente. Para el tamaño, escribe un número en píxeles y confirma con Enter o usa **−** y **+**. Sin selección, el nuevo tamaño se aplica al texto que escribas después.
- Alterna negrita, cursiva, subrayado y tachado. Usa superíndice para «m²» y subíndice para «H₂O». Abre el selector de color y elige un tono. Esc cierra la paleta.
- **Deshacer** y **Rehacer** agrupan las letras que escribes seguidas en una palabra. Si sustituyes «entre» por «sobre», puedes recuperar «entre» con una sola acción. Una pausa de un segundo, un salto de párrafo o mover el cursor inicia otro paso. Para recuperar una sesión anterior consulta el historial.

**Párrafos, citas y listas**

1. Elige **Párrafo**, **Título**, **Subtítulo** o **Cita** en Estructura. Pulsa Enter para comenzar otro párrafo. En una cita, Enter continúa dentro del mismo bloque. Pulsa Enter en la última línea vacía para salir.
2. Elige viñetas para ideas sin orden o lista numerada para una secuencia. Si ya escribiste el primer elemento, deja el cursor al final y activa la lista. Enter crea otro elemento y Enter en uno vacío termina la lista. Desde el segundo elemento, pulsa Tab para anidarlo bajo el anterior y Mayús + Tab para devolverlo al nivel inicial. Usa el botón de lista para alternar el formato.
3. Ajusta el interlineado a Compacto, Cómodo o Amplio. Este control cambia la distancia entre líneas. Elige alineación izquierda, centrada, derecha o justificada y aumenta o reduce la sangría para desplazar el bloque.
4. Inserta una raya con **—** para iniciar un diálogo. Para volver al texto base, selecciona los bloques y pulsa **Borrar formato**. Con el cursor solo afecta al bloque actual. Convierte títulos, citas y listas en párrafos y limpia estilos, sangría, alineación e interlineado. También limpia el formato de las palabras comentadas o destacadas sin eliminar sus anotaciones.

## Implementación

- [editor/editor.js](../../src/editor/editor.js)
- [editor/editor-helpers.js](../../src/editor/editor-helpers.js)
- [editor/quote-break.js](../../src/editor/quote-break.js)
- [editor/editor-list-behavior.js](../../src/editor/editor-list-behavior.js)

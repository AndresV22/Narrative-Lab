# Menciones en el manuscrito

[Manual de usuario](../../../USER_MANUAL.md#menciones-en-el-manuscrito) · [Todas las funciones](../README.md)

En el texto de un capítulo o una escena, escribe **@Cla** para buscar fichas del libro. Por ejemplo, selecciona Clara Vidal para insertar su nombre y poder consultar su ficha mientras escribes.

- Una **@** sola y un correo como eva@ejemplo.com se escriben con normalidad. Si aparece la lista y quieres conservar @Cla, pulsa **Esc** o sigue escribiendo. Enter sin una opción elegida crea un párrafo.
- Pulsa una sugerencia o elígela con las flechas y pulsa **Enter**. El nombre reemplaza lo escrito desde la arroba. Puedes deshacer y rehacer.
- Si prefieres escribir sin sugerencias, abre **Menciones** en la barra del editor y desmarca **Mostrar sugerencias al escribir @ en este navegador**. La preferencia queda en este navegador y los vínculos anteriores siguen disponibles.
- Pulsa un nombre subrayado para abrir **Consulta rápida**. También puedes elegirlo desde **Menciones**. En **Ver ficha completa → Menciones**, pulsa **Ver texto** para volver al fragmento.
- Si editas el nombre dentro del texto, el vínculo puede quedar como **Requiere revisión**. En la ficha del libro, pulsa **Desvincular** para quitar la referencia y conserva la prosa. Puedes crear una nueva mención con la arroba.

Renombrar una ficha no reescribe el manuscrito. El vínculo se guarda aparte del texto y copiar palabras a otro párrafo no crea otra mención.

## Implementación

- [editor/mentions.js](../../../src/editor/mentions.js)
- [domain/world/mentions.js](../../../src/domain/world/mentions.js)
- [domain/structure.js](../../../src/domain/structure.js)
- [domain/recovery.js](../../../src/domain/recovery.js)
- [styles/mentions.css](../../../src/styles/mentions.css)

# Metadatos del libro

[Manual de usuario](../../../USER_MANUAL.md#metadatos-del-libro) · [Todas las funciones](../../../docs/features/README.md)

Abre **Herramientas → Metadatos del libro** para cambiar la ficha que identifica la obra. Los cambios se guardan automáticamente al escribir. Espera a que aparezca **Guardado** antes de recargar o pulsa **Ctrl o ⌘ + S**. En un libro nuevo, **Guardar cambios** también abre los capítulos.

1. Completa nombre, categoría y tipo de narrador. Si falta tu categoría, selecciona la opción personalizada y descríbela. Consulta el autor y la fecha de creación, que se asignan al crear el libro.
2. Elige **Borrador**, **En revisión** o **Publicado**. Esta etiqueta clasifica la obra en la biblioteca. Marcarla como publicada no la envía a ningún sitio.
3. Define la meta de palabras del manuscrito. Por ejemplo, con una meta de 60 000, al llegar a 30 000 habrás cubierto la mitad.
4. Elige una imagen de carátula, compruébala con **Ver en grande** y pulsa **Guardar cambios**. Vuelve a la biblioteca para verificar la portada.

## Implementación

- [ui/views/core.js](../../../src/ui/views/core.js)
- [domain/book-categories.js](../../../src/domain/book-categories.js)

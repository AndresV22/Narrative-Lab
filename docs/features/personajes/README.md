# Personajes y fichas

[Manual de usuario](../../../USER_MANUAL.md#personajes-y-fichas) · [Todas las funciones](../../../docs/features/README.md)

Pulsa cada encabezado de la ficha para plegar la identidad, la descripción, la evolución o las relaciones. Los campos se guardan al escribir. Si cambias el nombre, usa **Guardar** para revisar reemplazos en el manuscrito.

Nombre, papel, descripción y demás campos se guardan al escribir. Pulsa Guardar para revisar posibles sustituciones de nombres en el libro.

Pulsa **Personajes → + Personaje**. Crea primero a quienes participarán en las escenas para poder elegirlos en los demás formularios.

1. Añade foto, nombre, apellidos y apodos separados por comas. Elige su papel en la historia. Registra edad, lugar de nacimiento y fechas de nacimiento y defunción si las conoces.
2. Completa gustos, cosas que le desagradan, descripción, personalidad, objetivos, conflictos y arco narrativo. Guarda la ficha.
3. En **Relaciones con otros personajes**, elige la otra persona, el tipo y una nota opcional. La persona de la ficha ocupa el primer rol. Añade el vínculo y comprueba el mapa. Usa **Quitar** para retirar una conexión.
4. Si cambias datos de identidad y aparece **Cambios en el libro**, revisa cada sustitución propuesta. Desmarca coincidencias ajenas, aplica las seleccionadas o usa **Guardar sin reemplazar** para cambiar únicamente la ficha. Cancela si necesitas revisar antes.
5. Pulsa **PDF — esta ficha** o, desde la lista, **PDF — todos los personajes**. Revisa la impresión y elige guardar como PDF.

Abre la imagen para verla ampliada. Antes de eliminar un personaje revisa sus relaciones y guarda una copia del libro.

## Implementación

- [ui/views/characters.js](../../../src/ui/views/characters.js)
- [ui/bindings/characters.js](../../../src/ui/bindings/characters.js)
- [domain/character-rename-pairs.js](../../../src/domain/character-rename-pairs.js)

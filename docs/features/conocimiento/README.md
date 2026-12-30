# Qué sabe cada personaje

[Manual de usuario](../../../USER_MANUAL.md#qué-sabe-cada-personaje) · [Todas las funciones](../../../docs/features/README.md)

Sirve para detectar que alguien utiliza una pista antes de descubrirla. Crea al personaje y las escenas antes de registrar su conocimiento.

1. En **Continuidad → Qué sabe cada personaje**, crea un dato con un nombre preciso como «Código de la caja» y una descripción.
2. Añade un registro con la escena del descubrimiento, **Descubre** y Ana. Añade otro con la escena de apertura, **Usa la información** y la misma persona.
3. Guarda el dato. Si Ana abre la caja el lunes y descubre la combinación el martes, el aviso enlazará el uso y el primer descubrimiento. Comprueba si falta una escena previa o si debes cambiar las fechas.
4. Vuelve a abrir el dato para añadir, corregir o quitar registros. Puedes registrar en la misma ficha cuándo lo supo cada personaje. El descubrimiento de otra persona no cuenta como el de Ana.

Para trabajar desde **Ficha de escena**, añade el registro, comprueba la escena propuesta, pulsa **Aplicar a la ficha** y guarda la ficha. Sin un descubrimiento y un uso registrados para la misma persona no hay una secuencia que contrastar.

## Implementación

- [ui/story-records.js](../../../src/ui/story-records.js)
- [domain/story-records.js](../../../src/domain/story-records.js)
- [narrative/story-records.js](../../../src/narrative/story-records.js)

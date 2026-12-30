# Objetos

[Manual de usuario](../../../USER_MANUAL.md#objetos) · [Todas las funciones](../../../docs/features/README.md)

Abre **Notas del autor → Objetos** o **Continuidad → Objetos**. Ambas rutas muestran el mismo inventario. Sirve para responder quién tiene un objeto, dónde está y si puede usarse.

1. Pulsa **+ Nuevo objeto**. Escribe su nombre, descripción y, si quieres, añade una imagen PNG, JPEG, GIF o WebP. **Quitar imagen** retira la vista previa.
2. Define su situación inicial antes de la primera escena. Elige Intacto, Perdido o Destruido e indica portador y lugar si los conoces.
3. En **Historial → Añadir registro**, elige escena, acción, personaje y lugar. Si no hay escenas, crea una primero. Usa **Entrega a** con el personaje que lo recibe, **Traslado** para cambiarlo de lugar y **Uso** para comprobar disponibilidad. Puedes utilizar el lugar de la escena.
4. Registra **Pérdida** y **Recuperación** o **Destrucción** y **Reparación**. Una recuperación por sí sola no repara un objeto destruido. Pulsa **Guardar** y revisa el estado resultante en la lista.

Si Ana pierde la llave el lunes y la utiliza el martes, verás un aviso. Si realmente la recuperó, añade ese registro antes del uso. También se comprueba si figura en manos de otra persona. Se comparan las fechas disponibles y se recurre al orden del manuscrito cuando faltan datos.

Desde una ficha de escena puedes abrir un objeto existente sin registrar un uso. Pulsa **Añadir registro** cuando corresponda y guarda también la ficha. **Quitar registro** retira un movimiento. **Eliminar** en el objeto elimina su historial completo.

## Implementación

- [ui/story-records.js](../../../src/ui/story-records.js)
- [domain/story-records.js](../../../src/domain/story-records.js)
- [narrative/story-records.js](../../../src/narrative/story-records.js)

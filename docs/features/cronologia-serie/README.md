# Línea de tiempo de la serie

[Manual de usuario](../../../USER_MANUAL.md#línea-de-tiempo-de-la-serie) · [Todas las funciones](../README.md)

Usa la papelera de un suceso propio de la serie para eliminarlo. Los sucesos de las entregas se editan o eliminan en el libro de origen.

Entra en **Línea de tiempo** desde una serie. Aquí se reúnen los sucesos de sus libros. Con **Añadir suceso** puedes registrar algo que aún no pertenece a una entrega. Por ejemplo, la señal del faro y su recepción en otra isla pueden ocurrir el 12/10/1986 a las 21:00.

- Elige fecha exacta, aproximada o sin fecha. Usa **Personajes y lugares** para enlazar fichas. En sucesos de libros pulsa el icono de enlace. Verás los nombres asociados bajo el título del suceso. Edita la fecha original en la entrega.
- Filtra por origen, personaje o lugar. **Simultáneos** compara instantes e intervalos con hora precisa. Las fechas aproximadas no se tratan como coincidencias exactas.
- En **Narrativo**, quita los filtros y mueve sucesos con las flechas. **Cronológico** vuelve a ordenarlos por fecha.
- Si un libro usa un calendario ficticio, pulsa **Calendarios**. Indica un día de ese calendario y su equivalente civil, por ejemplo «3 Bruma 12» y «12/10/1986». Usa esta opción solo si ambos días duran lo mismo. Sin equivalencia los calendarios se muestran por separado.

## Implementación

- [domain/series-time.js](../../../src/domain/series-time.js)
- [ui/series/timeline.js](../../../src/ui/series/timeline.js)
- [narrative/story-time.js](../../../src/narrative/story-time.js)

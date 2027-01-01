# Relaciones

[Manual de usuario](../../../USER_MANUAL.md#relaciones) · [Todas las funciones](../../../docs/features/README.md)

En Relaciones recientes, pulsa el nombre de un personaje para abrir su ficha.

Crea primero los dos elementos. Abre **Herramientas → Relaciones → + Nueva relación**. Elige el tipo, selecciona ambos extremos, añade una descripción cuando corresponda y pulsa **Vincular**. Para una escena, elige primero su capítulo.

- Puedes unir personaje con capítulo, escena, evento u otro personaje. En un vínculo familiar, la persona A cumple el rol indicado respecto a B. Si A es la madre de B, elige a la madre primero.
- También puedes unir dos eventos, vincular una trama con un personaje, evento o capítulo, y relacionar un lugar con un personaje, trama o evento.
- **Vínculos rápidos** ofrece los cuatro casos frecuentes de personaje con capítulo, personaje con escena, evento con evento y personaje con personaje.

Busca por nombre, descripción o varias palabras, con o sin tildes. Combina tipo y visibilidad. Recorre las páginas de 20, empezando por las conexiones recientes. **Limpiar** restablece los filtros.

Despliega una fila para editar la descripción, ocultar o mostrar el vínculo en el mapa o eliminarlo. Ocultar conserva la relación para los análisis. Eliminar retira la conexión.

## Implementación

- [ui/bindings/relations.js](../../../src/ui/bindings/relations.js)
- [ui/bindings/relationship-list.js](../../../src/ui/bindings/relationship-list.js)
- [narrative/relations.js](../../../src/narrative/relations.js)

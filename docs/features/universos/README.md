# Universos compartidos

[Manual de usuario](../../../USER_MANUAL.md#universos-compartidos) · [Todas las funciones](../README.md)

Abre **Universo → Crear universo** en una serie y ponle nombre. Se incluye la serie actual. En **Vincular obra**, elige otra serie o un libro independiente. Indica si comparten mundo o si la nueva obra deriva de la elegida.

- Selecciona una isla o una obra de la lista para ver sus conexiones. El mapa se adapta al zoom. Si un título es muy largo, puedes leerlo completo en **Obras vinculadas**. Una línea discontinua indica mundo común y una continua indica una derivación.
- Con **Tab** y **Mayús + Tab** recorre las islas y después las filas de la lista. Pulsa **Enter** o **Espacio** para elegir una obra. La ficha cambia y el foco permanece en el botón que usaste. Puedes seguir con **Tab** sin volver al inicio del mapa.
- Con **Conectar fichas** puedes confirmar que dos lugares son el mismo faro. El vínculo mantiene los datos propios de cada obra. Puedes retirarlo con la cruz junto al nombre.
- En **Desvincular obra**, revisa las conexiones afectadas antes de confirmar. Desvincula un libro independiente antes de añadirlo a una serie. **Eliminar universo** conserva los libros y series.

Puedes cambiar de universo con el selector superior. Guarda la biblioteca completa en JSON para conservar las relaciones entre obras.

Módulos · `src/ui/series/universe.js`, `src/domain/saga.js` y `src/domain/import-export-workspace.js`.

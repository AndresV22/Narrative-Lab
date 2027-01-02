# Historia y eras

[Manual de usuario](../../../USER_MANUAL.md#historia-y-eras) · [Todas las funciones](../README.md)

En **Territorio e historia → Historia y eras**, pulsa **Nueva era** e indica la fecha inicial, por ejemplo 01/01/1910. Deja el final vacío si la era continúa.

- Usa **Vincular suceso** para reutilizar un acontecimiento de la línea de tiempo. **Editar vínculo** cambia la era o el lugar y permite retirar la asociación sin borrar el suceso original.
- Usa **Nuevo hito** para un hecho independiente, como la fundación del puerto. Indica su precisión y, si las conoces, las horas. Si una fecha exacta cae fuera de la era, corrige la fecha o elige **Sin era**.
- Selecciona **Todas las eras** y filtra por lugar para reconstruir su historia. Los calendarios ficticios sin equivalencia se distinguen de las fechas civiles. El orden narrativo se conserva.

Las fichas de mundo son privadas. Antes de eliminar una, revisa qué vínculos se retirarán. Si otra ficha la necesita, cambia primero esa referencia. Descarga un respaldo completo antes de hacer cambios importantes.

## Implementación

- [Pantallas y formularios](../../../src/ui/world/atlas.js)
- [Validación y cálculos](../../../src/domain/world/atlas.js)
- [Dependencias entre entregas](../../../src/domain/world/share.js)
- [Pruebas de interfaz](../../../e2e/atlas.spec.js)

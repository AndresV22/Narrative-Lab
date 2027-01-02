# Geografía

[Manual de usuario](../../../USER_MANUAL.md#geografía) · [Todas las funciones](../README.md)

En **Territorio e historia → Geografía**, pulsa **Añadir territorio** para crear una isla. Elige **Nivel superior** si será la raíz. Para situar un puerto dentro de la isla, selecciónala y pulsa **Añadir dentro**. Si el puerto ya existe, usa **Vincular lugar** y revisa la obra de origen antes de elegirlo.

**Cambiar ubicación** mueve la rama completa y conserva las conexiones con los mapas y la historia. La lista excluye el propio territorio y sus descendientes. Abre un lugar para consultar su ruta, sus criaturas y los sucesos asociados. En un lugar vinculado, **Retirar del árbol** conserva la ficha original. Si tiene ubicaciones dentro, elige adónde moverlas. Primero tendrás que reasignar las referencias que lo necesiten.

## Implementación

- [Pantallas y formularios](../../../src/ui/world/atlas.js)
- [Validación y cálculos](../../../src/domain/world/atlas.js)
- [Dependencias entre entregas](../../../src/domain/world/share.js)
- [Pruebas de interfaz](../../../e2e/atlas.spec.js)

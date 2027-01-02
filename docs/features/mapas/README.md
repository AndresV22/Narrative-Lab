# Mapas

[Manual de usuario](../../../USER_MANUAL.md#mapas) · [Todas las funciones](../README.md)

En **Territorio e historia → Mapas**, elige **Subir mapa**, indica el territorio y selecciona una imagen local PNG, JPEG o WebP estática de hasta 5 MiB y 24 megapíxeles. Si no hay territorios, empieza en **Geografía**.

1. Pulsa **Añadir marcador** y elige un lugar. Deja ambas coordenadas vacías y señala la posición en la imagen, o escribe dos porcentajes. Por ejemplo, 33 desde la izquierda y 55 desde arriba. Esc cancela la colocación.
2. Selecciona el punto o su fila en **Lugares** para ver los acontecimientos y abrir la ubicación. El zoom del mapa mantiene las posiciones.
3. Puedes mover o retirar un marcador sin borrar el lugar ni su historia. Antes de reemplazar una imagen desde el lápiz, revisa los puntos en la vista previa.

Las imágenes aumentan el tamaño del respaldo completo. Las copias compatibles para versiones anteriores omiten los mapas.

## Implementación

- [Pantallas y formularios](../../../src/ui/world/atlas.js)
- [Validación y cálculos](../../../src/domain/world/atlas.js)
- [Dependencias entre entregas](../../../src/domain/world/share.js)
- [Pruebas de interfaz](../../../e2e/atlas.spec.js)

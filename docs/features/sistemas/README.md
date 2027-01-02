# Magia y tecnología

[Manual de usuario](../../../USER_MANUAL.md#magia-y-tecnología) · [Todas las funciones](../README.md)

Selecciona la regla para editarla o pulsa **Eliminar regla** si hay varias. Todo sistema necesita al menos una regla. Para retirar el sistema completo abre su edición.

En **Saberes y naturaleza → Magia y tecnología**, pulsa **Nuevo sistema**. Elige el tipo y define la primera regla con la acción, el coste, el recurso, el límite de usos, el periodo, las condiciones y la consecuencia de excederlo.

Por ejemplo, encender una baliza cuesta dos cristales y se permite tres veces por noche. Prueba tres usos y verás seis cristales. Con cuatro verás ocho y el aviso de la consecuencia. Introduce un número entero positivo. La simulación deja intactos el inventario y el manuscrito.

Usa **Añadir regla** para otra acción y **Editar regla** para corregir la seleccionada. Cada sistema conserva sus propias reglas.

## Implementación

- [Pantallas y formularios](../../../src/ui/world/atlas.js)
- [Validación y cálculos](../../../src/domain/world/atlas.js)
- [Dependencias entre entregas](../../../src/domain/world/share.js)
- [Pruebas de interfaz](../../../e2e/atlas.spec.js)

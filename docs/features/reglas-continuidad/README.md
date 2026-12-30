# Reglas de continuidad

[Manual de usuario](../../../USER_MANUAL.md#reglas-de-continuidad) · [Todas las funciones](../../../docs/features/README.md)

En **Continuidad → Reglas de continuidad** elige qué contradicciones comprobar en el libro actual. Desactivar una regla oculta sus avisos y conserva los datos. Para una sola excepción usa la decisión de la tarjeta correspondiente.

- **Objetos y conocimiento.** Controla el uso o entrega de objetos no disponibles y el uso de información antes del descubrimiento.
- **Presencia y trayectos.** Revisa coincidencias en lugares distintos y desplazamientos demasiado rápidos. El mínimo inicial es 15 minutos. Con ese valor, salir a las 10:00 y llegar a otro lugar a las 10:10 genera un aviso. Se necesitan horarios conocidos. El cálculo no utiliza distancias.
- **Vida del personaje.** Activa por separado las apariciones antes de nacer y después de morir. Si son habituales las resurrecciones, puedes desactivar la segunda.
- **Cronología.** Controla retrocesos narrativos, intervalos que terminan antes de comenzar y eventos fuera de fecha.

Define un número entero positivo de minutos y pulsa **Guardar reglas**. Si existen teletransportes, puedes desactivar el control de trayectos. **Restablecer** vuelve a marcar todas las reglas y recupera los 15 minutos. Guarda para confirmar.

## Implementación

- [ui/continuity-settings.js](../../../src/ui/continuity-settings.js)
- [domain/continuity-settings.js](../../../src/domain/continuity-settings.js)

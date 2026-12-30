# Metas de escritura

[Manual de usuario](../../../USER_MANUAL.md#metas-de-escritura) · [Todas las funciones](../README.md)

Abre **Plan → Planificación → Configuración** dentro de un libro. Define la extensión total y las palabras que quieres escribir cada día, semana o mes. Puedes dejar cualquier meta en 0. Pulsa **Guardar planificación**. La extensión se comparte con los metadatos del libro.

En **Resumen** ves cuánto llevas desde el inicio de cada periodo. La semana empieza el lunes. Por ejemplo, si escribes 300 palabras y eliminas 20, avanzas 300 hacia tu meta diaria y el manuscrito crece 280. El panel de progreso también resume el día y la semana.

En **Historial de metas** puedes consultar la última configuración guardada cada día. Los planes y las sesiones viajan en el respaldo JSON. Los libros antiguos mantienen su extensión objetivo y empiezan sin actividad registrada.

## Implementación

- [domain/writing-plan.js](../../../src/domain/writing-plan.js)
- [ui/writing-plan.js](../../../src/ui/writing-plan.js)
- [ui/ui-shell.js](../../../src/ui/ui-shell.js)

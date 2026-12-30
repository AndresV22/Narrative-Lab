# Diario de escritura

[Manual de usuario](../../../USER_MANUAL.md#diario-de-escritura) · [Todas las funciones](../README.md)

Pulsa **Diario** en la barra del editor para abrir directamente la entrada de hoy.

Abre **Planificación → Diario**. Elige primero la fecha y escribe qué ocurrió en la sesión o por dónde quieres seguir. Por ejemplo, en **Siguiente paso** escribe «Mostrar por qué Clara vuelve al puerto». Pulsa **Guardar entrada** antes de cambiar de fecha o sección.

Hay una entrada por día y por libro. El siguiente paso de la entrada más reciente aparece en **Resumen**. Pulsa la fecha para abrirla y continuar. Para corregir una nota anterior, elige su fecha, edita y vuelve a guardar. **Eliminar entrada** pide confirmación.

El diario forma parte del respaldo JSON del libro y se guarda aparte del manuscrito.

## Implementación

- [domain/writing-plan.js](../../../src/domain/writing-plan.js)
- [ui/writing-journal.js](../../../src/ui/writing-journal.js)

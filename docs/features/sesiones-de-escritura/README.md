# Sesiones de escritura

[Manual de usuario](../../../USER_MANUAL.md#sesiones-de-escritura) · [Todas las funciones](../README.md)

El registro automático local está activo por defecto. Al editar el prólogo, un capítulo, una escena o el epílogo empieza una sesión. Se pausa tras cinco minutos sin escribir o al ocultar la pestaña y se reanuda al escribir. Termina tras media hora sin actividad, al cambiar de capítulo y volver a escribir o al cerrar el libro. El tiempo se separa por día local.

En **Planificación → Configuración** puedes desactivar **Registrar sesiones automáticamente**. En **Sesiones**, usa **Iniciar sesión** para dedicar tiempo a escritura, revisión, planificación, investigación, corrección o lectura. Puedes asociar un capítulo. Si ya hay una sesión, pulsa **Finalizar** antes de iniciar otra.

Vuelve a **Sesiones** para **Pausar**, **Reanudar** o **Finalizar**. Si ocultas la pestaña durante una sesión iniciada a mano, pulsa **Reanudar** al volver. Para registrar tiempo fuera de la aplicación usa **Anotar sesión**.

## Implementación

- [application/writing-tracker.js](../../../src/application/writing-tracker.js)
- [ui/writing-sessions.js](../../../src/ui/writing-sessions.js)
- [ui/workspace-controls.js](../../../src/ui/workspace-controls.js)

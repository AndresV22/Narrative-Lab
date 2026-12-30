# Temporizador de escritura

[Manual de usuario](../../../USER_MANUAL.md#temporizador-de-escritura) · [Todas las funciones](../README.md)

En **Planificación → Sesiones**, pulsa **Iniciar sesión** y elige la actividad y el capítulo. Si hay una sesión en curso, pulsa primero **Finalizar**. En **Temporizador** tienes tres opciones.

- **Sin límite** registra el tiempo hasta que finalices.
- **Cuenta atrás** cierra la sesión al agotarse los minutos de trabajo.
- **Pomodoro** alterna trabajo y descanso. Puedes probar con 25 minutos de escritura y 5 de descanso. Pulsa **Siguiente bloque** al volver, incluso si quieres acortar el descanso.

Pulsa **Iniciar sesión** y abre el editor. La barra lateral expandida permite pausar, reanudar y finalizar. También puedes hacerlo en **Sesiones**. Al ocultar la pestaña se pausa el reloj. Pulsa **Reanudar** al volver.

Solo se registra el trabajo de los bloques activos. Durante la pausa y el descanso puedes editar el libro, pero ese tiempo y esas palabras quedan fuera de la sesión. Cerrar el libro termina el reloj. El respaldo conserva la actividad registrada y al abrirlo podrás iniciar un reloj nuevo.

## Implementación

- [application/writing-tracker.js](../../../src/application/writing-tracker.js)
- [ui/writing-timer.js](../../../src/ui/writing-timer.js)
- [ui/writing-sessions.js](../../../src/ui/writing-sessions.js)

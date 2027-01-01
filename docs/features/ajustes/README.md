# Ajustes y apariencia

[Manual de usuario](../../../USER_MANUAL.md#ajustes-y-apariencia) · [Todas las funciones](../../../docs/features/README.md)

Abre el engranaje de la cabecera o **Ajustes** en la biblioteca. Revisa las opciones y pulsa **Guardar ajustes**. Al pie se muestra la versión de la aplicación. Anótala si necesitas comunicar un problema.

- **Apariencia.** Prueba Lino para un fondo claro, Grafito para uno oscuro, Brasas para tonos rojizos y Salvia para tonos verdes. También puedes cambiar de tema desde la paleta de la cabecera. El logo del libro con pluma y estrella cambia de color en la cabecera y en la pestaña del navegador. La elección queda en este navegador.
- **Corrector ortográfico del navegador.** Activa el subrayado de posibles errores. Si el idioma es incorrecto, revisa los idiomas del navegador. Para nombres inventados usa el diccionario del editor.
- **Guardado automático.** Selecciona una pausa de 2, 4, 8 o 12 segundos. Una pausa breve reduce el tiempo que un cambio pasa pendiente.
- **Snapshots automáticos.** Guarda versiones del libro abierto cada 5, 15, 30, 60 o 120 minutos, o desactívalos. Elige intervalos más largos para acumular menos versiones.
- **Panel de progreso.** Actualiza el conteo mientras escribes o al pulsar espacio o punto. El cambio se aplica al abrir o cambiar de editor.
- **Descargar respaldos JSON automáticamente.** Elige desactivado, 15 minutos, una hora o un día. Comprueba que las descargas estén permitidas.
- **Recuperación local** descarga el guardado anterior. **Copia de seguridad** muestra el último respaldo registrado y permite exportar el actual. **Zona de peligro** elimina los datos locales. Lee el apartado de recuperación antes de usarla.

## Implementación

- [ui/views/guide-settings-notes.js](../../../src/ui/views/guide-settings-notes.js)
- [infrastructure/prefs.js](../../../src/infrastructure/prefs.js)
- [ui/themes.js](../../../src/ui/themes.js)
- [Logo de la aplicación](../../../public/pwa-icon.svg)

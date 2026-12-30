# Historial de una escena

[Manual de usuario](../../../USER_MANUAL.md#historial-de-una-escena) · [Todas las funciones](../../../docs/features/README.md)

Abre una escena y elige **Historial → Guardar versión** antes de probar otro final. Al empezar a modificar una escena con contenido ya guardado también se conserva el estado anterior.

Selecciona una versión por fecha y título. Compara **Versión elegida** con **Actual** y pulsa **Restaurar versión** si quieres recuperar el título y el texto. El estado sustituido se guarda también. Se conservan hasta 20 versiones por escena y viajan en el JSON. Para recuperar varios capítulos juntos consulta las versiones del libro.

## Implementación

- [ui/manuscript-tools.js](../../../src/ui/manuscript-tools.js)
- [domain/recovery.js](../../../src/domain/recovery.js)

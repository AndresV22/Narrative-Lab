# Historial de exportaciones

[Manual de usuario](../../../USER_MANUAL.md#historial-de-exportaciones) · [Todas las funciones](../README.md)

Abre **Herramientas → Publicación → Historial de exportaciones** para saber cuándo preparaste la última copia de este libro. Cada fila indica la fecha, el formato, el perfil y qué parte exportaste. Por ejemplo, compara cuántas palabras tenía el manuscrito enviado a tus lectores con las de una edición posterior.

- Se registran las salidas del manuscrito desde Publicación, Exportar libro, capítulos, editor y modo lectura, además del frontal JPG. El recuento excluye títulos añadidos, objetivos y páginas de presentación.
- **Impresión solicitada** también aparece si cancelaste el diálogo del navegador. Comprueba la carpeta de descargas para localizar cada archivo.
- El historial viaja en el respaldo JSON. Solo conserva los datos de cada salida. Para recuperar un texto anterior usa el historial de versiones o una copia de seguridad.

## Implementación

- [ui/bindings/export-history.js](../../../src/ui/bindings/export-history.js)
- [ui/bindings/export.js](../../../src/ui/bindings/export.js)
- [domain/publication.js](../../../src/domain/publication.js)
- [ui/publication.js](../../../src/ui/publication.js)

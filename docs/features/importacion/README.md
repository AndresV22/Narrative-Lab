# Importar y fusionar JSON

[Manual de usuario](../../../USER_MANUAL.md#importar-y-fusionar-json) · [Todas las funciones](../../../docs/features/README.md)

Primero exporta tu biblioteca actual, incluso si vas a fusionar. Vuelve a **Biblioteca → Importar workspace…**, selecciona el archivo JSON de la aplicación y elige cómo tratar los libros entrantes. Los conflictos se deciden por el identificador interno de cada libro, aunque hayas cambiado el título.

- **Fusionar (nuevos ids si hay conflicto)** conserva los libros locales y agrega los importados. Si uno coincide, crea otra copia. Elige esta opción si quieres comparar dos versiones sin perder ninguna.
- **Fusionar (por id)** conserva los libros que solo estaban en tu biblioteca, añade los nuevos y sustituye íntegramente cada libro coincidente por el del archivo. No combina párrafos ni decide cuál versión es más reciente.
- **Reemplazar todo** sustituye el espacio de trabajo actual por el archivo tras una confirmación adicional. Los libros ausentes del archivo desaparecen del espacio activo. Usa esta opción únicamente si quieres restaurar el conjunto completo. Para evitar perder una entrega protegida, esta opción queda desactivada mientras haya alguna en la biblioteca.

**Atención al perfil.** Al fusionar, se conserva tu perfil si ya lo configuraste. Si está vacío, se carga el del respaldo. La papelera local se mantiene aparte.

Por ejemplo, si tu biblioteca contiene A y B y el respaldo contiene otra versión de B y un libro C, conservar ambas copias deja A, B, B importado y C. Fusionar por identificador deja A, B importado y C. Reemplazar deja solo B importado y C.

Los libros antiguos se abren como independientes. Sin datos de mundos se mantiene el esquema 7 para libros compatibles con 1.8.0, el 8 para series y campos adicionales o el 9 para planificación y universos. Las fichas de mundo iniciales usan el esquema 10. El respaldo usa el 11 si incluye idiomas, criaturas, sistemas de magia o tecnología, geografía, mapas o historia, incluso en una instantánea. Visitar estas pantallas mantiene el esquema anterior. Una aplicación anterior puede rechazarlo. En **Respaldos JSON** de la serie puedes descargar una copia compatible de libro en esquema 7 o de serie en esquema 8. Estas copias omiten la enciclopedia y los enlaces de las menciones, también en el historial. El texto escrito se conserva. La copia de serie sin planificación también omite el plan y sus datos asociados. Guarda primero el respaldo completo. Para conservar los universos, exporta toda la biblioteca. Si hay coincidencias de identificador con una serie, usa nuevos identificadores para conservar ambas versiones. El archivo debe ser un JSON válido de la aplicación con una lista de libros, hasta 500 por archivo. Si el esquema es más nuevo, actualiza la aplicación. Si el archivo está dañado, prueba una copia anterior. Un DOCX, PDF, EPUB o CSV no es un respaldo importable.

## Implementación

- [domain/import-export-workspace.js](../../../src/domain/import-export-workspace.js)
- [domain/models.js](../../../src/domain/models.js)
- [ui/ui-modals.js](../../../src/ui/ui-modals.js)

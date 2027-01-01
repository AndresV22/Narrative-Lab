# Planificación y continuidad de la saga

Desde **Biblioteca → Abrir serie**, las herramientas de la saga trabajan sobre entregas existentes e ideas futuras. Los libros se conservan una sola vez.

## Respaldos e importación

En **Respaldos JSON**, descarga la serie para guardar su material privado. La biblioteca completa incluye además los universos. Al importar, **Fusionar (nuevos ids si hay conflicto)** mantiene las obras originales y cambia las referencias de las copias. El perfil local tiene prioridad. La opción **Copia sin planificación** crea un archivo de esquema 8 para la etapa anterior, excluyendo toda la extensión de saga. La opción **Libro autónomo** conserva el flujo de esquema 7. Guarda primero el archivo completo.

El modelo opcional `series[].saga` contiene posiciones, arcos, revelaciones, cabos, hechos, excepciones y textos revisados. `universes[]` enlaza obras por tipo e identificador. Se valida antes de importar y se conserva el formato de exportación 1. No cambia la base de datos física. Módulos en `src/domain/saga.js`, `series.js`, `models.js`, `import-export-workspace.js` y `src/ui/series/space.js`.

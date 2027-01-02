# Planificación y continuidad de la saga

[Manual de usuario](../../../USER_MANUAL.md#planificación-y-continuidad-de-la-saga) · [Todas las funciones](../README.md)

Abre una idea o un arco y elige **Eliminar idea** o **Eliminar arco**. Una revelación tiene papelera. Para retirar un cabo, selecciónalo y pulsa **Eliminar cabo**. Reasigna antes cualquier hito o hecho que necesite la entrada. Los manuscritos se conservan.

Abre una serie en la biblioteca y elige **Plan global**. Pulsa el lápiz para escribir la trama principal. Abre cada portada para guardar su objetivo.

- Con **Planear entrega** puedes preparar un final sin crear otro libro. La tarjeta discontinua es una idea. Ábrela y elige **Convertir en entrega** para crear el libro o incorporar uno independiente. Se añade al final de los tres órdenes. Puedes moverlo en **Entregas**.
- En **Arcos narrativos → Añadir arco**, escribe un hito por libro y elige fichas relacionadas. Por ejemplo, Clara primero desconfía de Ivo y termina confiándole el mapa.
- En **Revelaciones → Añadir revelación**, indica cuándo el lector descubre el secreto. Puedes asociar un arco y un cabo.

En **Cabos sueltos → Nuevo cabo**, registra una pista, promesa, profecía o secreto. Elige el origen y, si lo conoces, el desenlace previsto. Al pasar a **Resuelto**, confirma una entrega real y escribe cómo terminó. Si lo reabres se conserva la resolución anterior. Separar la entrega que lo resolvía devuelve el cabo a **En curso**.

Módulos · `src/ui/series/plan.js`, `saga-controls.js` y `src/domain/saga.js`.

Desde **Biblioteca → Abrir serie**, las herramientas de la saga trabajan sobre entregas existentes e ideas futuras. Los libros se conservan una sola vez.

## Respaldos e importación

En **Respaldos JSON**, descarga la serie para guardar su material privado. La biblioteca completa incluye además los universos. Al importar, **Fusionar (nuevos ids si hay conflicto)** mantiene las obras originales y cambia las referencias de las copias. El perfil local tiene prioridad. La opción **Copia sin planificación** crea un archivo de esquema 8 para la etapa anterior, excluyendo toda la extensión de saga. Si el libro incluye enciclopedia, **Libro autónomo** usa el esquema 10 u 11. Guarda primero el archivo completo. Tanto **Copia compatible sin enciclopedia (esquema 7)** como **Copia sin planificación (esquema 8)** conservan la prosa y omiten la enciclopedia y los enlaces de menciones.

El modelo opcional `series[].saga` contiene posiciones, arcos, revelaciones, cabos, hechos, excepciones y textos revisados. `universes[]` enlaza obras por tipo e identificador. Se valida antes de importar y se conserva el formato de exportación 1. No cambia la base de datos física. Módulos en `src/domain/saga.js`, `series.js`, `models.js`, `import-export-workspace.js` y `src/ui/series/space.js`.

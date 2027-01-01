# Revisión de estilo

[Manual de usuario](../../../USER_MANUAL.md#revisión-de-estilo) · [Todas las funciones](../README.md)

Despliega los avisos del mismo pasaje para revisar coincidencias superpuestas. Al editar el fragmento o su contexto inmediato pueden reaparecer avisos ya decididos.

Abre **Herramientas → Revisión de estilo** para localizar pasajes que podrías pulir. La revisión se ejecuta en tu navegador. Las ventanas de proximidad siguen el orden del manuscrito incluso al cambiar de capítulo o escena. Comprende el prólogo, el texto propio de cada capítulo, sus escenas y el epílogo. Las sugerencias son orientativas.

1. En **Resumen**, pulsa una categoría para ver sus casos o **Revisar pendientes** para recorrer todos en orden de lectura. Las cifras cuentan avisos. En Revisar puedes filtrar por **Posible error**, **Recomendación** o **Informativa**. Cada aviso explica el motivo, da un ejemplo y señala cuándo podría ser intencional. Pulsa **Ajustar criterio** para abrir su configuración. Un pasaje puede tener varios.
2. En **Revisar**, cambia el filtro o usa **Anterior** y **Siguiente**. En avisos agrupados, abre **Ver todas las apariciones** y elige la que quieres editar. Ignorar afecta al grupo. Lee el contexto marcado y comprueba el capítulo o la escena de origen.
3. Pulsa **Ir al texto** para seleccionar el pasaje en el editor. Haz tus cambios y usa **Volver a revisión de estilo** para recalcular los avisos.
4. Usa **Ignorar** para descartar una sugerencia o **Es intencional** si quieres conservar un recurso literario. En **Resumen → Ver decisiones** puedes recuperar un caso con **Restaurar aviso**. Al cambiar el pasaje o su contexto cercano puede volver a aparecer. Las decisiones pertenecen al libro y viajan en el respaldo JSON.

Por ejemplo, escribe «Ventana, ventana, ventana». La tercera aparición genera un aviso. Si el ritmo es deliberado, márcalo como intencional. Para omitir esa palabra en todas las repeticiones del perfil, usa **Ignorar palabra**. Puedes retirarla más tarde en Configuración.

## Implementación

- [ui/style-review.js](../../../src/ui/style-review.js)
- [narrative/style-review.js](../../../src/narrative/style-review.js)

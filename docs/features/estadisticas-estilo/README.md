# Riqueza léxica y ritmo

[Manual de usuario](../../../USER_MANUAL.md#riqueza-léxica-y-ritmo) · [Todas las funciones](../README.md)

Sin texto permite abrir el capítulo vacío. Las comparaciones incluyen capítulos con palabras. Una línea de diálogo puede continuar con ».

En **Herramientas → Revisión de estilo → Estadísticas** consulta el vocabulario y el ritmo de los fragmentos incluidos en el manuscrito. Cada capítulo suma su texto y sus escenas. Prólogo y epílogo aparecen por separado cuando tienen contenido.

- **Diversidad** divide las formas distintas entre las palabras totales. «Luz, luz, faro, mar» tiene tres formas en cuatro palabras, es decir, un 75 %. Se ignoran las mayúsculas. Compara pasajes de extensión similar porque los textos largos tienden a repetir más términos.
- En **Ritmo por capítulo**, cambia el indicador para comparar palabras por oración o párrafo, diversidad, avisos, extensión y minutos estimados a 200 palabras por minuto. Los avisos cuentan también casos ya revisados y cada grupo se atribuye al fragmento que lo detectó.
- El porcentaje de diálogo es una estimación basada en intervenciones que comienzan con raya. Se descuentan los incisos entre rayas y se trata el resto como narración. Los diálogos entre comillas y los usos atípicos de la raya pueden alterar el resultado.
- En **Palabras más frecuentes**, selecciona el manuscrito o un capítulo para ver hasta diez formas y sus recuentos. Incluye artículos y preposiciones. Para investigar repeticiones cercanas utiliza Revisar.

Usa estas diferencias para localizar pasajes que quieras releer. Una escena de conversación puede tener mucho más diálogo que una de acción sin que sea un problema.

## Implementación

- [narrative/style-stats.js](../../../src/narrative/style-stats.js)
- [ui/style-insights.js](../../../src/ui/style-insights.js)

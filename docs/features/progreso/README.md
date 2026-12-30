# Progreso y métricas

[Manual de usuario](../../../USER_MANUAL.md#progreso-y-métricas) · [Todas las funciones](../../../docs/features/README.md)

En una pantalla amplia, abre un libro y pulsa **Panel de progreso** en la cabecera. Vuelve a pulsarlo para ganar espacio. En la biblioteca y los ajustes globales este panel permanece oculto.

Consulta el avance respecto a la meta de palabras y el desglose por capítulo. Se cuentan prólogo, capítulos, escenas y epílogo. Escribir una sinopsis o una nota no acerca el manuscrito a su meta. El porcentaje de escenas terminadas mide otra cosa y depende de los estados de escritura.

Durante la edición, revisa las palabras, los párrafos, la proporción de diálogo y las repeticiones frecuentes del fragmento. Los párrafos se estiman a partir de los bloques del texto. En fragmentos muy largos se pueden suspender métricas para mantener la fluidez. Desde el panel también puedes revisar relaciones recientes y abrir **Análisis**.

## Implementación

- [ui/ui-shell.js](../../../src/ui/ui-shell.js)
- [narrative/stats.js](../../../src/narrative/stats.js)

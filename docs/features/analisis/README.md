# Análisis del libro

[Manual de usuario](../../../USER_MANUAL.md#análisis-del-libro) · [Todas las funciones](../../../docs/features/README.md)

Consulta el número de capítulos, escenas y palabras junto a la puntuación. Con menos de dos capítulos y dos escenas verás **Muestra limitada**. Incluso un 100 solo refleja los avisos que ha podido detectar la aplicación.

Abre Ver desglose para consultar el total del manuscrito y los campos de apoyo que suma Análisis. Progreso cuenta prólogo, capítulos, escenas y epílogo.

Abre **Revisión → Análisis** o accede desde el panel de progreso. La **Salud narrativa** es un indicador sobre 100 acompañado de fortalezas. Úsalo para localizar información que falta. La calidad literaria queda a tu criterio.

- **Resumen** cuenta palabras, capítulos, escenas, personajes y personajes con vínculos. Estima el tiempo de lectura a 200 palabras por minuto, aunque uses otro ritmo en el lector.
- **Detalle** señala capítulos sin objetivo, escenas vacías y personajes o eventos sin vínculos. El contador del menú destaca los avisos y deja fuera las sugerencias informativas.
- **Línea de tiempo** ayuda a localizar órdenes duplicados, eventos sin posición clara y posibles contradicciones entre fechas y orden.

Completa los datos en la sección de origen y vuelve a abrir el análisis. Para investigar si el personaje podía estar allí o conocer un secreto, abre Continuidad.

## Implementación

- [ui/views/analysis.js](../../../src/ui/views/analysis.js)
- [narrative/issues.js](../../../src/narrative/issues.js)
- [narrative/health.js](../../../src/narrative/health.js)

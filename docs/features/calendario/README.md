# Fechas y calendario ficticio

[Manual de usuario](../../../USER_MANUAL.md#fechas-y-calendario-ficticio) · [Todas las funciones](../../../docs/features/README.md)

Usa un sistema coherente en escenas, personajes y eventos para que se puedan comparar.

- **Civil.** Escribe 24/05/2026 o 2026-05-24.
- **Relativo.** Si importa cuánto tiempo ha pasado, utiliza Día 1, Día 2 y así sucesivamente.
- **Ficticio.** En **Continuidad → Calendario ficticio**, escribe un nombre, pulsa **+ Mes** y registra en orden cada nombre y duración en días. Evita nombres repetidos. Quita filas incorrectas y pulsa **Guardar calendario**. Si el primer mes es Bruma, escribe **3 Bruma 12** para el tercer día de ese mes en el año 12.

La duración de cada mes se repite cada año. Revisa las etiquetas anteriores si cambias los nombres o la duración de los meses. La fecha escrita se conserva como texto. Dos sistemas distintos no tienen una equivalencia automática.

Para ordenar descubrimientos y movimientos se comparan primero las fechas compatibles y, en el mismo día, las horas conocidas. Cuando no bastan esos datos se utiliza el orden del manuscrito y los avisos afectados son orientativos.

## Implementación

- [ui/calendar.js](../../../src/ui/calendar.js)
- [domain/story-calendar.js](../../../src/domain/story-calendar.js)
- [narrative/story-time.js](../../../src/narrative/story-time.js)

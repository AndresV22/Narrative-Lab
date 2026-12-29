# Paletas de lectura y escritura

El botón de paleta de la cabecera y **Ajustes → Apariencia** cambian el tema sin volver a montar el editor. La elección se guarda en `nl_theme` en el navegador. No se añade al respaldo, a la impresión ni al texto del libro.

- **Lino** combina marfil y arcilla. El fondo es más oscuro que la hoja para distinguir el manuscrito sin usar blanco puro.
- **Grafito** es el tema inicial. Usa carbón cálido y acentos de miel.
- **Brasas** sustituye el gris por burdeos y el dorado por cobre. Es una opción para quienes prefieren tonos rojizos de noche. La comodidad visual depende de la persona y de la iluminación.
- **Salvia** combina olivo y pergamino. Es la alternativa clara con menos tonos anaranjados.

**Papel cálido** funciona de forma independiente. Mantiene la hoja en crema `#f7efdd` y la tinta en marrón `#382f26`. Desactívalo para que la hoja siga el tema. Las carátulas y los colores de tarjeta elegidos por el usuario se conservan.

## Criterios

Las paletas son originales. La separación de fondo, superficie, interacción y texto sigue los [usos de las escalas de Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale). Los tonos de énfasis sirven para enlaces, iconos y foco. Las acciones sólidas llevan texto blanco. Los bordes decorativos separan superficies y los bordes de control identifican campos.

Las pruebas usan la luminancia relativa de sRGB y los mínimos de WCAG 2.2 de [4,5 a 1 para texto normal](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) y [3 a 1 para elementos visuales necesarios de controles](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Comprueban los colores base sólidos, sin certificar cada composición, transparencia o color manual de un manuscrito.

| Uso | Lino | Grafito | Brasas | Salvia |
|---|---|---|---|---|
| Fondo | `#f1eae0` | `#191816` | `#201314` | `#e2e7da` |
| Panel | `#faf5ed` | `#22211f` | `#2c191a` | `#f0f2e7` |
| Selección | `#eae0d2` | `#302d29` | `#402425` | `#d7dfcf` |
| Hoja | `#fffaf2` | `#292724` | `#341e1d` | `#faf9eb` |
| Tinta | `#342921` | `#f3e9d9` | `#f6ddc8` | `#24352b` |
| Texto secundario | `#68574a` | `#c1b5a5` | `#d4aa98` | `#495d4f` |
| Divisor | `#d7c9b7` | `#49433b` | `#593334` | `#bdc9b7` |
| Borde de campo | `#8c755f` | `#958775` | `#ac7566` | `#6b816e` |
| Énfasis | `#87401f` | `#efc489` | `#ffad84` | `#2a5943` |
| Acción | `#914722` | `#8a5227` | `#9e412e` | `#38634e` |
| Acción al pasar el cursor | `#743516` | `#77431c` | `#833527` | `#244c38` |
| Confirmación | `#225c48` | `#9bd5b1` | `#c8d39c` | `#24573b` |
| Aviso | `#734707` | `#f1cb82` | `#ffc080` | `#714608` |
| Error | `#9d302a` | `#ffa69a` | `#ff9e9b` | `#932b27` |
| ink / page | 13.61:1 | 12.39:1 | 11.93:1 | 12.24:1 |
| muted / surface | 6.34:1 | 7.98:1 | 7.93:1 | 6.27:1 |
| control / raised | 3.34:1 | 3.91:1 | 3.67:1 | 3.07:1 |
| action / white | 6.71:1 | 6.33:1 | 6.46:1 | 6.86:1 |

## Verificación

Edita los tonos en `src/ui/themes.js`. Ejecuta `npm test -- src/ui/themes.test.js` para comprobar el contraste y `npm run test:e2e -- themes.spec.js` para comprobar en Chrome las hojas, la persistencia y la integridad del contenido.

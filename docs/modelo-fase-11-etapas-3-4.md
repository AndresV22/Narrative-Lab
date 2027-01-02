# Rinconcito narrativo · Construcción de mundos · Etapas 3 y 4

**Implementado en la rama de construcción de mundos.** El esquema 11 identifica el formato de datos. La [muestra v11](ejemplo-atlas-v11.json) se puede importar en un perfil vacío.

[Plan conjunto de pruebas](pruebas-fase-11-etapas-1-2.md) · [Base ficticia v10](ejemplo-mundos-v10.json) · [Roadmap](../ROADMAP.md#fase-11)

## Cómo se conectan las pantallas

| Vista de autor en el libro o la serie | Recorrido de ejemplo |
| --- | --- |
| Idiomas y diccionario | Buscar «Ael» en Talés, leer su pronunciación y pasar a «Sira». En Véspero la misma grafía significa otra cosa. |
| Especies y criaturas | Consultar la Garza de bruma y abrir Alba para ver sus propias señas, hábitat y vínculo con Clara. |
| Magia y tecnología | Elegir una regla. Comparar el gasto previsto de dos y cuatro usos de la baliza. Revisar las consecuencias del exceso. |
| Geografía | Recorrer Archipiélago de Bruma → Isla del Faro → Puerto Gris. Elegir por libro de origen entre lugares homónimos. |
| Mapas | Abrir la carta, elegir un punto con el ratón o la lista y saltar a la ficha o a los acontecimientos. |
| Historia y eras | Ver la Era de los faros, abrir el hito de 1912 y volver al Cabo del Vigía en el mapa. |

Las seis pantallas se abren en la barra lateral de un libro o serie. Los cambios se guardan en el dispositivo. Se pueden respaldar junto con las imágenes. Las consultas, simulaciones y cambios de zoom no crean fichas.

## Contrato común

Se amplía el `world` opcional del libro o la serie. Se conservan `entries`, `templates`, `extensions`, `links`, `mentions` en libros y `bindings` en series. Los dos nuevos índices opcionales son `geography` e `history`. Ausencia equivale a lista vacía en memoria. Una consulta nunca materializa datos en el archivo.

- Cada ficha nueva usa la envoltura v10 con `id` estable, `kind`, `title`, `summary`, `tags`, `revision`, `templateId`, `templateRevision` y `values`. Se añade `details` según el tipo. Los campos personalizados siguen en `values` y mantienen su versión de plantilla. La primera alta incorpora la plantilla base del tipo cuando haga falta.
- `Ref` conserva la forma `{ "kind": "entry", "id": "garza" }`. En un libro, las fichas nativas usan `place`, `event`, `character` u otro tipo nativo. En una serie, `catalog` apunta al identificador del catálogo y se valida el tipo real. Cada referencia se resuelve en el mismo libro o serie. Nunca se enlaza a otro propietario por coincidencia de texto.
- Las relaciones estructurales tienen una sola fuente. Por ejemplo, «Ejemplares conocidos» se calcula buscando criaturas de esa especie. El mapa y la historia consultan el nombre actual del lugar. Los enlaces narrativos libres siguen en `links`. Los índices de búsqueda, recuentos, selección, zoom, resultados de simulación y posición del panel son derivados o locales.
- Las ilustraciones del bestiario y símbolos del idioma son muestras visuales. El contenido que introduce el autor es texto plano salvo las imágenes de mapas. Las etiquetas y descripciones no se ejecutan como HTML.

## Etapa 3 · Saberes y naturaleza

Los nombres de campo de la tabla pertenecen a `details`. `?` indica un valor opcional y `[]` una lista. Los títulos, significados y descripciones usan `title` y `summary` de la ficha.

| Tipo | Datos | Reglas |
| --- | --- | --- |
| `language` | `script`, `grammar?`, `speakers: Ref[]` | Escritura, gramática y comunidades u organizaciones hablantes. Un idioma puede empezar sin palabras. |
| `term` | `language: Ref`, `pronunciation`, `part`, `variants: string[]`, `example?`, `translation?`, `related: Ref[]` | Una ficha por acepción con idioma obligatorio y significado. Se permiten homógrafos. Buscar sin tildes conserva la grafía, el alfabeto y las mayúsculas originales. Las relacionadas apuntan a palabras distintas. |
| `species` | `habitats: Ref[]`, `traits`, `behavior?`, `weakness?` | Hábitats en lugares o territorios. Una especie puede existir sin ejemplares. |
| `creature` | `species: Ref`, `location?: Ref`, `traits`, `behavior?`, `connections: Ref[]` | Ejemplar con especie obligatoria. Se muestran por separado los rasgos de la especie. Un personaje ya registrado se vincula sin duplicarlo. |
| `system` | `mode`, `source`, `users: Ref[]`, `rules: Rule[]` | `magic` o `technology`. Cada sistema admite varias reglas. Sus usuarios pueden ser fichas individuales o grupos. |

### Costes y límites

Una regla pertenece al sistema y lleva `id` local estable, `name`, `cost` por uso, `resource`, `limit` de usos, `period`, `condition` y `consequence`. El coste es finito y no negativo. El límite y la cantidad probada son enteros positivos. El recurso es una etiqueta de la regla, sin conversiones implícitas entre recursos. Las condiciones narrativas quedan a juicio del autor.

```json
{
  "id": "encender",
  "name": "Encender una baliza",
  "cost": 2,
  "resource": "cristales",
  "limit": 3,
  "period": "por noche",
  "condition": "Se necesita agua de mar y una línea de visión despejada.",
  "consequence": "Al cuarto intento, el farero pierde la voz hasta el amanecer."
}
```

El gasto previsto es `cost × usos`. Tres usos cuestan seis cristales y se admiten. Cuatro proyectan ocho y muestran la consecuencia. El cálculo no consume inventario, altera escenas ni crea avisos de continuidad. Al cambiar de regla se recalcula con la regla elegida.

## Etapa 4 · Territorio e historia

### Lugares y territorios

Un lugar existente conserva su ficha de `places` o su identidad de catálogo. Se usa `region` con `details.type` para un territorio nuevo de la enciclopedia, como archipiélago o isla. El mismo selector permite elegir ambos. Antes de crear, se muestran coincidencias y procedencia para poder reutilizar una ficha.

`world.geography[]` contiene `{ id, place: Ref, parent: Ref | null }`. Una fila por nodo, un padre como máximo y cualquier número de raíces. El padre debe estar en el mismo árbol. Se rechazan duplicados, referencias a sí mismo, descendientes como padre y ciclos al importar. Mover conserva la identidad, los hijos y los marcadores. Desvincular un nodo del árbol requiere resolver antes el destino de sus hijos. La ficha original permanece.

```json
{
  "id": "geo-2",
  "place": { "kind": "catalog", "id": "661bad99-4d50-4f79-b089-463744854503" },
  "parent": { "kind": "entry", "id": "faro" }
}
```

Esta referencia elige Puerto Gris de **Cartas a la deriva**. La muestra v10 tiene otros dos Puerto Gris. Cambiar el nombre de uno no debe mover marcadores de otro.

### Imágenes y marcadores

`atlasMap` contiene en `details` el territorio `area: Ref`, `imageDataUrl`, dimensiones originales `width` y `height` y `pins[]`. Una imagen por mapa, incluida en el respaldo completo. Se permiten varios mapas por territorio. El mapa propio se importa y procesa en el dispositivo.

- Al subir un mapa se decodifica la imagen local, se comprueba su formato y se estima su tamaño en el respaldo. Se admiten PNG, JPEG o WebP estáticos de hasta 5 MiB y 24 megapíxeles. Al importar JSON se cotejan firma, dimensiones de la cabecera, dimensiones declaradas y tamaño.
- Cada marcador tiene `id` único en su mapa, `place: Ref` y `x`, `y` finitos entre 0 y 1 inclusive. La esquina superior izquierda de la imagen orientada es el origen. Calcular sobre el rectángulo de imagen, excluyendo márgenes. La punta de un marcador en `0.39, 0.519` sobre 2000 × 1320 se sitúa en 780 × 685,08 píxeles. Redondear solo al dibujar.
- Una ubicación por ficha en cada mapa. Si se repite, ofrecer mover el marcador. La misma ficha puede aparecer en otras escalas. Mantener lista accesible y entrada por porcentajes para operar sin arrastrar. Mostrar la procedencia de los homónimos.
- Retirar un punto conserva el lugar, sus acontecimientos y el resto de mapas. Sustituir una imagen requiere revisar los puntos antes de guardar. Ante error o cancelación, mantener la versión anterior completa.

### Eras y hechos históricos

| Estructura | Campos | Significado |
| --- | --- | --- |
| `era.details` | `dateLabel`, `endDate: string o null`, `calendarId?` | Intervalo inclusivo. Un final nulo indica una era abierta. Se permiten solapamientos, sin asignación automática. |
| `milestone.details` | `dateLabel`, `startTime?`, `endDate?`, `endTime?`, `precision`, `calendarId?` | Hecho histórico independiente de las escenas. `precision` admite `exact`, `approximate` o `unknown`. |
| `world.history[]` | `id`, `event: Ref`, `era: Ref o null`, `place: Ref o null` | Una asociación por hecho. Apunta a un `milestone` o a un evento existente. Un suceso nativo conserva su fecha, contenido y hora en origen. |

En **Historia y eras** se mezclan los hechos independientes con los sucesos elegidos de la línea de tiempo. Se conservan las fechas civiles en el formato existente y los identificadores de calendario de su ámbito. Reutilizar las equivalencias y las reglas de precisión de la cronología. Los hechos sin escala comparable se agrupan por calendario o en «Sin fecha». Una hora ausente no implica medianoche ni simultaneidad. No se modifica `narrativeOrder`.

Rechazar intervalos exactos invertidos. Si un hecho exacto y comparable cae fuera de la era escogida, pedir corrección o dejarlo sin era. Una estimación o un calendario sin equivalencia se presenta como tal. Al borrar una era se propone dejar sus hechos sin era. Borrar un vínculo histórico nunca elimina un evento de la narración.

## Respaldo y compatibilidad

| Operación | Comportamiento verificable |
| --- | --- |
| Abrir un JSON anterior | Mantener todas las rutas de importación aceptadas actualmente, incluidas las muestras sin versión que ya se admiten. Nada se infiere del nombre, las menciones textuales ni las etiquetas de una ficha personalizada. |
| Exportar sin usar las etapas 3 y 4 | Conservar la selección mínima actual de esquema 7, 8, 9 o 10 según los datos exportados. No añadir plantillas ni listas nuevas por visitar una pantalla. |
| Exportar datos nuevos | Usar `schemaVersion: 11` cuando el ámbito incluya tipos o plantillas nuevos, geografía o historia, también dentro de un snapshot. Conservar `exportFormatVersion: 1` en los paquetes que ya lo incluyen. Calcular por contenido de la biblioteca, serie o libro efectivamente exportado. |
| Abrir un v11 en una versión anterior | Una versión que solo reconoce v10 lo rechaza por ser posterior. Nunca etiquetar como v10 un contenido que v10 no puede interpretar. La compatibilidad es de lectura hacia atrás. |
| Copia para versiones antiguas | Las opciones compatibles para un libro (v7) y una serie (v8) omiten los datos de mundo, incluso en instantáneas. La copia v8 también omite la planificación. Guardar primero el respaldo completo. |
| Importar dos veces o con nuevos ID | Resolver primero colisiones según las opciones existentes. En copias, remapear por propietario, tipo e ID, incluidas referencias de plantillas, catálogos, calendarios, marcadores, eras, hechos, vínculos y menciones. Conservar IDs internos de regla y punto en su nuevo ámbito. Validar el grafo completo antes de escribir. |

### Protección y datos compartidos

- Compartir una ficha muestra sus dependencias y el tamaño de las imágenes. Recorrer cada destino una vez incluso ante referencias mutuas. Resolver las referencias nativas a través de las vinculaciones existentes. Si falta una identidad local, ofrecer vincular o cancelar antes de aplicar. Nunca elegir una ficha por nombre ni escribir en entregas protegidas.
- Las copias locales siguen el flujo de revisión de `bindings`. Una actualización debe conservar modificaciones locales salvo aceptación expresa. Separar un libro conserva sus fichas locales y su texto. Un respaldo autónomo no puede depender de IDs de otra obra.
- Al eliminar, enumerar referencias entrantes. Ofrecer reasignar las obligatorias antes de borrar y confirmar las desvinculaciones opcionales. La eliminación de una palabra, por ejemplo, no debe borrar caracteres del manuscrito. Las menciones continúan separadas del texto y la arroba literal se conserva.
- Todo el material nuevo es de autor. Con límite de lector, excluir datos, miniaturas, mapas, leyendas, sugerencias, resultados, metadatos y recuentos privados. Evaluar las versiones aprobadas de contenido nativo con las reglas actuales.
- Si el archivo es posterior, falta una plantilla o una referencia, falla la validación de imagen, hay una jerarquía circular o se agota el espacio, cancelar la operación completa y mantener la biblioteca de partida.

## Ejemplo y verificación

El [ejemplo importable](ejemplo-atlas-v11.json) usa el esquema 11. Se parte de los cinco libros, dos series y un universo de la muestra v10. Solo se amplía el mundo de **Las islas del eco** con nueve plantillas, 28 fichas, siete nodos y seis asociaciones históricas. La carta contiene cuatro marcadores. Tres hechos de la vista histórica proceden del catálogo y tres son hitos nuevos.

Las pruebas del dominio y los recorridos en Chrome cubren la lectura, los cambios y la recuperación. Consulta los casos 17–32 del [plan conjunto](pruebas-fase-11-etapas-1-2.md).

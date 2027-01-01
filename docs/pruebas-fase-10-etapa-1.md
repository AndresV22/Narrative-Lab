# Pruebas manuales · Fase 10, etapa 1

Usa la vista local de la versión [1.9.0](https://github.com/AndresV22/Narrative-Lab/releases/tag/1.9.0) y dos perfiles de Chrome temporales sin sesión. Comprueba que **Ajustes** muestre **Versión 1.9.0**. Trabaja solo con datos ficticios. Nunca uses la biblioteca habitual, ni siquiera para exportar. Registra la revisión, el sistema, el tamaño de ventana y el zoom.

## Preparación

En el primer perfil crea **El faro** y **La carta** como libros independientes. Añade una escena a cada uno con texto diferente, una frase en negrita y dos párrafos. Crea una ficha de **Clara Vidal** en ambos, de 24 y 27 años respectivamente. Añade un lugar llamado **Puerto Gris** en el primero. Exporta la biblioteca como referencia.

## Recorrido y resultados esperados

1. **Colecciones.** Marca El faro como favorito y agrégalo a dos colecciones. Abre **•••** junto al nombre de una colección, pulsa **Eliminar colección** y cancela. Repite y confirma con **Eliminar**. Tras recargar quedan los dos libros, el favorito y la otra colección. Repite con una colección vacía.
2. **Serie.** Desde **Organizar en serie** bajo El faro, pulsa **Convertir en serie**. Titúlala Las islas. Añade La carta desde **Entregas** y crea una precuela. Comprueba que siguen disponibles los capítulos, las fichas y el historial. Vuelve a la biblioteca. En la barra lateral comprueba que **Series** está entre Favoritos y Colecciones, que Las islas abre la serie y que **Libros** mantiene las tres entregas. Repite con la barra contraída. Pulsa **+** junto a **Series**, cancela con Esc y comprueba que la lista sigue igual. Después crea una serie sin entregas y cancela el primer libro.
3. **Órdenes.** Sube la precuela al primer lugar en **Cronología** y al segundo en **Lectura recomendada**. Tras recargar, cada orden conserva su elección y **Publicación** mantiene la precuela al final.
4. **Identidad y protección.** Protege El faro. Revisa las coincidencias del catálogo y cancela. Las dos Claras siguen separadas. Vincúlalas y abre **Evolución**. Debes ver las edades originales. Cambia solo la ocupación de La carta. Revisa un cambio común de lugar de nacimiento y aplícalo únicamente a La carta. El faro permanece en lectura y conserva sus valores.
5. **Reutilización.** Reutiliza a Clara en la precuela. Retira su participación y vuelve a vincularla. Debe quedar una sola Clara en ese libro. Revisa las conexiones del **Mapa conjunto** y su procedencia.
6. **Cronología.** Añade dos sucesos el 12/10/1986 a las 21:00 y un tercero aproximado. Enlaza a Clara y Puerto Gris. Filtra por ambos, compara los dos exactos y cambia el orden narrativo sin alterar el cronológico. Si hay calendario ficticio, comprueba que solo se compara con fechas civiles después de indicar la equivalencia.
7. **Copias.** En **Respaldos JSON** descarga la serie completa y La carta como libro autónomo. En el segundo perfil importa el libro autónomo. Conserva el manuscrito y una nota con la ocupación. En un perfil vacío importa la serie completa y verifica los órdenes, la protección, las notas y los vínculos. Importa otra vez, cancela y luego usa **Fusionar (nuevos ids si hay conflicto)**. Deben quedar dos series independientes. Con una entrega protegida debe estar desactivado **Reemplazar todo**.
8. **Separación.** En una de las copias, separa La carta. Comprueba que conserva su contenido y se puede editar. Cancela la eliminación de la serie y después confírmala. Todos los libros siguen presentes. La otra serie queda intacta.
9. **Compatibilidad y ayuda.** Importa el JSON v6 ficticio en un perfil limpio. Comprueba los 50 libros, 60 capítulos, 300 escenas y 150.000 palabras. En el manual busca «equivalencia», abre **Línea de tiempo de la serie** y vuelve al índice. La búsqueda debe seguir visible.
10. **Presentación.** Revisa Inicio, Entregas, Catálogo, Evolución y Línea de tiempo con Lino, Brasas, Salvia y Grafito. Repite al 125 % y 150 % con Tab, Mayús+Tab, Enter y Esc. Comprueba foco, cierres, contraste, textos y botones. Distingue la emulación de las pruebas en Windows o tableta física.

## Informe

Anota por caso **Correcto**, **Fallo** o **Pendiente**. Incluye pasos, resultado esperado, resultado observado y captura si hubo problemas. Indica qué contenido cotejaste por completo y qué revisaste por muestreo. Si un libro pierde texto o se modifica sin autorización, conserva las copias ficticias y detén ese recorrido.

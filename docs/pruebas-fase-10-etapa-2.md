# Plan de pruebas · Fase 10, etapa 2

**Objetivo** · Verificar que se puede planificar y revisar una saga, generar documentos para lectores y recuperar la biblioteca sin perder texto ni revelar información posterior al límite elegido.

## Preparación

Usa Chrome con dos perfiles temporales sin sesión, A y B. Comprueba que la vista local corresponde a la etiqueta [1.9.0](https://github.com/AndresV22/Narrative-Lab/releases/tag/1.9.0). Si está activa la vista habitual del proyecto, abre [la aplicación local](http://127.0.0.1:5198/). Anota la revisión, el sistema, el tamaño de ventana y el zoom. En **Ajustes** debe aparecer **Versión 1.9.0**. Si no has podido comprobar el commit, anótalo en el informe.

Usa exclusivamente [la biblioteca ficticia de esta etapa](ejemplo-saga-v9.json). En A, entra en **Importar workspace…**, elige el archivo y pulsa **Fusionar (por id)**. Espera a que termine el guardado. Conserva el archivo original para repetir casos en un perfil limpio. No importes nada en la biblioteca habitual. No publiques ni envíes los documentos.

**Punto de partida** · Deben aparecer cinco libros, dos series y un universo. En **Las islas del eco** hay tres entregas reales y una idea. La primera entrega está protegida. La precuela es la tercera en publicación y la primera en cronología. **Crónicas de sal** tiene una entrega y **Un verano en Bruma** es independiente.

Realiza los casos 1 a 7 antes de alterar los datos de referencia. Al terminar cada caso con un límite activo, vuelve a **Control de spoilers → Vista de autor**.

## Retest breve de las correcciones

Con el ejemplo recién importado en A, comprueba estos puntos antes de editar textos o cambiar el orden. Si solo revisas las correcciones, basta con este bloque.

1. **PDF de la serie.** En Las islas del eco → Exportar, descarga los documentos de la tabla. Cuenta las páginas, incluidas las que pudieran estar en blanco. Todas deben tener contenido. Comprueba que la numeración avanza de uno en uno y que la primera y la última sección coinciden con la vista previa.

   | Selección | Autor | Hasta libro 1 | Hasta libro 2 | Hasta libro 3 |
   |---|---:|---:|---:|---:|
   | Libro individual, por cada entrega disponible | 1 | 1 | 1 | 1 |
   | Volumen conjunto | 6 | 1 | 2 | 3 |
   | Biblia de la serie | 11 | 5 | 7 | 9 |
   | Cronología | 3 | 1 | 2 | 3 |
   | Informe de continuidad | 3 | Oculto | Oculto | Oculto |

2. **Word y propiedades.** Abre en Word la biblia limitada al libro 1 y el volumen de autor. Las secciones deben comenzar en la página siguiente sin forzar impares. El número de páginas puede depender del programa y de las fuentes. En PDF y Word verifica que los documentos limitados indiquen el límite en el título y omitan el nombre de la autora, el título privado de la serie y «tinta roja». El volumen de autor debe identificar a Eva Isla y conservar las tres primeras frases en negrita.
3. **Publicación de un libro.** En vista de autor, abre una entrega editable y añade un segundo capítulo breve. En **Publicación → Capítulos y escenas**, activa **Comenzar en página derecha**. Comprueba que allí sí se respeta el inicio en página impar. Usa un perfil aparte si vas a continuar con el ejemplo original.
4. **Mapa con datos.** En Universo, abre Archipiélago de Bruma con sus tres islas. Prueba Lino, Salvia, Grafito y Brasas al 100 %, 125 % y 150 % de Chrome en 1022 × 664, 1032 × 1376 y 1376 × 1032. Anota el tamaño interior en píxeles CSS tras cada cambio de zoom. Si solo conoces el tamaño de la ventana, indícalo. Distingue el zoom del navegador de la escala de la previsualización.

   - Comprueba que caben las tres islas sin desplazamiento horizontal y que sus botones no se solapan. Desde **Vincular obra**, pulsa Tab una vez para llegar a la primera isla.
   - Avanza con Tab por las tres islas y las tres filas de **Obras vinculadas**. Pulsa Enter en cada una, incluida la ya seleccionada. Repite en sentido inverso con Mayús + Tab y Espacio. El contorno debe seguir en el mismo botón tras cada activación. El siguiente Tab debe avanzar desde ahí, sin volver al principio ni abrir un diálogo para recuperar el foco.
   - Comprueba que el mapa, la marca de la lista y la ficha coinciden. **Las islas del eco** tiene dos conexiones. **Crónicas de sal** deriva de esa serie y **Un verano en Bruma** comparte su mundo. Selecciona Crónicas de sal, abre **Desvincular obra** y comprueba el nombre. Cancela con Esc. El foco debe volver a Desvincular obra y las tres obras deben seguir vinculadas.

5. **Dispositivos.** Cuando estén disponibles, repite el mapa y la revisión de documentos en Windows y en una tableta grande real. En la tableta cambia la orientación, selecciona las islas con el dedo y abre y cierra el teclado virtual al editar una idea. Indica por separado los resultados de cada equipo.

## Recorrido con los datos originales

1. **Plan global.** Abre Las islas del eco. Verifica la trama, las tres portadas y la tarjeta discontinua de El último puerto. Abre los dos arcos, comprueba sus cuatro hitos y cancela. En Revelaciones debe aparecer La clave de los fareros. Pulsa Planear entrega, escribe un título, pulsa Esc y recarga. Siguen existiendo cinco libros y una sola idea.

2. **Estadísticas.** Comprueba 37 palabras en total, 13, 13 y 11 por libro. Las metas suman 500, el avance es 7 %, la escritura suma 1 h y la lectura estimada es 1 min. En Apariciones y Punto de vista, Clara Vidal debe tener una escena por entrega. En Ritmo deben verse 13, 13 y 11. La cuarta tarjeta del plan no altera los totales.

3. **Buscar en la serie.** Escribe «brujula» sin tilde y elige Manuscritos. Espera tres escenas. Filtra por libro y comprueba el contexto. El primer libro protegido permite leer, sin acción de edición. La segunda escena se puede abrir. En Notas, «tinta roja» devuelve tres notas privadas. Busca «xyzsinresultado» y comprueba el estado vacío.

4. **Continuidad.** Espera tres hechos y dos avisos. Clara tiene 16 años en 1978 y el hecho declara 29. También utiliza una clave antes de aprenderla. Coteja los contextos de ambas entregas. Marca el segundo aviso como intencionado y cancela. Repite, escribe un motivo y confirma. Tras recargar debe haber un aviso y una excepción con el motivo. Vuelve a revisar para recuperar los dos avisos.

5. **Control de spoilers.** Abre el lápiz de una versión y revisa el original privado. Cancela. Selecciona Libro 01 y recorre Plan, Cabos, Estadísticas, Buscar y Exportar. Se admite «Aprendiz en Puerto Gris» y el fragmento «Clara vio una luz en el puerto». Quedan fuera «guardiana del código», «Cartas a la deriva», «El juramento», «tinta roja» y el desenlace previsto. Comprueba también los selectores, recuentos y búsquedas sin resultados. Continuidad y Universo quedan reservados al autor. En Libro 02 debe aparecer la redacción de cartógrafa y dejar de aparecer la de aprendiz. La precuela sigue oculta hasta Libro 03.

6. **PDF y Word.** Con Libro 01 como límite, prueba Libro individual, Volumen conjunto, Biblia de la serie y Cronología. Abre Revisar documento, cancela y repite para descargar en los dos formatos. Comprueba los archivos abiertos, sus propiedades y sus títulos. El manuscrito limitado contiene la redacción aprobada, sin la frase privada sobre la brújula. La biblia admite la versión de aprendiz. El informe privado no se ofrece. En vista de autor, revisa que el volumen reúna las tres escenas en orden, conserve la negrita y que la cronología comience en 1978. Descarga el informe y coteja los avisos. Anota cada combinación probada.

7. **JSON y recuperación.** En Biblioteca, exporta el workspace completo. Desde Respaldos JSON de la serie guarda también la serie completa, la copia sin planificación y el libro autónomo. Comprueba en perfiles temporales vacíos por separado.

   - Biblioteca completa, esquema 9. Recupera cinco libros, dos series, el universo, conexiones, órdenes, protección, versiones y planes.
   - Serie completa, esquema 9. Recupera los tres libros, el plan y los cabos sin incluir el universo ni obras ajenas.
   - Copia sin planificación, esquema 8. Conserva los tres manuscritos, el catálogo y los órdenes. No incluye el plan y no cambia el original. Reexporta antes de editar y verifica que siga en 8.
   - Libro autónomo, esquema 7. Conserva ambos párrafos y la primera frase en negrita. Los campos adicionales pasan a una nota. No contiene cabos de la serie.
   - En B, con la biblioteca completa ya recuperada, repite la importación. Reemplazar todo y Fusionar por id deben estar bloqueados. Cancela y comprueba los totales. Repite con nuevos ids. Deben quedar diez libros, cuatro series y dos universos. Cambia el nombre y una versión de lectura en la copia. El original no cambia. Revisa también la conexión entre la segunda saga y el libro independiente de la copia.

## Cambios controlados en A

8. **Cabos y entregas futuras.** Crea un cabo de tipo promesa, con origen en El puerto y resolución prevista en El último puerto. Marca En curso. Cancela el paso a Resuelto y comprueba que no cambia. En Plan global, abre la idea y cancela Convertir en entrega. Repite y confirma la creación de un libro. El total sube a seis. El objetivo, los hitos y el destino previsto se conservan. Resuelve el cabo en el nuevo libro, recarga y reabre. Debe verse la resolución anterior. Repite la conversión con una idea y un libro independiente sin vínculos en otro perfil.

9. **Evidencias y permisos.** Justifica la edad de 29 años. En Hechos cambia 29 por 28. El aviso debe reaparecer. Corrige a 16 y comprueba que desaparece. Crea dos estados incompatibles para Clara a las 21:00 en dos entregas con la misma fecha. Repite con precisión aproximada y verifica que se distingan los datos insuficientes. Comprueba también poseedores exclusivos de un objeto, una relación con estados opuestos, una regla con valor permitido distinto al observado y un viaje entre dos lugares con menos minutos que los declarados. En cada caso usa la misma ficha y tiempos comparables. Al corregir los valores el aviso debe desaparecer.

10. **Cambios de origen.** En vista de autor edita el objetivo aprobado del primer libro y comprueba que se indica Requiere revisión. Con el límite en Libro 01 la versión obsoleta queda fuera. Regresa a autor, revisa y aprueba una redacción nueva. Cambia el orden de Publicación y comprueba que las versiones afectadas requieren revisión. Cambiar solo Cronología no debe adelantar revelaciones.

11. **Universo.** En Archipiélago de Bruma revisa las tres islas, la serie derivada y el vínculo de Clara con Un verano en Bruma. Cancela Desvincular obra, después confirma sobre el libro independiente. El libro conserva su contenido. Vuelve a vincularlo y usa Conectar fichas para confirmar una identidad del mismo tipo. Edita la descripción del universo y recarga. Crea un segundo universo y elimínalo. Verifica que siguen existiendo el primer universo y todos los libros.

12. **Separación y protección.** En una copia de prueba resuelve un cabo en una entrega, sepárala y recarga. Debe quedar un libro independiente con el texto intacto, una idea en el plan y el cabo de nuevo en curso. Cancela y después confirma eliminar la serie de la copia. Los manuscritos se conservan. Verifica que la biblioteca resultante se puede exportar e importar de nuevo.

13. **Primer uso y manual.** En un perfil limpio inicia una serie vacía. Recorre las ocho herramientas sin fichas, crea la primera idea y conviértela. Desde **Estadísticas → Ritmo**, abre **Manual de usuario** al pie de la barra lateral. Busca «ritmo», abre el artículo y vuelve al índice. La consulta y el foco deben conservarse. Pulsa Esc incluso con texto en el buscador y comprueba que vuelves a Ritmo con el foco en el botón del manual. Repite con la barra contraída y **Hasta el libro 1**. Usa **Volver a la serie** y comprueba que el límite sigue activo. Desde **Guía → Manual de usuario** de un libro, busca «planear entrega», «aprendizaje», «aprobar texto», «brujula», «volumen conjunto» y «conectar fichas».

14. **Presentación y teclado.** Prioriza Mac, Windows y tabletas grandes. En Lino, Salvia, Grafito y Brasas, prueba el zoom de Chrome al 100 %, 125 % y 150 %. Comprueba controles, menús, mapa y vista previa con Tab, Mayús+Tab, Enter y Esc. Verifica que el foco vuelve al botón al cancelar y que se llega al final del diálogo. Anota si usaste un equipo físico o una ventana de prueba de 1032 × 1376 y 1376 × 1032. No extrapoles la emulación a gestos o teclado virtual.

## Informe de vuelta

Por caso registra **Correcto**, **Fallo** o **Pendiente**, el entorno, los pasos, lo esperado y lo observado. Separa las comparaciones completas de las realizadas por muestreo. Adjunta capturas y documentos ficticios para reproducir fallos. Si hay pérdida de texto, cambios en el original al editar una copia o una revelación fuera de alcance, detén ese recorrido y conserva los archivos de prueba para revisarlos.

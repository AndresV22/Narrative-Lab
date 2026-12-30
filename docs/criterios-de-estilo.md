# Criterios de revisión de estilo

La revisión ofrece pistas de edición para narrativa en español. Los umbrales son propuestas ajustables de Narrative Lab. No se han validado con un corpus representativo de ficción en español ni son requisitos para publicar.

## Referencias y decisiones

- [ProWritingAid, repeticiones](https://prowritingaid.com/find-repeated-duplicate-phrases) distingue expresiones repetidas y ecos cercanos. La revisión adopta ventanas ajustables y el aviso de tres comienzos consecutivos iguales.
- [Antidote, repeticiones](https://www.antidote.info/en/documentation/user-guide/the-corrector/the-correction-prism/style-view/repetition) permite variar la distancia y considerar familias. Aquí se comparan terminaciones españolas de forma aproximada. Esta opción empieza desactivada porque puede unir palabras de distinto significado y omitir formas irregulares.
- [ProWritingAid, palabras sobreutilizadas](https://help.prowritingaid.com/article/46-how-to-use-the-overused-words-check) destaca la importancia del contexto. Usamos tres apariciones en 500 palabras para evitar que dos usos separados por capítulos generen una alerta.
- [ProWritingAid, longitud de las oraciones](https://help.prowritingaid.com/article/49-how-to-use-the-sentence-length-report) propone atender a la variedad. La [guía inglesa de Antidote 10](https://www.antidote.info/en/help-centre/documentation/guide-a10-en.pdf#page=35) documentaba un umbral de 45 palabras. Proponemos revisar por encima de 40 en narrativa general y conservar los periodos largos cuando el ritmo lo justifique.
- La [ortografía de la RAE, apartado 4.9.1.2](https://www.rae.es/diccionario-estudiante/docs/ortografia.pdf#page=25) orienta el uso de la raya y los incisos del narrador. La detección solo comprueba algunos patrones frecuentes. Los cambios de diálogo quedan en manos del autor.

## Valores iniciales

| Perfil | Máximo por oración | Máximo por párrafo | Ventana de repetición | Apariciones de palabra | Adverbios en 150 | Inicios seguidos |
|---|---:|---:|---:|---:|---:|---:|
| Narrativa general | 40 | 180 | 150 | 3 | 3 | 3 |
| Infantil | 20 | 80 | 80 | 4 | 3 | 4 |
| Juvenil | 30 | 120 | 120 | 3 | 3 | 3 |
| Literaria | 55 | 250 | 180 | 3 | 4 | 3 |
| Thriller | 30 | 120 | 120 | 3 | 3 | 3 |

Se cuentan palabras en el orden de lectura. El inicio de la primera y última aparición debe quedar en la ventana. Varios grupos solapados pueden formar una cadena más larga. El selector muestra la extensión total del grupo. Las expresiones se detectan mediante secuencias de tres palabras consecutivas, por lo que frases más largas pueden originar varios avisos. Los términos de una expresión deben estar juntos dentro del mismo párrafo.

Los límites de oración y párrafo se superan con una palabra adicional. Los otros avisos aparecen al alcanzar el umbral. Revisa una muestra de tu obra antes de ajustar la sensibilidad. Si una sugerencia es útil solo en algunos contextos, marca las excepciones individuales en lugar de desactivar toda la categoría.

Consulta el [catálogo en español](../src/narrative/style-catalog.js) y la [guía de perfiles](features/perfiles-estilo/README.md).

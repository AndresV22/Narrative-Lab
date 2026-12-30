# Perfiles de estilo

[Manual de usuario](../../../USER_MANUAL.md#perfiles-de-estilo) · [Todas las funciones](../README.md)

En **Revisión de estilo → Configuración**, elige qué comprobar y ajusta los límites al tipo de obra. Cambiar el perfil activo aplica sus criterios. Guarda antes de cambiar para conservar tus ajustes.

- **Repeticiones cercanas** busca palabras de cuatro letras o más desde la tercera aparición en 150 palabras. También señala secuencias de tres palabras desde la segunda aparición. Activa **Agrupar familias léxicas** para aproximar formas como mirar, miraba y miró. Puede confundir palabras distintas. Puedes excluir personajes, lugares, artículos, preposiciones, términos del diccionario y palabras propias.
- **Muletillas** avisa desde el tercer uso de una expresión en 500 palabras. Puedes activar o desactivar temporales, imprecisión, intensificadores y redundancias. Percepción y construcciones frecuentes comienzan desactivadas. Añade una expresión personal por línea para detectarla desde el primer uso.
- **Adverbios en -mente** sugiere revisar tres posibles adverbios en 150 palabras. Una terminación no basta para determinar la función gramatical. Comprueba cada caso.
- **Oraciones largas** y **Párrafos extensos** señalan los que superan 40 y 180 palabras respectivamente. **Inicios similares** busca tres oraciones seguidas con la misma palabra inicial.

Estos son los valores de **Narrativa general**. Prueba **Infantil** para admitir más repeticiones, **Juvenil** o **Thriller** para revisar oraciones más cortas, o **Literaria** para dar más margen a los periodos largos. Los perfiles previos se conservan al importar. Cambia el nombre y pulsa **Guardar como nuevo** para guardar una variante, por ejemplo «Cuentos breves» con un máximo de 20 palabras por oración. **Guardar perfil** actualiza el seleccionado. **Restablecer valores** recupera los ajustes iniciales del formulario, incluidas las listas vacías. Guarda para confirmarlo.

## Implementación

- [domain/style-review.js](../../../src/domain/style-review.js)
- [ui/style-settings.js](../../../src/ui/style-settings.js)

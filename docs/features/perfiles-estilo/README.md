# Perfiles de estilo

[Manual de usuario](../../../USER_MANUAL.md#perfiles-de-estilo) · [Todas las funciones](../README.md)

En **Revisión de estilo → Configuración**, elige qué comprobar y ajusta los límites al tipo de obra. Cambiar el perfil activo aplica sus criterios. Guarda antes de cambiar para conservar tus ajustes.

- **Repeticiones cercanas** busca palabras de cuatro letras o más y parejas que empiezan por esas palabras. Avisa desde la tercera aparición en una ventana de 100 palabras. Puedes excluir personajes, lugares, artículos, preposiciones, términos del diccionario y palabras propias.
- **Muletillas** señala desde el segundo uso en un fragmento de «de repente», «en realidad», «entonces», «de pronto», «sin duda», «por así decirlo» o «de alguna manera». En **Expresiones personales**, escribe una palabra o frase por línea para marcarla desde su primer uso.
- **Adverbios en -mente** sugiere revisar tres posibles adverbios en 100 palabras. Una terminación no basta para determinar la función gramatical. Comprueba cada caso.
- **Oraciones largas** y **Párrafos extensos** señalan los que superan 35 y 150 palabras respectivamente. **Inicios similares** busca tres oraciones seguidas con la misma palabra inicial.

Estos son los valores iniciales. Cambia el nombre y pulsa **Guardar como nuevo** para guardar una variante, por ejemplo «Cuentos breves» con un máximo de 20 palabras por oración. **Guardar perfil** actualiza el seleccionado. **Restablecer valores** recupera los ajustes iniciales del formulario, incluidas las listas vacías. Guarda para confirmarlo.

## Implementación

- [domain/style-review.js](../../../src/domain/style-review.js)
- [ui/style-settings.js](../../../src/ui/style-settings.js)

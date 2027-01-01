# Fondos personalizados

[Manual de usuario](../../../USER_MANUAL.md#fondos-personalizados) · [Todas las funciones](../README.md)

Al empezar, **Biblioteca e inicio** usa **Según el tema** y **Escritura** queda sin fondo. Al cambiar la paleta verás Patio de luz con Lino, Biblioteca con Grafito, Chimenea con Brasas y Bosque con Salvia. Abre **Fondo** en Mi biblioteca o **Ajustes → Fondo del espacio de trabajo**. Puedes activar **Según el tema**, fijar uno de los cinco ambientes, incluido Escritorio, o elegir **Sin fondo** por separado en cada espacio. Si ya tenías una imagen elegida, se conserva. Para usar tu propia foto selecciona **Imagen propia** y carga un JPG, PNG o WebP de hasta 12 MB. Se conserva una copia reducida local compartida por ambos espacios.

Ajusta desenfoque, luminosidad y opacidad con la vista previa. En **Escritura**, la imagen permanece fija detrás del papel mientras desplazas el texto, tanto en vista continua como en modo página. Puedes ocultar el fondo en concentración. **Aplicar** guarda en este navegador. **Cancelar** descarta los cambios. **Restablecer** y después **Aplicar** recupera los fondos iniciales y elimina la copia de la imagen personalizada. Los fondos no se incluyen en los respaldos ni en la exportación del libro.

## Implementación

- [ui/appearance.js](../../../src/ui/appearance.js)
- [Pruebas de carga de imágenes y preferencias](../../../e2e/appearance.spec.js)

# Subrayados de estilo en el editor

[Manual de usuario](../../../USER_MANUAL.md#subrayados-de-estilo-en-el-editor) · [Todas las funciones](../README.md)

Abre un capítulo, una escena, el prólogo o el epílogo. En la barra del editor pulsa **Estilo → Subrayar en tiempo real**. Empieza desactivado y se recuerda por libro en este navegador. Si tu navegador no permite mostrar subrayados, puedes seguir usando la revisión completa.

1. Prueba a escribir «Ventana, ventana, ventana» con el perfil Narrativa general. Tras una pausa breve, el contador de Estilo indica los avisos del fragmento abierto. El rojo señala posibles errores, el ámbar recomendaciones y el azul observaciones informativas.
2. Pulsa **Estilo** y elige una observación para seleccionar el pasaje. Usa **Mostrar más** para consultar el resto. Los subrayados son visuales y quedan fuera del texto guardado, del portapapeles y de la exportación.
3. Marca o desmarca las comprobaciones que necesites. Este cambio afecta también al perfil activo de la revisión completa y se guarda en el libro. Si solo quieres escribir sin distracciones, desactiva **Subrayar en tiempo real**.
4. Elige **Revisión de estilo** para revisar el conjunto de la obra, ajustar umbrales, ver repeticiones entre escenas y registrar decisiones. El contador local puede diferir del general porque solo analiza el texto abierto.

## Implementación

- [editor/style-live.js](../../../src/editor/style-live.js)
- [ui/manuscript-tools.js](../../../src/ui/manuscript-tools.js)

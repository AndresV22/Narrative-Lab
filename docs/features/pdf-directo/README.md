# Descargar un PDF directo

[Manual de usuario](../../../USER_MANUAL.md#descargar-un-pdf-directo) · [Todas las funciones](../README.md)

En **Herramientas → Publicación** elige la plantilla y después **Formato → PDF directo (.pdf)**. Revisa las medidas en **Papel y encuadernación** y los avisos en **Comprobaciones**. Pulsa **Exportar edición** para descargar el interior sin abrir el diálogo de impresión.

- Si activaste **Índice enlazado**, pulsa un título en el PDF para ir al capítulo. Comprueba la primera y última página y los comienzos de capítulo. Una página en blanco puede servir para iniciar el siguiente capítulo a la derecha.
- El PDF incrusta Crimson Pro para las fuentes con serifas e Inter para las demás. Los símbolos que faltan se dibujan como imágenes. Para usar otra fuente del equipo, prueba **Imprimir / PDF**.
- Para el frontal usa **Portada → Descargar frontal JPG** después de elegir un diseño. La cubierta completa de impresión se prepara por separado. Comprueba el PDF con el visor de la plataforma antes de publicar.

## Implementación

- [ui/publication-pdf.js](../../../src/ui/publication-pdf.js)
- [ui/publication-layout.js](../../../src/ui/publication-layout.js)
- [ui/publication-export.js](../../../src/ui/publication-export.js)

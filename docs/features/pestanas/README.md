# Pestañas del libro

[Manual de usuario](../../../USER_MANUAL.md#pestañas-del-libro) · [Todas las funciones](../README.md)

Al abrir una escena, el texto de un capítulo, una ficha de personaje o un documento, aparece una pestaña sobre el área de trabajo. Pulsa **+ Abrir**, busca por título o nombre y elige un resultado. Con Enter se abre el primero. Por ejemplo, alterna entre «La puerta cerrada», la ficha de Ana y la sinopsis.

Usa Tab para llegar a las pestañas, las flechas para recorrerlas y Enter para elegir una. La **×** cierra la pestaña sin borrar el contenido. Si cierras la última activa vuelves a Inicio. Si un formulario pide confirmar cambios, guárdalos antes de salir.

La lista se conserva por libro en la pestaña del navegador, incluso al recargar si hay almacenamiento disponible. Al alternar documentos recuperas el punto de escritura. La distribución no viaja en el JSON.

## Implementación

- [src/ui/document-tabs.js](../../../src/ui/document-tabs.js)
- [src/ui/work-documents.js](../../../src/ui/work-documents.js)
- [e2e/desk.spec.js](../../../e2e/desk.spec.js)

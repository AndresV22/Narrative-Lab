# Mapa y árbol de relaciones

[Manual de usuario](../../../USER_MANUAL.md#mapa-y-árbol-de-relaciones) · [Todas las funciones](../../../docs/features/README.md)

Abre **Mapa / grafo** para explorar cómo se conectan las fichas. Cada nodo representa un elemento y cada línea una relación visible.

1. En **Solo personajes**, selecciona una raíz. La red muestra las personas conectadas a ella. Consulta la leyenda de colores para distinguir parentescos y otros vínculos. Para construir un árbol familiar, registra antes los roles en Relaciones.
2. Arrastra el fondo para recorrer la red. Usa la rueda o los botones de zoom para acercarte. **Raíz** centra el personaje inicial y **⊙** ajusta toda la red.
3. Prueba **Personajes + capítulos** para ver su participación o **Todo** para ampliar el conjunto y consultar la representación por anillos.

Si falta una persona, comprueba la raíz, el tipo de vista, los vínculos y su visibilidad en Relaciones.

## Implementación

- [ui/bindings/graph.js](../../../src/ui/bindings/graph.js)
- [narrative/graph.js](../../../src/narrative/graph.js)
- [narrative/graph-network.js](../../../src/narrative/graph-network.js)

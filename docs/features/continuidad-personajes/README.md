# Apariciones de un personaje

[Manual de usuario](../../../USER_MANUAL.md#apariciones-de-un-personaje) · [Todas las funciones](../../../docs/features/README.md)

En **Personajes**, abre una ficha y selecciona **Continuidad**. Comprueba primera y última aparición, ausencias consecutivas, lugares y escenas. Revisa la edad y el estado vital en el momento narrativo cuando haya fechas suficientes.

Si falta una aparición, comprueba que la escena tenga al personaje entre los presentes. Si falta la edad, revisa el nacimiento y el año de la escena. Una fecha relativa como «Día 8» sin año de referencia no permite deducir una edad civil.

## Implementación

- [ui/character-continuity.js](../../../src/ui/character-continuity.js)
- [narrative/story-time.js](../../../src/narrative/story-time.js)

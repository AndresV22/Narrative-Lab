# Continuidad de la saga

[Manual de usuario](../../../USER_MANUAL.md#continuidad-de-la-saga) · [Todas las funciones](../README.md)

En una serie, abre **Continuidad**. Se comparan las fechas de sucesos vinculados. Si el mismo personaje está vinculado o narra escenas en dos lugares distintos a la misma hora, verás un aviso. Pulsa **Ver contexto** para leer las fuentes. Para otras comprobaciones pulsa **Registrar hecho**. Selecciona la ficha y el origen. Usa una fecha exacta o elige una escena fechada.

- Para la edad, indica cuántos años tiene el personaje en esa fecha. Necesita una fecha de nacimiento.
- Para estados, relaciones y objetos, registra valores excluyentes con hora. En una regla compara el valor permitido con la acción observada. En un viaje indica los minutos mínimos al registrar el destino.
- Para comprobar si Clara usa una clave antes de aprenderla, crea una revelación en el plan. Registra **Aprendizaje** y **Uso de conocimiento** con la misma ficha y revelación.

En **Hechos**, revisa las fuentes y los datos insuficientes. La revisión depende de hechos registrados y de fechas comparables. En **Por revisar**, contrasta las dos evidencias. Si la contradicción es deliberada, pulsa **Marcar como intencionado** y escribe el motivo. En **Excepciones** puedes elegir **Volver a revisar**. Un cambio de valor o fecha puede reactivar el aviso.

Módulos · `src/domain/saga-continuity.js`, `series-time.js` y `src/ui/series/review.js`.

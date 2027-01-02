# Monedas y medidas

[Manual de usuario](../../../USER_MANUAL.md#monedas-y-medidas) · [Todas las funciones](../README.md)

En **Sociedades → Monedas y medidas**, elige **Monedas**, **Longitud** o **Masa**. Puedes mantener varios sistemas independientes dentro de la misma magnitud.

1. Pulsa **Nueva moneda**, escribe Corona de sal y el símbolo Cs. Elige **Crear base propia** y deja numerador y denominador en 1.
2. Crea Cobre con el símbolo cb. Selecciona Corona de sal como base, escribe 1 en **Numerador** y 12 en **Denominador**. Cada cobre vale una doceava parte de la corona.
3. En **Convertir una cantidad** escribe 3 y convierte coronas a cobres. El resultado será 36 cb. Usa **Intercambiar** para invertir el sentido.

Los factores deben ser enteros positivos. Solo se pueden convertir unidades con la misma base. El resultado se redondea hasta seis decimales y la consulta deja intactos los importes del manuscrito.

## Implementación

- [ui/world/societies.js](../../../src/ui/world/societies.js)
- [domain/world/model.js](../../../src/domain/world/model.js)
- [ui/world/forms.js](../../../src/ui/world/forms.js)

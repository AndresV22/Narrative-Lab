# Modo lectura

[Manual de usuario](../../../USER_MANUAL.md#modo-lectura) · [Todas las funciones](../../../docs/features/README.md)

Abre **Manuscrito → Modo lectura** o **Lectura continua** desde Capítulos. El índice agrupa las escenas debajo de cada capítulo. Pulsa el destino, vuelve con **↑ Índice** o usa **Desde el inicio**. Pulsa **Cerrar**, Esc o haz clic fuera del lector para salir. Al volver a abrir **Modo lectura** en el mismo navegador se recupera el pasaje que estabas leyendo. También puedes usar **Continuar leyendo** desde la biblioteca. Si cambias la letra o el ancho, el texto puede ocupar otras líneas. En obras largas, espera a que aparezca el índice o pulsa **Cerrar** para interrumpir la preparación.

**Configurar la lectura con Aa**

- Cambia entre lectura continua, página y doble página. La vista continua se desplaza verticalmente. Las hojas tienen proporción vertical A5. En pantallas estrechas la doble página muestra una sola hoja.
- Avanza y retrocede con los controles inferiores, las flechas, Av Pág y Re Pág o deslizando el dedo. Prueba **Pantalla completa** para aprovechar el ancho y sal con el control superior.
- Elige papel del tema, blanco, crema, sepia o nocturno. Cambia entre Crimson Pro, Georgia y la fuente del sistema. Ajusta tamaño, interlineado y ancho de la columna continua.
- Ajusta el espacio entre párrafos y la sangría de primera línea. El texto comienza justificado y puedes alinearlo a la izquierda. Oculta o muestra títulos de escenas, anotaciones e indicadores.
- Los indicadores estiman avance y tiempo restante del capítulo y del libro. En **Palabras por minuto** elige 150, 200, 250 o 300. Para otro ritmo pulsa **Personalizar** y escribe un valor positivo. Si tardas tres minutos en leer 300 palabras, indica 100.
- **Restablecer** recupera los valores de lectura. Estas preferencias locales no cambian el manuscrito ni su maquetación de exportación.

## Implementación

- [ui/reader.js](../../../src/ui/reader.js)
- [ui/reading-controls.js](../../../src/ui/reading-controls.js)
- [ui/reading-content.js](../../../src/ui/reading-content.js)

# Atajos de teclado

[Manual de usuario](../../../USER_MANUAL.md#atajos-de-teclado) · [Todas las funciones](../../../docs/features/README.md)

En Windows y Linux usa **Ctrl**. En macOS sustituye Ctrl por **⌘**. Para aplicar formato, coloca primero el foco dentro del editor.

- **Ctrl + K** abre acciones rápidas. **Ctrl + S** solicita el guardado de los cambios pendientes.
- **Ctrl + B**, **Ctrl + I** y **Ctrl + U** alternan negrita, cursiva y subrayado.
- **Ctrl + Z** deshace y **Ctrl + Mayús + Z** rehace.
- **Ctrl + C** copia y **Ctrl + V** pega.
- **Ctrl + Mayús + -** inserta una raya. También funcionan **Alt + M** u **Opción + M**.
- **Ctrl + signo más**, **Ctrl + signo menos** y **Ctrl + 0** acercan, alejan y restablecen el zoom del editor.
- **Enter** inicia párrafos. **Tab** y **Mayús + Tab** cambian el nivel de una lista. **Esc** cierra el control activo o sale del modo de concentración.

## Implementación

- [ui/workspace-controls.js](../../../src/ui/workspace-controls.js)
- [editor/editor.js](../../../src/editor/editor.js)

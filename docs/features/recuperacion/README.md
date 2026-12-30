# Recuperación local y borrado

[Manual de usuario](../../../USER_MANUAL.md#recuperación-local-y-borrado) · [Todas las funciones](../../../docs/features/README.md)

Si acabas de guardar por error, evita más cambios. En **Ajustes → Recuperación local**, pulsa **Descargar versión anterior (JSON)** si hay una disponible. Cada nuevo guardado reemplaza esa copia. Descarga también el estado actual e importa el anterior conservando ambos libros si quieres compararlos.

**Antes de eliminar todos los datos**

1. Recupera de la papelera lo que necesites. Descarga y comprueba una copia JSON fuera del navegador.
2. Abre **Ajustes → Zona de peligro → Eliminar datos del navegador…**. Puedes cancelar, solicitar la descarga de una copia antes de borrar o continuar sin descargar nada. Esta última opción pide otra confirmación.
3. El borrado elimina la biblioteca local, el perfil, los historiales locales, la papelera, la recuperación y las preferencias. Para reconstruir el trabajo necesitarás un respaldo externo.

Si aparece una biblioteca vacía inesperadamente, comprueba primero dirección, puerto, navegador y perfil. Evita reemplazar datos hasta saber dónde está la biblioteca que buscas.

## Implementación

- [infrastructure/workspace-repository.js](../../../src/infrastructure/workspace-repository.js)
- [ui/ui-modals.js](../../../src/ui/ui-modals.js)
- [app.js](../../../src/app.js)

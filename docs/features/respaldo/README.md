# Exportar la biblioteca en JSON

[Manual de usuario](../../../USER_MANUAL.md#exportar-la-biblioteca-en-json) · [Todas las funciones](../../../docs/features/README.md)

Elige este archivo para mudarte a otro equipo, proteger tu trabajo o recuperar el proyecto con su estructura editable.

1. Confirma los formularios abiertos y espera **Al día**. Vuelve a la biblioteca y pulsa **Exportar workspace (JSON)** o usa el botón equivalente en Ajustes.
2. Busca el archivo descargado, normalmente **narrative-lab-workspace.json**. Comprueba que tenga contenido. Renómbralo con la fecha sin cambiar la extensión y guarda otra copia en una ubicación segura.
3. Para verificar una copia sin alterar tu biblioteca, impórtala en un perfil vacío del navegador. Comprueba títulos, texto, imágenes y relaciones.

Incluye el perfil y todos los libros con sus textos, fichas, imágenes guardadas, relaciones, tableros, anotaciones, marcadores, banco, historiales y datos de continuidad. Puede contener información privada de varias obras. Para enviar solo el relato elige **Exportar libro**.

Quedan fuera las preferencias del navegador, el diccionario, las posiciones locales, la papelera y el guardado anterior de recuperación. El recordatorio de copia aparece si no hay registro o han pasado al menos 14 días. Verifica el archivo real en Descargas.

En **Ajustes → Descargar respaldos JSON automáticamente**, activar un intervalo solicita la primera descarga. La siguiente se solicita al guardar cambios una vez transcurrido el intervalo. Si no aparece, revisa los permisos de descargas automáticas del sitio.

## Implementación

- [domain/import-export-workspace.js](../../../src/domain/import-export-workspace.js)
- [application/backups.js](../../../src/application/backups.js)

# Instrucciones para todo el repositorio

## 1. Git y GitFlow

### Autorización de commits

Solo puedes crear un commit si el usuario lo pide explícitamente o si le preguntas antes y recibes su aprobación expresa. Ante cualquier duda, pregunta y espera su respuesta. Mientras tanto, deja los cambios sin commitear.

La autorización se limita al commit o al conjunto de commits que el usuario haya indicado. Pedir que se cree una rama, se implementen cambios o se termine una tarea no autoriza a hacer commits.

Esta regla también se aplica a `git commit --amend` y a cualquier herramienta, script u operación que cree o modifique commits automáticamente.

### Ramas y otras operaciones

- Comprueba la rama activa y los cambios locales antes de modificar archivos. Nunca descartes cambios del usuario.
- Cuando el usuario solicite una rama `feature/*`, créala desde `develop`, salvo que indique otra base.
- Requiere autorización explícita para ejecutar `push`, `merge`, `rebase` o `reset`, crear etiquetas o eliminar ramas.

## 2. Arquitectura y código

- Respeta la estructura de carpetas y los patrones de diseño existentes. Consulta al usuario antes de realizar cambios arquitectónicos importantes.
- Aplica SOLID, DRY y KISS cuando corresponda. Reutiliza el código existente y evita dependencias innecesarias.
- Escribe los comentarios del código en español.

## 3. Compatibilidad y protección de datos

- Mantén la compatibilidad con los respaldos JSON anteriores. Evita eliminar o renombrar campos existentes.
- Cuando cambie el modelo de datos, añade pruebas de migración que comprueben la importación de respaldos antiguos y la conservación de sus datos al volver a exportarlos.
- Usa datos ficticios y perfiles de navegador aislados para las pruebas. Nunca uses ni modifiques los libros reales del usuario durante las pruebas.

## 4. Pruebas y calidad

- Añade pruebas para cada funcionalidad nueva y una prueba de regresión para cada error corregido.
- Prueba los cambios visuales y funcionales en Chrome.
- Cuando modifiques el editor, prueba la vista normal y el modo página. Escribe textos largos mediante el teclado y usa Enter para crear párrafos. Para probar el portapapeles, incluye también operaciones reales de copiar y pegar.
- Antes de finalizar, ejecuta `npm test`, `npm run lint` y `npm run build`.

## 5. Diseño y experiencia de usuario

- Mantén la coherencia visual en los cuatro temas y respeta las preferencias de accesibilidad.
- Prioriza una experiencia de escritura cómoda y libre de distracciones.
- Solicita autorización antes de eliminar funcionalidades existentes.

## 6. Documentación y versiones

- Actualiza `README.md` y `CHANGELOG.md` cuando corresponda. Respeta el formato existente del historial de cambios.
- Si el usuario aún no ha indicado la versión, pregúntale antes de asignarla.
- En cada cambio de versión actualiza también la versión visible en **Ajustes**. Sincroniza `package.json`, las dos entradas raíz de `package-lock.json` y `CHANGELOG.md`. Mantén `__APP_VERSION__` conectado a `package.json` mediante Vite y verifica en Chrome que Ajustes muestre la versión correcta.
- Requiere autorización explícita para modificar versiones publicadas.

## 7. Comunicación y autonomía

- Consulta al usuario ante dudas funcionales o decisiones importantes y espera su respuesta antes de ejecutar los pasos que dependan de ella.
- Evita asumir requisitos o implementar funcionalidades fuera del alcance solicitado.
- Informa de los problemas encontrados, las verificaciones realizadas y el trabajo pendiente. Declara una tarea terminada solo después de verificarla.

## 8. Eficiencia y consumo de tokens

- Lee solo los archivos necesarios y ejecuta primero las pruebas directamente relacionadas con los cambios.
- Evita refactorizaciones ajenas a la tarea.
- Mantén las respuestas concisas y evita repetir análisis o explicaciones.

## 3. Otros

- Optimiza el uso de tokens de forma que gastes la menor cantidad de tokens sin perjudicar la calidad del resultado final.
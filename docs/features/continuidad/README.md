# Continuidad narrativa

[Manual de usuario](../../../USER_MANUAL.md#continuidad-narrativa) · [Todas las funciones](../../../docs/features/README.md)

En **Herramientas → Continuidad** se comparan datos que has registrado en fichas e historiales. La aplicación no deduce hechos a partir de la prosa. Un panel vacío también puede significar que faltan fechas, personas o registros.

**Probar una contradicción**

1. Crea a Ana y dos lugares, Puerto y Faro. Abre dos fichas de escena del mismo día y marca a Ana como presente en ambas.
2. En la primera indica Puerto de 09:00 a 11:00 y en la segunda Faro de 10:00 a 10:30. Guarda las fichas. Abre Continuidad y filtra por Ana.
3. Pulsa el título de una escena para leerla o **Ficha** para corregirla sin salir del panel. Si la segunda ocurre al mediodía, cambia su horario completo y guarda. El solapamiento debería desaparecer.

**Interpretar el panel**

- Filtra por prioridad, capítulo o personaje. Usa **Mostrar más avisos** para recorrer una lista larga. Si el aviso enlaza un evento, pulsa **Ver evento** para comprobarlo.
- **Alta** señala, entre otros casos, coincidencias en lugares distintos, intervalos invertidos, apariciones antes del nacimiento o después de la muerte y contradicciones fechadas de conocimiento o disponibilidad.
- **Media** incluye eventos fuera de la fecha de su escena, desplazamientos rápidos y usos con otro portador registrado.
- **Informativa** ayuda a revisar retrocesos temporales del presente o posibles conflictos estimados por orden de manuscrito. Los saltos al pasado y las anticipaciones se sitúan en su fecha narrativa. Sueños y recuerdos quedan fuera de los controles de presencia y eventos.

En **Descartar o marcar como intencional**, anota por qué aceptas la diferencia. Elige **Descartar** si no procede o **Es intencional** si es una decisión narrativa. Desde **Decisiones anteriores** pulsa **Restaurar aviso** para revisarlo de nuevo. Si cambian los datos de origen, una decisión puede dejar de aplicarse.

Activa **Mostrar avisos en el editor** para consultar el contador y los detalles desde capítulos y escenas. Esta preferencia se guarda en el navegador.

## Implementación

- [ui/continuity.js](../../../src/ui/continuity.js)
- [ui/continuity-alerts.js](../../../src/ui/continuity-alerts.js)
- [narrative/continuity.js](../../../src/narrative/continuity.js)

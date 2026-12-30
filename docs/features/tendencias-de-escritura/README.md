# Tendencias de escritura

[Manual de usuario](../../../USER_MANUAL.md#tendencias-de-escritura) · [Todas las funciones](../README.md)

En **Planificación → Actividad**, debajo del calendario, encontrarás **Tendencias de escritura**. Elige los últimos 7, 30 o 90 días y compara palabras escritas, netas, pegadas, eliminadas o minutos con el periodo anterior de igual duración.

Cada barra reúne uno, cinco o diez días según el periodo. Las barras rayadas indican valores negativos, por ejemplo si al revisar eliminaste más palabras de las que añadiste. El promedio de palabras escritas considera los días con actividad. **Minutos por actividad** permite comparar el tiempo de escritura con el de lectura o revisión.

Estos gráficos terminan hoy. Puedes consultar otro mes en el calendario y mantener la comparación reciente.

## Implementación

- [domain/writing-activity.js](../../../src/domain/writing-activity.js)
- [ui/writing-trends.js](../../../src/ui/writing-trends.js)

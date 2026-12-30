// Una regla nueva queda activa por defecto, también en libros anteriores.
export const checks = {
  object: 'Uso o entrega de objetos no disponibles',
  knowledge: 'Uso de información antes de descubrirla',
  overlap: 'Presencia simultánea en lugares distintos',
  travel: 'Trayectos rápidos entre lugares',
  birth: 'Apariciones anteriores al nacimiento',
  death: 'Apariciones después de la muerte',
  order: 'Retrocesos en el tiempo narrativo',
  inverted: 'Intervalos con el final anterior al inicio',
  event: 'Eventos fuera de fecha',
};

export function continuitySettings(raw) {
  const disabled = Array.isArray(raw?.disabled)
    ? raw.disabled.filter((key) => typeof key === 'string' && Object.hasOwn(checks, key))
    : [];
  const minutes = raw?.minutes;
  return { disabled, minutes: Number.isSafeInteger(minutes) && minutes > 0 ? minutes : 15 };
}

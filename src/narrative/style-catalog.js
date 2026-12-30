export const catalog = {
  time: [
    'Temporales',
    'de repente',
    'de pronto',
    'entonces',
    'en ese momento',
    'acto seguido',
    'al instante',
    'en aquel momento',
  ],
  vague: [
    'Imprecisión',
    'de alguna manera',
    'una especie de',
    'algo así como',
    'en realidad',
    'por así decirlo',
    'sin duda',
    'de algún modo',
  ],
  intense: [
    'Intensificadores',
    'muy',
    'realmente',
    'bastante',
    'sumamente',
    'extremadamente',
    'absolutamente',
  ],
  redundant: [
    'Redundancias',
    'subir arriba',
    'volver a repetir',
    'salir afuera',
    'entrar adentro',
    'bajar abajo',
  ],
  sense: [
    'Percepción',
    'sintió que',
    'vio que',
    'escuchó que',
    'notó que',
    'oyó que',
    'percibió que',
  ],
  habit: [
    'Construcciones frecuentes',
    'parecía que',
    'se dio cuenta de que',
    'comenzó a',
    'empezó a',
    'pensó que',
    'tuvo que',
  ],
};

// Aproximación conservadora para variantes frecuentes. No intenta analizar todo el léxico.
export function family(word) {
  const stem = word.replace(
    /(?:amientos?|aciones|ación|idades|idad|adores?|adoras?|ando|ados?|adas?|ábamos|aban|abas|aba|aron|amos|aste|aré|aría|ando|ecer|ar|ó|é|os|as|a|o)$/u,
    ''
  );
  return stem.length >= 3 ? stem : word;
}

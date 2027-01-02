export const atlasPages = {
  lexicon: ['Idiomas y diccionario', 'language'],
  bestiary: ['Especies y criaturas', 'paw'],
  systems: ['Magia y tecnología', 'wand-magic-sparkles'],
  geography: ['Geografía', 'mountain-sun'],
  atlas: ['Mapas', 'map'],
  eras: ['Historia y eras', 'hourglass-half'],
};
export const pageByKind = {
  language: 'lexicon',
  term: 'lexicon',
  species: 'bestiary',
  creature: 'bestiary',
  system: 'systems',
  region: 'geography',
  atlasMap: 'atlas',
  era: 'eras',
  milestone: 'eras',
};
export const worldPages = {
  world: ['Enciclopedia', 'book-atlas'],
  templates: ['Plantillas', 'table-list'],
  share: ['Compartir fichas', 'share-nodes'],
  groups: ['Organizaciones', 'people-group'],
  pacts: ['Alianzas y rivalidades', 'handshake'],
  peoples: ['Pueblos y creencias', 'wheat-awn'],
  politics: ['Política y economía', 'scale-balanced'],
  measures: ['Monedas y medidas', 'coins'],
  ...atlasPages,
};

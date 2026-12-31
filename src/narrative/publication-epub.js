import JSZip from 'jszip';

const xml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const declaration = '<?xml version="1.0" encoding="UTF-8"?>';
const mime = 'application/epub+zip';
function chapterContent(html, folder, items) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const article = doc.querySelector('article') || doc.body.firstElementChild;
  article.querySelectorAll('script,iframe,object,embed,style').forEach((n) => n.remove());
  for (const el of article.querySelectorAll('*')) {
    for (const attr of [...el.attributes])
      if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
  }
  for (const [i, img] of Array.from(article.querySelectorAll('img')).entries()) {
    const match = img.getAttribute('src')?.match(/^data:image\/(png|gif|jpeg);base64,(.+)$/i);
    if (!match) throw new Error('Usa imágenes PNG, GIF o JPEG para exportar el manuscrito a EPUB.');
    const path = `image-${i}.${match[1]}`;
    folder.file(path, match[2], { base64: true });
    items.push(`<item id="img${i}" href="${path}" media-type="image/${match[1]}"/>`);
    img.setAttribute('src', path);
    img.alt = img.alt || '';
  }
  return article;
}

export async function epubBlob(
  html,
  title,
  bookId,
  { profile = {}, cover, css = '', entries } = {}
) {
  const zip = new JSZip();
  zip.file('mimetype', mime, { compression: 'STORE' });
  zip.file(
    'META-INF/container.xml',
    `${declaration}
 <container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>
 <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
 </rootfiles></container>`
  );
  const folder = zip.folder('OEBPS');
  const language = xml(profile.language?.trim() || 'es');
  const name = xml(title || 'Libro');
  function page(body, styles = '') {
    return `${declaration}<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${language}" lang="${language}"><head><title>${name}</title>${styles ? '<style type="text/css">' + xml(styles) + '</style>' : ''}</head><body>${body}</body></html>`;
  }
  const items = [
    '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
    '<item id="c1" href="chapter.xhtml" media-type="application/xhtml+xml"/>',
  ];
  if (cover) {
    folder.file('cover.jpg', cover.toDataURL('image/jpeg', 0.95).split(',')[1], { base64: true });
    folder.file(
      'cover.xhtml',
      page(
        `<section epub:type="cover"><img src="cover.jpg" alt="${name}"/></section>`,
        'body{margin:0;text-align:center}img{max-height:100vh;max-width:100%}'
      )
    );
    items.push(
      '<item id="cover-image" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>',
      '<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>'
    );
  }
  const article = chapterContent(html, folder, items);
  const headings =
    entries ??
    [...article.querySelectorAll('h2')].map((el, i) => {
      el.id = 'section-' + i;
      return { id: el.id, title: el.textContent };
    });
  const links = headings
    .map((s) => `<li><a href="chapter.xhtml#${xml(s.id)}">${xml(s.title)}</a></li>`)
    .join('');
  folder.file(
    'nav.xhtml',
    page(
      `<nav epub:type="toc" id="toc"><h1>Índice</h1><ol>${links || `<li><a href="chapter.xhtml">${name}</a></li>`}</ol></nav>`
    )
  );
  folder.file(
    'chapter.xhtml',
    page(
      new XMLSerializer().serializeToString(article),
      css + ' img{max-width:100%;height:auto} p{widows:2;orphans:2} h1,h2,h3{break-after:avoid}'
    )
  );
  const metadata = Object.entries({
    creator: profile.author,
    publisher: profile.publisher,
    rights: profile.rights,
    description: profile.description,
    identifier: profile.isbn,
    relation: profile.series,
    source: profile.edition,
  })
    .filter(([, value]) => value)
    .map(([key, value]) => `<dc:${key}>${xml(value)}</dc:${key}>`)
    .join('');
  const modified = new Date().toISOString().slice(0, 19) + 'Z';
  folder.file(
    'content.opf',
    `${declaration}
 <package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0">
 <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
 <dc:title>${name}</dc:title><dc:language>${language}</dc:language>
 <dc:identifier id="bookid">${xml(bookId)}</dc:identifier>${metadata}
 <meta property="dcterms:modified">${modified}</meta>
 </metadata><manifest>${items.join('')}</manifest>
 <spine>${cover ? '<itemref idref="cover"/>' : ''}<itemref idref="c1"/></spine></package>`
  );
  return zip.generateAsync({ type: 'blob', mimeType: mime, compression: 'DEFLATE' });
}

const csvCell = (value) => {
  const text = String(value ?? '');
  return '"' + (/^[\s]*[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
};

export function csvText(lines) {
  return '\uFEFF' + lines.map((line) => line.map(csvCell).join(',')).join('\r\n');
}

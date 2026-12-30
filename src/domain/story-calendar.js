export function validCalendar(calendar) {
  const { name, months } = calendar || {};
  if (typeof name !== 'string' || !name.trim() || !Array.isArray(months) || !months.length)
    return false;
  const keys = new Set();
  for (const month of months) {
    if (
      typeof month?.name !== 'string' ||
      !month.name.trim() ||
      !Number.isInteger(month.days) ||
      month.days < 1 ||
      month.days > 9999
    )
      return false;
    keys.add(month.name.trim().toLowerCase());
  }
  return keys.size === months.length;
}

export function fictionalDay(text, calendar) {
  if (!calendar) return null;
  const parts = /^(\d{1,4})\s+(.+?)\s+(\d{1,6})$/.exec(text);
  if (!parts) return null;
  const year = Number(parts[3]),
    date = Number(parts[1]);
  const index = calendar.months.findIndex(
    (m) => m.name.trim().toLowerCase() === parts[2].toLowerCase()
  );
  if (index < 0 || date < 1 || date > calendar.months[index].days) return null;
  const sum = (months) => months.reduce((n, m) => n + m.days, 0);
  const day = year * sum(calendar.months) + sum(calendar.months.slice(0, index)) + date - 1;
  return { scale: 'fiction', year, month: index + 1, date, day };
}

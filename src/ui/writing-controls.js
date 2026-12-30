import { weekdays } from '../domain/writing-plan.js';
export const dayLabel = (date) =>
  new Date(date + 'T12:00').toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const numberInput = (label, name, value, max = 100000000) =>
  `<label>${label}<input type="number" name="${name}" min="0" max="${max}" value="${value || 0}" required></label>`;
export const chooseDays = (days) =>
  `<fieldset class="wide"><legend>Días de escritura</legend><div class="nl-actions">${weekdays.map((label, i) => `<label><input type="checkbox" name="days" value="${i}" ${days.includes(i) ? 'checked' : ''}> ${label}</label>`).join('')}</div></fieldset>`;

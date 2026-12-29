import { downloadWorkspaceJson } from '../domain/import-export-workspace.js';

export function automaticBackup(workspace, now = Date.now()) {
  const minutes = Number(localStorage.getItem('nl_backup_minutes'));
  if (![15, 60, 1440].includes(minutes)) return;
  const last = Number(localStorage.getItem('nl_backup_last'));
  if (now - last < minutes * 60000) return;
  const stamp = new Date(now).toISOString().replace(/[:.]/g, '-');
  downloadWorkspaceJson(workspace, 'Narrative-Lab-' + stamp + '.json');
  localStorage.setItem('nl_backup_last', String(now));
}

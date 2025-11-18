export function missingVotes(yes = 0, minimum = 0) {
  const safeYes = Number.isFinite(yes) ? yes : 0;
  const safeMin = Number.isFinite(minimum) ? minimum : 0;
  return Math.max(safeMin - safeYes, 0);
}

export function warningRoleForSeverity(map = {}, severity) {
  if (!severity) return null;
  return map?.[severity] || null;
}

export function addLicenseYears(base = Date.now(), years = 4) {
  const issuedAt = Number(base) || Date.now();
  const expires = new Date(issuedAt);
  expires.setFullYear(expires.getFullYear() + years);
  return { issuedAt, expiresAt: expires.getTime() };
}

export function canOpenTicket(existing = []) {
  return !existing.some((ticket) => ticket?.status === 'open');
}

export function ymdFromAny(value) {
  if (!value) return '';
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '' : ymdFromAny(d);
  }
  const s = String(value).trim();
  const match = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  const alt = s.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (alt) return `${alt[3]}-${alt[2]}-${alt[1]}`;
  return s.slice(0, 10);
}

export function dmyFromAny(value) {
  const ymd = ymdFromAny(value);
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y}`;
}

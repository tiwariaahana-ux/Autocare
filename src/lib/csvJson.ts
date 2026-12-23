import type { Vehicle } from '../types.ts';

const CSV_HEADERS: Array<keyof Vehicle> = [
  'vehicleId',
  'registrationNumber',
  'brand',
  'model',
  'ownerName',
  'ownerPhone',
  'ownerEmail',
  'year',
  'createdAt',
];

export function escapeCsvCell(value: string | number | undefined | null): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function vehiclesToCsv(vehicles: Vehicle[]): string {
  const headerLine = CSV_HEADERS.join(',');
  const rows = vehicles.map((v) =>
    CSV_HEADERS.map((key) => escapeCsvCell(v[key])).join(',')
  );
  return [headerLine, ...rows].join('\n');
}

export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current);
  return result;
}

export function parseVehiclesCsv(csvText: string): Vehicle[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (lines.length === 0) {
    return [];
  }

  const headerRow = parseCsvLine(lines[0]).map((h) => h.trim());
  const indexOf = (aliases: string[]): number =>
    headerRow.findIndex((h) =>
      aliases.some((alias) => h.toLowerCase() === alias.toLowerCase())
    );

  const idIdx = indexOf(['vehicleId', 'vehicle_id', 'id', 'Vehicle ID']);
  const regIdx = indexOf([
    'registrationNumber',
    'registration_number',
    'regNo',
    'Registration Number',
  ]);
  const brandIdx = indexOf(['brand', 'Brand', 'make']);
  const modelIdx = indexOf(['model', 'Model']);
  const ownerIdx = indexOf(['ownerName', 'owner_name', 'owner', 'Owner Name']);
  const phoneIdx = indexOf(['ownerPhone', 'owner_phone', 'phone', 'Phone']);
  const emailIdx = indexOf(['ownerEmail', 'owner_email', 'email', 'Email']);
  const yearIdx = indexOf(['year', 'Year']);
  const createdIdx = indexOf(['createdAt', 'created_at', 'Created At']);

  if (regIdx === -1 || brandIdx === -1 || modelIdx === -1 || ownerIdx === -1) {
    throw new Error(
      'CSV must include headers for registrationNumber, brand, model, and ownerName.'
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const parsed: Vehicle[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const get = (idx: number) => (idx >= 0 ? (cols[idx] ?? '').trim() : '');
    const registrationNumber = get(regIdx).toUpperCase();
    const brand = get(brandIdx);
    const model = get(modelIdx);
    const ownerName = get(ownerIdx);
    if (!registrationNumber || !brand || !model || !ownerName) {
      continue;
    }
    const rawYear = get(yearIdx);
    const yearNum = rawYear ? Number.parseInt(rawYear, 10) : undefined;
    parsed.push({
      vehicleId: get(idIdx) || `VEH-${String(100 + i).padStart(3, '0')}`,
      registrationNumber,
      brand,
      model,
      ownerName,
      ownerPhone: get(phoneIdx) || undefined,
      ownerEmail: get(emailIdx) || undefined,
      year: yearNum && Number.isFinite(yearNum) ? yearNum : undefined,
      createdAt: get(createdIdx) || today,
    });
  }

  return parsed;
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function rowsToCsv(headers: string[], rows: Array<Array<string | number>>): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\n');
}

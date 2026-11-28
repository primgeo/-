import { DEFAULT_NUMEROLOGY_DATABASE } from '../data/numerologyDatabase';
import { DEFAULT_ORACLE_CARDS } from '../data/oracleCardsDatabase';
import { DataSourceConfig, NumerologyEntry, OracleCard } from '../types/jitdermtae';

/**
 * Ready-to-connect Database Adapter for:
 * - Built-in complete JSON datasets (default)
 * - External JSON endpoints
 * - Google Sheets Published CSV URLs (separate sheet per database!)
 * - Supabase REST API tables (separate table per database!)
 *
 * STRICT SEPARATION GUARANTEE:
 * Numerology (00, 0–99) and Oracle Cards (1–99) are ALWAYS fetched, parsed,
 * validated, and returned through strictly separate functions and channels.
 */

const CONFIG_STORAGE_KEY = 'jitdermtae_data_source_config_v1';

export const DEFAULT_DATA_CONFIG: DataSourceConfig = {
  mode: 'builtin',
  numerologyUrl: '',
  oracleCardsUrl: '',
  supabaseUrl: '',
  supabaseAnonKey: '',
  supabaseNumerologyTable: 'numerology_0_99_00',
  supabaseCardsTable: 'jitdermtae_cards_99',
};

export function loadDataSourceConfig(): DataSourceConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_DATA_CONFIG;
    return { ...DEFAULT_DATA_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_DATA_CONFIG;
  }
}

export function saveDataSourceConfig(config: DataSourceConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

function parseCsvRows(csvText: string): Record<string, string>[] {
  const lines: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (ch === '"') {
      if (inQuotes && csvText[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (current.trim().length > 0) {
        lines.push(current);
      }
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim().length > 0) {
    lines.push(current);
  }
  if (lines.length < 2) return [];

  const splitLine = (line: string): string[] => {
    const cells: string[] = [];
    let cell = '';
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = !quoted;
        }
      } else if (ch === ',' && !quoted) {
        cells.push(cell.trim());
        cell = '';
      } else {
        cell += ch;
      }
    }
    cells.push(cell.trim());
    return cells;
  };

  const headers = splitLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = splitLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = values[idx] ?? '';
    });
    return obj;
  });
}

function normalizeNumerologyRows(rows: Record<string, unknown>[]): NumerologyEntry[] {
  const mapped: NumerologyEntry[] = [];
  for (const row of rows) {
    const code = String(row.code ?? row.number ?? '').trim();
    if (!code) continue;
    mapped.push({
      code,
      title: String(row.title ?? `เลขศาสตร์ ${code}`),
      keyword: String(row.keyword ?? 'ปัญญาและสติ'),
      energyTone: String(row.energyTone ?? row.energy_tone ?? 'สมดุล'),
      overviewAndWork: String(row.overviewAndWork ?? row.overview_and_work ?? row.work ?? ''),
      finance: String(row.finance ?? ''),
      love: String(row.love ?? ''),
      health: String(row.health ?? ''),
    });
  }
  if (mapped.length === 0) return DEFAULT_NUMEROLOGY_DATABASE;

  // Merge overrides onto built-in 101 records so missing codes never break the wheel
  const overrideMap = new Map(mapped.map((item) => [item.code, item]));
  return DEFAULT_NUMEROLOGY_DATABASE.map((base) => overrideMap.get(base.code) ?? base);
}

function normalizeOracleCardRows(rows: Record<string, unknown>[]): OracleCard[] {
  const mapped: OracleCard[] = [];
  for (const row of rows) {
    const id = Number(row.id ?? row.card_number);
    if (!Number.isInteger(id) || id < 1 || id > 99) continue;
    const base = DEFAULT_ORACLE_CARDS.find((c) => c.id === id) ?? DEFAULT_ORACLE_CARDS[0];
    const nestedReadings =
      typeof row.readings === 'object' && row.readings !== null
        ? (row.readings as Record<string, unknown>)
        : {};
    mapped.push({
      ...base,
      id,
      thaiName: String(row.thaiName ?? row.thai_name ?? base.thaiName),
      englishName: String(row.englishName ?? row.english_name ?? base.englishName),
      mood: String(row.mood ?? base.mood),
      cardMeaning: String(row.cardMeaning ?? row.card_meaning ?? base.cardMeaning),
      visualDescription: String(
        row.visualDescription ?? row.visual_description ?? base.visualDescription,
      ),
      imageUrl: row.imageUrl
        ? String(row.imageUrl)
        : row.image_url
          ? String(row.image_url)
          : base.imageUrl,
      readings: {
        work: String(nestedReadings.work ?? row.work ?? base.readings.work),
        finance: String(nestedReadings.finance ?? row.finance ?? base.readings.finance),
        love: String(nestedReadings.love ?? row.love ?? base.readings.love),
        health: String(nestedReadings.health ?? row.health ?? base.readings.health),
        unseen: String(nestedReadings.unseen ?? row.unseen ?? base.readings.unseen),
        advice: String(nestedReadings.advice ?? row.advice ?? base.readings.advice),
      },
    });
  }
  if (mapped.length === 0) return DEFAULT_ORACLE_CARDS;

  const overrideMap = new Map(mapped.map((item) => [item.id, item]));
  return DEFAULT_ORACLE_CARDS.map((base) => overrideMap.get(base.id) ?? base);
}

export async function fetchNumerologyDatabase(
  config: DataSourceConfig,
): Promise<NumerologyEntry[]> {
  if (config.mode === 'builtin') {
    return DEFAULT_NUMEROLOGY_DATABASE;
  }

  if (config.mode === 'json-url' && config.numerologyUrl.trim()) {
    const res = await fetch(config.numerologyUrl.trim());
    if (!res.ok) throw new Error('ไม่สามารถโหลด JSON ฐานข้อมูลเลขศาสตร์ 0–99,00 ได้');
    const json = await res.json();
    const rows = Array.isArray(json) ? json : Array.isArray(json.data) ? json.data : [];
    return normalizeNumerologyRows(rows);
  }

  if (config.mode === 'google-sheets' && config.numerologyUrl.trim()) {
    const res = await fetch(config.numerologyUrl.trim());
    if (!res.ok) throw new Error('ไม่สามารถโหลด Google Sheets CSV ของเลขศาสตร์ 0–99,00 ได้');
    const csv = await res.text();
    return normalizeNumerologyRows(parseCsvRows(csv));
  }

  if (
    config.mode === 'supabase' &&
    config.supabaseUrl.trim() &&
    config.supabaseAnonKey.trim() &&
    config.supabaseNumerologyTable.trim()
  ) {
    const baseUrl = config.supabaseUrl.trim().replace(/\/$/, '');
    const res = await fetch(
      `${baseUrl}/rest/v1/${encodeURIComponent(config.supabaseNumerologyTable.trim())}?select=*`,
      {
        headers: {
          apikey: config.supabaseAnonKey.trim(),
          Authorization: `Bearer ${config.supabaseAnonKey.trim()}`,
        },
      },
    );
    if (!res.ok) throw new Error('ไม่สามารถดึงข้อมูลตารางเลขศาสตร์จาก Supabase ได้');
    const rows = await res.json();
    return normalizeNumerologyRows(Array.isArray(rows) ? rows : []);
  }

  return DEFAULT_NUMEROLOGY_DATABASE;
}

export async function fetchOracleCardsDatabase(
  config: DataSourceConfig,
): Promise<OracleCard[]> {
  if (config.mode === 'builtin') {
    return DEFAULT_ORACLE_CARDS;
  }

  if (config.mode === 'json-url' && config.oracleCardsUrl.trim()) {
    const res = await fetch(config.oracleCardsUrl.trim());
    if (!res.ok) throw new Error('ไม่สามารถโหลด JSON ฐานข้อมูลไพ่จิตเดิมแท้ 99 ใบได้');
    const json = await res.json();
    const rows = Array.isArray(json) ? json : Array.isArray(json.data) ? json.data : [];
    return normalizeOracleCardRows(rows);
  }

  if (config.mode === 'google-sheets' && config.oracleCardsUrl.trim()) {
    const res = await fetch(config.oracleCardsUrl.trim());
    if (!res.ok) throw new Error('ไม่สามารถโหลด Google Sheets CSV ของไพ่ 99 ใบได้');
    const csv = await res.text();
    return normalizeOracleCardRows(parseCsvRows(csv));
  }

  if (
    config.mode === 'supabase' &&
    config.supabaseUrl.trim() &&
    config.supabaseAnonKey.trim() &&
    config.supabaseCardsTable.trim()
  ) {
    const baseUrl = config.supabaseUrl.trim().replace(/\/$/, '');
    const res = await fetch(
      `${baseUrl}/rest/v1/${encodeURIComponent(config.supabaseCardsTable.trim())}?select=*`,
      {
        headers: {
          apikey: config.supabaseAnonKey.trim(),
          Authorization: `Bearer ${config.supabaseAnonKey.trim()}`,
        },
      },
    );
    if (!res.ok) throw new Error('ไม่สามารถดึงข้อมูลตารางไพ่ 99 ใบจาก Supabase ได้');
    const rows = await res.json();
    return normalizeOracleCardRows(Array.isArray(rows) ? rows : []);
  }

  return DEFAULT_ORACLE_CARDS;
}

export function triggerJsonDownload(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

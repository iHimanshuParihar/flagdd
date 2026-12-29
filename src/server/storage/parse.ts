export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const safeJsonParse = (raw: string | undefined | null): unknown => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const readString = (obj: Record<string, unknown>, key: string, fallback: string = ''): string => {
  const val = obj[key];
  return typeof val === 'string' ? val : fallback;
};

export const readOptionalString = (
  obj: Record<string, unknown>,
  key: string
): string | undefined => {
  const val = obj[key];
  return typeof val === 'string' ? val : undefined;
};

export const readNumber = (obj: Record<string, unknown>, key: string, fallback: number = 0): number => {
  const val = obj[key];
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
};

export const readOptionalNumber = (
  obj: Record<string, unknown>,
  key: string
): number | undefined => {
  const val = obj[key];
  return typeof val === 'number' && Number.isFinite(val) ? val : undefined;
};

export const readBoolean = (
  obj: Record<string, unknown>,
  key: string,
  fallback: boolean = false
): boolean => {
  const val = obj[key];
  return typeof val === 'boolean' ? val : fallback;
};

export const readStringArray = (obj: Record<string, unknown>, key: string): string[] => {
  const val = obj[key];
  if (!Array.isArray(val)) return [];
  const out: string[] = [];
  for (const item of val) {
    if (typeof item === 'string') out.push(item);
  }
  return out;
};

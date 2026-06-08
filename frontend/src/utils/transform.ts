const toCamelCase = (str: string): string => {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
};

const toSnakeCase = (str: string): string => {
  return str.replace(/([A-Z])/g, (_, letter) => `_${letter.toLowerCase()}`);
};

export const snakeToCamel = <T = unknown>(obj: unknown): T => {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return obj as T;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => snakeToCamel(item)) as unknown as T;
  }

  if (obj instanceof Date) {
    return obj as unknown as T;
  }

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    const camelKey = toCamelCase(key);
    result[camelKey] = snakeToCamel(value);
  }
  return result as T;
};

export const camelToSnake = <T = unknown>(obj: unknown): T => {
  if (obj === null || obj === undefined || typeof obj !== 'object') {
    return obj as T;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => camelToSnake(item)) as unknown as T;
  }

  if (obj instanceof Date) {
    return obj as unknown as T;
  }

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = toSnakeCase(key);
    result[snakeKey] = camelToSnake(value);
  }
  return result as T;
};

const isUnixTimestamp = (value: number): boolean => {
  return value > 1000000000 && value < 100000000000;
};

export const convertTimestamps = <T = unknown>(obj: unknown): T => {
  if (obj === null || obj === undefined) {
    return obj as T;
  }

  if (typeof obj === 'number' && isUnixTimestamp(obj)) {
    return new Date(obj * 1000).toISOString() as unknown as T;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => convertTimestamps(item)) as unknown as T;
  }

  if (typeof obj !== 'object' || obj instanceof Date) {
    return obj as T;
  }

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    result[key] = convertTimestamps(value);
  }
  return result as T;
};

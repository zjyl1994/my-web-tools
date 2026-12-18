export type JwtField = { key: string; value: string };

const RESERVED_CLAIMS = new Set(['iat', 'nbf', 'exp']);

export function analyzeJwtFields(fields: JwtField[]) {
  const normalized = fields.map(({ key, value }) => ({ key: key.trim(), value }));
  const keyCounts = new Map<string, number>();
  for (const field of normalized) {
    if (field.key) {
      keyCounts.set(field.key, (keyCounts.get(field.key) ?? 0) + 1);
    }
  }
  const errors = normalized.map((field) => {
    if (!field.key) return '';
    if (RESERVED_CLAIMS.has(field.key)) {
      return `标准声明 ${field.key} 由工具自动生成，不能覆盖。`;
    }
    if ((keyCounts.get(field.key) ?? 0) > 1) {
      return `自定义字段 ${field.key} 重复。`;
    }
    return '';
  });
  const validFields = normalized.filter((field, index) => field.key && !errors[index]);
  return { errors, validFields, hasErrors: errors.some(Boolean) };
}

export function buildJwtPayload(fields: JwtField[], expiresAt: Date, nowSeconds = Math.floor(Date.now() / 1000)) {
  const { validFields } = analyzeJwtFields(fields);
  const payload: Record<string, unknown> = {
    iat: nowSeconds,
    nbf: nowSeconds,
    exp: Math.floor(expiresAt.getTime() / 1000),
  };
  for (const field of validFields) {
    payload[field.key] = field.value;
  }
  return payload;
}

// Rate limit básico em memória (por instância). Para produção multi-instância,
// troque por um store partilhado (ex.: Upstash Redis) mantendo esta interface.
const buckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    throw new Error("Muitas tentativas. Aguarde um momento e tente novamente.");
  }
}

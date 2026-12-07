import { DomainError } from "./errors";

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A real calendar day in `YYYY-MM-DD` form. Date.UTC is pure (no clock), so determinism holds. */
export function assertDay(date: string): void {
  const match = DAY.exec(date);
  if (match) {
    const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const parsed = new Date(Date.UTC(y, m - 1, d));
    if (parsed.getUTCFullYear() === y && parsed.getUTCMonth() === m - 1 && parsed.getUTCDate() === d) return;
  }
  throw new DomainError("INVALID_DATE", `"${date}" isn't a real date like 2026-11-03.`);
}

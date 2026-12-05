export type QcFlag = "OK" | "WARN" | "FAIL";
// prevZ = ager z-score-gulo, notun theke purano
export function evalQc(value: number, mean: number, sd: number, prevZ: number[]): { z: number; flag: QcFlag; rule: string | null } {
  const z = sd > 0 ? (value - mean) / sd : 0;
  const s = Math.sign(z);
  const a = Math.abs(z);
  if (a > 3) return { z, flag: "FAIL", rule: "1-3s" };
  if (a > 2 && prevZ[0] !== undefined && Math.abs(prevZ[0]) > 2 && Math.sign(prevZ[0]) === s) return { z, flag: "FAIL", rule: "2-2s" };
  if (a > 1 && prevZ.length >= 3 && prevZ.slice(0, 3).every((p) => Math.abs(p) > 1 && Math.sign(p) === s)) return { z, flag: "FAIL", rule: "4-1s" };
  if (prevZ.length >= 9 && s !== 0 && prevZ.slice(0, 9).every((p) => Math.sign(p) === s)) return { z, flag: "FAIL", rule: "10x" };
  if (a > 2) return { z, flag: "WARN", rule: "1-2s" };
  return { z, flag: "OK", rule: null };
}

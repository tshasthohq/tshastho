/** BD mobile: 01[3-9]xxxxxxxx. +880/880/spaces/dashes normalize kore 01... banay.
 *  Khali hole null (optional), vul hole undefined (reject). */
export function bdPhone(v: unknown): string | null | undefined {
  const s = String(v ?? "").replace(/[\s\-()]/g, "");
  if (!s) return null;
  const m = s.match(/^(?:\+?880|0)(1[3-9]\d{8})$/);
  return m ? "0" + m[1] : undefined;
}
export const PHONE_MSG = "Sothik mobile number din (01 diye 11 digit, jemon 01712345678)";

// private:<path> => auth-checked viewer; ager public URL gulo jemon ache temni
export function fileSrc(u?: string | null): string {
  const s = String(u || "");
  if (s.startsWith("private:")) return `/api/diagnostic/hr/file?path=${encodeURIComponent(s.slice(8))}`;
  return s;
}

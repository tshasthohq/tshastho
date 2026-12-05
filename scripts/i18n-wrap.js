const ts = require("typescript");
const fs = require("fs");
const crypto = require("crypto");
const file = process.argv[2];
const write = process.argv.includes("--write");
const src = fs.readFileSync(file, "utf8");
const K = ts.SyntaxKind;
const key = (s) => "px." + crypto.createHash("sha1").update(s).digest("hex").slice(0, 8);
const skip = (m) => { console.log("SKIP", file, "-", m); process.exit(0); };
if (src.includes("useLanguage")) skip("already i18n");
if (!/^\s*["']use client["']/.test(src)) skip("not a client component");
if (/\b(const|let|var)\s+(\{[^}]*\b)?tr\b/.test(src)) skip("name tr already used");
const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const comps = [];
sf.forEachChild((n) => {
  if (ts.isFunctionDeclaration(n) && n.body && n.name && /^[A-Z]/.test(n.name.text)) comps.push(n);
  else if (ts.isVariableStatement(n)) n.declarationList.declarations.forEach((d) => {
    if (d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer)) && ts.isIdentifier(d.name) && /^[A-Z]/.test(d.name.text) && ts.isBlock(d.initializer.body)) comps.push(d.initializer);
  });
});
if (!comps.length) skip("no components");
const edits = [];
const found = {};
const clean = (t) => t.replace(/&amp;/g, "&").replace(/&apos;|&#39;/g, "'").replace(/&quot;/g, '"');
const ok = (t, jsx) => /[A-Za-z]{2}/.test(t) && !/&[#\w]+;/.test(t) && (jsx || !/^[a-z0-9_\-\/:.\[\]%#]+$/.test(t));
const call = (t, br) => {
  const k = key(t); found[k] = t;
  const c = "tr(" + JSON.stringify(k) + ", " + JSON.stringify(t) + ")";
  return br ? "{" + c + "}" : c;
};
const inComp = (n) => comps.some((c) => n.pos >= c.body.pos && n.end <= c.body.end);
function childExpr(n) {
  let c = n, p = n.parent;
  while (p) {
    if (ts.isParenthesizedExpression(p)) { }
    else if (ts.isConditionalExpression(p)) { if (p.condition === c) return false; }
    else if (ts.isBinaryExpression(p) && [K.AmpersandAmpersandToken, K.BarBarToken, K.QuestionQuestionToken].includes(p.operatorToken.kind)) { if (p.right !== c) return false; }
    else break;
    c = p; p = p.parent;
  }
  return !!p && ts.isJsxExpression(p) && !!p.parent && (ts.isJsxElement(p.parent) || ts.isJsxFragment(p.parent));
}
const ATTR = ["placeholder", "title", "alt", "aria-label"];
function visit(n) {
  if (inComp(n)) {
    if (ts.isJsxText(n)) {
      const raw = n.text;
      const t = clean(raw.replace(/\s+/g, " ").trim());
      if (t && ok(t, true)) {
        const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
        const L = lead && !lead.includes("\n") ? '{" "}' : lead;
        const R = trail && !trail.includes("\n") ? '{" "}' : trail;
        edits.push({ s: n.pos, e: n.end, x: L + call(t, true) + R });
      }
    } else if (ts.isJsxAttribute(n) && n.initializer && ts.isStringLiteral(n.initializer) && ATTR.includes(n.name.getText(sf))) {
      const t = clean(n.initializer.text);
      if (ok(t)) edits.push({ s: n.initializer.getStart(sf), e: n.initializer.end, x: call(t, true) });
    } else if (ts.isStringLiteral(n) && childExpr(n)) {
      const t = n.text;
      if (ok(t)) edits.push({ s: n.getStart(sf), e: n.end, x: call(t, false) });
    }
  }
  ts.forEachChild(n, visit);
}
visit(sf);
if (!edits.length) skip("nothing to wrap");
comps.forEach((c) => {
  if (edits.some((e) => e.s >= c.body.pos && e.e <= c.body.end)) {
    const h = c.body.getStart(sf) + 1;
    edits.push({ s: h, e: h, x: "\n  const { t: tr } = useLanguage();" });
  }
});
edits.sort((a, b) => b.s - a.s);
let out = src;
for (const e of edits) out = out.slice(0, e.s) + e.x + out.slice(e.e);
let li = sf.statements[0].end;
sf.statements.forEach((s) => { if (ts.isImportDeclaration(s)) li = s.end; });
out = out.slice(0, li) + '\nimport { useLanguage } from "@/i18n/LanguageProvider";' + out.slice(li);
const keys = Object.keys(found);
console.log((write ? "WRITE " : "DRY ") + file + " -> " + keys.length + " strings");
if (write) {
  if (!fs.existsSync(file + ".bakpx")) fs.copyFileSync(file, file + ".bakpx");
  fs.writeFileSync(file, out);
  fs.mkdirSync("i18n-extract", { recursive: true });
  const f = "i18n-extract/all.json";
  const all = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  Object.assign(all, found);
  fs.writeFileSync(f, JSON.stringify(all, null, 1));
}
keys.forEach((k) => console.log(k.slice(3) + " | " + found[k]));

const ts=require("typescript"),fs=require("fs"),crypto=require("crypto");
const files=process.argv.slice(2).filter(a=>!a.startsWith("--"));
const write=process.argv.includes("--write");
const NAMES=new Set(["alert","confirm","setMessage","setError","setMsg","showToast","toast.success","toast.error"]);
const all=JSON.parse(fs.readFileSync("i18n-extract/all.json","utf8"));
const mk=t=>{const k="px."+crypto.createHash("sha1").update(t).digest("hex").slice(0,8);if(!all[k])all[k]=t;return `tr(${JSON.stringify(k)}, ${JSON.stringify(t)})`;};
const esc=t=>t.replace(/\\/g,"\\\\").replace(/`/g,"\\`").replace(/\$\{/g,"\\${").replace(/\n/g,"\\n");
const piece=t=>{if(!/[A-Za-z]/.test(t))return esc(t);const m=t.match(/^(\s*)([\s\S]*?)(\s*)$/);return esc(m[1])+"${"+mk(m[2])+"}"+esc(m[3]);};
const flat=x=>ts.isBinaryExpression(x)&&x.operatorToken.kind===ts.SyntaxKind.PlusToken?[...flat(x.left),...flat(x.right)]:[x];
let total=0;
for(const f of files){
  const src=fs.readFileSync(f,"utf8");
  if(!src.includes("useLanguage"))continue;
  const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const edits=[];
  const topOf=n=>{while(n.parent&&n.parent.kind!==ts.SyntaxKind.SourceFile)n=n.parent;return n;};
  (function visit(n){
    if(ts.isCallExpression(n)&&n.arguments.length>=1){
      const c=n.expression;let name=null;
      if(ts.isIdentifier(c))name=c.text;
      else if(ts.isPropertyAccessExpression(c)){const e=c.expression.getText();if(e==="toast")name="toast."+c.name.text;if(e==="window"&&c.name.text==="confirm")name="confirm";}
      if(name&&NAMES.has(name)&&topOf(n).getText().includes("useLanguage(")){
        const a=n.arguments[0];
        if(ts.isTemplateExpression(a)){
          const out="`"+piece(a.head.text)+a.templateSpans.map(s=>"${"+s.expression.getText()+"}"+piece(s.literal.text)).join("")+"`";
          edits.push([a.getStart(),a.getEnd(),out]);
        }else if(ts.isBinaryExpression(a)&&a.operatorToken.kind===ts.SyntaxKind.PlusToken){
          const ops=flat(a);
          if(ops.some(o=>ts.isStringLiteral(o)&&/[A-Za-z]/.test(o.text))){
            const out=ops.map(o=>{
              if(ts.isStringLiteral(o)&&/[A-Za-z]/.test(o.text)){
                const m=o.text.match(/^(\s*)([\s\S]*?)(\s*)$/);const p=[];
                if(m[1])p.push(JSON.stringify(m[1]));p.push(mk(m[2]));if(m[3])p.push(JSON.stringify(m[3]));return p.join(" + ");
              }return o.getText();}).join(" + ");
            edits.push([a.getStart(),a.getEnd(),out]);
          }
        }
      }
    }
    ts.forEachChild(n,visit);
  })(sf);
  if(!edits.length)continue;
  total+=edits.length;console.log((write?"WRITE ":"DRY ")+f+" -> "+edits.length);
  if(write){
    if(!fs.existsSync(f+".bakpc"))fs.copyFileSync(f,f+".bakpc");
    let out=src;edits.sort((x,y)=>y[0]-x[0]);
    for(const [s,e,r] of edits)out=out.slice(0,s)+r+out.slice(e);
    fs.writeFileSync(f,out);
  }
}
if(write)fs.writeFileSync("i18n-extract/all.json",JSON.stringify(all,null,1));
console.log("TOTAL",total);

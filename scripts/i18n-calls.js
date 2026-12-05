const ts=require("typescript"),fs=require("fs"),crypto=require("crypto");
const files=process.argv.slice(2).filter(a=>!a.startsWith("--"));
const write=process.argv.includes("--write");
const NAMES=new Set(["alert","confirm","setMessage","setError","setMsg","showToast","toast.success","toast.error"]);
const all=JSON.parse(fs.readFileSync("i18n-extract/all.json","utf8"));
let total=0;const skipped=[];
for(const f of files){
  const src=fs.readFileSync(f,"utf8");
  if(!src.includes("useLanguage")){continue;}
  const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const edits=[];
  const topOf=n=>{while(n.parent&&n.parent.kind!==ts.SyntaxKind.SourceFile)n=n.parent;return n;};
  const topName=n=>{
    if(ts.isFunctionDeclaration(n))return n.name?n.name.text:"Default";
    if(ts.isVariableStatement(n)){const d=n.declarationList.declarations[0];return ts.isIdentifier(d.name)?d.name.text:null;}
    return null;};
  const line=n=>sf.getLineAndCharacterOfPosition(n.getStart()).line+1;
  (function visit(n){
    if(ts.isCallExpression(n)&&n.arguments.length>=1){
      const c=n.expression;let name=null;
      if(ts.isIdentifier(c))name=c.text;
      else if(ts.isPropertyAccessExpression(c)){
        const e=c.expression.getText();
        if(e==="toast")name="toast."+c.name.text;
        if(e==="window"&&c.name.text==="confirm")name="confirm";}
      if(name&&NAMES.has(name)){
        const a=n.arguments[0];
        if(ts.isStringLiteral(a)||ts.isNoSubstitutionTemplateLiteral(a)){
          const text=a.text;
          if(/[A-Za-z]/.test(text)){
            const top=topOf(n),tn=topName(top);
            if(tn&&/^[A-Z]/.test(tn)&&top.getText().includes("useLanguage(")){
              const key="px."+crypto.createHash("sha1").update(text).digest("hex").slice(0,8);
              edits.push([a.getStart(),a.getEnd(),`tr(${JSON.stringify(key)}, ${JSON.stringify(text)})`]);
              if(!all[key])all[key]=text;
            }else skipped.push(`${f}:${line(n)} (scope) ${name}(${JSON.stringify(text).slice(0,50)})`);
          }
        }else if(ts.isBinaryExpression(a)||ts.isConditionalExpression(a)||ts.isParenthesizedExpression(a)){
          const lits=[];
          const grab=x=>{
            if(ts.isStringLiteral(x))lits.push(x);
            else if(ts.isParenthesizedExpression(x))grab(x.expression);
            else if(ts.isConditionalExpression(x)){grab(x.whenTrue);grab(x.whenFalse);}
            else if(ts.isBinaryExpression(x)&&(x.operatorToken.kind===ts.SyntaxKind.BarBarToken||x.operatorToken.kind===ts.SyntaxKind.QuestionQuestionToken))grab(x.right);
          };
          grab(a);
          const top=topOf(n),tn=topName(top);
          const okScope=tn&&/^[A-Z]/.test(tn)&&top.getText().includes("useLanguage(");
          let done=0;
          for(const L of lits){
            if(!okScope||!/[A-Za-z]/.test(L.text))continue;
            const key="px."+crypto.createHash("sha1").update(L.text).digest("hex").slice(0,8);
            edits.push([L.getStart(),L.getEnd(),`tr(${JSON.stringify(key)}, ${JSON.stringify(L.text)})`]);
            if(!all[key])all[key]=L.text;
            done++;
          }
          if(!done)skipped.push(`${f}:${line(n)} (dynamic) ${name}(${a.getText().replace(/\s+/g," ").slice(0,70)})`);
        }else if(ts.isTemplateExpression(a)){
          skipped.push(`${f}:${line(n)} (template) ${name}(${a.getText().replace(/\s+/g," ").slice(0,70)})`);
        }
      }
    }
    ts.forEachChild(n,visit);
  })(sf);
  if(!edits.length)continue;
  total+=edits.length;
  console.log((write?"WRITE ":"DRY ")+f+" -> "+edits.length);
  if(write){
    if(!fs.existsSync(f+".bakpc"))fs.copyFileSync(f,f+".bakpc");
    let out=src;edits.sort((x,y)=>y[0]-x[0]);
    for(const [s,e,r] of edits)out=out.slice(0,s)+r+out.slice(e);
    fs.writeFileSync(f,out);
  }
}
if(write)fs.writeFileSync("i18n-extract/all.json",JSON.stringify(all,null,1));
console.log("TOTAL",total);
fs.writeFileSync("/tmp/skipped.txt",skipped.join("\n"));
console.log("SKIPPED",skipped.length);

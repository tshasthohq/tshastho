const fs = require("fs");
const sharp = require("sharp");
const sheet = "public/images/icon-sheet.png";
const file = "src/components/home/HomeServices.tsx";
// chobir order: 1st sari 5 ta, 2nd sari 5 ta
const names = ["doctors", "hospitals", "diagnostics", "medicines", "ambulance", "blood-bank", "home-care", "telemedicine", "vaccination", "more"];

(async () => {
  if (!fs.existsSync(sheet)) throw new Error("public/images/icon-sheet.png paini");
  let s = fs.readFileSync(file, "utf8");
  const tile = /<span className=\{`w-14 h-14 rounded-2xl[^\n]*\n\s*<Icon size=\{28\}[^\n]*\n\s*<\/span>/;
  const more = /<span className="w-14 h-14 rounded-2xl[^"]*"><LayoutGrid size=\{26\} \/><\/span>/;
  const done = s.includes("/images/icons");
  if (!done && (!tile.test(s) || !more.test(s))) throw new Error("Component e jayga paini, kichu bodlano hoyni");

  // faka (sada) jayga khuje icon alada kore
  const { data, info } = await sharp(sheet).flatten({ background: "#ffffff" }).toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const h = Math.floor(height / 2);
  const boxes = [];
  for (let r = 0; r < 2; r++) {
    const runs = [];
    for (let x = 0; x < width; x++) {
      let ink = false;
      for (let y = r * h; y < (r + 1) * h && !ink; y++) {
        const p = (y * width + x) * channels;
        ink = Math.min(data[p], data[p + 1], data[p + 2]) < 232;
      }
      if (!ink) continue;
      const last = runs[runs.length - 1];
      if (last && x === last[1] + 1) last[1] = x; else runs.push([x, x]);
    }
    const gaps = runs.slice(1).map((run, i) => ({ i, size: run[0] - runs[i][1] }))
      .sort((a, b) => b.size - a.size).slice(0, 4).map((g) => g.i).sort((a, b) => a - b);
    if (gaps.length < 4) throw new Error("Prottek sari te 5 ta alada icon paini");
    let start = 0;
    for (const end of [...gaps, runs.length - 1]) {
      boxes.push({ left: runs[start][0], top: r * h, width: runs[end][1] - runs[start][0] + 1, height: h });
      start = end + 1;
    }
  }
  fs.mkdirSync("public/images/icons", { recursive: true });
  for (let i = 0; i < 10; i++) {
    const cell = await sharp(sheet).extract(boxes[i]).flatten({ background: "#ffffff" }).png().toBuffer();
    await sharp(cell).trim({ threshold: 20 })
      .resize(256, 256, { fit: "contain", background: "#ffffff" })
      .webp({ quality: 90 }).toFile(`public/images/icons/${names[i]}.webp`);
  }
  if (!done) {
    const old = s.match(tile)[0];
    s = s.replace(tile, () => `{main.includes(href) ? (
                <img src={\`/images/icons\${href}.webp\`} alt="" className="w-16 h-16 object-contain mix-blend-multiply" />
              ) : (
                ${old}
              )}`);
    s = s.replace(more, () => '<img src="/images/icons/more.webp" alt="" className="w-16 h-16 object-contain mix-blend-multiply" />');
    fs.writeFileSync(file, s);
  }
  console.log("Done: 10 ta icon");
})().catch((e) => { console.log(e.message); process.exit(1); });

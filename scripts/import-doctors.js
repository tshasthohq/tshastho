// Usage: node scripts/import-doctors.js <file.csv> [--dry]
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function parseCsv(text) {
  const rows = []; let row = [], cell = '', inQ = false;
  const t = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inQ) {
      if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') inQ = false;
      else cell += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
}

const ALIAS = {
  bmdc: ['bmdcregno', 'bmdc', 'bmdcno', 'regno', 'registrationno', 'licensenumber', 'bmdcnumber'],
  name: ['fullname', 'name', 'doctorname'],
  degrees: ['degrees', 'degree', 'qualification', 'qualifications'],
  specialty: ['specialty', 'speciality', 'specialization'],
  address: ['chamberaddress', 'chamber', 'address'],
  district: ['district', 'city'],
  phone: ['phone', 'mobile', 'contact', 'phonenumber'],
  email: ['email', 'emailaddress'],
};
const norm = (h) => h.toLowerCase().replace(/[^a-z0-9]/g, '');

(async () => {
  const file = process.argv[2];
  const dry = process.argv.includes('--dry');
  const leads = process.argv.includes('--leads');
  if (!file || !fs.existsSync(file)) { console.error('File not found. Usage: node scripts/import-doctors.js <file.csv> [--dry]'); process.exit(1); }
  const rows = parseCsv(fs.readFileSync(file, 'utf8'));
  const head = rows.shift().map(norm);
  const idx = {};
  for (const k of Object.keys(ALIAS)) idx[k] = head.findIndex((h) => ALIAS[k].includes(h));
  if (idx.bmdc < 0 && !(leads && idx.name >= 0)) { console.error('No BMDC column found. Headers:', head.join(',')); process.exit(1); }
  const get = (r, i) => (i >= 0 && r[i] ? String(r[i]).trim() : '');

  const seen = new Set(); const data = []; let bad = 0, dupInFile = 0;
  for (const r of rows) {
    let lic = get(r, idx.bmdc).toUpperCase();
    if (leads && !lic) {
      const nm = get(r, idx.name).toLowerCase().replace(/[^a-z]/g, '');
      if (nm.length < 4) { bad++; continue; }
      const key = nm + '|' + get(r, idx.district).toLowerCase().replace(/[^a-z]/g, '') + '|' + get(r, idx.degrees).toLowerCase().replace(/[^a-z]/g, '');
      lic = 'TMP-' + require('crypto').createHash('sha1').update(key).digest('hex').slice(0, 8).toUpperCase();
    }
    if (lic.length < 3) { bad++; continue; }
    if (seen.has(lic)) { dupInFile++; continue; }
    seen.add(lic);
    const em = get(r, idx.email).toLowerCase();
    data.push({
      licenseNumber: lic,
      fullName: get(r, idx.name) || null,
      degrees: get(r, idx.degrees) || null,
      specialty: get(r, idx.specialty) || 'General Physician',
      chamberAddress: get(r, idx.address) || null,
      district: get(r, idx.district) || null,
      bookingPhone: get(r, idx.phone) || null,
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) ? em : null,
      claimStatus: 'UNCLAIMED',
      source: leads ? 'LEAD_IMPORT' : 'CSV_IMPORT',
      experience: 0,
      consultationFee: 0,
    });
  }
  console.log(`rows: ${rows.length}, valid: ${data.length}, bad: ${bad}, duplicate in file: ${dupInFile}`);
  if (dry) { console.log('DRY RUN: nothing written. Sample:', data.slice(0, 2)); await prisma.$disconnect(); return; }

  let created = 0;
  for (let i = 0; i < data.length; i += 500) {
    const r = await prisma.doctor.createMany({ data: data.slice(i, i + 500), skipDuplicates: true });
    created += r.count;
    process.stdout.write(`\r${Math.min(i + 500, data.length)}/${data.length}`);
  }
  console.log(`\ncreated: ${created}, already existed (skipped): ${data.length - created}`);
  await prisma.$disconnect();
})().catch((e) => { console.error('ERR', e.message); process.exit(1); });

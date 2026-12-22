import {readFileSync, writeFileSync, renameSync, mkdtempSync, rmSync, openSync, closeSync, unlinkSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {categories, statuses} from '../src/care.js';

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(value + 'T12:00:00Z');
  return Number.isFinite(+day) && day.toISOString().startsWith(value);
}

export function saveCareRecord(data, id, value, now = new Date().toISOString()) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw Error('Use a lowercase record ID with optional hyphens.');
  if (!Object.hasOwn(categories, value.kind) || !Object.hasOwn(statuses, value.status) ||
      typeof value.title !== 'string' || !value.title.trim() || !validDate(value.date))
    throw Error('Supply a kind, status, title and valid YYYY-MM-DD date.');
  if (value.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value.time)) throw Error('Use London time HH:mm.');
  const previous = data.events.find(record => record.id === id);
  if (previous && value.kind !== previous.value.kind) throw Error('Keep the original record kind.');
  if (value.visitId && !data.events.some(r => r.id === value.visitId && r.value.kind === 'visit' && r.value.date === value.date))
    throw Error('Choose a visit on the event date.');
  if (data.events.some(r => r.value.visitId === id && r.value.date !== value.date))
    throw Error('Unlink associated events before moving the visit to another date.');
  for (const field of ['nextDate','started','effectiveFrom','renewal']) {
    if (value[field] != null && !validDate(value[field])) throw Error('Invalid date in ' + field);
  }
  for (const field of ['vaccines','included','terms','sources']) {
    if (value[field] != null && !(Array.isArray(value[field]) && value[field].every(s => typeof s === 'string')))
      throw Error(field + ' must be a list of text values.');
  }
  for (const link of [value.url, ...(value.sources || [])].filter(Boolean)) {
    if (!URL.canParse(link) || new URL(link).protocol !== 'https:') throw Error('Use a public HTTPS source URL.');
  }
  for (const [name, entry] of Object.entries(value)) {
    if (!['vaccines','included','terms','sources','benefits'].includes(name) && entry != null &&
        !['string','number'].includes(typeof entry)) throw Error('Expected text or a number for ' + name);
  }
  if (value.kind === 'weighing' && (value.status === 'completed' || value.weightKg != null) &&
      !(Number.isFinite(value.weightKg) && value.weightKg > 0)) throw Error('Enter the measured weight in kilograms.');
  if (value.monthlyGBP != null && !(Number.isFinite(value.monthlyGBP) && value.monthlyGBP >= 0)) throw Error('Invalid monthly fee.');
  if (value.benefits != null && !Array.isArray(value.benefits)) throw Error('Benefits must be a list.');
  for (const benefit of value.benefits || []) {
    const plan = data.events.find(r => r.id === benefit.planId && r.value.kind === 'membership');
    if (value.kind !== 'visit' || value.status !== 'completed' || !plan ||
        ![plan.value, ...plan.history.map(h => h.value)].some(v => v.included?.includes(benefit.service)))
      throw Error('Link a completed visit to a recorded plan and included service.');
  }
  if (previous && isDeepStrictEqual(previous.value, value)) return previous;
  return {
    id, createdAt:previous?.createdAt || now, updatedAt:previous ? now : null,
    history:previous ? [...previous.history, {at:previous.updatedAt || previous.createdAt, value:previous.value}] : [],
    value,
  };
}

function edit(id, input, makeCurrent) {
  const file = fileURLToPath(new URL('../src/data/care.json', import.meta.url));
  const original = readFileSync(file, 'utf8');
  const data = JSON.parse(original);
  const index = data.events.findIndex(r => r.id === id);
  const dir = mkdtempSync(join(tmpdir(), 'obi-care-'));
  try {
    const draft = join(dir, 'record.json');
    if (!input) {
      const template = data.events[index]?.value ?? {kind:'visit', status:'planned', date:'', time:null, title:'', note:null};
      writeFileSync(draft, JSON.stringify(template, null, 2));
      const editor = spawnSync(process.env.VISUAL || process.env.EDITOR || 'vi', ['record.json'], {cwd:dir, stdio:'inherit', shell:true});
      if (editor.status !== 0) throw Error('Editor closed without saving.');
    }
    const record = saveCareRecord(data, id, JSON.parse(readFileSync(input || draft, 'utf8')));
    if (makeCurrent) {
      const pointer = {membership:'currentPlanId', food:'currentFoodId'}[record.value.kind];
      if (!pointer || record.value.status !== 'completed') throw Error('Only a completed food or membership record can be current.');
      data[pointer] = id;
    } else if ([data.currentFoodId, data.currentPlanId].includes(id) && record.value.status !== 'completed') {
      throw Error('Select a replacement current record first.');
    }
    if (!makeCurrent && record === data.events[index]) return;
    if (index < 0) data.events.push(record);
    else data.events[index] = record;
    const lock = file + '.lock';
    const fd = openSync(lock, 'wx');
    let published = false;
    try {
      if (readFileSync(file, 'utf8') !== original) throw Error('Care records changed during editing. Reopen the record.');
      writeFileSync(fd, JSON.stringify(data, null, 2) + '\n');
      renameSync(lock, file);
      published = true;
    } finally {
      closeSync(fd);
      if (!published) unlinkSync(lock);
    }
  } finally { rmSync(dir, {recursive:true, force:true}); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (!process.argv[2]) throw Error('Usage: npm run care -- record-id [value.json] [--current]');
    const args = process.argv.slice(3);
    edit(process.argv[2], args.find(arg => arg !== '--current'), args.includes('--current'));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import care from '../src/data/care.json' with {type:'json'};
import {eventsForDay} from '../src/care.js';

test('December visit, grouped vaccines, collection and membership remain distinct', () => {
  const events = eventsForDay(care, '2026-12-01');
  assert.deepEqual(events.map(e => e.kind).sort(), ['collection','membership','vaccination','visit','weighing']);
  assert.equal(events.find(e => e.kind === 'weighing').weightKg, 3.7);
  assert.equal(eventsForDay(care, '2026-11-28').filter(e => e.kind === 'homecoming' && e.status === 'completed').length, 1);
  assert.deepEqual(events.find(e => e.kind === 'vaccination').vaccines, ['Nobivac DHP','Nobivac Lepto 4']);
  assert.ok(events.every(e => e.status === 'completed'));
  assert.equal(eventsForDay(care, '2026-12-05').find(e => e.kind === 'administration').nextStrength, null);
  assert.equal(eventsForDay(care, '2026-12-15')[0].status, 'planned');
  assert.deepEqual(eventsForDay(care, '2027-01-01'), []);
});

import {saveCareRecord} from '../scripts/care-record.mjs';

test('a correction preserves the previous value and creation time; identical saves are inert', () => {
  const previous = care.events.find(r => r.id === 'second-appointment');
  const corrected = {...previous.value, time:'09:30'};
  const saved = saveCareRecord(care, previous.id, corrected);
  assert.equal(saved.createdAt, previous.createdAt);
  assert.equal(saved.history[0].value.time, '08:30');
  assert.equal(saved.value.time, '09:30');
  assert.ok(saved.updatedAt);
  const updated = {...care, events:care.events.map(r => r.id === saved.id ? saved : r)};
  assert.deepEqual(saveCareRecord(updated, saved.id, corrected), saved);
});

test('only a completed visit can consume a recorded plan service', () => {
  const visit = care.events.find(r => r.id === 'second-appointment').value;
  const benefits = [{planId:'little-paws', service:'One additional vet consultation'}];
  assert.throws(() => saveCareRecord(care, 'second-appointment', {...visit, benefits}));
  const completed = saveCareRecord(care, 'second-appointment', {...visit, status:'completed', benefits});
  assert.deepEqual(completed.value.benefits, benefits);
  assert.deepEqual(completed.history[0].value.benefits, []);
});

test('food and plan revisions retain the previous intake, price and effective period', () => {
  const food = care.events.find(r => r.id === care.currentFoodId);
  const plan = care.events.find(r => r.id === care.currentPlanId);
  const newFood = saveCareRecord(care, food.id, {...food.value, intake:'Revised owner report'});
  const newPlan = saveCareRecord(care, plan.id, {...plan.value, effectiveFrom:'2027-12-01', monthlyGBP:25});
  assert.equal(newPlan.history[0].value.monthlyGBP, 21.99);
  assert.equal(newPlan.history[0].value.effectiveFrom, '2026-12-01');
  assert.equal(newFood.history.at(-1).value.intake, '50–60 g per meal (owner-reported).');
  assert.equal(food.value.meals,3);
  assert.equal(food.value.mealTimes,'06:00 · 12:00 · 18:00');
  assert.equal(newFood.history[0].value.intake, 'Approximately 150–160 g/day (owner-reported intake).');
});

test('new IDs create independent events, cancellation preserves the former status', () => {
  const record = saveCareRecord(care,'later-visit',{kind:'visit',date:'2027-03-03',time:null,status:'planned',title:'Clinic appointment'});
  const withVisit = {...care, events:[...care.events,record]};
  const cancelled = saveCareRecord(withVisit,record.id,{...record.value,status:'cancelled'});
  assert.equal(cancelled.history[0].value.status,'planned');
  assert.equal(cancelled.value.status,'cancelled');
  assert.equal(record.updatedAt,null);
});

import {mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';

test('repository editor adds a new current food period and persists its corrections', t => {
  const root = mkdtempSync(join(tmpdir(),'obi-care-test-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  mkdirSync(join(root,'src/data'),{recursive:true});
  mkdirSync(join(root,'scripts'));
  for (const file of ['package.json','src/care.js','src/data/care.json','scripts/care-record.mjs']) {
    copyFileSync(new URL('../' + file, import.meta.url), join(root,file));
  }
  const value = {...care.events.find(r => r.id === care.currentFoodId).value, date:'2027-01-10', product:'New food', meals:null};
  const save = (...options) => {
    writeFileSync(join(root,'input.json'),JSON.stringify(value));
    execFileSync(process.execPath,['scripts/care-record.mjs','next-food','input.json',...options],{cwd:root});
    return JSON.parse(readFileSync(join(root,'src/data/care.json')));
  };
  const added = save('--current');
  assert.equal(added.currentFoodId,'next-food');
  assert.equal(eventsForDay(added,'2026-12-05').find(e => e.kind === 'food').product,'CSJ Little Champ! (Puppy)');
  value.meals = 3;
  const corrected = save();
  assert.equal(corrected.events.at(-1).history[0].value.meals,null);
  assert.equal(corrected.events.at(-1).value.meals,3);
});

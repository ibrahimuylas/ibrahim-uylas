import test from 'node:test';
import assert from 'node:assert/strict';
import care from '../src/data/care.json' with {type:'json'};
import {eventsForDay, weightMeasurements} from '../src/care.js';

test('December visit, grouped vaccines, collection and membership remain distinct', () => {
  const events = eventsForDay(care, '2026-12-01');
  assert.deepEqual(events.map(e => e.kind).sort(), ['collection','membership','vaccination','visit','weighing']);
  assert.equal(events.find(e => e.kind === 'weighing').weightKg, 3.7);
  assert.equal(eventsForDay(care, '2026-11-28').filter(e => e.kind === 'homecoming' && e.status === 'completed').length, 1);
  assert.deepEqual(events.find(e => e.kind === 'vaccination').vaccines, ['Nobivac DHP','Nobivac Lepto 4']);
  assert.ok(events.every(e => e.status === 'completed'));
  assert.equal(eventsForDay(care, '2026-12-05').find(e => e.kind === 'administration').nextStrength, null);
  const followup = eventsForDay(care, '2026-12-15');
  assert.deepEqual(followup.map(e => e.kind).sort(), ['food','vaccination','visit','weighing']);
  assert.ok(followup.every(e => e.status === 'completed'));
  assert.deepEqual(followup.find(e => e.kind === 'vaccination').vaccines, ['Nobivac DHP']);
  assert.ok(followup.filter(e => ['vaccination','weighing'].includes(e.kind)).every(e => e.visitId === 'second-appointment'));
  assert.deepEqual(weightMeasurements(care).filter(e => ['2026-12-01','2026-12-15'].includes(e.date)).map(e => [e.date,e.weightKg]), [['2026-12-01',3.7],['2026-12-15',4.6]]);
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
  const visit = care.events.find(r => r.id === 'second-appointment').history[0].value;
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
  assert.equal(newFood.history.at(-1).value.intake, food.value.intake);
  assert.equal(food.value.meals,3);
  assert.equal(food.value.mealTimes,'06:00 · 12:00 · 18:00');
  const oldFood = care.events.find(r => r.id === 'current-food');
  assert.equal(oldFood.value.date,'2026-12-05');
  assert.equal(oldFood.value.intake,'50–60 g per meal (owner-reported).');
  assert.equal(food.value.started,null);
  assert.equal(food.value.feedingSince,'Since puppyhood');
  assert.doesNotMatch(care.events.find(r => r.id === 'food-december-update').value.intake,/\d/);
  assert.equal(oldFood.history[0].value.intake, 'Approximately 150–160 g/day (owner-reported intake).');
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

test('third visit retains its booking and groups three vaccinations with the measured weight', () => {
  const events = eventsForDay(care,'2026-12-22');
  assert.deepEqual(events.map(e => e.kind).sort(), ['vaccination','visit','weighing']);
  assert.ok(events.every(e => e.status === 'completed' && !e.time));
  const visit = care.events.find(r => r.id === 'third-puppy-appointment');
  assert.equal(visit.history[0].value.appointmentLabel,'L4+KC');
  assert.equal(visit.history[0].value.status,'planned');
  assert.ok(events.filter(e => e.kind !== 'visit').every(e => e.visitId === visit.id));
  assert.deepEqual(events.find(e => e.kind === 'vaccination').vaccines,
    ['Nobivac DHP','Nobivac Lepto 4','Nobivac KC (intranasal)']);
  assert.deepEqual(weightMeasurements(care).filter(e => e.date <= '2027-01-05').map(e => [e.date,e.weightKg]),
    [['2026-12-01',3.7],['2026-12-15',4.6],['2026-12-22',5.38]]);
});

test('walk, weighing and collection are plans without an invented measurement or administration', () => {
  assert.deepEqual(eventsForDay(care,'2026-12-26').map(e => [e.kind,e.status]), [['walk','planned']]);
  const plans = eventsForDay(care,'2027-01-05');
  assert.deepEqual(plans.map(e => e.kind).sort(), ['collection','weighing']);
  assert.ok(plans.every(e => e.status === 'planned' && !e.time && !e.weightKg && !e.dose && !e.nextDate));
  const record = care.events.find(r => r.id === plans.find(e => e.kind === 'weighing').id);
  assert.equal(saveCareRecord(care,record.id,record.value),record);
  assert.throws(() => saveCareRecord(care,record.id,{...record.value,status:'completed'}));
});

test('groomers are unbooked options', () => {
  assert.equal(new Set(care.groomers.map(g => g.url)).size,3);
  for (const g of care.groomers) assert.ok(care.events.every(r => !JSON.stringify(r.value).includes(g.name)));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import care from '../src/data/care.json' with {type:'json'};
import {feedingPlan} from '../src/feeding.js';

const plan = (date, data=care, birth='2026-09-29') => feedingPlan(data,birth,date);

test('weekly suggestions stay separate from reported food and planned weights', () => {
  const report = care.events.find(e => e.id === care.currentFoodId).value;
  assert.equal(report.date,'2026-12-25');
  assert.match(report.intake,/Up to 200/);
  const p = plan('2026-12-25');
  assert.equal(p.weeks,12);
  assert.equal(p.latest.weightKg,5.38);
  assert.equal(p.next,'2027-01-05');
  assert.equal(p.review,false);
  assert.deepEqual(p.rows.map(r => [r.date,r.daily,r.portion]),[
    ['2026-12-22','120–200','40–67'],['2026-12-29','200','67'],['2027-01-05','210','70'],
    ['2027-01-12','220','73'],['2027-01-19','230','77'],['2027-01-26','240','80']
  ]);
  assert.deepEqual(plan('2027-01-05').transition,{months:4,date:'2027-01-29'});
  assert.equal(plan('2027-01-05').rows[0].daily,'210');
  assert.equal(plan('2027-02-02').rows[0].daily,'230–320');
});

test('CSJ reference changes at calendar month boundaries including the adult transition', () => {
  for(const [date,band] of Object.entries({
    '2026-12-28':'120–200','2026-12-29':'170–220','2027-01-29':'230–320',
    '2027-03-29':'255–400','2027-05-29':'250–400','2027-07-29':'200–375','2027-09-29':'200–350'
  })) assert.equal(plan(date).band,band);
  assert.equal(plan('2028-03-28').band,'200–350');
  assert.equal(plan('2028-03-29').adult,true);
  assert.deepEqual(plan('2028-03-29').rows,[]);
});

test('a new measurement prompts review without prescribing a different amount', () => {
  const data=structuredClone(care);
  const record=data.events.find(e=>e.id==='january-2027-weighing');
  Object.assign(record.value,{status:'completed',weightKg:6});
  const p=plan('2027-01-05',data);
  assert.equal(p.latest.weightKg,6);
  assert.equal(p.review,true);
  assert.equal(p.next,undefined);
  assert.equal(p.rows[0].daily,'210');
  assert.equal(plan('2026-12-25',data).latest.weightKg,5.38);
});

test('missing measurements, meal count, birth date or changed product do not invent a plan', () => {
  const data=structuredClone(care);
  data.events=data.events.filter(e=>e.value.kind!=='weighing');
  const food=data.events.find(e=>e.id===data.currentFoodId).value;
  food.meals=null;
  const p=plan('2026-12-25',data);
  assert.equal(p.latest,undefined);
  assert.equal(p.review,true);
  assert.equal(p.rows[0].portion,null);
  assert.equal(plan('2026-12-25',data,null),null);
  food.product='Other';
  assert.equal(plan('2026-12-25',data),null);
});

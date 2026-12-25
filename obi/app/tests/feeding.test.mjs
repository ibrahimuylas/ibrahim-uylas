import test from 'node:test';
import assert from 'node:assert/strict';
import care from '../src/data/care.json' with {type:'json'};
import {feedingPlan, feedingSteps} from '../src/feeding.js';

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
    ['2026-12-29',200,67],['2027-01-05',210,70],
    ['2027-01-12',220,73],['2027-01-19',230,77],['2027-01-26',240,80]
  ]);
  assert.deepEqual(plan('2027-01-05').transition,{months:4,date:'2027-01-29'});
  assert.equal(plan('2027-01-05').rows[0].daily,210);
  assert.equal(plan('2027-01-29').reviewDue,true);
  assert.deepEqual(plan('2027-01-29').rows,[]);
  assert.equal(plan('2027-02-02').band,'230–320');
  assert.deepEqual(p.transition,{months:4,date:'2027-01-29'});
});

test('CSJ uses approximate age while adulthood begins on the exact milestone', () => {
  for(const [date,band] of Object.entries({
    '2026-12-25':'170–220','2026-12-28':'170–220','2026-12-29':'170–220','2027-01-29':'230–320',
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
  assert.equal(p.rows[0].daily,210);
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

test('calendar and card share conditional steps even when a week is skipped', () => {
  const data=structuredClone(care);
  const steps=feedingSteps(data);
  assert.deepEqual(steps.map(s=>[s.date,s.previous,s.daily,s.portion]),[
    ['2026-12-29',null,200,67],['2027-01-05',200,210,70],
    ['2027-01-12',210,220,73],['2027-01-19',220,230,77],['2027-01-26',230,240,80]
  ]);
  assert.ok(steps.every(s=>s.kind==='food' && s.status==='planned'));
  delete data.feedingPlan.weeklyGrams['2027-01-05'];
  assert.equal(feedingSteps(data)[1].previous,200);
  assert.equal(plan('2027-01-05',data).rows[0].date,'2027-01-12');
  assert.equal(plan('2027-01-05',data).current,undefined);
  assert.deepEqual(plan('2026-12-25',data).rows,feedingSteps(data));
});

import {weightMeasurements} from './care.js';
import {ageInWeeks} from './age.js';

// CSJ Little Champ! Puppy, conditional adult size 10–20 kg. Never select by puppy weight.
const bands = [[2,120,200],[3,170,220],[4,230,320],[6,255,400],[8,250,400],[10,200,375],[12,200,350],[18]];
const week = 7 * 86400000;

function milestone(birth, months) {
  const [year,month,day] = birth.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year,month+months,0)).getUTCDate();
  return Date.UTC(year,month-1+months,Math.min(day,lastDay));
}

export function feedingPlan(data, birth, today) {
  const config = data.feedingPlan;
  const food = data.events.find(e => e.id === data.currentFoodId)?.value;
  if (!birth || !config || !food || food.product !== config.product || food.date > today) return null;
  const guide = date => bands.findLast(([months]) => milestone(birth,months) <= Date.parse(date));
  const current = guide(today);
  if (!current) return null;
  const nextBand = bands[bands.indexOf(current)+1];
  const transition = nextBand && {
    months:nextBand[0], date:new Date(milestone(birth,nextBand[0])).toISOString().slice(0,10)
  };
  const weeks = ageInWeeks(birth,new Date(today+'T12:00:00Z'));
  const latest = weightMeasurements(data).filter(e => e.date <= today).at(-1);
  const baseline = data.events.find(e => e.id === config.baselineWeightId);
  const review = !latest || latest !== baseline?.value ||
    (baseline.updatedAt || baseline.createdAt) !== config.baselineVersion;
  const next = data.events.map(e => e.value)
    .filter(e => e.kind === 'weighing' && e.status === 'planned' && e.date >= today)
    .map(e => e.date).sort()[0];
  const meals = Number.isInteger(food.meals) && food.meals > 0 ? food.meals : null;
  const rows = [];
  for (let i=0; i<6; i++) {
    const date = new Date(Date.parse(birth)+(weeks+i)*week).toISOString().slice(0,10);
    const [,low,high] = guide(i ? date : today);
    if (!low) break;
    const target = config.weeklyGrams?.[date];
    const grams = target ? [target] : [low,high];
    rows.push({date, suggested:!!target, daily:grams.join('–'),
      portion:meals ? grams.map(g=>Math.round(g/meals)).join('–') : null});
  }
  return {weeks,transition,latest,next,review,meals,rows,months:current[0],adult:current[0]===18,
    band:current.slice(1).join('–')};
}

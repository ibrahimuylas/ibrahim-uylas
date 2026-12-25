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

export function feedingSteps(data) {
  const config = data.feedingPlan;
  const food = data.events.find(e => e.id === data.currentFoodId)?.value;
  if (!config || !food || food.product !== config.product) return [];
  const meals = Number.isInteger(food.meals) && food.meals > 0 ? food.meals : null;
  const entries = Object.entries(config.weeklyGrams ?? {})
    .filter(([date, daily]) => date < config.reviewOn && Number.isFinite(daily) && daily > 0)
    .sort(([a],[b]) => a.localeCompare(b));
  return entries.map(([date,daily],i) => ({
    id:'portion-'+date, kind:'food', status:'planned', date, daily, meals,
    previous:i ? entries[i-1][1] : null, portion:meals ? Math.round(daily/meals) : null,
    title:i ? 'Conditional portion change' : 'Starting portion review'
  }));
}

export function feedingPlan(data, birth, today) {
  const config = data.feedingPlan;
  const food = data.events.find(e => e.id === data.currentFoodId)?.value;
  if (!birth || !config || !food || food.product !== config.product || food.date > today) return null;
  // Match the closest puppy column, keeping the adult transition exact.
  const time = Date.parse(today);
  if (time < milestone(birth,2)) return null;
  const adult = time >= milestone(birth,18);
  const distance = ([months]) => Math.abs(time - milestone(birth,months));
  const current = adult ? bands.at(-1) : bands.slice(0,-1).reduce((a,b) => distance(a) < distance(b) ? a : b);
  const nextBand = bands.find(([months]) => milestone(birth,months) === Date.parse(config.reviewOn));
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
  const reviewDue = today >= config.reviewOn;
  const rows = adult || reviewDue ? [] : feedingSteps(data).filter(step => Date.parse(step.date)+week > time);
  return {weeks,transition,nearColumn:distance(current) <= 2*week,latest,next,review,reviewDue,rows,months:current[0],adult,
    current:rows.find(step => step.date <= today), band:current.slice(1).join('–')};
}

import {useEffect, useState} from 'react';
import {CaretLeft, CaretRight, Check, Clock, X, ForkKnife, FirstAidKit, PawPrint} from '@phosphor-icons/react';
import {feedingPlan, feedingSteps} from './feeding';
import archive from './data/archive.json';
import data from './data/care.json';
import {categories, statuses, eventsForDay, weightMeasurements} from './care';
import {translate as t, locale} from './i18n';
import {useMobile} from './use-mobile';
import './care.css';

const language = locale === 'tr' ? 'tr-TR' : 'en-GB';
const zone = 'Europe/London';
const londonDate = new Intl.DateTimeFormat('sv-SE', {timeZone:zone});
const today = londonDate.format(new Date());
const money = new Intl.NumberFormat(language, {style:'currency', currency:'GBP'});
const recordById = new Map(data.events.map(record => [record.id, record]));
const fieldLabels = {
  appointmentLabel:'Appointment label', feedingSince:'Owner-reported', weightKg:'Weight', clinic:'Clinic', vet:'Veterinarian', vaccines:'Vaccines given', product:'Product', dose:'Amount given',
  weightBand:'Weight range', nextDate:'Next administration', nextStrength:'Next tablet strength', note:'Note',
  intake:'Food intake', mealTimes:'Meal times', started:'Food start date', meals:'Meals per day', effectiveFrom:'Period starts',
  renewal:'Automatic renewal', billing:'Payment schedule', firstDebit:'First payment', terms:'Plan terms',
  included:'Included services', discount:'Discount', benefits:'Benefits used', plan:'Plan', monthlyGBP:'Fee',
  url:'Product page', sources:'Plan sources', visitId:'Related visit',
};
function formatDate(value, options = {day:'numeric', month:'long', year:'numeric'}) {
  const date = value.length === 10 ? value + 'T12:00:00Z' : value;
  return new Intl.DateTimeFormat(language, {...options, timeZone:zone}).format(new Date(date));
}
function Value({name, value}) {
  if (value == null || value === '') return <span aria-label={t('Unknown')}>—</span>;
  if (name === 'weightKg') return new Intl.NumberFormat(language, {style:'unit', unit:'kilogram'}).format(value);
  if (name === 'monthlyGBP') return <>{money.format(value)} / {t('month')} · {money.format(value * 12)} / {t('year')}</>;
  if (name === 'visitId') return t(recordById.get(value)?.value.title);
  if (name === 'url') return <a href={value}>{t('Product page')}</a>;
  if (name === 'sources') return value.map(url => <a className="care-source" key={url} href={url}>{t(({ 'wellness-club':'Wellness Club', 'wellness-club-terms-and-conditions':'Terms and conditions', prices:'Prices' })[url.split('/').pop()] || url)}</a>);
  if (['date','nextDate','started','effectiveFrom','renewal'].includes(name)) return formatDate(value);
  if (name === 'benefits') return <ul>{value.map((benefit,index) => <li key={index}>
    {t(benefit.service)} · {recordById.get(benefit.planId)?.value.plan}
  </li>)}</ul>;
  if (Array.isArray(value)) return <ul>{value.map((item,i) => <li key={i}>{t(item)}</li>)}</ul>;
  return t(value);
}
function Fields({value, names = Object.keys(fieldLabels)}) {
  return <dl className="care-fields">{names.filter(name => Object.hasOwn(value,name) &&
    !(Array.isArray(value[name]) && !value[name].length)).map(name =>
    <div key={name}><dt>{t(fieldLabels[name])}</dt><dd><Value name={name} value={value[name]}/></dd></div>)}</dl>;
}
function History({record}) {
  const stamp = date => formatDate(date, {dateStyle:'medium',timeStyle:'short'});
  return <div className="care-history">
    <p>{t('Created')} · <time dateTime={record.createdAt}>{stamp(record.createdAt)}</time></p>
    {record.updatedAt && <p>{t('Edited')} · <time dateTime={record.updatedAt}>{stamp(record.updatedAt)}</time></p>}
    {record.history.length > 0 && <details><summary>{t('Previous values')}</summary>
      {record.history.map((revision,index) => <section key={index}>
        <strong>{stamp(revision.at)} · {t(revision.value.title)}</strong>
        <p>{formatDate(revision.value.date)} {revision.value.time} · {t(statuses[revision.value.status])}</p>
        <Fields value={revision.value}/>
      </section>)}
    </details>}
  </div>;
}
const statusIcons = {completed:Check, planned:Clock, cancelled:X};
const steps = new Map(feedingSteps(data).map(step => [step.date,step]));
const dailyLabel = step => step.previous == null ? step.daily : `${step.previous} → ${step.daily}`;
function portionLabel(step) {
  const daily = `${dailyLabel(step)} ${t('g/day')}`;
  if (!step.meals) return daily;
  const approx = step.daily % step.meals ? '≈ ' : '';
  return `${daily} · ${approx}${step.portion} ${t('g/meal')} (${t(`${step.meals} meals`)})`;
}

function EventRow({event, sharedStamp}) {
  const StatusIcon = statusIcons[event.status];
  const previewField = {visit:'clinic', vaccination:'vaccines', collection:'product', administration:'product', food:'product'}[event.kind];
  const value = event[previewField];
  const preview = event.daily ? portionLabel(event) : Array.isArray(value) ? value.map(item => t(item)).join(' · ') : t(value);
  const record = recordById.get(event.id);
  const currentCard = event.id === data.currentFoodId || event.id === data.currentPlanId;
  const fields = currentCard ? [] : Object.keys(fieldLabels).filter(name =>
    name !== previewField && name !== 'visitId' && name !== 'note' && name !== 'vet' && event[name] != null);
  return <div className="care-event">
    <StatusIcon className={'care-mark ' + event.status} aria-hidden="true"/>
    <div className="care-event-text">
      <strong>{t(event.title)}</strong>
      {preview && <span>{preview}</span>}
      {event.vet && <span>{event.vet}</span>}
      {event.note && !currentCard && <span>{t(event.note)}</span>}
      <small className={event.status === 'completed' && !event.time ? 'sr-only' : undefined}>
        {t(statuses[event.status])}{event.time && <> · <time>{event.time}</time></>}
      </small>
      {fields.length > 0 && <Fields value={event} names={fields}/>}
      {record && !sharedStamp && <History record={record}/>}
    </div>
  </div>;
}
function DayRecords({date, events}) {
  const groups = new Map();
  for (const event of events) {
    const key = event.kind === 'vaccination' && event.visitId ? 'vaccines:' + event.visitId : event.id;
    groups.set(key, [...(groups.get(key) || []), event]);
  }
  // Show a shared timestamp once, after the last adjacent entry in the batch.
  const ordered = Array.from(groups.values()).flat();
  const shared = new Set(ordered.filter((event, index) => {
    const current = recordById.get(event.id);
    const next = recordById.get(ordered[index + 1]?.id);
    return current && !current.updatedAt && !current.history.length && current.createdAt === next?.createdAt;
  }));
  return <section className="care-day"><h3 className="care-date">
    <time dateTime={date} aria-label={formatDate(date,{dateStyle:'full'})}>
      <b>{date.slice(-2)}</b><span>{formatDate(date,{month:'long'})}</span><small>{formatDate(date,{weekday:'long'})}</small>
    </time></h3>
    <div className="care-entries">{!events.length && <p>{t('No care records for this day.')}</p>}
      {Array.from(groups, ([key, entries]) => <article key={key}>
        {entries.map(event => <EventRow key={event.id} event={event} sharedStamp={shared.has(event)}/>)}</article>)}
    </div></section>;
}

function Calendar() {
  const mobile = useMobile();
  const [selected, setSelected] = useState(today);
  const [choice,setChoice] = useState(null);
  const list = choice === null ? mobile : choice === 'list';
  const month = selected.slice(0,7);
  const first = new Date(month + '-01T12:00:00Z');
  function offset(months, day) {
    return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth()+months, day, 12));
  }
  const days = Array.from({length:offset(1,0).getUTCDate()}, (_,i) => month + '-' + String(i+1).padStart(2,'0'));
  const byDay = new Map(days.map(date => {
    const events = eventsForDay(data,date);
    const step = steps.get(date);
    if (step) events.push(step);
    return [date,events];
  }));
  const dated = days.filter(date => byDay.get(date).length);
  return <div className="care-calendar"><div className="care-toolbar">
    <div className="care-month"><button aria-label={t('Previous month')} onClick={() => setSelected(offset(-1,1).toISOString().slice(0,10))}><CaretLeft/></button>
    <h2 aria-live="polite">{formatDate(selected,{month:'long',year:'numeric'})}</h2>
    <button aria-label={t('Next month')} onClick={() => setSelected(offset(1,1).toISOString().slice(0,10))}><CaretRight/></button></div>
    <div className="care-switch">{['month','list'].map(mode => <button key={mode} aria-label={t(mode === 'month' ? 'Month view' : 'List view')} aria-pressed={list === (mode === 'list')} onClick={() => setChoice(mode)}>{t(mode === 'month' ? 'Month' : 'List')}</button>)}</div>
    </div>{list ? <div>{dated.map(date => <DayRecords key={date} date={date} events={byDay.get(date)}/>)}{!dated.length && <p>{t('No care records this month.')}</p>}</div> : <>
    <div className="care-grid">{Array.from({length:7},(_,i) => <span className="care-weekday" key={i}>{formatDate('2026-12-'+String(7+i).padStart(2,'0'),{weekday:'short'})}</span>)}
    {Array.from({length:(first.getUTCDay()+6)%7},(_,i) => <span key={'blank'+i}/>)}
    {days.map(date => {
      const step = steps.get(date);
      const labels = [...new Set(byDay.get(date).map(e => t(categories[e.kind])))];
      return <button key={date} aria-pressed={date === selected} aria-current={date === today ? 'date' : undefined}
        aria-label={[formatDate(date),...labels,step && portionLabel(step)].filter(Boolean).join(', ')} onClick={() => setSelected(date)}>
        <b>{Number(date.slice(-2))}</b>{labels.map(label => <small key={label}>{label}</small>)}
        {step && <small>{step.daily} g</small>}</button>;
    })}</div><DayRecords date={selected} events={byDay.get(selected)}/></>}</div>;
}
function Card({title, Icon, children}) {
  return <section className="care-card"><h2><Icon size={22} aria-hidden="true"/>{t(title)}</h2>{children}</section>;
}
function WeightHistory() {
  const [active, setActive] = useState(null);
  const readings = weightMeasurements(data);
  if (!readings.length) return <p>{t('No recorded weights yet.')}</p>;
  const dates = readings.map(r => Date.parse(r.date));
  const span = dates.at(-1) - dates[0];
  const weights = readings.map(r => r.weightKg);
  const maximum = Math.max(...weights);
  const range = Math.max(maximum - Math.min(...weights), 1);
  const weightLabel = new Intl.NumberFormat(language, {style:'unit', unit:'kilogram'});
  const points = readings.map((reading, i) => ({
    x: span ? (dates[i] - dates[0]) / span * 100 : 50,
    y: 15 + (maximum - reading.weightKg) / range * 48,
    date: formatDate(reading.date),
    weight: weightLabel.format(reading.weightKg),
  }));
  return <figure className="care-weight-chart">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points.map(p => p.x + ',' + p.y).join(' ')}
        fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
    </svg>
    {points.map((point,i) => (
      <button key={i} className="care-reading" aria-label={point.date + ', ' + point.weight}
        style={{left:point.x + '%', top:point.y + '%'}}
        data-side={point.x < 33 ? 'left' : point.x > 67 ? 'right' : 'middle'}
        onPointerEnter={e => {if (e.pointerType === 'mouse') setActive(i);}}
        onPointerLeave={e => {if (e.pointerType === 'mouse') setActive(null);}}
        onFocus={() => setActive(i)} onBlur={() => setActive(null)}
        onClick={() => setActive(i)}
        onKeyDown={e => {if (e.key === 'Escape') setActive(null);}}>
        {(i === 0 || i === points.length - 1) && <strong>{point.weight}</strong>}
        {active === i && <time dateTime={readings[i].date}>{point.date}</time>}
      </button>
    ))}
  </figure>;
}
function WeeklyFood({food}) {
  const [date,setDate] = useState(() => londonDate.format(new Date()));
  useEffect(() => {
    const refresh = () => setDate(londonDate.format(new Date()));
    const timer = setInterval(refresh,60000);
    document.addEventListener('visibilitychange',refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange',refresh);
    };
  },[]);
  const plan = feedingPlan(data,archive.obi.birthDate,date);
  if (!plan) return <p>{t(food.intake)}</p>;
  const {weeks,latest,next,review,reviewDue,rows,months,adult,band,current} = plan;
  const shortDate = date => formatDate(date,{day:'numeric',month:'short'});
  const step = current ?? rows[0];
  return <div className="feeding">
    <div className="feeding-now">
      <strong>{t('This week')} · {t(`${weeks} weeks old`)}</strong>
      <p>{t('Owner-reported')} · {shortDate(food.date)}</p>
      <strong>{t(food.intake)}</strong>
      {step && <div className="feeding-step">
        <p>{shortDate(step.date)} · {t(step.title)}</p>
        <strong>{portionLabel(step)}</strong>
      </div>}
      {adult ? <p>{t('Adult stage. Review the food and portion with the vet.')}</p> : <>
        <p>{plan.nearColumn ? t(`CSJ reference · about ${months} months old`) : t(`CSJ chart · ${months}-month column`)} · {band} {t('g/day')}</p>
        <p>{t('If estimated adult weight is 10–20 kg')}</p>
      </>}
    </div>
    {latest && <p>{t('Last weigh-in')} · {shortDate(latest.date)} · <Value name="weightKg" value={latest.weightKg}/></p>}
    {next && <p>{t('Planned weigh-in')} · {formatDate(next)}</p>}
    {review && <strong className="feeding-review">{t(latest ? 'New weight. Review portions before changing them.' : 'Weight needed for a portion review.')}</strong>}
    {!adult && <p className={reviewDue ? 'feeding-review' : undefined}>
      {t(reviewDue ? 'Portion review needed' : 'Portion review')} · {formatDate(data.feedingPlan.reviewOn)}
      {plan.transition && <> · {t(`${plan.transition.months} months`)}</>}
    </p>}
    {!adult && <details>
      <summary>{t('Weekly plan')}</summary>
      {rows.length > 0 && <table>
        <thead><tr><th>{t('Week of')}</th><th>{t('g/day')}</th><th>{t('≈ g/meal')}</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.date}>
          <th scope="row">{shortDate(row.date)}</th>
          <td>{dailyLabel(row)}</td><td>{row.portion ?? '—'}</td>
        </tr>)}</tbody>
      </table>}
      <p>{t('These steps are conditional. Only change the portion after review.')}</p>
      <p>{t('After each weigh-in, review body condition (BCS), growth, stools and veterinary advice.')}</p>
      <p>{t('Deduct training kibble from the daily ration and account for other treats. Keep treats below 10% of daily calories.')}</p>
    </details>}
  </div>;
}

export function CareCalendar() {
  const food = recordById.get(data.currentFoodId), plan = recordById.get(data.currentPlanId), clinic = data.clinic;
  return <section className="collection-page care-page"><div className="page-heading">
    <h1>{t('Obi’s Care Calendar')}</h1>
    <p><Clock aria-hidden="true"/> {t('London time')}</p></div>
    <div className="care-layout"><Calendar/><aside>
      <Card title="Weight history" Icon={PawPrint}><WeightHistory/></Card>
      <Card title="Current Food" Icon={ForkKnife}><h3>{food.value.product}</h3>
        <WeeklyFood food={food.value}/>
        <p>{t('Recorded on')} {formatDate(food.value.date)}</p><Fields value={food.value} names={['feedingSince','meals','mealTimes','started']}/>
        {food.value.url && <a href={food.value.url}>{t(food.value.feedingSince ? 'Manufacturer’s feeding chart' : 'Product page')}</a>}
        <History record={food}/></Card>
      <Card title="Vet Clinic" Icon={FirstAidKit}><h3>{clinic.name}</h3><p>{clinic.address}</p><a href={clinic.tel}>{clinic.phone}</a>
        <div className="care-links"><a href={clinic.website}>{t('Clinic website')}</a><a href={clinic.map}>{t('Map')}</a></div>
        <p>{t('Microchip database')}: <a href="https://owners.pettrac.co.uk/">UK PETtrac</a></p></Card>
      <Card title="Current Wellness Plan" Icon={PawPrint}><h3>{plan.value.plan}</h3><p>{t(plan.value.weightBand)}</p>
        <Fields value={plan.value} names={['effectiveFrom','monthlyGBP','firstDebit']}/>
        <details><summary>{t('Coverage and terms')}</summary><Fields value={plan.value} names={['billing','renewal','included','discount','terms','note','sources']}/></details>
        <History record={plan}/></Card>
      <Card title="Potential groomers" Icon={PawPrint}><p>{t('No booking made.')}</p>
        <ul className="care-groomers">{data.groomers.map(groomer => <li key={groomer.url}>
          <a href={groomer.url}>{groomer.name}</a> · {groomer.area}<p>{t(groomer.note)}</p>
        </li>)}</ul></Card>
    </aside></div></section>;
}

import {useState} from 'react';
import {CaretLeft, CaretRight, Check, Clock, X, ForkKnife, FirstAidKit, PawPrint} from '@phosphor-icons/react';
import data from './data/care.json';
import {categories, statuses, eventsForDay} from './care';
import {translate as t, locale} from './i18n';
import {useMobile} from './use-mobile';
import './care.css';

const language = locale === 'tr' ? 'tr-TR' : 'en-GB';
const zone = 'Europe/London';
const today = new Intl.DateTimeFormat('sv-SE', {timeZone:zone}).format(new Date());
const money = new Intl.NumberFormat(language, {style:'currency', currency:'GBP'});
const recordById = new Map(data.events.map(record => [record.id, record]));
const fieldLabels = {
  weightKg:'Weight', clinic:'Clinic', vet:'Veterinarian', vaccines:'Vaccines given', product:'Product', dose:'Amount given',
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
function EventRow({event, sharedStamp}) {
  const StatusIcon = statusIcons[event.status];
  const previewField = {visit:'clinic', vaccination:'vaccines', collection:'product', administration:'product', food:'product'}[event.kind];
  const value = event[previewField];
  const preview = Array.isArray(value) ? value.map(item => t(item)).join(' · ') : t(value);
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
      {!sharedStamp && <History record={record}/>}
    </div>
  </div>;
}
function DayRecords({date, events}) {
  const groups = new Map();
  for (const event of events) {
    const key = event.kind === 'vaccination' && event.visitId ? 'vaccines:' + event.visitId : event.id;
    groups.set(key, [...(groups.get(key) || []), event]);
  }
  const records = events.map(event => recordById.get(event.id));
  const sharedStamp = records.length > 0 && records.every(record =>
    !record.updatedAt && !record.history.length && record.createdAt === records[0].createdAt);
  return <section className="care-day"><h3 className="care-date">
    <time dateTime={date} aria-label={formatDate(date,{dateStyle:'full'})}>
      <b>{date.slice(-2)}</b><span>{formatDate(date,{month:'long'})}</span><small>{formatDate(date,{weekday:'long'})}</small>
    </time></h3>
    <div className="care-entries">{!events.length && <p>{t('No care records for this day.')}</p>}
      {Array.from(groups, ([key, entries]) => <article key={key}>
        {entries.map(event => <EventRow key={event.id} event={event} sharedStamp={sharedStamp}/>)}</article>)}
      {sharedStamp && <History record={records[0]}/>}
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
  const byDay = new Map(days.map(date => [date, eventsForDay(data,date)]));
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
      const labels = [...new Set(byDay.get(date).map(e => t(categories[e.kind])))];
      return <button key={date} aria-pressed={date === selected} aria-current={date === today ? 'date' : undefined}
        aria-label={[formatDate(date),...labels].join(', ')} onClick={() => setSelected(date)}>
        <b>{Number(date.slice(-2))}</b>{labels.map(label => <small key={label}>{label}</small>)}</button>;
    })}</div><DayRecords date={selected} events={byDay.get(selected)}/></>}</div>;
}
function Card({title, Icon, children}) {
  return <section className="care-card"><h2><Icon size={22} aria-hidden="true"/>{t(title)}</h2>{children}</section>;
}
export function CareCalendar() {
  const food = recordById.get(data.currentFoodId), plan = recordById.get(data.currentPlanId), clinic = data.clinic;
  return <section className="collection-page care-page"><div className="page-heading">
    <h1>{t('Obi’s Care Calendar')}</h1>
    <p><Clock aria-hidden="true"/> {t('London time')}</p></div>
    <div className="care-layout"><Calendar/><aside>
      <Card title="Current Food" Icon={ForkKnife}><h3>{food.value.product}</h3><p>{t(food.value.intake)}</p>
        <p>{t('Recorded on')} {formatDate(food.value.date)}</p><Fields value={food.value} names={['meals','mealTimes','started','url']}/><History record={food}/></Card>
      <Card title="Vet Clinic" Icon={FirstAidKit}><h3>{clinic.name}</h3><p>{clinic.address}</p><a href={clinic.tel}>{clinic.phone}</a>
        <div className="care-links"><a href={clinic.website}>{t('Clinic website')}</a><a href={clinic.map}>{t('Map')}</a></div></Card>
      <Card title="Current Wellness Plan" Icon={PawPrint}><h3>{plan.value.plan}</h3><p>{t(plan.value.weightBand)}</p>
        <Fields value={plan.value} names={['effectiveFrom','monthlyGBP','firstDebit']}/>
        <details><summary>{t('Coverage and terms')}</summary><Fields value={plan.value} names={['billing','renewal','included','discount','terms','note','sources']}/></details>
        <History record={plan}/></Card>
    </aside></div></section>;
}

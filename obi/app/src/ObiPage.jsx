import { ageInWeeks } from './age';
import { ArrowRight, ArrowSquareOut, CalendarBlank, Heart, House, PawPrint, Scales } from '@phosphor-icons/react';
import { weightMeasurements } from './care';
import care from './data/care.json';
import { translate, locale } from './i18n';
import { Gallery, PhotoCredit, formatDate } from './Gallery';
import { thumbnailSource } from './image-sources';
import { parentPortraitStyle } from './parent-portraits';
import { parentRole } from './profile-records';
import { galleryItems, mediaDescription } from './gallery-items';

export function ObiPage({dog, dogs, record, index, change, openPhoto, openProfile, openSource, onFamily}) {
  const weeks = ageInWeeks(record.birthDate);
  const latest = weightMeasurements(care).at(-1);
  const weight = latest && new Intl.NumberFormat(locale, {style:'unit', unit:'kilogram'}).format(latest.weightKg);
  const age = translate(weeks === 1 ? '1 week old' : `${weeks} weeks old`);
  const breeder = record.breederNotes;
  const snapshotIndex = index === 2 ? 1 : 2;
  const snapshot = dog.photos[snapshotIndex];
  return <section className="obi-page">
    <div className="obi-hero">
      <div className="obi-portrait">
        <Gallery dog={dog} index={index} change={change} onOpen={()=>openPhoto(dog.id)}/>
        {snapshot && <button className="obi-snapshot"
          aria-label={translate(`Show ${mediaDescription(dog, snapshot, snapshotIndex)}`)}
          onClick={event=>{
            event.currentTarget.focus({preventScroll:true});
            change(dog.id, snapshotIndex);
            openPhoto(dog.id);
          }}>
          <img src={thumbnailSource(snapshot.src)} alt=""/>
        </button>}
        <Heart className="obi-heart" weight="duotone" aria-hidden="true"/>
      </div>
      <div className="obi-introduction">
        <div className="obi-greeting">
          <span className="obi-breed"><PawPrint weight="fill" size={18} aria-hidden="true"/>Miniature American Shepherd</span>
          <h1>{translate('Hi, I’m Obi')}<span aria-hidden="true">.</span></h1>
          <p>{translate('A new story together.')}</p>
        </div>
        <dl className="obi-stats">
          <div><dt className="sr-only">{translate('Age')}</dt><dd><CalendarBlank size={21} aria-hidden="true"/>{age}</dd></div>
          {weight && <div><dt className="sr-only">{translate('Weight')}</dt><dd><Scales size={21} aria-hidden="true"/>{weight}</dd></div>}
        </dl>
        <dl className="obi-key-dates">
          <div><Heart aria-hidden="true"/><div><dt>{translate('BORN')}</dt><dd>{translate(dog.facts.Born)}</dd></div></div>
          <div><House aria-hidden="true"/><div><dt>{translate('COMING HOME')}</dt><dd>{translate(dog.facts['Coming home'])}</dd></div></div>
        </dl>
        <button className="obi-tree-link" onClick={onFamily}>{translate('Explore her family tree')} <ArrowRight size={21} aria-hidden="true"/></button>
      </div>
      <dl className="obi-facts">
        {['Sex','Eye colour','Parents'].map(key=><div key={key}><dt>{translate(key)}</dt><dd>{translate(dog.facts[key])}</dd></div>)}
        <div><dt>{translate('Breeder')}</dt><dd><a href="https://www.basileas-minis.com/" target="_blank" rel="noreferrer">Basileas Minis <ArrowSquareOut size={14} aria-hidden="true"/></a></dd></div>
      </dl>
    </div>

    <section className="obi-chapter obi-story">
      <div className="obi-section-heading"><span className="eyebrow">{translate('THE BEGINNING')}</span><h2>{translate('Her story so far.')}</h2></div>
      <ol className="obi-milestones">
        <li><time dateTime={record.birthDate}>{formatDate(record.birthDate)}</time><h3>{translate('Hello, Obi.')}</h3><p>{translate('Born to Billie and Zane. Birth date confirmed by her family.')}</p></li>
        <li><time dateTime={record.confirmedAt}>{formatDate(record.confirmedAt)}</time><h3>{translate('Our girl, at last.')}</h3><p>{translate('Puppy 03 is Obi. Her family confirmed her identity and shared her seven-week portrait.')}</p></li>
        <li><time dateTime={record.homeDate}>{translate(dog.facts['Coming home'])}</time><h3>{translate('First day home')}</h3><p>{translate('We met Obi for the first time and brought her home that day.')}</p></li>
      </ol>
    </section>

    <section className="obi-chapter obi-family">
      <div className="obi-section-heading"><span className="eyebrow">{translate('WHERE SHE COMES FROM')}</span><h2>{translate('Mum & dad.')}</h2><p>{translate('Their photographs, pedigrees and complete breeder-reported health records.')}</p></div>
      <div className="obi-parents">{dog.parents.map(id=>{
        const parent=dogs.find(d=>d.id===id);
        return <button key={id} onClick={()=>openProfile(id)} className="obi-parent">
          <span className="parent-avatar"><img src={thumbnailSource(parent.photos[0].src)} style={parentPortraitStyle(parent.photos[0])} alt=""/></span>
          <span><small>{translate(parentRole(id))}</small><strong>{parent.name}</strong><span>{parent.formalName}</span></span><ArrowRight size={20}/>
        </button>;
      })}</div>
    </section>

    <section className="obi-chapter">
      <div className="obi-section-heading"><span className="eyebrow">{translate('KEPT FOR HER')}</span><h2>{translate('Notes from her breeder.')}</h2><p>{translate('Saved from Basileas Minis. Litter information and the breeder’s general programme, with the original source kept alongside.')}</p></div>
      <div className="obi-breeder-notes">{breeder.items.map(item=><article key={item.title}><h3>{translate(item.title)}</h3><p>{translate(item.text)}</p></article>)}</div>
      <div className="obi-source-line"><span>{translate('Archived ')}{formatDate(breeder.archivedAt)}</span><button className="text-link" onClick={()=>openSource(breeder.sourceId)}>{translate('Read saved breeder notes')} <ArrowRight size={16}/></button><a href={breeder.sourcePageUrl} target="_blank" rel="noreferrer">{translate('Original source')} <ArrowSquareOut size={14}/></a></div>
    </section>

    <section className="obi-chapter obi-personal-records">
      <div className="obi-section-heading"><span className="eyebrow">{translate('HER OWN RECORD')}</span><h2>{translate('Health & documents.')}</h2></div>
      <p>{translate('Obi’s individual health results, vaccination record, microchip details and registration documents have not been archived yet. Her parents’ health results remain in their own profiles.')}</p>
      <details className="obi-disclosure"><summary>{translate('Profile notes & photo history')}</summary><div><PhotoCredit photo={galleryItems(dog)[index]}/>{dog.overview.map((text,i)=><p key={i}>{translate(text)}</p>)}<button className="text-link" onClick={()=>openProfile(dog.id)}>{translate('View full profile ')}<ArrowRight size={16}/></button></div></details>
    </section>

    <details className="obi-disclosure obi-secondary"><summary>{translate('Imagining grown-up Obi')}<span>{translate('AI concept · speculative')}</span></summary><div><p>{translate('An imagined adult appearance. Eye colour, coat and markings are not predictions.')}</p><a href={dog.concepts[0].original} target="_blank" rel="noreferrer"><img className="obi-adult-concept" src={dog.concepts[0].src} alt={translate('Speculative AI adult appearance for Obi')} loading="lazy"/></a></div></details>
    <details className="obi-disclosure obi-secondary"><summary>{translate('Her siblings')}<span>{translate('Six little relatives')}</span></summary><div className="obi-siblings">{dogs.filter(d=>d.role==='Sibling').map(d=><button key={d.id} onClick={()=>openProfile(d.id)}><img src={thumbnailSource(d.photos[0].src)} style={{objectPosition:d.photos[0].objectPosition}} alt="" loading="lazy"/><span>{translate(d.name)}</span></button>)}</div></details>
  </section>;
}

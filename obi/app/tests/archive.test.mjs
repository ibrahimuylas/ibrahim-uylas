import {ageInWeeks} from '../src/age.js';
import {healthSummary} from '../src/health-summary.js';
import {healthGroups,parentRole} from '../src/profile-records.js';
import {buildFamilyLayout,familyEdgePath} from '../src/family-layout.js';
import {nextOverlay,archiveHash,archiveView,archiveViews} from '../src/overlay-navigation.js';
import {galleryItems, mediaDescription, photoArchiveLabel} from '../src/gallery-items.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'..');
const archive=JSON.parse(fs.readFileSync(path.join(root,'src/data/archive.json'),'utf8'));
test('tree includes every recorded dog and parent relationship in the correct generation',()=>{
 const graph=buildFamilyLayout(archive.dogs);
 const placements=new Map(graph.placements.map(p=>[p.id,p]));
 assert.equal(placements.size,archive.dogs.length);
 for(const dog of archive.dogs){
  assert.ok(placements.has(dog.id));
  for(const parent of dog.parents){
   assert.ok(placements.get(parent).y<placements.get(dog.id).y);
   assert.ok(graph.edges.some(e=>e.source===parent&&graph.edges.some(child=>child.source===e.target&&(child.target===dog.id||graph.groups.some(g=>g.id===child.target&&g.members.includes(dog.id))))));
  }
 }
 const rows=Map.groupBy(graph.placements,p=>p.y);
 for(const row of rows.values()){
  row.sort((a,b)=>a.x-b.x);
  for(let i=1;i<row.length;i++)assert.ok(row[i].x>=row[i-1].x+row[i-1].width);
 }
 assert.equal(graph.groups.filter(g=>g.candidate).length,1);
 assert.equal(new Set(graph.placements.map(p=>p.y)).size,4);
});
test('tree expands automatically for a newly recorded ancestor and keeps paths orthogonal',()=>{
 const dogs=structuredClone(archive.dogs);
 dogs.find(d=>d.id==='halsey').parents=['new-ancestor'];
 dogs.push({id:'new-ancestor',role:'Great-grandparent',parents:[]});
 const graph=buildFamilyLayout(dogs);
 assert.ok(graph.placements.some(p=>p.id==='new-ancestor'));
 for(const route of ['ancestors','children','direct'])assert.doesNotMatch(familyEdgePath({sourceX:10,sourceY:20,targetX:100,targetY:200,data:{route}}),/L/);
});
test('overlay history preserves multi-generation and gallery return trails',()=>{
 const root=nextOverlay(null,'profile','billie');
 const jay=nextOverlay(root,'profile','jay');
 const ancestor=nextOverlay(jay,'profile','basileas-american-journey');
 assert.equal(ancestor.depth,3);
 assert.deepEqual(ancestor.trail,[{type:'profile',id:'billie'},{type:'profile',id:'jay'}]);
 assert.deepEqual(nextOverlay(jay,'photo','jay').trail.at(-1),{type:'profile',id:'jay'});
 assert.equal(archiveHash('family','billie',jay),'#family?dog=billie&profile=jay');
 assert.equal(archiveHash('family','billie'),'#family?dog=billie');
 assert.equal(root.trail.length,0);
});
test('Obi is the landing page and old puppy links keep reaching her record',()=>{
 assert.equal(archiveView(undefined),'obi');
 assert.equal(archiveView('puppies'),'obi');
 assert.equal(archiveView('family'),'family');
 assert.equal(archiveView('unknown'),'obi');
 assert.deepEqual(archiveViews,['obi','care','family','photos','sources']);
});
test('hiding siblings retains every ancestor and reduces the tree without changing the source archive',()=>{
 const hidden=buildFamilyLayout(archive.dogs,{showSiblings:false});
 const full=buildFamilyLayout(archive.dogs,{showSiblings:true});
 assert.equal(full.placements.length-hidden.placements.length,6);
 assert.deepEqual(hidden.placements.map(p=>p.id).sort(),archive.dogs.filter(d=>d.role!=='Sibling').map(d=>d.id).sort());
 assert.equal(hidden.groups.length,1);
 assert.deepEqual(hidden.groups[0].members,['puppy-03']);
 assert.ok(!hidden.edges.some(e=>e.target==='group:Sibling'));
 assert.ok(hidden.edges.some(e=>e.target==='group:Obi'));
 assert.ok(hidden.width<full.width);
 assert.equal(archive.dogs.filter(d=>d.role==='Sibling').length,6);
});
test('profile groups retain every original result once and resolve documented parent roles',()=>{
 for(const dog of archive.dogs){
  const rows=healthGroups(dog.tests).flatMap(group=>group.rows);
  assert.equal(rows.length,dog.tests.length);
  assert.equal(new Set(rows).size,dog.tests.length);
  for(const entry of dog.tests)assert.ok(rows.includes(entry));
  if(dog.parents.length)assert.deepEqual(dog.parents.map(parentRole),['Mother','Father']);
 }
 assert.equal(parentRole('unrecorded'),'Parent');
});
test('every profile, health result and real photograph retains honest source provenance',()=>{
 for(const dog of archive.dogs){
  assert.match(dog.sourcePageUrl,/^https:\/\/www\.basileas-minis\.com\//);
  assert.ok(archive.sources.some(s=>s.id===dog.sourceId));
  for(const t of dog.tests)assert.equal(t.sourcePageUrl,dog.sourcePageUrl);
  for(const p of dog.photos){
   if(p.sourceKind==='user-upload'){
    assert.equal(p.sourceImageUrl,undefined);
    assert.equal(p.sourcePageUrl,undefined);
    assert.equal(p.captureDate,null);
    assert.equal(p.dateBasis,'archive-receipt-date');
    assert.doesNotMatch(photoArchiveLabel(p),/Basileas/);
    const originalFile=p.archivedOriginal ? path.resolve(root,p.archivedOriginal) : path.join(root,'public',p.original);
    if(p.archivedOriginal){
     const display=fs.readFileSync(path.join(root,'public',p.src));
     assert.equal(createHash('sha256').update(display).digest('hex'),p.displaySha256);
    }
    // New full-resolution originals are kept in the local archive only.
    if(!p.archivedOriginal || fs.existsSync(originalFile)){
     assert.equal(createHash('sha256').update(fs.readFileSync(originalFile)).digest('hex'),p.sha256);
    }
   } else {
    assert.match(p.sourceImageUrl,/^https:\/\//);
    assert.match(photoArchiveLabel(p),/Basileas Minis/);
   }
   assert.ok(fs.existsSync(path.join(root,'public',p.src)));
   if (!p.archivedOriginal) assert.ok(fs.existsSync(path.join(root,'public',p.original)));
  }
 }
});
test('parentage resolves without cycles; Obi and all siblings share the documented parents',()=>{
 const byId=new Map(archive.dogs.map(d=>[d.id,d]));
 const walk=(id,seen=new Set())=>{assert.ok(byId.has(id));assert.ok(!seen.has(id),`Cycle at ${id}`);for(const p of byId.get(id).parents)walk(p,new Set([...seen,id]));};
 for(const d of archive.dogs)walk(d.id);
 for(const d of archive.dogs.filter(d=>d.id.startsWith('puppy-')))assert.deepEqual(d.parents,['billie','zane']);
 assert.equal(archive.dogs.filter(d=>d.role==='Obi').length,1);
 assert.equal(archive.dogs.filter(d=>d.role==='Sibling').length,6);
});
test('source exceptions and missing puppy results remain explicit',()=>{
 const billie=archive.dogs.find(d=>d.id==='billie');const zane=archive.dogs.find(d=>d.id==='zane');
 assert.equal(billie.tests.find(t=>t.name==='NAD').result,'+/− (carrier)');
 assert.equal(zane.tests.find(t=>t.name==='Hips (HD)').result,'B/C (FCI)');
 assert.equal(billie.photos.length,5);
 for(const d of archive.dogs.filter(d=>d.id.startsWith('puppy-')))assert.equal(d.tests.length,0);
 for(const d of archive.dogs.filter(d=>archive.obi.featuredPuppyIds.includes(d.id))){assert.ok(d.concept);assert.ok(fs.existsSync(path.join(root,'public',d.concept)));assert.ok(!d.photos.some(p=>p.src===d.concept));}
});

test('each featured puppy retains real photo history followed by one current AI concept',()=>{
 const confirmed={
  'puppy-01':{file:'Photo 3.jpg',sha256:'f952fa09d8f2efb7770afa617c405d9929a4fef34d889a8ca769d0f32d435480'},
  'puppy-02':{file:'Photo 2.jpg',sha256:'42801a0ba277a23791b60b14c3c6b23ae640f7e9d00dee06d3301fc6af5d3eb9'},
  'puppy-03':{file:'Photo 1.jpg',sha256:'d39c88bdb47fd3c2914f2d590589996615c8581fc50f1ddb8fe613f9a6fd1f7f'},
 };
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'public/archive/puppies-2026-10-31-manifest.json')));
 for(const dog of archive.dogs.filter(d=>archive.obi.featuredPuppyIds.includes(d.id))){
  const items=galleryItems(dog);
  assert.equal(items.length,dog.id===archive.obi.dogId?12:3);
  assert.equal(items[0].sourceKind,'user-upload');
  const october=dog.photos.find(p=>p.capturedAt==='2026-10-31');
  assert.equal(october.sourceFile,confirmed[dog.id].file);
  assert.equal(october.sha256,confirmed[dog.id].sha256);
  assert.deepEqual(manifest.photos.find(p=>p.sha256===october.sha256).subjectIds,[dog.id]);
  const earlier=dog.photos.at(-1);
  assert.equal(earlier.id,dog.id);
  assert.ok(earlier.sourceImageUrl);
  assert.equal(earlier.capturedAt,'2026-10-25');
  assert.deepEqual(items.slice(dog.photos.length).map(p=>p.variant),['updated']);
  for(const item of items.slice(dog.photos.length)){
   assert.equal(item.kind,'ai-concept');
   if(dog.id!==archive.obi.dogId){
    assert.equal(item.referencePolicy,'real-photos-only');
    assert.deepEqual(item.referencePhotoIds,dog.photos.map(photo=>photo.id));
   }
   assert.equal(item.sourceImageUrl,undefined);
   assert.match(mediaDescription(dog,item,1),/AI adult concept/);
   assert.ok(fs.existsSync(path.join(root,'public',item.src)));
  }
 }
});

test('all health entries checked on the live parent pages are retained',()=>{
 const review=JSON.parse(fs.readFileSync(path.join(root,'src/data/health-review.json'),'utf8'));
 for(const [id,record] of Object.entries(review.profiles)){
  const dog=archive.dogs.find(d=>d.id===id);
  assert.deepEqual(dog.tests.map(t=>t.name),record.tests);
  assert.equal(dog.sourcePageUrl,record.sourceUrl);
 }
});
test('health interpretation preserves carrier and hip exceptions and never invents puppy results',()=>{
 const get=id=>healthSummary(archive.dogs.find(d=>d.id===id));
 assert.ok(get('billie').some(n=>n.title==='NAD carrier result'));
 assert.match(get('zane').find(n=>n.title==='Hip screening').text,/should not be described as/);
 assert.ok(!get('zane').some(n=>n.title==='NAD carrier result'));
 for(const d of archive.dogs.filter(d=>!d.tests.length))assert.deepEqual(healthSummary(d),[]);
});

test('shared litter connects only to the two group borders, above their cards',()=>{
 const graph=buildFamilyLayout(archive.dogs);
 const litter=graph.edges.filter(e=>e.source==='family:billie|zane');
 assert.deepEqual(litter.map(e=>e.target).sort(),['group:Obi','group:Sibling']);
 assert.ok(!graph.edges.some(e=>e.target.startsWith('puppy-')));
 const junction=graph.junctions.find(j=>j.id==='family:billie|zane');
 for(const group of graph.groups)assert.ok(junction.y<group.y);
 assert.deepEqual(graph.groups.flatMap(g=>g.members).sort(),archive.dogs.filter(d=>d.id.startsWith('puppy-')).map(d=>d.id).sort());
});

 test('Obi is confirmed without changing her stable pedigree identity or inferring health or eye colour',()=>{
 const obi=archive.dogs.find(d=>d.id===archive.obi.dogId);
 assert.equal(obi.id,'puppy-03');
 assert.equal(obi.name,'Obi');
 assert.equal(obi.role,'Obi');
 assert.equal(obi.birthDate,'2026-09-29');
 assert.equal(archive.obi.homeDate,'2026-11-28');
 assert.equal(archive.obi.homeDateStatus,'confirmed');
 assert.equal(obi.facts['Eye colour'],'Blue');
 assert.deepEqual(obi.tests,[]);
 assert.equal(archive.obi.featuredPuppyIds[0],obi.id);
 assert.equal(obi.photos[0].sourceFile,'DSC08080.JPG');
 const sevenWeeks=obi.photos.find(p=>p.reportedAgeWeeks===7);
 assert.deepEqual(obi.concepts[0].referencePhotoIds,[sevenWeeks.id]);
 for(const dog of archive.dogs)for(const text of dog.overview)assert.doesNotMatch(text,/not been selected yet/);
});

test('age counts completed weeks using the London date',()=>{
 assert.equal(ageInWeeks(archive.obi.birthDate,new Date('2026-12-05T12:00:00Z')),9);
 assert.equal(ageInWeeks('2026-09-29',new Date('2026-10-05T22:59:59Z')),0);
 assert.equal(ageInWeeks('2026-09-29',new Date('2026-10-05T23:00:00Z')),1);
});

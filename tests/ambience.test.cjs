const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
function load(file) {
  const compiled=ts.transpileModule(readFileSync(file,'utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}
  }).outputText;
  const sandbox={exports:{},structuredClone,require: name => name.startsWith('.') ? load(require('node:path').resolve(require('node:path').dirname(file),name+'.ts')) : require(name)};vm.runInNewContext(compiled,sandbox);return sandbox.exports;
}
const { nightInk }=load('src/ambience.ts');
const { solarScene,sceneLighting,sunTransmittance,solarPreviewWindow }=load('src/solar.ts');
test('Minneapolis solar clock follows seasonal daylight independently of computer timezone',()=>{
  const summer=solarScene('auto',new Date('2026-06-21T01:00:00Z'));
  const winter=solarScene('auto',new Date('2026-12-21T02:00:00Z'));
  assert.ok(summer.altitude>0,'8pm summer still has sunlight');
  assert.ok(winter.altitude<0,'8pm winter is dark');
  assert.ok(summer.night<winter.night);
});
test('scene is continuous across dates and the daylight saving clock change',()=>{
  for(const iso of ['2026-10-16T05:00:00Z','2026-11-01T07:00:00Z']) {
    const t=new Date(iso).getTime();
    const a=solarScene('auto',new Date(t-1000)),b=solarScene('auto',new Date(t+1000));
    assert.ok(Math.abs(a.altitude-b.altitude)<0.001);
    assert.ok(Math.abs(a.night-b.night)<0.001);
  }
});
test('sun is above horizon during day and below horizon during night, without night stars at noon',()=>{
  assert.ok(solarScene('day').altitude>0);assert.equal(solarScene('day').night,0);
  assert.ok(solarScene('night').altitude<0);assert.equal(solarScene('night').night,1);
  for(const mode of ['auto','day','night','sunset','dawn']){
    const state=solarScene(mode);for(const value of Object.values(state))assert.ok(Number.isFinite(value));
    assert.ok(state.moonPhase>=0&&state.moonPhase<=1);
  }
});
test('night readability preserves custom label colors',()=>{
  assert.equal(nightInk('#2c2c2c',1),'rgb(244,239,225)');
  assert.equal(nightInk('#ff0000',1),'#ff0000');
});

const { DEFAULT_CONFIG, normalizeConfig, STORAGE_KEY }=load('src/config.ts');
test('hours defaults clear the palms and migrate untouched saved positions without resetting edits',()=>{
  const saved=structuredClone(DEFAULT_CONFIG);
  const hours=saved.blocks.find(b=>b.id==='hours');
  hours.lines.forEach(line=>line.x=310);
  hours.lines[2].text='12pm-3pm';saved.groups[0].rows[0].value=24.99;
  const migrated=normalizeConfig(saved);
  assert.ok(migrated.blocks.find(b=>b.id==='hours').lines.every(l=>l.x-l.maxWidth/2>48));
  assert.equal(migrated.blocks.find(b=>b.id==='hours').lines[2].text,'12pm-3pm');
  assert.equal(migrated.groups[0].rows[0].value,24.99);
  assert.equal(STORAGE_KEY,'marhaba_board_config_v17');
  hours.offsetX=27;
  assert.equal(normalizeConfig(saved).blocks.find(b=>b.id==='hours').lines[0].x,310);
  hours.offsetX=0;hours.lines[0].x=600;
  assert.equal(normalizeConfig(saved).blocks.find(b=>b.id==='hours').lines[0].x,600);
});
test('cloud headings default on for existing boards and retain the saved choice',()=>{
  assert.equal(normalizeConfig({}).cloudHeadings,true);
  assert.equal(normalizeConfig({cloudHeadings:false}).cloudHeadings,false);
});

test('legacy hours move fully into open sky and retain edited text and prices',()=>{
  const saved=structuredClone(DEFAULT_CONFIG),hours=saved.blocks.find(b=>b.id==='hours');
  const legacy=[54,112,170,228,286,344,402,460];
  hours.lines.forEach((line,index)=>{line.x=545;line.baseline=legacy[index]});
  hours.lines[2].text='12pm-3pm';saved.groups[0].rows[0].value=27.25;
  const next=normalizeConfig(saved),moved=next.blocks.find(b=>b.id==='hours');
  assert.ok(moved.lines.every(line=>line.x===210));
  assert.ok(moved.lines.every(line=>96+line.baseline*(984/1080)<440));
  assert.equal(moved.lines[2].text,'12pm-3pm');assert.equal(next.groups[0].rows[0].value,27.25);
  hours.lines[0].baseline=80;
  assert.equal(normalizeConfig(saved).blocks.find(b=>b.id==='hours').lines[0].baseline,80);
});

test('direct sunlight reddens near the horizon and vanishes at night',()=>{
  const noon=sunTransmittance(48*Math.PI/180),low=sunTransmittance(1*Math.PI/180);
  assert.ok(low[0]/Math.max(low[2],1e-10)>noon[0]/noon[2]*5);
  assert.ok(noon.every((value,index)=>value>low[index]));
  assert.deepEqual(Array.from(sunTransmittance(-.2)),[0,0,0]);
  for(const altitude of [-.2,-.012,-.011,0,.017,.3,1]){
    const light=sceneLighting({...solarScene('day'),altitude});
    assert.ok(Object.values(light).flat().every(Number.isFinite));
    assert.ok(light.direct>=0&&light.direct<=1);
  }
});
test('a full solar day changes light continuously through both twilights',()=>{
  const window=solarPreviewWindow(new Date('2026-10-16T17:00:00Z'));
  let previous=null,min=Infinity,max=-Infinity;
  for(let time=window.start;time<=window.end;time+=1000){
    const scene=solarScene('auto',new Date(time)),light=sceneLighting(scene);
    min=Math.min(min,scene.altitude);max=Math.max(max,scene.altitude);
    if(previous){
      assert.ok(Math.abs(light.direct-previous.direct)<.002,'no preset switch or light jump');
      assert.ok(Math.abs(light.ambient-previous.ambient)<.002,'sky ambient stays continuous');
      assert.ok(Math.abs(light.moonLight-previous.moonLight)<.002,'moonlight stays continuous');
    }
    previous=light;
  }
  assert.ok(min<-.25&&max>.5,'preview includes deep night and daytime');
  const rising=solarScene('auto',new Date(window.start+4*3600000));
  const setting=solarScene('auto',new Date(window.end-4*3600000));
  assert.ok(rising.azimuth<0&&setting.azimuth>0,'morning and evening light come from opposite sides');
});
test('night labels fade continuously and retain custom colors',()=>{
  const values=[.1,.12,.14,.16,.18,.20,.22,.24,.26,.27].map(value=>Number(nightInk('#2c2c2c',value).match(/\d+/)[0]));
  assert.ok(values.every((value,index)=>index===0||value>=values[index-1]));
  assert.ok(values.every((value,index)=>index===0||value-values[index-1]<40),'no abrupt ink swap');
  assert.equal(nightInk('#008844',.2),'#008844');
});

test('day preview anchors to the Minneapolis calendar date around local midnight',()=>{
  const justAfterMidnight=solarPreviewWindow(new Date('2026-10-16T05:05:00Z'));
  const midday=solarPreviewWindow(new Date('2026-10-16T18:00:00Z'));
  assert.equal(justAfterMidnight.start,midday.start);
  assert.equal(justAfterMidnight.end,midday.end);
});

const {sceneAppearance}=load('src/sceneAppearance.ts');
test('header and cloud material share warm sunset and cool night lighting',()=>{
  const day=sceneAppearance(solarScene('day')),sunset=sceneAppearance(solarScene('sunset')),night=sceneAppearance(solarScene('night'));
  assert.notEqual(day.barLeft,night.barLeft);
  assert.notEqual(sunset.barRight,day.barRight);
  assert.ok(sunset.cloudLight[0]>sunset.cloudLight[2],'sunset cloud rims are warm');
  assert.ok(night.cloudLight[2]>night.cloudLight[0],'night cloud rims are cool');
  assert.ok(night.cloudMid[2]>night.cloudMid[0],'internal cloud shadows preserve blue depth');
  assert.equal(day.night,0);assert.equal(night.night,1);
});
test('glass and cloud shading stay continuous through twilight and azimuth wrap',()=>{
  for(const altitude of [-.17,-.10,-.015,0,.025,.16,.4]){
    const scene={...solarScene('day'),altitude};
    const a=sceneAppearance({...scene,altitude:altitude-.00001}),b=sceneAppearance({...scene,altitude:altitude+.00001});
    for(const key of ['cloudShadow','cloudMid','cloudLight']){
      assert.ok(a[key].every((value,index)=>Math.abs(value-b[key][index])<.001));
    }
  }
  const night={...solarScene('night'),moonAzimuth:-.3};
  assert.equal(sceneAppearance({...night,azimuth:Math.PI-.001}).sunX,sceneAppearance({...night,azimuth:-Math.PI+.001}).sunX);
});

const {priceTextScaleY}=load('src/layout.ts');
test('large header upgrades the old default once without changing prices or custom text',()=>{
  const legacy=structuredClone(DEFAULT_CONFIG);delete legacy.clock.presentationVersion;legacy.clock.height=96;
  legacy.groups[0].rows[0].value=29.37;legacy.blocks[0].lines[2].text='Noon-3pm';legacy.clock.timeColor='#eb351e';legacy.clock.seconds=false;
  const next=normalizeConfig(legacy);
  assert.equal(next.clock.height,144);assert.equal(next.clock.presentationVersion,2);
  assert.equal(next.groups[0].rows[0].value,29.37);assert.equal(next.blocks[0].lines[2].text,'Noon-3pm');
  assert.equal(next.clock.timeColor,'#eb351e');assert.equal(next.clock.seconds,false);assert.equal(STORAGE_KEY,'marhaba_board_config_v17');
  next.clock.height=96;assert.equal(normalizeConfig(next).clock.height,96,'a new Compact choice persists');
  legacy.clock.height=130;assert.equal(normalizeConfig(legacy).clock.height,130,'a custom size is retained');
});
test('header sizes retain the original on-screen price height at HD, full HD and 4K',()=>{
  for(const [w,h] of [[1280,720],[1920,1080],[3840,2160],[1280,1024]]){
    const unit=w/1920,oldScale=(h-96*unit)/1080;
    for(const size of [96,144,168]){
      const stage=(h-size*unit)/1080,compensation=priceTextScaleY(h,unit,stage);
      for(const capHeight of [36,46,43,58])assert.ok(Math.abs(capHeight*stage*compensation-capHeight*oldScale)<1e-9);
    }
  }
  assert.equal(priceTextScaleY(1080,1,.75,.75),1,'fit mode does not inflate text when width limits the stage');
});

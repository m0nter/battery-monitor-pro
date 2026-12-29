const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const registry=new Map();
class Element {
 attachShadow(){this.shadowRoot={innerHTML:'',activeElement:null,querySelector:()=>null,querySelectorAll:()=>[]};}
}
const disk=new Map();const localStorage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)};
const ctx={HTMLElement:Element,customElements:{get:k=>registry.get(k),define:(k,c)=>registry.set(k,c)},window:{localStorage,location:{pathname:'/battery-bms/0'}},document:{createElement:k=>new (registry.get(k))()},console,setTimeout,Date,Map,Set};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('battery-monitor-pro.js','utf8'),ctx);
const Card=registry.get('battery-monitor-pro');
assert.equal(Card.version,'2.0.3');
const p='sensor.battery_emulator_f5bc_',states={};
for(let i=1;i<=96;i++)states[p+'battery_voltage_cell'+i]={state:i===7?'4.024':i===65?'4.045':'4.042',attributes:{unit_of_measurement:'V'}};
states[p+'soc']={state:'100',attributes:{unit_of_measurement:'%'}};
states[p+'total_capacity']={state:'50000',attributes:{unit_of_measurement:'Wh'}};
states[p+'event']={state:'<img onerror=alert(1)>',attributes:{}};
const card=new Card();card.bind=()=>{};card.render=function(m=this.model()){this.latest=m;};
const calls=[];
const hass={states,callApi:async(method,url)=>{calls.push({method,url});const start=Date.parse(decodeURIComponent(url.split('/')[2].split('?')[0]));return [[{state:'4.024',last_changed:new Date(start).toISOString()},{state:'unavailable',last_changed:new Date(start+1000).toISOString()},{state:'4.030',last_changed:new Date(start+2000).toISOString()}]];}};
(async()=>{
card.setConfig({type:'custom:battery-monitor-pro'});
card.hass=hass;
let m=card.model();
assert.equal(m.count,96);assert.equal(m.stats.n,96);assert.equal(m.stats.min.n,7);assert.equal(m.stats.max.n,65);assert.ok(Math.abs(m.stats.delta-21)<1e-8);
assert.equal(card.direction(m.cells[6],m.stats)[0],'↓');assert.equal(card.direction(m.cells[64],m.stats)[0],'↑');assert.equal(card.direction(m.cells[0],m.stats)[0],'→');
assert.equal((card.grid(m).match(/data-cell=/g)||[]).length,96);
assert.equal((card.grid(m).match(/class="cell-top"/g)||[]).length,96);
assert.match(card.grid(m),/Mapa ogniw · 8 × 12/);
assert.match(card.grid(m),/--cols:8;/);
const tileMarkup=[...card.grid(m).matchAll(/<button class="cell [^>]*>(.*?)<\/button>/g)].map(x=>x[1]);
assert.equal(tileMarkup.length,96);
for(const [i,tile] of tileMarkup.entries()){
 assert.match(tile,/^<span class="cell-top"><span class="id">#\d+<\/span><span class="dir [^"]+" aria-hidden="true">[↑↓→·]<\/span><\/span><span class="v">[^<]+<\/span>$/,String(i+1));
}
assert.ok(card.grid(m).includes('<span class="cell-top"><span class="id">#01</span><span class="dir neutral" aria-hidden="true">→</span></span><span class="v">'));
assert.equal((card.bars(m).match(/data-cell=/g)||[]).length,96);
// Regression: min is often also warn/critical. Severity CSS must not replace its blue fill.
const cssSource=fs.readFileSync('battery-monitor-pro.js','utf8');
assert.match(card.classes(m.cells[6],m.stats),/min.*warn/);
assert.match(card.classes(m.cells[64],m.stats),/max/);
assert.match(cssSource,/\.compact-map \.cell\{[^}]*grid-template-rows:auto auto/);
assert.match(cssSource,/\.compact-map \.cell-top\{[^}]*flex-flow:row nowrap/);
assert.match(cssSource,/data-bmp-version=/);
assert.match(card.settings(m),/Wersja karty: 2\.0\.3/);
assert.ok(cssSource.includes('.bar.min i{background:var(--blue)}'));
assert.ok(cssSource.includes('.bar.max i{background:var(--amber)}'));
assert.ok(cssSource.includes('.bar.warn:not(.min):not(.max) i'));
assert.ok(cssSource.includes('.bar.critical:not(.min):not(.max) i'));
const previousCritical=card.cfg.critical_mv;
card.cfg.critical_mv=15;
assert.match(card.classes(m.cells[6],m.stats),/min.*critical/);
card.cfg.critical_mv=previousCritical;
card.barMode='delta';assert.match(card.bars(m),/class="bar min warn"/);card.barMode='voltage';
// Check both sides, including exact threshold boundaries (floating-point voltage arithmetic).
for(const side of ['min','max']){
 const sign=side==='min'?-1:1;
 for(const [delta,expected] of [[14.999,''],[15,'warn'],[15.001,'warn'],[29.999,'warn'],[30,'critical'],[30.001,'critical'],[60,'critical']]){
  const c={n:1,id:'test',v:4+sign*delta/1000};
  const opposite={n:2,id:'other',v:4-sign*delta/1000};
  const synthetic={avg:4,min:side==='min'?c:opposite,max:side==='max'?c:opposite,delta:2*delta};
  const cl=card.classes(c,synthetic).trim().split(/\s+/);
  assert.deepEqual(cl,expected?[side,expected]:[side],side+' '+delta+'mV');
  for(const mode of ['voltage','delta']){
   card.barMode=mode;
   const syntheticModel={...m,count:2,cells:side==='min'?[c,opposite]:[opposite,c],stats:{...synthetic,n:2}};
   assert.ok(card.bars(syntheticModel).includes('class="bar '+side+' '+expected+'"'));
  }
 }
}
card.barMode='voltage';
const equal={n:1,v:4};assert.equal(card.classes(equal,{avg:4,min:equal,max:equal,delta:0}).trim(),'');


assert.match(card.summary(m),/50,00 kWh/);assert.match(card.diagnostics(m),/&lt;img/);assert.doesNotMatch(card.diagnostics(m),/<img/);
// Summary: exactly 12 parameter tiles, four aggregate tiles and clickable SOC.
const summary=card.summary(m);
assert.equal((summary.match(/data-history-target=/g)||[]).length,17);
assert.doesNotMatch(summary,/Balansowane ogniwa/);
assert.match(card.diagnostics(m),/Balansowane ogniwa/);
for(const k of ['soc','battery_voltage','battery_current','stat_batt_power','state_of_health','soc_real','temperature_min','temperature_max','total_capacity','remaining_capacity','remaining_capacity_real','max_charge_power','max_discharge_power','__average_cell_voltage','cell_voltage_delta','cell_min_voltage','cell_max_voltage'])assert.ok(summary.includes('data-history-target="'+p+k+'"'),k);
const histCalls=[];
const histStates={...states};
for(const [k,v,u] of [['battery_voltage',388.8,'V'],['stat_batt_power',-1500,'W'],['max_charge_power',2000,'W'],['cell_voltage_delta',21,'mV'],['cell_min_voltage',4024,'mV'],['cell_max_voltage',4.045,'V']])histStates[p+k]={state:String(v),attributes:{unit_of_measurement:u}};
const histCard=new Card();histCard.render=()=>{};histCard.setConfig({entity_prefix:p});
histCard.hass={states:histStates,callApi:async(method,url)=>{const [route,q]=url.split('?');const key=new URLSearchParams(q).get('filter_entity_id');histCalls.push({method,key});return [[{state:histStates[key]?.state,last_changed:decodeURIComponent(route.split('/')[2])}]];}};
for(const [k,unit,val,source] of [['total_capacity','kWh',50],['stat_batt_power','kW',-1.5],['max_charge_power','kW',2],['cell_voltage_delta','mV',21],['cell_min_voltage','V',4.024],['cell_max_voltage','V',4.045],['__average_cell_voltage','V',4.05,'battery_voltage'],['soc','%',100]]){
 histCard.selected=p+k;histCard.range='8h';await histCard.load();
 assert.equal(histCard.data.unit,unit,k);assert.ok(Math.abs(histCard.data.rows[0].v-val)<1e-8,k);
 assert.equal(histCalls.at(-1).method,'GET');assert.equal(histCalls.at(-1).key,p+(source||k));
 assert.match(histCard.history(histCard.model()),/Aktualne/);
}
histCard.selected=p+'__average_cell_voltage';
assert.match(histCard.history(histCard.model()),/Historia szacunkowa/);
histStates[p+'cell_average_voltage']={state:'4041',attributes:{unit_of_measurement:'mV'}};
await histCard.load();
assert.equal(histCalls.at(-1).key,p+'cell_average_voltage');
assert.equal(histCard.data.rows[0].v,4.041);
assert.doesNotMatch(histCard.history(histCard.model()),/Historia szacunkowa/);
histCard.tab='summary';histCard.openHistory(p+'soc');await new Promise(r=>setTimeout(r,0));assert.equal(histCard.historyBack,'summary');assert.equal(histCard.range,'7d');assert.match(histCard.history(histCard.model()),/← Podsumowanie/);
histCard.tab='cells';histCard.openHistory(p+'battery_voltage_cell7');await new Promise(r=>setTimeout(r,0));assert.match(histCard.history(histCard.model()),/← Mapa/);
states[p+'battery_voltage_cell96'].state='unavailable';card.hass=hass;m=card.model();assert.equal(m.count,96);assert.equal(m.stats.n,95);
states[p+'battery_voltage_cell96'].state='4042';states[p+'battery_voltage_cell96'].attributes.unit_of_measurement='mV';card.hass=hass;assert.equal(card.model().cells[95].v,4.042);
delete states[p+'battery_voltage_cell96'];card.hass=hass;assert.equal(card.model().count,96);
states[p+'cell_count']={state:'100'};assert.equal(card.model().count,100);delete states[p+'cell_count'];
card.selected=p+'battery_voltage_cell7';card.range='7d';await card.load();assert.equal(calls[0].method,'GET');assert.match(calls[0].url,/cell7/);assert.equal(card.data.end-card.data.start,7*86400000);assert.equal(card.data.rows[1].v,null);assert.match(card.historyChart(card.data),/<svg/);
for(const [r,hours] of [['1h',1],['8h',8],['24h',24],['7d',168],['30d',720],['90d',2160]]){
 card.range=r;await card.load();assert.equal(card.data.end-card.data.start,hours*3600000);
 assert.match(card.history(card.model()),new RegExp('data-range="'+r+'"'));
}
card.range='custom';card.from='2026-12-20T12:00';card.to='2026-12-25T12:00';await card.load();assert.equal(card.data.end-card.data.start,5*86400000);
card.range='custom';card.from='bad';await card.load();assert.match(card.error,/poprawny przedział/);
states['sensor.battery_emulator_other_battery_voltage_cell1']={state:'4.0'};card.runtimePrefix='';assert.equal(card.model().prefix,'');
card.setConfig({entity_prefix:p,cell_count:96});assert.equal(card.model().count,96);
const base={type:'custom:battery-monitor-pro',entity_prefix:p,cell_count:96,title:'BMS RJZXS'};
const fresh=()=>{const c=new Card();c.render=()=>{};c.setConfig(base);c.hass={...hass,user:{id:'test-user'}};return c;};
const a=fresh();const raw={entity_prefix:p,cell_count:'96',columns:'12',cell_unit:'auto',tolerance_mv:'2',warning_mv:'10',critical_mv:'25',history_days:'30'};
assert.match(a.settings(a.model()),/data-pref-form/);assert.match(a.settings(a.model()),/Zapisz ustawienia/);
assert.equal(a.savePreferences(raw),true);assert.equal(a.cfg.columns,12);assert.equal(a.cfg.history_days,30);assert.equal(a.defaultRange(),'30d');
const b=fresh();assert.equal(b.cfg.columns,12);assert.equal(b.cfg.tolerance_mv,2);assert.equal(b.cfg.history_days,30);assert.equal(b.cfg.title,'BMS RJZXS');
assert.equal(b.savePreferences({...raw,columns:'0'}),false);assert.equal(b.cfg.columns,12);assert.match(b._saveError,/Kolumny/);
assert.equal(b.savePreferences({...raw,warning_mv:'30',critical_mv:'20'}),false);
assert.equal(b.savePreferences({...raw,warning_mv:'0',critical_mv:'0'}),true);
assert.doesNotMatch(b.classes(b.model().cells[6],b.model().stats),/warn|critical/);
assert.equal(b.resetPreferences(),true);assert.equal(b.cfg.columns,'auto');assert.equal(fresh().cfg.history_days,7);
assert.equal(a.savePreferences(raw),true);const c=new Card();c.render=()=>{};c.setConfig(base);c.hass={...hass,user:{id:'another-user'}};assert.equal(c.cfg.columns,'auto');
const storage=ctx.window.localStorage;ctx.window.localStorage={getItem:()=>null,setItem:()=>{throw Error('disabled')},removeItem:()=>{}};
assert.equal(c.savePreferences(raw),false);assert.equal(c.cfg.columns,'auto');ctx.window.localStorage=storage;
// Settings: never infer a writable BMS counter from SOC, Wh or another pack.
const np='number.battery_emulator_f5bc_battery_used_capacity',sp=p+'battery_used_capacity_ah';
const ahStates={...states,[p+'discharged_ah']:{state:'100',attributes:{unit_of_measurement:'Ah'}},[p+'used_capacity']:{state:'300',attributes:{unit_of_measurement:'Wh'}},'number.battery_emulator_other_battery_used_capacity':{state:'30',attributes:{unit_of_measurement:'Ah',min:0,max:100,step:1}}};
const svc=[];const ahHass={states:ahStates,user:{id:'ah-test',is_admin:true},callService:async(...a)=>svc.push(a)};
const ah=new Card();ah.render=()=>{};ah.setConfig({entity_prefix:p});ah.hass=ahHass;
assert.match(ah.settings(ah.model()),/Brak wykrytej encji/);
assert.match(ah.settings(ah.model()),/data-ah-write disabled/);
assert.doesNotMatch(ah.settings(ah.model()),/Zapisz lokalnie|data-ah-clear|Własna wartość lokalna/);
const diskBeforeAh=JSON.stringify([...disk]);assert.equal(await ah.writeAh(ah.model(),'12.5'),false);assert.equal(svc.length,0);
assert.equal(JSON.stringify([...disk]),diskBeforeAh);
assert.equal(typeof ah.saveAhLocal,'undefined');
const legacy=new Card();legacy.render=()=>{};legacy.setConfig({entity_prefix:p,default_tab:'special'});assert.equal(legacy.tab,'settings');
ahStates[sp]={state:'8.5',attributes:{unit_of_measurement:'Ah'}};
assert.equal(ah.usedAhSource(ah.model()).value,8.5);assert.match(ah.settings(ah.model()),/8,50 Ah/);
ahStates[np]={state:'8.5',attributes:{unit_of_measurement:'Ah',min:0,max:120,step:0.5}};
assert.equal(ah.usedAhSource(ah.model()).chosen,null);
ah.setConfig({entity_prefix:p,used_ah_entity:np});assert.equal(ah.usedAhSource(ah.model()).writable,false);
ah.setConfig({entity_prefix:p,used_ah_entity:np,used_ah_allow_write:true});
assert.equal(ah.usedAhSource(ah.model()).writable,true);
ctx.window.confirm=()=>false;
assert.equal(await ah.writeAh(ah.model(),'9'),false);assert.equal(svc.length,0);
ctx.window.confirm=()=>true;
for(const invalid of ['','-1','120.5','9.1'])assert.equal(await ah.writeAh(ah.model(),invalid),false);
assert.equal(svc.length,0);
ah.hass={...ahHass,user:{id:'ah-test',is_admin:false}};assert.equal(await ah.writeAh(ah.model(),'9'),false);
ah.hass=ahHass;assert.equal(await ah.writeAh(ah.model(),'9'),true);
assert.equal(svc.length,1);assert.equal(svc[0][0],'number');assert.equal(svc[0][1],'set_value');assert.equal(svc[0][2].entity_id,np);assert.equal(svc[0][2].value,9);
assert.match(ah._ahMessage,/nie jest potwierdzenie zapisu przez BMS/);
ahStates[np].state='unavailable';assert.equal(await ah.writeAh(ah.model(),'9'),false);assert.equal(svc.length,1);
ah.setConfig({entity_prefix:p,used_ah_entity:'number.battery_emulator_other_battery_used_capacity',used_ah_allow_write:true});assert.equal(ah.usedAhSource(ah.model()).writable,false);
assert.equal(JSON.stringify([...disk]),diskBeforeAh);
assert.equal(ah._ahInput,null);
console.log('PASS: Ah section in settings, no local Ah storage, domain/unit/pack restrictions, explicit opt-in, administrator, confirmation, bounds/step and mocked HA action.');
// Uptime: exact boundaries and invalid or missing values.
for(const [v,expected] of [[0,'0 s'],[59,'59 s'],[60,'1 min 0 s'],[61,'1 min 1 s'],[3599,'59 min 59 s'],[3600,'1 h 0 min 0 s'],[3661,'1 h 1 min 1 s'],[86399,'23 h 59 min 59 s'],[86400,'1 d 0 h 0 min 0 s'],[90061,'1 d 1 h 1 min 1 s'],[183845,'2 d 3 h 4 min 5 s'],['59.9','59 s'],[-1,'—'],['unknown','—'],['unavailable','—'],['abc','—']]){
 ahStates[p+'emulator_uptime']={state:String(v),attributes:{unit_of_measurement:'s'}};
 assert.equal(ah.value('emulator_uptime',ah.model()),expected,String(v));
}
ahStates[p+'emulator_uptime']={state:'1.5',attributes:{unit_of_measurement:'h'}};
assert.equal(ah.value('emulator_uptime',ah.model()),'1 h 30 min 0 s');
ahStates[p+'emulator_uptime']={state:'5381',attributes:{}};
assert.equal(ah.value('emulator_uptime',ah.model()),'1 h 29 min 41 s');
assert.match(ah.diagnostics(ah.model()),/1 h 29 min 41 s/);
delete ahStates[p+'emulator_uptime'];assert.equal(ah.value('emulator_uptime',ah.model()),'—');
console.log('PASS: uptime seconds, minutes, hours, days, boundaries, unit conversion and unavailable states.');
assert.equal(Card.getStubConfig().type,'custom:battery-monitor-pro');assert.ok(Card.getConfigElement());
console.log('PASS: 96 compact two-row tiles, eight columns, version marker, all time presets.');
console.log('PASS: auto discovery, count sensor, missing cells, mV conversion, stats, arrows, 96 grid and bars, escaping, read-only history, range, data gaps, multiple sources, editor registration, hourly ranges, settings save/reload/reset, validation and storage failure, min/max thresholds at 15/30 mV in both chart modes.');
})().catch(e=>{console.error(e);process.exit(1);});

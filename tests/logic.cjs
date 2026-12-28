const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const registry=new Map();
class Element {
 attachShadow(){this.shadowRoot={innerHTML:'',activeElement:null,querySelector:()=>null,querySelectorAll:()=>[]};}
}
const ctx={HTMLElement:Element,customElements:{get:k=>registry.get(k),define:(k,c)=>registry.set(k,c)},window:{},document:{createElement:k=>new (registry.get(k))()},console,setTimeout,Date,Map,Set};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('battery-monitor-pro.js','utf8'),ctx);
const Card=registry.get('battery-monitor-pro');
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
assert.ok(card.grid(m).includes('<span class="cell-top"><span class="id">#01</span><span class="dir neutral" aria-hidden="true">→</span></span><span class="v">'));
assert.equal((card.bars(m).match(/data-cell=/g)||[]).length,96);
assert.match(card.summary(m),/50,00 kWh/);assert.match(card.diagnostics(m),/&lt;img/);assert.doesNotMatch(card.diagnostics(m),/<img/);
states[p+'battery_voltage_cell96'].state='unavailable';card.hass=hass;m=card.model();assert.equal(m.count,96);assert.equal(m.stats.n,95);
states[p+'battery_voltage_cell96'].state='4042';states[p+'battery_voltage_cell96'].attributes.unit_of_measurement='mV';card.hass=hass;assert.equal(card.model().cells[95].v,4.042);
delete states[p+'battery_voltage_cell96'];card.hass=hass;assert.equal(card.model().count,96);
states[p+'cell_count']={state:'100'};assert.equal(card.model().count,100);delete states[p+'cell_count'];
card.selected=p+'battery_voltage_cell7';card.range='7d';await card.load();assert.equal(calls[0].method,'GET');assert.match(calls[0].url,/cell7/);assert.equal(card.data.end-card.data.start,7*86400000);assert.equal(card.data.rows[1].v,null);assert.match(card.historyChart(card.data),/<svg/);
card.range='custom';card.from='2026-12-20T12:00';card.to='2026-12-25T12:00';await card.load();assert.equal(card.data.end-card.data.start,5*86400000);
card.range='custom';card.from='bad';await card.load();assert.match(card.error,/poprawny przedział/);
states['sensor.battery_emulator_other_battery_voltage_cell1']={state:'4.0'};card.runtimePrefix='';assert.equal(card.model().prefix,'');
card.setConfig({entity_prefix:p,cell_count:96});assert.equal(card.model().count,96);
assert.equal(Card.getStubConfig().type,'custom:battery-monitor-pro');assert.ok(Card.getConfigElement());
console.log('PASS: auto discovery, count sensor, missing cells, mV conversion, stats, arrows, 96 grid and bars, escaping, read-only history, range, data gaps, multiple sources, editor registration.');
})().catch(e=>{console.error(e);process.exit(1);});

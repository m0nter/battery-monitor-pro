/* Battery Monitor Pro 2.0.1 — standalone, read-only Lovelace card */
(() => {
'use strict';
const TAG='battery-monitor-pro', PREFIX='sensor.battery_emulator_', DAY=86400000;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=v=>v===null||v===undefined||String(v).trim()===''?null:Number.isFinite(Number(v))?Number(v):null;
const fmt=(v,d=0)=>v===null||v===undefined?'—':Number(v).toLocaleString('pl-PL',{minimumFractionDigits:d,maximumFractionDigits:d});
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const labels={summary:'Podsumowanie',cells:'Ogniwa',bars:'Wykres słupkowy',history:'Historia',diagnostics:'Diagnostyka',settings:'Ustawienia'};
const defaults={title:'Battery Monitor Pro',entity_prefix:'auto',cell_count:'auto',columns:'auto',history_days:7,cell_unit:'auto',tolerance_mv:1,warning_mv:15,critical_mv:30,default_tab:'cells',language:'pl'};
const fields={
 soc:['SOC','%',0],soc_real:['SOC rzeczywisty','%',0],state_of_health:['SOH','%',0],battery_voltage:['Napięcie pakietu','V',1],battery_current:['Prąd baterii','A',1],stat_batt_power:['Moc baterii','W',0],total_capacity:['Pojemność całkowita','Wh',0],remaining_capacity:['Pojemność pozostała','Wh',0],remaining_capacity_real:['Pojemność rzeczywista pozostała','Wh',0],temperature_min:['Temperatura min.','°C',1],temperature_max:['Temperatura maks.','°C',1],max_charge_power:['Limit ładowania','W',0],max_discharge_power:['Limit rozładowania','W',0],cell_voltage_delta:['Różnica BMS','mV',0],cell_min_voltage:['Min. BMS','V',3],cell_max_voltage:['Maks. BMS','V',3],balancing_active_cells:['Balansowane ogniwa','',0],balancing_status:['Status balansowania'],charging_state:['Stan ładowania'],limiting_factor:['Czynnik ograniczający'],bms_status:['Status BMS'],pause_status:['Stan pracy'],event:['Ostatnie zdarzenie'],event_level:['Poziom zdarzenia'],emulator_status:['Status emulatora'],emulator_uptime:['Czas pracy','s',0],cpu_temp:['Temperatura CPU','°C',1],software_version:['Wersja oprogramowania']
};
const histories=['soc','soc_real','state_of_health','battery_voltage','battery_current','stat_batt_power','temperature_min','temperature_max','cell_voltage_delta','cell_min_voltage','cell_max_voltage','balancing_active_cells','remaining_capacity','remaining_capacity_real','max_charge_power','max_discharge_power','cpu_temp'];
function groups(states={}) {
 const result=new Map();
 for(const id of Object.keys(states)){
  const m=id.match(/^(sensor\.battery_emulator_.+?_)(?:battery_voltage_cell)(\d+)$/);
  if(!m||+m[2]<1||+m[2]>2048)continue;
  if(!result.has(m[1]))result.set(m[1],new Map());
  result.get(m[1]).set(+m[2],id);
 }
 return result;
}
function voltage(raw,unit,override='auto'){
 const n=number(raw); if(n===null)return null;
 const u=override==='auto'?unit:override;
 const v=u==='mV'||(u!=='V'&&n>10)?n/1000:n;
 return v>0&&v<=6?v:null;
}
function stats(cells){
 const ok=cells.filter(c=>c.v!==null);
 if(!ok.length)return {n:0,avg:null,min:null,max:null,delta:null,sum:null};
 let min=ok[0],max=ok[0],sum=0;
 for(const c of ok){sum+=c.v;if(c.v<min.v)min=c;if(c.v>max.v)max=c;}
 return {n:ok.length,avg:sum/ok.length,min,max,delta:(max.v-min.v)*1000,sum};
}
function localDate(ms){const d=new Date(ms);return new Date(ms-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
function timeLabel(ms,short=false){return new Date(ms).toLocaleString('pl-PL',short?{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}:{dateStyle:'short',timeStyle:'short'});}
const css=`
:host{display:block;color:#e5efec;font-family:var(--paper-font-body1_-_font-family,Roboto,Arial,sans-serif);font-variant-numeric:tabular-nums;--bg:#111c20;--surface:#18282c;--edge:#2b4043;--muted:#a1b5b4;--accent:#65dac0;--blue:#8ebdf5;--amber:#f5bb78;--red:#ff8f91}
*{box-sizing:border-box} .shell{container-type:inline-size;background:var(--bg);border:1px solid var(--edge);border-radius:18px;padding:17px;overflow:hidden} button,input,select{font:inherit;color:inherit}button{cursor:pointer}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}button:disabled{opacity:.5;cursor:default}
.head,.between,.legend,.controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.between,.head{justify-content:space-between}.brand{font-size:21px;font-weight:800;letter-spacing:-.4px}.sub,.muted,small{color:var(--muted);font-size:12px;line-height:1.45}.status{border:1px solid var(--edge);border-radius:20px;padding:6px 10px;font-size:11px;color:var(--accent)}.status.partial{color:var(--amber)}
nav{display:flex;gap:5px;overflow-x:auto;border-bottom:1px solid var(--edge);padding:15px 0 10px;margin-bottom:16px;scrollbar-width:thin} .btn,nav button{background:#203439;border:1px solid transparent;border-radius:8px;padding:9px 11px;font-size:12px;white-space:nowrap}nav button.active,.btn.active{background:#285b4c;border-color:#427f6c;color:#fff}.btn:hover,nav button:hover{filter:brightness(1.2)}
h2{font-size:16px;margin:0 0 10px}h3{font-size:13px;margin:18px 0 8px}.metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:10px 0 15px}.metric{background:var(--surface);border:1px solid var(--edge);border-radius:10px;padding:10px;min-width:0}.metric small{display:block;min-height:17px}.metric b{font-size:clamp(15px,3cqw,24px);display:block;overflow-wrap:anywhere;line-height:1.35}.metric em{font-size:11px;font-style:normal;color:var(--muted)}
.cells{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:4px}.gridwrap{overflow-x:auto;padding:2px}.cell{border:1px solid #32615a;background:#193e38;min-width:0;border-radius:7px;padding:6px 1px;display:grid;gap:3px;place-items:center;line-height:1.1}.cell:hover{filter:brightness(1.18)}.cell .id{color:#aac9c4;font-size:10px}.cell .v{font-weight:750;color:#c6fff0;font-size:clamp(9px,2.4cqw,14px);white-space:nowrap}.cell .dir{font-size:12px;font-weight:800}.up{color:var(--accent)}.down{color:var(--amber)}.neutral{color:#c6d1d1}.cell.min{border-color:var(--blue)}.cell.max{border-color:var(--amber)}.cell.warn{background:#49381f;border-color:#98703e}.cell.critical{background:#4b282b;border-color:#b85a61}.cell.missing{background:#283337;border-color:#465357}.cell.missing .v{color:#a1b5b4}.legend{margin-top:10px;font-size:11px;color:var(--muted);gap:12px}.blue{color:var(--blue)}.amber{color:var(--amber)}.green{color:var(--accent)}.red{color:var(--red)}
.soc{font-size:42px;font-weight:800;letter-spacing:-1px;color:var(--accent)}.track{height:13px;background:#293b3e;border-radius:10px;overflow:hidden;margin:6px 0 12px}.track span{display:block;height:100%;background:#48c5a5;border-radius:10px}.list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.item{background:var(--surface);padding:9px 10px;border-radius:8px;display:flex;justify-content:space-between;align-items:start;gap:8px;overflow-wrap:anywhere}.item b{font-size:12px;text-align:right}.item span{font-size:12px;color:var(--muted)}.event{padding:10px;background:var(--surface);border-radius:9px;overflow-wrap:anywhere;line-height:1.5;font-size:13px}
label{display:grid;gap:5px;font-size:12px;color:var(--muted);min-width:0}input,select{border:1px solid #456063;border-radius:7px;background:#18282c;padding:8px;min-width:0;max-width:100%;font-size:13px;color-scheme:dark} .controls{margin:10px 0}.form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.notice{border:1px solid var(--edge);padding:10px;border-radius:9px;color:var(--muted);font-size:12px;line-height:1.5;margin:10px 0}.empty{padding:25px 10px;text-align:center;color:var(--muted);font-size:13px}.chart{background:#152428;border:1px solid var(--edge);border-radius:10px;padding:8px;overflow:hidden}.chart svg{display:block;width:100%;height:auto}.barscroll{overflow-x:auto;scrollbar-width:thin}.bargrp{position:relative;display:grid;grid-template-columns:repeat(var(--n),1fr);align-items:end;gap:1px;height:188px;border-bottom:1px solid #587071}.bar{height:100%;background:none;border:0;padding:0;position:relative;min-width:0;display:flex;align-items:end;justify-content:center;z-index:1}.bar i{display:block;width:84%;border-radius:2px 2px 0 0;background:#45c6ad;min-height:0}.bar.min i{background:var(--blue)}.bar.max i{background:var(--amber)}.bar.warn i{background:var(--amber)}.bar.critical i{background:var(--red)}.bar.missing i{background:#536266}.bar:hover i,.bar:focus-visible i{outline:1px solid white;filter:brightness(1.2)}.avgline,.gridline{position:absolute;left:0;right:0;border-top:1px dashed #7f9997;pointer-events:none;z-index:2}.avgline{border-color:#f5ce70}.barlabels{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);padding:4px 0}.yaxis{display:flex;flex-direction:column;justify-content:space-between;align-items:end;padding-right:6px;font-size:10px;color:var(--muted);height:188px;min-width:40px}.plot{display:flex}.plotinner{flex:1;min-width:0}.axistext{fill:#a1b5b4;font-size:10px}.chartline{fill:none;stroke:#65dac0;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}.chartgrid{stroke:#31464a;stroke-width:1}.cross{stroke:#f5ce70;stroke-dasharray:3 3}.history-info{min-height:20px;margin-top:8px}.editor{color:var(--primary-text-color,#ddd);display:grid;gap:14px;padding:10px}.editor label{color:var(--primary-text-color,#ddd)}.editor input,.editor select{background:var(--card-background-color,#18282c);color:var(--primary-text-color,#ddd);border-color:var(--divider-color,#456063)}
@container(max-width:480px){.metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.cell .id{font-size:9px}.shell{padding:10px}.form,.list{grid-template-columns:1fr}}
@media(max-width:420px){.shell{padding:10px}.brand{font-size:18px}}

/* Compact map: two rows per cell, without changing history or data handling. */
.compact-map .cells{gap:3px}
.compact-map .gridwrap{padding:1px}
.compact-map .cell{padding:3px 1px;gap:1px;min-height:31px;border-radius:5px;line-height:1.05;grid-template-rows:auto auto}
.cell-top{display:flex;align-items:center;justify-content:center;gap:3px;white-space:nowrap;line-height:1}
.compact-map .cell .id{font-size:10px}
.compact-map .cell .dir{font-size:11px;line-height:1}
.compact-map .cell .v{font-size:clamp(10px,2.7cqw,14px);line-height:1.05}
.compact-map .legend{margin-top:7px;gap:5px 9px;font-size:10px}
.compact-map main>p.muted{margin:5px 0 0;font-size:10px}
.compact-map h2{margin-bottom:5px}
@container(max-width:480px){
 .compact-map .metrics{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:6px 0 8px}
 .compact-map .metric{padding:5px 3px;border-radius:6px;text-align:center}
 .compact-map .metric small{font-size:9px;min-height:0;white-space:nowrap}
 .compact-map .metric b{font-size:clamp(10px,3.3cqw,15px);white-space:nowrap;line-height:1.25}
 .compact-map .metric em{font-size:9px;line-height:1.1}
 .compact-map .cell .id{font-size:9px}
 .compact-map .cell .v{font-size:clamp(9px,2.9cqw,12px)}
}
@media(max-width:480px){
 .shell.compact-map{padding:8px}
 .compact-map .brand{font-size:17px}
 .compact-map .sub{font-size:10px}
 .compact-map .status{font-size:10px;padding:4px 6px}
 .compact-map nav{padding:8px 0 6px;margin-bottom:8px}
 .compact-map nav button{padding:6px 8px;font-size:11px}
 .compact-map h2{font-size:14px}
}

`;
class BatteryMonitorPro extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this.cfg={...defaults};this.tab='cells';this.range='7d';this.from='';this.to='';this.selected='';this.data=null;this.loading=false;this.error='';this.token=0;this.barMode='voltage';this.seen=new Map();this.runtimePrefix='';this._signature='';this._pending=false;}
 static getConfigElement(){return document.createElement('battery-monitor-pro-editor');}
 static getStubConfig(){return {type:'custom:'+TAG,entity_prefix:'auto',cell_count:'auto',columns:'auto',history_days:7,language:'pl'};}
 setConfig(config){
  if(!config)throw Error('Brak konfiguracji karty');
  const old=this.cfg;this.cfg={...defaults,...config};
  if(!Object.hasOwn(labels,this.cfg.default_tab))this.cfg.default_tab='cells';
  if(!this._configured||old.default_tab!==this.cfg.default_tab)this.tab=this.cfg.default_tab;
  if(!this._configured||old.history_days!==this.cfg.history_days)this.range=this.defaultRange();
  if(old.entity_prefix!==this.cfg.entity_prefix){this.runtimePrefix='';this.selected='';this.data=null;this.token++;this.loading=false;}
  this._configured=true;this._autoHistory=false;this._signature='';this.render();
 }
 set hass(h){this._hass=h;const model=this.model();const sig=JSON.stringify([model.prefix,[...model.available.keys()],model.cells.map(c=>[c.id,c.v]),Object.keys(fields).map(k=>[this.state(k,model)?.state,this.state(k,model)?.attributes?.unit_of_measurement]),this.selected? h.states?.[this.selected]?.state:null]);if(sig===this._signature)return;this._signature=sig;
  if(this.shadowRoot.activeElement?.matches('input,select')){this._pending=true;return;}this.render(model);if(this.tab==='history'&&model.count&&!this.data&&!this.loading&&!this.error&&!this._autoHistory){this._autoHistory=true;this.load();}}
 getCardSize(){return 12;}
 getGridOptions(){return {columns:12,min_columns:6,rows:'auto'};}
 defaultRange(){const d=clamp(number(this.cfg.history_days)??7,1,365);return d===1?'24h':d+'d';}
 model(){
  const states=this._hass?.states||{},available=groups(states);
  for(const [p,ids] of available){if(!this.seen.has(p))this.seen.set(p,new Map());for(const [n,id] of ids)this.seen.get(p).set(n,id);}
  let p=this.cfg.entity_prefix==='auto'?this.runtimePrefix|| (available.size===1?[...available.keys()][0]:''):String(this.cfg.entity_prefix||'');
  if(p&&!p.endsWith('_'))p+='_';
  const map=this.seen.get(p)||new Map();
  const known=Math.max(0,...map.keys());
  const explicit=number(this.cfg.cell_count);
  const detected=['cell_count','number_of_cells','battery_cell_count','number_of_series_cells'].map(k=>number(states[p+k]?.state)).find(n=>Number.isInteger(n)&&n>0&&n<=2048);
  const count= p?clamp(Math.trunc(explicit>0?explicit:detected||known),0,2048):0;
  const cells=Array.from({length:count},(_,i)=>{const n=i+1,id=map.get(n)||p+'battery_voltage_cell'+n,s=states[id];return {n,id,v:voltage(s?.state,s?.attributes?.unit_of_measurement,this.cfg.cell_unit)};});
  return {prefix:p,available,cells,count,known,detected,source:explicit>0?'ustawiona ręcznie':detected?'sensor liczby ogniw':'wykryte encje',stats:stats(cells)};
 }
 state(k,m){return this._hass?.states?.[m.prefix+k];}
 value(k,m){const s=this.state(k,m),f=fields[k];if(!s||['unknown','unavailable',''].includes(s.state))return '—';const v=number(s.state);if(v===null||f.length===1)return String(s.state);const u=s.attributes?.unit_of_measurement??f[1];if(['Wh','W'].includes(u)&&['total_capacity','remaining_capacity','remaining_capacity_real','max_charge_power','max_discharge_power','stat_batt_power'].includes(k))return fmt(v/1000,2)+' '+(u==='Wh'?'kWh':'kW');return (fmt(v,f[2])+' '+u).trim();}
 metric(label,val,detail=''){return '<div class="metric"><small>'+esc(label)+'</small><b>'+esc(val)+'</b>'+(detail?'<em>'+esc(detail)+'</em>':'')+'</div>';}
 mmetrics(m){const s=m.stats;return '<div class="metrics">'+this.metric('Średnia',fmt(s.avg,3)+' V')+this.metric('Rozrzut',fmt(s.delta,1)+' mV')+this.metric('Minimum',fmt(s.min?.v,3)+' V',s.min?'Ogniwo '+s.min.n:'')+this.metric('Maksimum',fmt(s.max?.v,3)+' V',s.max?'Ogniwo '+s.max.n:'')+'</div>';}
 delta(c,s){return c.v===null||s.avg===null?null:(c.v-s.avg)*1000;}
 direction(c,s){const d=this.delta(c,s),t=Math.max(0,number(this.cfg.tolerance_mv)??1);return d===null?['·','neutral']:Math.abs(d)<=t+1e-8?['→','neutral']:d>0?['↑','up']:['↓','down'];}
 classes(c,s){if(c.v===null)return 'missing';const d=Math.abs(this.delta(c,s)),w=Math.max(0,number(this.cfg.warning_mv)??15),crit=Math.max(w,number(this.cfg.critical_mv)??30);return [(s.max?.v===c.v&&s.delta>1e-8?'max':s.min?.v===c.v&&s.delta>1e-8?'min':''),d>=crit&&crit>0?'critical':d>=w&&w>0?'warn':''].join(' ');}
 render(m=this.model()){
  if(!this.shadowRoot)return;
  const oldnav=this.shadowRoot.querySelector('nav')?.scrollLeft||0;
  const oldbars=this.shadowRoot.querySelector('.barscroll')?.scrollLeft||0;
  const active=this.shadowRoot.activeElement, focus=active?.dataset?.focus;
  const s=m.stats, prefixName=m.prefix.replace(PREFIX,'').replace(/_$/,'');
  const status=m.count?(s.n===m.count?'Odczyty '+s.n+'/'+m.count:'Dostępne '+s.n+'/'+m.count):'Brak danych';
  this.shadowRoot.innerHTML='<style>'+css+'</style><div class="shell '+(this.tab==='cells'?'compact-map':'')+'"><div class="head"><div><div class="brand">'+esc(this.cfg.title)+'</div><div class="sub">Battery Emulator'+(prefixName?' · '+esc(prefixName):'')+(m.count?' · '+m.count+'S':'')+'</div></div><div class="status '+(s.n!==m.count||!m.count?'partial':'')+'">'+esc(status)+'</div></div><nav aria-label="Zakładki">'+Object.entries(labels).map(([k,v])=>'<button data-tab="'+k+'" data-focus="tab-'+k+'" class="'+(this.tab===k?'active':'')+'" aria-pressed="'+(this.tab===k)+'">'+v+'</button>').join('')+'</nav><main>'+(!m.prefix||!m.count?this.noData(m):this.tab==='summary'?this.summary(m):this.tab==='cells'?this.grid(m):this.tab==='bars'?this.bars(m):this.tab==='history'?this.history(m):this.tab==='diagnostics'?this.diagnostics(m):this.settings(m))+'</main></div>';
  this.bind(m);
  this.shadowRoot.querySelector('nav').scrollLeft=oldnav;
  if(this.shadowRoot.querySelector('.barscroll'))this.shadowRoot.querySelector('.barscroll').scrollLeft=oldbars;
  if(focus){const el=[...this.shadowRoot.querySelectorAll('[data-focus]')].find(x=>x.dataset.focus===focus);if(el)el.focus({preventScroll:true});}
 }
 noData(m){return '<h2>Wybierz źródło danych</h2><p class="muted">Karta szuka encji sensor.battery_emulator_…_battery_voltage_cell1 itd. Nie łączy się bezpośrednio z BMS.</p>'+this.sourcePicker(m)+(m.available.size===0?'<div class="notice">Nie wykryto encji napięć. Sprawdź MQTT Discovery oraz publikowanie napięć ogniw w Battery Emulator.</div>':'');}
 sourcePicker(m){return '<label>Battery Emulator<select data-source><option value="">Wybierz urządzenie</option>'+[...m.available].map(([p,ids])=>'<option value="'+esc(p)+'" '+(m.prefix===p?'selected':'')+'>'+esc(p.replace(PREFIX,''))+' · '+ids.size+' encji</option>').join('')+'</select></label>';}
 grid(m){const cols=clamp(Math.trunc(number(this.cfg.columns)??(m.count<=8?m.count:8)),1,24);return '<h2>Mapa ogniw · '+cols+' × '+Math.ceil(m.count/cols)+'</h2>'+this.mmetrics(m)+'<div class="gridwrap"><div class="cells" style="--cols:'+cols+';min-width:'+Math.max(0,cols-8)*40+'px">'+m.cells.map(c=>{const [arrow,cls]=this.direction(c,m.stats),d=this.delta(c,m.stats);return '<button class="cell '+this.classes(c,m.stats)+'" data-cell="'+esc(c.id)+'" data-focus="cell-'+c.n+'" title="'+esc('Ogniwo '+c.n+' · '+fmt(c.v,3)+' V · '+fmt(d,1)+' mV od średniej')+'"><span class="cell-top"><span class="id">#'+String(c.n).padStart(2,'0')+'</span><span class="dir '+cls+'" aria-hidden="true">'+arrow+'</span></span><span class="v">'+fmt(c.v,3)+'</span></button>';}).join('')+'</div></div><div class="legend"><span>↑ powyżej</span><span>↓ poniżej</span><span>→ ±'+esc(this.cfg.tolerance_mv)+' mV</span><span class="blue">▣ minimum</span><span class="amber">▣ maksimum / odchylenie</span><span class="red">▣ duże odchylenie</span></div><p class="muted">Napięcia w V. Kliknij ogniwo, aby otworzyć jego historię. Średnia obejmuje tylko dostępne odczyty.</p>';}
 summary(m){const soc=number(this.state('soc',m)?.state);const k=['battery_voltage','battery_current','stat_batt_power','state_of_health','soc_real','temperature_min','temperature_max','total_capacity','remaining_capacity','remaining_capacity_real','max_charge_power','max_discharge_power','balancing_active_cells'];return '<div class="between"><div><small>Stan naładowania</small><div class="soc">'+esc(this.value('soc',m))+'</div></div><div class="status">'+esc(this.value('charging_state',m))+'</div></div><div class="track"><span style="width:'+clamp(soc??0,0,100)+'%"></span></div><div class="metrics">'+k.map(x=>this.metric(fields[x][0],this.value(x,m))).join('')+'</div>'+this.mmetrics(m)+'<div class="notice">SOH i pojemność to wartości raportowane przez emulator/BMS, a nie niezależny pomiar.</div>';}
 bars(m){const s=m.stats,dev=this.barMode==='delta';if(!s.n)return '<h2>Wykres słupkowy</h2><div class="empty">Brak prawidłowych napięć.</div>';const lo=dev?Math.min(-2,(s.min.v-s.avg)*1000-1):Math.floor((s.min.v-.003)*1000)/1000,hi=dev?Math.max(2,(s.max.v-s.avg)*1000+1):Math.ceil((s.max.v+.003)*1000)/1000;const pos=v=>100*(v-lo)/(hi-lo),avg=dev?0:s.avg;return '<div class="between"><h2>Profil napięć · '+m.count+'S</h2><div class="controls"><button class="btn '+(!dev?'active':'')+'" data-mode="voltage">V</button><button class="btn '+(dev?'active':'')+'" data-mode="delta">Δ mV</button></div></div>'+this.mmetrics(m)+'<div class="chart"><div class="plot"><div class="yaxis">'+[hi,(hi+lo)/2,lo].map(v=>'<span>'+fmt(v,dev?1:3)+'</span>').join('')+'</div><div class="barscroll plotinner"><div style="min-width:'+Math.max(260,m.count*4)+'px"><div class="bargrp" style="--n:'+m.count+'"><div class="gridline" style="bottom:50%"></div><div class="avgline" style="bottom:'+pos(avg)+'%"></div>'+m.cells.map(c=>{const v=dev?this.delta(c,s):c.v;return '<button data-cell="'+esc(c.id)+'" data-focus="bar-'+c.n+'" class="bar '+this.classes(c,s)+'" aria-label="'+esc('Ogniwo '+c.n+': '+fmt(c.v,3)+' V')+'" title="'+esc('#'+c.n+' · '+fmt(c.v,3)+' V · '+fmt(this.delta(c,s),1)+' mV')+'"><i style="height:'+(v===null?2:dev?Math.abs(pos(v)-pos(0)):pos(v))+'%;'+(dev&&v!==null?'position:absolute;bottom:'+Math.min(pos(v),pos(0))+'%;':'')+'"></i></button>';}).join('')+'</div><div class="barlabels">'+Array.from({length:Math.min(9,m.count)},(_,i)=>'<span>'+Math.round(1+i*(m.count-1)/Math.max(1,Math.min(9,m.count)-1))+'</span>').join('')+'</div></div></div></div><div class="legend"><span class="blue">■ min.</span><span class="green">■ ogniwa</span><span class="amber">■ maks.</span><span style="color:#f5ce70">┄ średnia '+fmt(s.avg,3)+' V</span></div></div><p class="muted">Skala automatyczna, nie zaczyna się od zera w trybie V. Dotknij słupka, aby zobaczyć historię. Na telefonie wykres można przesuwać w poziomie.</p>';}
 diagnostics(m){const s=m.stats,sorted=m.cells.filter(c=>c.v!==null).sort((a,b)=>a.v-b.v);const list=ks=>'<div class="list">'+ks.map(k=>'<div class="item"><span>'+esc(fields[k][0])+'</span><b>'+esc(this.value(k,m))+'</b></div>').join('')+'</div>';const rank=arr=>'<div class="list">'+arr.map(c=>'<button class="item" data-cell="'+esc(c.id)+'"><span>Ogniwo '+c.n+'</span><b>'+fmt(c.v,3)+' V · '+fmt(this.delta(c,s),1)+' mV</b></button>').join('')+'</div>';return '<h2>Diagnostyka</h2>'+this.mmetrics(m)+list(['bms_status','emulator_status','pause_status','charging_state','limiting_factor','software_version','emulator_uptime','cpu_temp','balancing_active_cells','balancing_status','cell_voltage_delta','cell_min_voltage','cell_max_voltage','max_charge_power','max_discharge_power'])+'<h3>Ostatnie zdarzenie · '+esc(this.value('event_level',m))+'</h3><div class="event">'+esc(this.value('event',m))+'</div><h3>Najniższe napięcia chwilowe</h3>'+rank(sorted.slice(0,8))+'<h3>Najwyższe napięcia chwilowe</h3>'+rank(sorted.slice(-8).reverse())+'<div class="notice">Brak odczytu: '+(m.count-s.n)+' / '+m.count+'. Liczba balansowanych ogniw nie określa ich numerów. Napięcie chwilowe nie jest pomiarem kondycji ogniwa.</div>';}
 settings(m){return '<h2>Konfiguracja</h2>'+this.sourcePicker(m)+'<div class="notice">Liczba ogniw: '+m.count+' ('+esc(m.source)+'). Wykryte indeksy do: '+m.known+'. Ustawienia trwałe znajdziesz w edytorze karty HA. Wybór źródła tutaj jest tymczasowy.</div><div class="list">'+[['Kolumny',this.cfg.columns],['Jednostka',this.cfg.cell_unit],['Tolerancja średniej',this.cfg.tolerance_mv+' mV'],['Odchylenie ostrzegawcze',this.cfg.warning_mv+' mV'],['Duże odchylenie',this.cfg.critical_mv+' mV'],['Historia domyślna',this.cfg.history_days+' dni']].map(([k,v])=>'<div class="item"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')+'</div><p class="muted">Kolory pokazują odchylenia od średniej, nie granice bezpieczeństwa ogniw. Karta tylko odczytuje dane HA.</p>';}
 history(m){
  if(!this.selected)this.selected=m.cells[0]?.id||'';
  const c=m.cells.find(x=>x.id===this.selected),k=this.selected.slice(m.prefix.length),f=fields[k];
  const options=m.cells.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===this.selected?'selected':'')+'>Ogniwo '+String(x.n).padStart(2,'0')+'</option>').join('');
  const other=histories.filter(x=>this.state(x,m)).map(x=>'<option value="'+esc(m.prefix+x)+'" '+(m.prefix+x===this.selected?'selected':'')+'>'+esc(fields[x][0])+'</option>').join('');
  const presets=[['24h','24 h'],['7d','7 dni'],['30d','30 dni'],['90d','90 dni']];
  return '<div class="between"><h2>'+esc(c?'Ogniwo '+c.n+' · historia':f?.[0]||'Historia')+'</h2><button class="btn" data-tab="cells">← Mapa</button></div><label>Źródło wykresu<select data-history-select><optgroup label="Ogniwa">'+options+'</optgroup><optgroup label="Parametry baterii">'+other+'</optgroup></select></label>'+(c?'<div class="metrics">'+this.metric('Aktualne',fmt(c.v,3)+' V')+this.metric('Od średniej',fmt(this.delta(c,m.stats),1)+' mV')+'</div>':'')+'<div class="controls">'+presets.map(([r,l])=>'<button class="btn '+(this.range===r?'active':'')+'" data-range="'+r+'">'+l+'</button>').join('')+'<button class="btn" data-reload>Odśwież</button></div><div class="form"><label>Od<input data-from type="datetime-local" value="'+esc(this.from)+'"></label><label>Do<input data-to type="datetime-local" value="'+esc(this.to)+'"></label></div><div class="controls"><button class="btn '+(this.range==='custom'?'active':'')+'" data-custom>Pokaż własny zakres</button></div>'+(this.loading?'<div class="empty" role="status">Pobieranie historii…</div>':this.error?'<div class="notice" role="alert">'+esc(this.error)+'</div>':this.data?.id===this.selected?this.historyChart(this.data):'<div class="empty">Wybierz zakres lub odśwież.</div>')+'<p class="muted">Dane z Recorder HA. Zakres zależy od czasu przechowywania; brak danych nie jest równoznaczny z zerem.</p>';
 }
 historyChart(d){
  const valid=d.rows.filter(p=>p.v!==null&&!p.synthetic);
  if(!valid.length)return '<div class="empty">Brak zapisanych wartości w tym okresie.</div>';
  let min=Infinity,max=-Infinity,sum=0;for(const p of valid){min=Math.min(min,p.v);max=Math.max(max,p.v);sum+=p.v;}
  const pad=Math.max((max-min)*.09,d.unit==='V'?.001:Math.max(Math.abs(min)*.002,.01)),lo=min-pad,hi=max+pad,L=64,R=16,T=12,B=32,W=680,H=220;
  const x=t=>L+clamp((t-d.start)/(d.end-d.start),0,1)*(W-L-R),y=v=>T+(1-(v-lo)/(hi-lo))*(H-T-B);
  // Recorder states are step values; unknown/unavailable break the trace.
  // Limit path complexity with an extrema-preserving time-bucket sample.
  let segments=[],seg=[];for(const p of d.rows){if(p.v===null){if(seg.length)segments.push(seg);seg=[];}else seg.push(p);}if(seg.length)segments.push(seg);
  const reduce=a=>{if(a.length<=1400)return a;const bins=new Map();for(const p of a){const b=Math.floor((p.t-d.start)/(d.end-d.start)*650);let q=bins.get(b);if(!q)bins.set(b,{first:p,last:p,min:p,max:p});else{q.last=p;if(p.v<q.min.v)q.min=p;if(p.v>q.max.v)q.max=p;}}return [...bins.values()].flatMap(q=>[...new Set([q.first,q.min,q.max,q.last])].sort((a,b)=>a.t-b.t));};
  const paths=segments.map(a=>{const ps=reduce(a);let path='M'+x(ps[0].t).toFixed(2)+' '+y(ps[0].v).toFixed(2);for(let i=1;i<ps.length;i++)path+=' H'+x(ps[i].t).toFixed(2)+' V'+y(ps[i].v).toFixed(2);return '<path class="chartline" d="'+path+'"/>'+(ps.length===1?'<circle cx="'+x(ps[0].t)+'" cy="'+y(ps[0].v)+'" r="3" fill="#65dac0"/>':'');}).join('');
  const digits=d.unit==='V'?3:2,axis=Array.from({length:5},(_,i)=>{const v=hi-i*(hi-lo)/4,yy=y(v);return '<line class="chartgrid" x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'"/><text class="axistext" x="'+(L-5)+'" y="'+(yy+3)+'" text-anchor="end">'+fmt(v,digits)+'</text>';}).join('');
  const ticks=Array.from({length:3},(_,i)=>{const t=d.start+i*(d.end-d.start)/2;return '<text class="axistext" x="'+x(t)+'" y="'+(H-9)+'" text-anchor="'+['start','middle','end'][i]+'">'+esc(timeLabel(t,true))+'</text>';}).join('');
  return '<div class="metrics">'+this.metric('Minimum',fmt(min,digits)+' '+d.unit)+this.metric('Maksimum',fmt(max,digits)+' '+d.unit)+this.metric('Średnia próbek',fmt(sum/valid.length,digits)+' '+d.unit)+this.metric('Próbki',fmt(valid.length))+'</div><div class="chart"><svg viewBox="0 0 '+W+' '+H+'" data-chart role="img" aria-label="Historia wartości w czasie">'+axis+ticks+paths+'<line class="cross" data-cross x1="0" x2="0" y1="'+T+'" y2="'+(H-B)+'" visibility="hidden"/></svg><div class="history-info muted" data-tooltip>'+esc(timeLabel(d.start)+' – '+timeLabel(d.end))+'</div></div><p class="muted">Średnia arytmetyczna zapisanych próbek (nie średnia ważona czasem). Wykres korzysta z rzeczywistych znaczników czasu.</p>';
 }
 bind(m){
  const r=this.shadowRoot;
  r.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{this.tab=b.dataset.tab;if(this.tab==='history'){if(!this.selected)this.selected=m.cells[0]?.id;if(!this.data||this.data.id!==this.selected)this.load();else this.render();}else this.render();});
  r.querySelectorAll('[data-cell]').forEach(b=>b.onclick=()=>{this.selected=b.dataset.cell;this.tab='history';this.range=this.defaultRange();this.load();});
  r.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{this.barMode=b.dataset.mode;this.render();});
  r.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{this.range=b.dataset.range;this.load();});
  r.querySelector('[data-reload]')?.addEventListener('click',()=>this.load());
  r.querySelector('[data-custom]')?.addEventListener('click',()=>{this.from=r.querySelector('[data-from]').value;this.to=r.querySelector('[data-to]').value;this.range='custom';this.load();});
  r.querySelector('[data-history-select]')?.addEventListener('change',e=>{this.selected=e.target.value;this.range=this.defaultRange();this.load();});
  r.querySelector('[data-source]')?.addEventListener('change',e=>{this.runtimePrefix=e.target.value;this.cfg.entity_prefix='auto';this.selected='';this.data=null;this.token++;this.loading=false;this.error='';this.tab='cells';this.render();});
  r.querySelectorAll('input,select').forEach(el=>el.addEventListener('blur',()=>{if(this._pending){this._pending=false;setTimeout(()=>{if(!this.shadowRoot.activeElement?.matches('input,select'))this.render();},0);}}));
  r.querySelectorAll('[data-from],[data-to]').forEach(el=>{el.addEventListener('input',()=>{this.from=r.querySelector('[data-from]').value;this.to=r.querySelector('[data-to]').value;});});
  const svg=r.querySelector('[data-chart]');if(svg&&this.data){const d=this.data;svg.addEventListener('pointermove',e=>{const box=svg.getBoundingClientRect(),px=(e.clientX-box.left)/box.width*680,t=d.start+clamp((px-64)/600,0,1)*(d.end-d.start);let a=0,b=d.rows.length;while(a<b){const mid=(a+b)>>1;if(d.rows[mid].t<=t)a=mid+1;else b=mid;}const p=d.rows[Math.max(0,a-1)];if(!p)return;const line=r.querySelector('[data-cross]'),x=64+clamp((t-d.start)/(d.end-d.start),0,1)*600;line.setAttribute('x1',x);line.setAttribute('x2',x);line.setAttribute('visibility','visible');r.querySelector('[data-tooltip]').textContent=timeLabel(p.t)+' · '+fmt(p.v,d.unit==='V'?3:2)+' '+d.unit;});}
 }
 async load(){
  const m=this.model(),id=this.selected||m.cells[0]?.id;if(!id||!this._hass)return;
  this.selected=id;let end=Date.now(),start=end-(this.range==='24h'?1:parseInt(this.range,10)||7)*DAY;
  if(this.range==='custom'){start=Date.parse(this.from);end=Date.parse(this.to);}
  else{this.from=localDate(start);this.to=localDate(end);}
  const token=++this.token;this.error='';this.data=null;this.loading=false;
  if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end||end-start>366*DAY){this.error='Wybierz poprawny przedział czasu (maksymalnie 366 dni).';this.render();return;}
  this.loading=true;this.render();
  try{
   const path='history/period/'+encodeURIComponent(new Date(start).toISOString())+'?filter_entity_id='+encodeURIComponent(id)+'&end_time='+encodeURIComponent(new Date(end).toISOString())+'&minimal_response&no_attributes';
   const result=await this._hass.callApi('GET',path);
   if(token!==this.token)return;
   const source=this._hass.states?.[id],isCell=m.cells.some(c=>c.id===id),k=id.slice(m.prefix.length);
   const unit=isCell?'V':source?.attributes?.unit_of_measurement??fields[k]?.[1]??'';
   const raw=Array.isArray(result?.[0])?result[0]:[];
   const rows=raw.map(p=>({t:Date.parse(p.last_changed||p.last_updated),v:isCell?voltage(p.state,source?.attributes?.unit_of_measurement,this.cfg.cell_unit):number(p.state)})).filter(p=>Number.isFinite(p.t)&&p.t<=end).sort((a,b)=>a.t-b.t);
   // Initial state may predate the range; clip to the requested boundary.
   const before=rows.filter(p=>p.t<start).at(-1);const clipped=rows.filter(p=>p.t>=start);if(before&&(!clipped.length||clipped[0].t>start))clipped.unshift({...before,t:start});
   // Hold the final known state only through now, never into the future.
   const last=clipped.at(-1),until=Math.min(end,Date.now());
   if(last&&last.t<until)clipped.push({...last,t:until,synthetic:true});
   this.data={id,start,end,unit,rows:clipped};
  }catch(e){if(token===this.token)this.error='Nie udało się pobrać historii z Home Assistant. Sprawdź Recorder i uprawnienia użytkownika.';}
  finally{if(token===this.token){this.loading=false;this.render();}}
 }
}
class BatteryMonitorProEditor extends HTMLElement{
 constructor(){super();this.attachShadow({mode:'open'});this.cfg={...defaults};}
 setConfig(c){this.cfg={...defaults,...c};this.render();}
 set hass(h){this._hass=h;const s=JSON.stringify([...groups(h.states).keys()]);if(s!==this.sig){this.sig=s;this.render();}}
 render(){const c=this.cfg,opts=[...groups(this._hass?.states).keys()];const select=(key,items)=>'<select data-key="'+key+'">'+items.map(([v,l])=>'<option value="'+esc(v)+'" '+(String(c[key])===String(v)?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select>';const input=(key,type='text',extra='')=>'<input data-key="'+key+'" type="'+type+'" value="'+esc(c[key])+'" '+extra+'>';const label=(s,html)=>'<label>'+s+html+'</label>';
 this.shadowRoot.innerHTML='<style>'+css+'</style><div class="editor">'+label('Nazwa karty',input('title'))+label('Źródło danych',select('entity_prefix',[['auto','Automatycznie (gdy jeden emulator)'],...Array.from(new Set([...opts,...(c.entity_prefix!=='auto'?[c.entity_prefix]:[])])).map(p=>[p,p.replace(PREFIX,'')])]))+label('Liczba ogniw (auto lub liczba)',input('cell_count'))+label('Kolumny (auto lub liczba 1–24)',input('columns'))+label('Jednostka napięcia',select('cell_unit',[['auto','Automatycznie'],['V','V'],['mV','mV']]))+label('Domyślna zakładka',select('default_tab',Object.entries(labels)))+label('Domyślna historia (dni)',input('history_days','number','min="1" max="365"'))+label('Tolerancja średniej (mV)',input('tolerance_mv','number','min="0" step="0.5"'))+label('Odchylenie ostrzegawcze (mV)',input('warning_mv','number','min="0" step="1"'))+label('Duże odchylenie (mV)',input('critical_mv','number','min="0" step="1"'))+'<small>Ustawienia zmieniają wyłącznie widok karty.</small></div>';
 this.shadowRoot.querySelectorAll('[data-key]').forEach(el=>el.addEventListener('change',()=>{const k=el.dataset.key;let v=el.value.trim();if(['columns','cell_count'].includes(k)){if(v!=='auto'){const n=number(v),max=k==='columns'?24:2048;if(!Number.isInteger(n)||n<1||n>max){el.setCustomValidity('Wpisz auto lub liczbę w podanym zakresie');el.reportValidity();return;}v=n;}}else if(el.type==='number'){let n=number(v);if(n===null||n<0||!el.checkValidity()){el.reportValidity();return;}v=n;}el.setCustomValidity('');this.cfg={...this.cfg,[k]:v};this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:this.cfg},bubbles:true,composed:true}));}));
 }
}
if(!customElements.get(TAG))customElements.define(TAG,BatteryMonitorPro);
if(!customElements.get(TAG+'-editor'))customElements.define(TAG+'-editor',BatteryMonitorProEditor);
window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type===TAG))window.customCards.push({type:TAG,name:'Battery Monitor Pro',description:'Mapa ogniw, wykres, historia i diagnostyka Battery Emulator',preview:true});
})();

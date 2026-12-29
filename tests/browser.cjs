const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
require('node:fs').mkdirSync('images',{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:920,height:1150},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.route('http://battery-monitor.test/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
 await page.goto('http://battery-monitor.test/');
 await page.setContent('<body style="margin:0;padding:16px;background:#0b1417"><div style="max-width:880px;margin:auto" id="root"></div></body>');
 await page.addScriptTag({path:path.resolve('battery-monitor-pro.js')});
 await page.evaluate(()=>{
 const p='sensor.battery_emulator_f5bc_',states={};
 const add=(k,state,unit)=>states[p+k]={state:String(state),attributes:{unit_of_measurement:unit}};
 for(let i=1;i<=96;i++)add('battery_voltage_cell'+i,i===7?4.024:i===65?4.045:4.04+(i%5)*.001,'V');
 const data={event:'BATTERY_FULL Battery is fully charged',cell_voltage_delta:21,soc:100,battery_voltage:388,soc_real:100,total_capacity:50000,state_of_health:99,remaining_capacity:50000,temperature_min:8,remaining_capacity_real:50000,temperature_max:9,max_discharge_power:15000,stat_batt_power:0,max_charge_power:0,battery_current:0,balancing_active_cells:0,cell_max_voltage:4.045,balancing_status:'Ready',cell_min_voltage:4.024,charging_state:'Idle',limiting_factor:'Idle',bms_status:'ACTIVE',pause_status:'RUNNING',event_level:'EVENT_LEVEL_DEBUG',emulator_status:'OK',emulator_uptime:3312,cpu_temp:'unknown',software_version:'v13.8.0'};
 for(const [k,v] of Object.entries(data))add(k,v);
 window.states=states;window.calls=[];
 window.hass={states,user:{id:"test-browser",is_admin:true},callApi:async(method,url)=>{window.calls.push({method,url});const start=Date.parse(decodeURIComponent(url.split('/')[2].split('?')[0]));const end=Date.parse(new URLSearchParams(url.split('?')[1]).get('end_time'));return [[...Array.from({length:36},(_,i)=>({last_changed:new Date(start+(end-start)*i/36).toISOString(),state:i===12?'unavailable':String(Number(states[new URLSearchParams(url.split('?')[1]).get('filter_entity_id')]?.state)*(1+Math.sin(i/3)*.001))}))]];}};
 const card=document.createElement('battery-monitor-pro');card.setConfig({type:'custom:battery-monitor-pro'});document.querySelector('#root').append(card);card.hass=window.hass;
 });
 const card=page.locator('battery-monitor-pro');const cell=card.locator('.cell');
 assert.equal(await cell.count(),96);
 assert.equal(await card.locator('.shell').getAttribute('data-bmp-version'),'2.0.3');
 assert.match(await card.locator('.sub').textContent(),/v2\.0\.3/);
 assert.equal(await card.locator('nav button').count(),6);
 // Check actual geometry, not only markup. Simulate several narrow phones.
 for(const width of [320,360,390,430,920]){
  await page.setViewportSize({width,height:900});
  const layout=await card.evaluate(el=>{
   const r=el.shadowRoot,tiles=[...r.querySelectorAll('.cell')],grid=r.querySelector('.cells');
   const rect=t=>t.getBoundingClientRect(),rows=new Set(tiles.map(t=>Math.round(rect(t).top))).size;
   return {cols:getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length,rows,
    maxHeight:Math.max(...tiles.map(t=>rect(t).height)),
    compact:tiles.every(t=>{const [top,v]=t.children, [id,arrow]=top.children;
    return t.children.length===2&&Math.abs(rect(id).top-rect(arrow).top)<3&&rect(v).top>=rect(top).bottom-1&&rect(v).right<=rect(t).right+1&&rect(v).left>=rect(t).left-1;
    }),stats:getComputedStyle(r.querySelector('.metrics')).gridTemplateColumns.split(/\s+/).length};
  });
  assert.equal(layout.cols,8,JSON.stringify(layout));assert.equal(layout.rows,12);
  assert.equal(layout.compact,true,JSON.stringify(layout));assert.equal(layout.stats,4);
  assert.ok(layout.maxHeight<=40,JSON.stringify(layout));
 }
 await page.setViewportSize({width:920,height:1150});
 assert.equal(await cell.nth(6).locator('.dir').textContent(),'↓');
 assert.equal(await cell.nth(64).locator('.dir').textContent(),'↑');
 assert.equal(await cell.nth(6).locator('.v').textContent(),'4,024');
 await page.screenshot({path:'images/cells.png',fullPage:true});
 await card.locator('[data-tab="bars"]').click();
 assert.equal(await card.locator('.bar').count(),96);
 await page.screenshot({path:'images/bars.png',fullPage:true});
 await card.locator('[data-mode="delta"]').click();assert.equal(await card.locator('.bar').count(),96);
 await card.locator('.bar').nth(6).click();
 await card.locator('[data-chart]').waitFor();
 let calls=await page.evaluate(()=>window.calls);
 assert.match(calls.at(-1).url,/cell7/);
 const duration=u=>Date.parse(new URLSearchParams(u.split('?')[1]).get('end_time'))-Date.parse(decodeURIComponent(u.split('/')[2].split('?')[0]));
 assert.equal(duration(calls.at(-1).url),7*86400000);
 for(const [range,hours] of [['1h',1],['8h',8]]){await card.locator('[data-range="'+range+'"]').click();await card.locator('[data-chart]').waitFor();calls=await page.evaluate(()=>window.calls);assert.equal(duration(calls.at(-1).url),hours*3600000);}
 await card.locator('[data-range="30d"]').click();await card.locator('[data-chart]').waitFor();
 calls=await page.evaluate(()=>window.calls);assert.equal(duration(calls.at(-1).url),30*86400000);
 await card.locator('[data-from]').fill('2026-12-20T12:00');await card.locator('[data-to]').fill('2026-12-25T12:00');await card.locator('[data-custom]').click();await card.locator('[data-chart]').waitFor();
 calls=await page.evaluate(()=>window.calls);assert.equal(duration(calls.at(-1).url),5*86400000);
 await page.screenshot({path:'images/history.png',fullPage:true});
 await card.locator('nav [data-tab="summary"]').click();assert.match(await card.locator('.soc').textContent(),/100/);
 assert.equal(await card.locator('[data-history-target]').count(),17);
 assert.doesNotMatch(await card.locator('main').textContent(),/Balansowane ogniwa/);
 for(const key of ['soc','battery_voltage','total_capacity','__average_cell_voltage','cell_min_voltage','cell_max_voltage','cell_voltage_delta']){
  await card.locator('[data-history-target="sensor.battery_emulator_f5bc_'+key+'"]').click();
  await card.locator('main [data-tab="summary"]').waitFor();
  await card.locator('[data-chart]').waitFor();
  const url=(await page.evaluate(()=>window.calls)).at(-1).url;
  assert.equal(new URLSearchParams(url.split('?')[1]).get('filter_entity_id'),'sensor.battery_emulator_f5bc_'+(key==='__average_cell_voltage'?'battery_voltage':key));
  await card.locator('[data-range="1h"]').click();await card.locator('[data-chart]').waitFor();
  if(key==='total_capacity')assert.match(await card.locator('main').textContent(),/kWh/);
  if(key==='__average_cell_voltage')assert.match(await card.locator('main').textContent(),/Historia szacunkowa/);
  await card.locator('main [data-tab="summary"]').click();
 }
 await page.screenshot({path:'images/summary.png',fullPage:true});
 await card.locator('[data-tab="diagnostics"]').click();assert.match(await card.locator('main').textContent(),/BATTERY_FULL/);
 assert.match(await card.locator('main').textContent(),/55 min 12 s/);
 assert.equal(await card.locator('nav [data-tab="special"]').count(),0);
 await card.locator('nav [data-tab="settings"]').click();
 assert.match(await card.locator('main').textContent(),/Korekta zużytej pojemności BMS/);
 assert.match(await card.locator('main').textContent(),/Wersja karty: 2\.0\.3/);
 assert.match(await card.locator('main').textContent(),/Brak wykrytej encji/);
 assert.equal(await card.locator('[data-ah-write]').isDisabled(),true);
 assert.equal(await card.locator('[data-ah-input]').isDisabled(),true);
 assert.equal(await card.locator('[data-ah-clear]').count(),0);
 assert.match(await card.locator('main').textContent(),/96/);
 await card.locator('[data-pref="columns"]').fill('12');
 await card.locator('[data-pref-form] button[type="submit"]').click();assert.match(await card.locator('main').textContent(),/Ustawienia zapisane/);
 await page.evaluate(()=>{const old=document.querySelector('battery-monitor-pro');const c=document.createElement('battery-monitor-pro');old.replaceWith(c);c.setConfig({type:'custom:battery-monitor-pro'});c.hass=window.hass;});
 assert.match(await card.locator('main').textContent(),/12 × 8/);
 await card.locator('[data-tab="settings"]').click();await card.locator('[data-pref-reset]').click();assert.match(await card.locator('main').textContent(),/Przywrócono/);

 await card.locator('[data-tab="cells"]').click();
 await page.evaluate(()=>{window.states['sensor.battery_emulator_f5bc_battery_voltage_cell96'].state='unavailable';document.querySelector('battery-monitor-pro').hass={...window.hass};});
 assert.equal(await cell.count(),96);assert.equal(await card.locator('.missing').count(),1);
 await page.setViewportSize({width:390,height:900});await page.screenshot({path:'images/mobile.png',fullPage:true});
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false);
 await page.evaluate(()=>{const e=document.createElement('battery-monitor-pro-editor');e.setConfig({type:'custom:battery-monitor-pro'});e.hass=window.hass;window.changed=null;e.addEventListener('config-changed',ev=>window.changed=ev.detail.config);document.body.append(e);});
 await page.locator('battery-monitor-pro-editor [data-key="columns"]').fill('12');await page.locator('battery-monitor-pro-editor [data-key="columns"]').press('Tab');
 assert.equal(await page.evaluate(()=>window.changed.columns),12);
 assert.deepEqual(errors,[]);
 console.log('PASS: 96 cells, arrows, bars, history default and custom, all tabs, unavailable cell, mobile, editor, no JS page errors.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});

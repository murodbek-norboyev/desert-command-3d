import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createBattle} from './engine.generated.mjs'
const pair=[{slot:7,side:0},{slot:3,side:1}]
const start=(players=pair)=>createBattle(players,{level:1})
function step(m,n){while(n-->0)m.step()}
test('Only owned units accept commands and opposing units are hidden',()=>{
 const m=start()
 assert.equal(m.snapshot(0).units.length,2)
 const id=m.snapshot(1).units[1].id
 m.action(0,{kind:'build',ids:[id],p:{x:332,y:900},t:2})
 m.action(1,{kind:'train',ids:[id],t:5})
 step(m,4)
 for(let f of [0,1])assert.equal(m.snapshot(f).money,5000)
})
test('Economies, queue refunds, construction and truck income',()=>{
 const m=start()
 const [hq,dozer]=m.snapshot(0).units
 m.action(0,{kind:'train',t:1,ids:[hq.id]})
 assert.equal(m.snapshot(0).money,4500)
 m.action(0,{kind:'cancel',ids:[hq.id]})
 m.action(0,{kind:'build',ids:[dozer.id],p:{x:332,y:900},t:2})
 assert.equal(m.snapshot(0).money,4100)
 step(m,520)
 assert(m.snapshot(0).units.some(u=>u.t===4))
 assert(m.snapshot(0).money>4100)
 assert.equal(m.snapshot(1).money,5000)
})
test('Teams share vision and side zero can win',()=>{
 const m=start([...pair,{side:0,slot:4}])
 assert.equal(m.snapshot(0).units.length,4)
 m.forfeit(1);m.step()
 assert.equal(m.snapshot(0).end,'0')
 assert(m.ended)
})
test('Seven enemies, server AI, cooldowns and manual movement',()=>{
 const m=start(Array.from({length:8},(_,i)=>({side:i,color:i,slot:i,bot:i>1})))
 const d=m.snapshot(1).units[1]
 m.action(1,{kind:'move',ids:[d.id],p:{x:d.x-130,y:d.y}})
 assert.ok(m.action(1,{kind:'strike',t:7,p:d}))
 step(m,430)
 let state=m.snapshot(1)
 assert.equal(state.teams.length,8)
 assert.notEqual(state.units[1].x,d.x)
 assert.doesNotThrow(()=>JSON.stringify(state))
})

import {spawn} from 'node:child_process'
import {once} from 'node:events'
import WebSocket from 'ws'

test('Eight seats start together, share chat, reconnect and reject a ninth player', {timeout:12000}, async t=>{
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',HOST:'127.0.0.1',CLIENT_ORIGIN:''},stdio:['ignore','pipe','inherit']})
 const sockets=[]
 t.after(()=>{for(let s of sockets)s.terminate();child.kill()})
 const [stdout]=await once(child.stdout,'data')
 const port=stdout.toString().match(/port (\d+)/)[1]
 async function connect(){
  const ws=new WebSocket('ws://127.0.0.1:'+port+'/ws')
  sockets.push(ws)
  ws.sendPacket=m=>ws.send(JSON.stringify(m))
  ws.waitFor=fn=>new Promise(resolve=>{
   const listener=buf=>{const m=JSON.parse(buf);if(fn(m)){ws.off('message',listener);resolve(m)}}
   ws.on('message',listener)
  })
  await once(ws,'open');return ws
 }
 let code,token
 for(let i=0;i<8;i++){
  const ws=await connect()
  let seat=ws.waitFor(m=>m.type==='seat')
  ws.sendPacket({type:i?'join':'create',name:'P'+i,code})
  let ticket=await seat
  assert.equal(ticket.index,i)
  code=ticket.code;token=ticket.token
  ws.sendPacket({type:'ready',ready:true})
 }
 const host=sockets[0]
 const extra=await connect()
 const rejected=extra.waitFor(m=>m.type==='error')
 extra.sendPacket({type:'join',code});await rejected
 const received=host.waitFor(m=>m.type==='chat')
 sockets[7].sendPacket({type:'chat',text:'hello'})
 assert.equal((await received).name,'P7')
 let states=sockets.slice(0,8).map(ws=>ws.waitFor(m=>m.type==='state'))
 host.sendPacket({type:'start'})
 const all=await Promise.all(states)
 assert.equal(new Set(all.map(m=>m.time)).size,1)
 assert.equal(new Set(all.map(m=>m.units.find(u=>!u.t).id)).size,8)
 const gone=host.waitFor(m=>m.type==='chat'&&m.name==='Server')
 sockets[7].close();await gone
 const back=await connect(),state=back.waitFor(m=>m.type==='state')
 back.sendPacket({type:'resume',code,token})
 assert.equal((await state).units[0].id,all[7].units[0].id)
})

test('Allied tank and base are visible but control, wallet and production stay private',()=>{
 const m=start([...pair,{slot:4,side:0,color:5,army:3}])
 let a=m.snapshot(0),ally=m.snapshot(2)
 assert.equal(a.teams[2].army,3)
 assert.equal(a.teams[2].color,5)
 assert(a.units.some(v=>v.t===0&&v.f===2))
 const worker=ally.units.find(v=>v.f===2&&v.t===1)
 m.action(0,{kind:'move',ids:[worker.id],p:{x:200,y:200}})
 m.step()
 assert.equal(m.snapshot(2).units.find(v=>v.id===worker.id).x,worker.x)
 assert.equal(m.action(0,{kind:'transfer',t:2}),undefined)
 assert.equal(m.snapshot(0).money,4500)
 assert.equal(m.snapshot(2).money,5500)
 assert(m.action(0,{kind:'transfer',t:1}))
 let ok=false
 for(let dx of [-190,190,240,-240]){
  let p={x:worker.x+dx,y:worker.y-100}
  if(!m.action(2,{kind:'build',ids:[worker.id],t:3,p})){ok=true;break}
 }
 assert(ok);step(m,420)
 let factory=m.snapshot(2).units.find(v=>v.t===3)
 assert.equal(factory.construction,0)
 m.action(2,{kind:'train',ids:[factory.id],t:5})
 assert.equal(m.snapshot(0).units.find(v=>v.id===factory.id).queue,undefined)
 step(m,150)
 assert(m.snapshot(0).units.some(v=>v.f===2&&v.t===5))
 assert(!m.snapshot(1).units.some(v=>v.f===2))
 assert(m.snapshot(-1).units.some(v=>v.f===2&&v.t===5))
})
test('Server validates rank, drone sight and cooldown independently of clients',()=>{
 let m=start()
 const p={x:1600,y:1600}
 assert(m.action(0,{kind:'power',t:7,p}))
 assert.equal(m.action(0,{kind:'power',t:0,p}),undefined)
 assert(m.action(0,{kind:'power',t:0,p}))
 step(m,2)
 assert(m.snapshot(0).units.some(v=>v.t===29))
 assert(!m.snapshot(1).units.some(v=>v.t===29))
 step(m,290)
 assert(!m.snapshot(0).units.some(v=>v.t===29))
 assert(!m.snapshot(0).teams[0].lost)
})

test('Private rooms, color reservation, teams, spectator and signals', {timeout:12000},async t=>{
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',HOST:'127.0.0.1',CLIENT_ORIGIN:''},stdio:['ignore','pipe','inherit']})
 const peers=[]
 t.after(()=>{for(const ws of peers)ws.terminate();child.kill()})
 const [line]=await once(child.stdout,'data')
 const port=line.toString().match(/port (\d+)/)[1]
 async function connect(){
  let ws=new WebSocket('ws://127.0.0.1:'+port+'/ws')
  peers.push(ws);await once(ws,'open')
  ws.post=data=>ws.send(JSON.stringify(data))
  ws.wait=kind=>new Promise(resolve=>{
   function read(data){let m=JSON.parse(data);if(m.type===kind){ws.off('message',read);resolve(m)}}
   ws.on('message',read)
  })
  ws.ask=(data,kind)=>{let result=ws.wait(kind);ws.post(data);return result}
  return ws
 }
 const a=await connect(),b=await connect(),c=await connect(),viewer=await connect()
 let pass='test-room',team=await a.ask({type:'create',pass,name:'A',color:4,army:9},'seat'),code=team.code
 assert.equal((await b.ask({type:'list'},'rooms')).rooms.length,0)
 await b.ask({type:'join',pass,name:'B',code},'seat')
 await c.ask({type:'join',pass,name:'C',code},'seat')
 await b.ask({type:'choose',key:'color',value:4},'error')
 let lobby
 await b.ask({type:'choose',key:'side',value:0},'lobby')
 await b.ask({type:'choose',key:'army',value:11},'lobby')
 b.post({type:'choose',key:'army',value:12})
 let allReady=new Promise(resolve=>a.on('message',data=>{
  let m=JSON.parse(data);if(m.type==='lobby'&&m.people.every(p=>p.ready))resolve(m)
 }))
 for(let ws of [a,b,c])ws.post({type:'ready',ready:true})
 lobby=await allReady
 assert.deepEqual(lobby.people.map(p=>p.army),[9,11,0])
 assert.equal(lobby.people[1].side,lobby.people[0].side)
 assert.notEqual(lobby.people[0].color,lobby.people[1].color)
 await a.ask({type:'start'},'start')
 const denied=await connect()
 await denied.ask({type:'watch',code,pass:'wrong'},'error')
 const full=await viewer.ask({type:'watch',code,pass},'state')
 assert.equal(full.units.length,6)
 assert.deepEqual(full.teams.map(t=>t.army),[9,11,0])
 let leak=false
 c.on('message',data=>{if(['chat','signal'].includes(JSON.parse(data).type))leak=true})
 let chat=b.wait('chat'),ping=b.wait('signal')
 a.post({type:'chat',team:true,text:'hi'});a.post({type:'signal',x:200,y:300})
 assert.equal((await chat).text,'hi')
 assert.equal((await ping).x,200)
 viewer.post({type:'command',kind:'destroy',ids:[1]})
 assert.equal((await c.wait('state')).units.length,2)
 assert.equal((await a.wait('state')).units.length,4)
 assert.equal(leak,false)
})

test('All twelve armies apply their own builder prices, production and refunds',()=>{
 const costs=new Set(),health=new Set()
 for(let army=0;army<12;army++){
  const m=start([{...pair[0],army},pair[1]])
  const [hq,worker]=m.snapshot(0).units
  health.add(hq.h)
  const train={kind:'train',t:1,ids:[hq.id]}
  m.action(0,train)
  const price=5000-m.snapshot(0).money
  assert.ok(price>0);costs.add(price)
  m.action(0,{kind:'cancel',ids:[hq.id]})
  assert.equal(m.snapshot(0).money,5000)
  m.action(0,train);step(m,210)
  const created=m.snapshot(0).units.filter(u=>u.t===1)
  assert.equal(created.length,2)
  assert.equal(created[1].h,worker.h)
  assert.equal(m.snapshot(0).money,5000-price)
 }
 assert.ok(costs.size>3&&health.size>3)
})

test('Heavy bombers require an airfield, and can be ordered after construction',()=>{
 const m=start()
 const [hq,builder]=m.snapshot(0).units
 m.action(0,{kind:'train',t:34,ids:[hq.id]})
 assert.equal(m.snapshot(0).money,5000)
 m.action(0,{kind:'build',ids:[builder.id],p:{x:332,y:900},t:9})
 step(m,540)
 const strip=m.snapshot(0).units.find(u=>u.t===9)
 assert.equal(strip.construction,0)
 m.action(0,{kind:'train',t:33,ids:[strip.id]})
 assert.deepEqual(m.snapshot(0).units.find(u=>u.t===9).queue,[33])
 step(m,450)
 assert.equal(m.snapshot(0).units.find(u=>u.t===33).fuel,1)
})

test('Superweapon initial timers belong to the selected player',()=>{
 const m=start([pair[0],{...pair[1],army:3}])
 assert.deepEqual(m.snapshot(0).cd,[85,115])
 assert.deepEqual(m.snapshot(1).cd,[85*.72,115*.72])
})

test('Paid USA mobile scan shares vision until the vehicle is lost',()=>{
 const m=createBattle([{slot:7,side:0,army:0},{slot:1,side:0,army:4},{slot:3,side:2,army:9}],{level:1})
 const state=()=>m.snapshot(0)
 const [h,d]=state().units
 function wait(n){for(let i=0;i<n;i++)m.step()}
 function build(t){
  for(let a=0;a<7;a+=.3){
  const p={x:h.x+240*Math.cos(a),y:h.y+240*Math.sin(a)}
  if(!m.action(0,{kind:'build',ids:[d.id],t,p}))break
  }
  wait(800)
  return state().units.find(v=>v.f===0&&v.t===t)
 }
 assert.equal(build(18).construction,0)
 wait(11000)
 const b=build(32)
 assert.equal(b.construction,0)
 m.action(0,{kind:'train',ids:[b.id],t:35})
 wait(1500)
 const van=state().units.find(u=>u.t===35),before=state().money
 const scan={kind:'scan',ids:[van.id]}
 const revealed=f=>m.snapshot(f).units.some(u=>u.f===2)
 assert(!revealed(0)&&!revealed(1))
 assert.ok(m.action(1,scan))
 assert.equal(m.action(0,scan),undefined)
 assert.ok(m.action(0,scan))
 assert.equal(state().money,before-5000)
 wait(400)
 assert(revealed(0)&&revealed(1))
 assert(!m.snapshot(2).units.some(u=>u.f===0))
 m.forfeit(0);wait(1)
 assert(!revealed(1))
})

for(const [t,field,name] of [[23,3,'tank'],[12,9,'fighter']]){
 test('A moving '+name+' returns HQ fire without losing its destination',()=>{
  const m=start([{slot:0,side:0,army:0},{slot:1,side:1,army:0}])
  const unit=type=>m.snapshot(0).units.find(u=>u.t===type&&u.f===0)
  const builder=unit(1)
  m.action(0,{kind:'build',ids:[builder.id],p:{x:builder.x+140,y:builder.y},t:field})
  step(m,500)
  m.action(0,{kind:'train',ids:[unit(field).id],t})
  for(let n=0;n<300&&!unit(t);n++)m.step()
  const hq=m.snapshot(1).units[0],p={x:hq.x+760,y:hq.y+120}
  m.action(0,{kind:'move',ids:[unit(t).id],p})
  for(let n=0;n<300&&!unit(t).flash;n++)m.step()
  assert.ok(m.snapshot(1).units[0].flash)
  assert.ok(unit(t).flash)
  assert.deepEqual(unit(t).goal,p)
  step(m,22)
  assert.ok(m.snapshot(1).units[0].h<hq.h)
 })
}

test('Nuclear powers require rank, center, cooldown and vision and share the strategic timer',()=>{
 for(let army=0;army<12;army++){
  const m=start([{...pair[0],army},pair[1]])
  const enemy=()=>m.snapshot(1).units[0]
  const {x,y}=enemy(),p={x,y}
  const strike=()=>m.action(0,{kind:'power',t:8,p})
  assert.match(strike(),/darajasi/)
  // Seed the local engine fixture with enough XP for rank five.
  m.snapshot(0).teams[0].xp=760
  assert.match(strike(),/markaz/)
  const builder=m.snapshot(0).units[1]
  m.action(0,{kind:'build',ids:[builder.id],p:{x:332,y:900},t:32})
  step(m,800)
  const team=m.snapshot(0).teams[0]
  assert.ok(team.ability[8]>40)
  assert.match(strike(),/tayyor/)
  step(m,Math.ceil((team.ability[8]-m.snapshot(0).time)*20)+1)
  assert.match(strike(),/razvedka/)
  const aim={x:p.x-440,y:p.y}
  m.action(0,{kind:'power',t:0,p:aim});step(m,2)
  const before=enemy().h
  assert.equal(strike(),undefined)
  const e=m.snapshot(1).events.find(v=>v.type==='nuke')
  assert.equal(e.army,army)
  assert.equal(new Set(team.ability.slice(4)).size,1)
  assert.match(strike(),/tayyor/)
  assert.ok(m.action(0,{kind:'power',t:4,p}))
  step(m,20*e.life-1)
  assert.equal(enemy().h,before)
  step(m,3)
  assert.ok(enemy().h<before)
  assert.ok(m.snapshot(0).events.some(v=>v.type==='cloud'))
 }
})

test('Only the owner sees when a dozer is busy or available again',()=>{
 const m=start([...pair,{slot:4,side:0}])
 const worker=seat=>m.snapshot(seat).units.find(v=>v.f===0&&v.t===1)
 const ids=[worker(0).id]
 assert.equal(worker(0).duty,'Bo‘sh')
 m.action(0,{kind:'move',ids,p:{x:332,y:900}})
 assert.equal(worker(0).duty,'Yo‘lda')
 m.action(0,{kind:'build',ids,p:{x:332,y:900},t:2})
 assert.equal(worker(0).duty,'Qurmoqda')
 assert.equal(worker(2).duty,undefined)
 step(m,520)
 assert.equal(worker(0).duty,'Bo‘sh')
})

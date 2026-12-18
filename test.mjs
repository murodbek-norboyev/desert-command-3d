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

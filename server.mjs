import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {randomBytes,randomInt,scryptSync,timingSafeEqual} from 'node:crypto'
import {WebSocketServer} from 'ws'
import {createBattle} from './engine.generated.mjs'

const html=readFileSync(new URL('./public/index.html',import.meta.url))
const rooms=new Map(),wss=new WebSocketServer({noServer:true,maxPayload:16384,perMessageDeflate:false})
const allowedOrigins=process.env.CLIENT_ORIGIN?.split(',').map(origin=>origin.trim()).filter(Boolean)
const app=createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/health'){
  const origin=req.headers.origin
  if(origin&&allowedOrigins?.includes(origin)){
   res.setHeader('Access-Control-Allow-Origin',origin)
   res.setHeader('Vary','Origin')
  }
  res.setHeader('Cache-Control','no-store')
  return res.end('OK')
 }
 if(!['/','/index.html'].includes(path)){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'})
 res.end(html)
})
app.on('upgrade',(req,socket,head)=>{
 if(req.url!=='/ws'||wss.clients.size>=160||allowedOrigins?.length&&!allowedOrigins.includes(req.headers.origin)&&req.headers.origin!=='https://'+req.headers.host){
  socket.destroy();return
 }
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws))
})
const send=(ws,msg)=>{if(ws?.readyState===1&&ws.bufferedAmount<1000000)ws.send(JSON.stringify(msg))}
const error=(ws,text)=>send(ws,{type:'error',text})
const broadcast=(r,m)=>r.people.forEach(p=>send(p.ws,m))
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
const clean=(s,n)=>typeof s==='string'?s.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,n):''
function code(){
 let c
 do{c=Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('')}while(rooms.has(c))
 return c
}
function roster(r){
 return r.people.map(({name,color,side,slot,army,ready,ws})=>({name,color,side,slot,army,ready,online:!!ws}))
}
function lobby(r){
 broadcast(r,{type:'lobby',people:roster(r),options:r.options})
}
function identify(ws){
 const {room:r,person:p}=ws
 send(ws,{type:'seat',code:r.code,index:r.people.indexOf(p),token:p.token})
}
function begin(r,ws){
 if(r.people.length<2)return error(ws,'Kamida ikki o‘yinchi kerak')
 if(r.people.some(p=>!p.ready||!p.ws))return error(ws,'Barcha o‘yinchilar tayyor bo‘lishi kerak')
 let list=roster(r)
 for(let i=0;i<r.options.bots;i++){
  let next=k=>[3,7,1,5,0,4,2,6].find(v=>!list.some(p=>p[k]===v))
  list.push({name:'AI '+(i+1),slot:next('slot'),color:next('color'),side:10+i,army:(i*5+4)%12,bot:true})
 }
 if(new Set(list.map(p=>p.side)).size<2)return error(ws,'Raqib jamoani tanlang yoki AI qo‘shing')
 r.battle=createBattle(list,r.options)
 r.list=list
 broadcast(r,{type:'start',list,level:r.options.level})
}
function receive(ws,m){
 if(!m||typeof m.type!=='string')return
 if(m.type==='ping'){send(ws,{type:'pong',at:m.at});return}
 if(!ws.room){
  if(m.type==='list'){
   send(ws,{type:'rooms',rooms:[...rooms.values()].filter(r=>!r.done&&!r.key).map(r=>({code:r.code,host:r.people[0]?.name,count:r.people.length,playing:!!r.battle}))});return
  }
  if(!['join','create','resume','watch'].includes(m.type))return
  let r=rooms.get(clean(m.code,6).toUpperCase()),p
  if(m.type==='create'){
   if(rooms.size>=24)return error(ws,'Server band')
   r={code:code(),viewers:new Set(),people:[],options:{level:valid(m.level,4)?m.level:1,bots:0}}
   const pass=clean(m.pass,48)
   if(pass)r.key=scryptSync(pass,r.code,32)
   rooms.set(r.code,r)
  }
  if(!r)return error(ws,'Xona topilmadi')
  if((m.type==='join'||m.type==='watch')&&r.key){
   if(ws.checkAt>Date.now())return error(ws,'Bir necha soniya kuting')
   ws.checkAt=Date.now()+2000
   if(!timingSafeEqual(r.key,scryptSync(clean(m.pass,48),r.code,32)))return error(ws,'Parol noto‘g‘ri')
  }
  if(m.type==='watch'){
   if(!r.battle||r.done||r.viewers.size>=8)return error(ws,'Kuzatish uchun faol jang kerak')
   ws.room=r;ws.watching=true;r.viewers.add(ws)
   send(ws,{type:'seat',index:0,watch:true,code:r.code})
   send(ws,{type:'start',list:r.list,level:r.options.level})
   send(ws,r.battle.snapshot(-1));return
  }
  if(m.type==='resume'){
   p=r.people.find(u=>u.token===m.token)
   if(!p||p.out||p.ws)return error(ws,'Sessiya tugagan yoki boshqa oynada ochiq')
  }else{
   if(r.battle||r.people.length+r.options.bots>=8)return error(ws,'Xona to‘la yoki jang boshlangan')
   let slot=[7,3,1,5,0,4,2,6].find(s=>!r.people.some(p=>p.slot===s))
   let color=Array.from({length:8},(_,i)=>i).find(s=>!r.people.some(p=>p.color===s))
   if(valid(m.color,8)&&!r.people.some(a=>a.color===m.color))color=m.color
   const side=Array.from({length:8},(_,i)=>i).find(i=>!r.people.some(a=>a.side===i))
   p={army:valid(m.army,12)?m.army:0,name:clean(m.name,16)||'Player '+(color+1),slot,color,side,ready:false,token:randomBytes(24).toString('hex')}
   r.people.push(p)
  }
  ws.room=r;ws.person=p;p.ws=ws;r.empty=null;identify(ws)
  if(r.battle){
   send(ws,{type:'start',list:r.list,level:r.options.level})
   send(ws,r.battle.snapshot(r.people.indexOf(p)))
  }else lobby(r)
  return
 }
 if(ws.watching){if(m.type==='leave')ws.close();return}
 const r=ws.room,p=ws.person,f=r.people.indexOf(p)
 if(p.ws!==ws||f<0)return
 if(m.type==='leave'){p.out=true;ws.close();return}
 const teamSend=data=>r.people.forEach(v=>{if(v.side===p.side)send(v.ws,data)})
 if(m.type==='signal'&&r.battle&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&Date.now()-(p.signal||0)>1000){
  p.signal=Date.now();teamSend({type:'signal',name:p.name,x:Math.min(3200,Math.max(0,m.x)),y:Math.min(3200,Math.max(0,m.y))});return
 }
 if(m.type==='chat'){
  let text=clean(m.text,150)
  if(text&&Date.now()-(p.chat||0)>550){p.chat=Date.now();if(m.team)teamSend({type:'chat',name:'[Jamoa] '+p.name,text});else broadcast(r,{type:'chat',name:p.name,text})}
  return
 }
 if(r.battle){
  if(m.type==='command'){
   let why=r.battle.action(f,m)
   if(why)error(ws,why)
  }
  return
 }
 if(m.type==='start'&&f===0)return begin(r,ws)
 if(m.type==='ready')p.ready=!!m.ready
 else if(m.type==='options'&&f===0&&valid(m.bots,9-r.people.length)&&valid(m.level,4)){
  r.options={bots:m.bots,level:m.level};r.people.forEach(v=>v.ready=false)
 }else if(m.type==='choose'&&['side','color','slot','army'].includes(m.key)&&valid(m.value,m.key==='army'?12:8)){
  if(['color','slot'].includes(m.key)&&r.people.some(v=>v!==p&&v[m.key]===m.value))return error(ws,'Bu joy yoki rang band')
  p[m.key]=m.value;p.ready=false
 }else return
 lobby(r)
}
wss.on('connection',ws=>{
 let budget=60,stamp=Date.now()
 ws.alive=true
 ws.on('pong',()=>ws.alive=true)
 ws.on('error',()=>ws.terminate())
 ws.on('message',(buf,binary)=>{
  let now=Date.now();budget=Math.min(60,budget+(now-stamp)*.025);stamp=now
  if(binary||--budget<0)return ws.close(1008)
  let m
  try{m=JSON.parse(buf.toString())}catch{return ws.close(1007)}
  try{receive(ws,m)}catch(e){console.error(e);error(ws,'Buyruq rad etildi')}
 })
 ws.on('close',()=>{
  let r=ws.room,p=ws.person
  if(ws.watching){r.viewers.delete(ws);return}
  if(!r||p.ws!==ws)return
  p.ws=null;p.offline=Date.now()
  if(!r.battle){
   r.people.splice(r.people.indexOf(p),1)
   if(!r.people.length)rooms.delete(r.code)
   else {r.people.forEach(v=>identify(v.ws));lobby(r)}
  }else{
   broadcast(r,{type:'chat',name:'Server',text:p.name+' uzildi'})
   if(!r.people.some(v=>v.ws))r.empty=Date.now()
  }
 })
})
setInterval(()=>{
 for(const ws of wss.clients){
  if(!ws.alive){ws.terminate();continue}
  ws.alive=false;ws.ping()
 }
},20000).unref()
let frame=0
setInterval(()=>{
 frame++
 for(let r of rooms.values()){
  if(!r.battle)continue
  if(r.empty&&Date.now()-r.empty>90000||r.done&&Date.now()-r.done>60000){rooms.delete(r.code);continue}
  if(r.done)continue
  try{
   r.people.forEach((p,f)=>{
    if(!p.ws&&!p.gone&&(p.out||Date.now()-p.offline>60000)){
     p.gone=p.out=true;r.battle.forfeit(f)
    }
   })
   r.battle.step()
   if(frame%2===0||r.battle.ended)r.people.forEach((p,f)=>{
    if(p.ws&&p.ws.bufferedAmount<250000)send(p.ws,r.battle.snapshot(f))
   })
   if(r.viewers.size&&(frame%2===0||r.battle.ended)){
    const state=r.battle.snapshot(-1);for(let w of r.viewers)send(w,state)
   }
   if(r.battle.ended)r.done=Date.now()
  }catch(e){
   console.error(e);rooms.delete(r.code)
   for(let p of r.people)p.ws?.close(1011,'Match error')
  }
 }
},50).unref()
app.listen(Number(process.env.PORT||3000),process.env.HOST||'0.0.0.0',()=>console.log('Desert Command 3D • port '+app.address().port))

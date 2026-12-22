export function createBattle(players,options){
 const PI=Math.PI,T=PI*2,{cos,sin}=Math,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const MW=3200,MH=3200,cells=10000,idx=(x,y)=>Math.floor(y/32)*100+Math.floor(x/32),node=i=>({x:i%100*32+16,y:Math.floor(i/100)*32+16})
 let seed=17
 function rand(){return (seed=seed*16807%2147483647)/2147483647}
 const sound=()=>{},notify=()=>{}
 let time=0,uid=0,night=0,units=[],events=[],scars=[],marks=[],parts=[],seen=[],sel=[],blocks,mode=0,cd=[0,0],end='',water=new Uint8Array(cells)
 const onlineMatch=true
 /* SHARED RULES */
 const config=[options.level,players.length-1,3,players[0].slot]
 const teams=players.map((p,i)=>({...p,army:p.army??i%12,energy:6,tech:[0,0,0],built:0,kills:0,lost:0,earned:0,next:9+i,raid:[150,112,87,63][config[0]]+i*4,cycle:0,dead:false,cool:[85,115]}))
 const money=teams.map(()=>5000),rocks=canyonObstacles(),docks=cashSites.map(p=>({...xy(p),r:58}))
 const posts=flags.map(p=>({...xy(p),owner:-1,capture:0,pay:0}))
 const allies=(f,b)=>f>=0&&b>=0&&teams[f]?.side===teams[b]?.side
 function canSee(f,p){return f<0||spotted(f,p)&&(posts.some(b=>allies(b.owner,f)&&D(p,b)<240)||units.some(v=>allies(f,v.f)&&v.h>0&&D(v,p)<v.sight))}
 const visible=o=>canSee(0,o)
 for(let f=0;f<teams.length;f++){
  let {x,y}=xy(positions[teams[f].slot])
  let base=spawn(0,f,x,y)
  let spot=free({x:x+(x>1600?-160:160),y:y+(y>1600?-88:88)})
  spawn(1,f,spot.x,spot.y)
  if(teams[f].bot){
   let store=expand(base,2,true)
   if(store)produce(store,4)
   expand(base,3,true);produce(base,5)
  }
 }
 initField();vision()
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>0&&p.x<MW&&p.y>0&&p.y<MH?{x:p.x,y:p.y}:null
 function action(f,m){
  let team=teams[f]
  if(!team||team.dead||end)return
  const p=point(m.p),o=point(m.origin),t=m.t
  const ids=new Set(Array.isArray(m.ids)?m.ids:[])
  const own=units.filter(v=>v.h>0&&v.f===f&&ids.has(v.id)),u=own[0]
  const fail='Buyruqni bajarib bo‘lmaydi'
  if(m.kind==='transfer'){
   if(!Number.isInteger(t)||!teams[t]||!allies(f,t)||t===f||teams[t].dead||money[f]<500)return 'Sherikni va mablag‘ni tekshiring'
   money[f]-=500;money[t]+=500;return
  }
  if(['scan','power','trade','mine','bridge'].includes(m.kind))return tactics(f,m.kind,p,u,t)
  if(m.kind==='strike'){
   if(!p||![7,8].includes(t)||team.cool[t-7]>0||!canSee(f,p))return 'Nishon ko‘rinishi va zarba tayyor bo‘lishi kerak'
   return useAbility(f,t===7?2:1,p)
  }
  if(!u)return
  if(m.kind==='build'){
   if(!p||u.t!==1||![2,3,9,10,11,15,16,17,18,19,20,21,22,32].includes(t)||money[f]<price(t,f)||!canSee(f,p)||!siteOK(p,t))return 'Joyni va mablag‘ni tekshiring'
   money[f]-=price(t,f);let b=spawn(t,f,p.x,p.y,true);order(u,b);u.job=b
   for(let v of units)v.path=null
   return
  }
  if(u.base&&!['move','guard','sweep','patrol','stop'].includes(m.kind)){
   if(m.kind==='sell'||m.kind==='destroy'){
    if(m.kind==='sell'&&u.t)money[f]+=price(u.t,f)/2+u.queue.reduce((sum,v)=>sum+price(v,f),0)
    unload(u);u.h=0;return
   }
   if(u.construction)return fail
   if(m.kind==='rally'&&menuFor(u).length&&p)u.rally=p
   if(m.kind==='gate'&&u.t===20){u.open=!u.open;grid();for(let v of units)v.path=null}
   if(m.kind==='train'){
    if(!menuFor(u).includes(t)||money[f]<price(t,f)||t!==4&&u.queue.length>=6)return fail
    money[f]-=price(t,f);u.queue.push(t)
   }
   if(m.kind==='cancel'&&u.queue.length){money[f]+=price(u.queue.pop(),f);if(!u.queue.length)u.timer=null}
   if(m.kind==='research'&&u.t===21&&[0,1,2,3,4].includes(t)&&team.energy>=0&&team.tech[t]<3&&money[f]>=800){team.tech[t]++;money[f]-=800}
   if(m.kind==='unload'&&carrier(u))unload(u)
   return
  }
  if(m.kind==='unload'&&carrier(u)){unload(u);return}
  const target=units.find(v=>v.id===m.target&&v.h>0&&canSee(f,v))
  const enemy=target&&!allies(f,target.f)?target:null,site=target?.f===f?target:null
  own.filter(v=>!v.base).forEach((v,i)=>{
   if(m.kind==='stop'){order(v,null);return}
   if(!p)return
   const q=formationPoint(p,i,own.length,m.formation)
   if(m.kind==='guard'&&combat(v)){order(v,null);v.guard={center:p,post:offset(p,i,v.air?64:44)};return}
   if(m.kind==='patrol'&&o&&combat(v)){let a=offset(o,i);order(v,a);v.patrol=[a,q];v.sweep=true;return}
   if(!['move','sweep'].includes(m.kind))return
   if(v.t===30&&enemy?.base&&enemy.t&&!enemy.construction){task(v,enemy,'capture');return}
   if(site&&site!==v&&!site.construction){
    if(carrier(site)&&infantry(v)){task(v,site,'load');return}
    if(v.t===1&&site.base||v.t===31&&!site.base&&!infantry(site)){task(v,site,'repair');return}
   }
   if(enemy&&!canHit(v,enemy))return
   const b=enemy&&combat(v)?enemy:null,sweep=m.kind==='sweep'
   if(m.shift&&(!v.todo||v.todo.length<40)){(v.todo??=[]).push({p:b||q,b,sweep});return}
   order(v,b||q,b);v.sweep=sweep
   if(v.t===1&&site?.construction)v.job=site
  })
 }
 function step(){
  if(end)return
  tick(.05)
  for(let t of teams)t.cool=t.cool.map(v=>Math.max(0,v-.05))
  let live=teams.filter(t=>!t.dead)
  if(new Set(live.map(t=>t.side)).size<=1||live.every(t=>t.bot))end=live.length?String(live[0].side):'draw'
 }
 function snapshot(f){
  let allowed=u=>allies(f,u.f)||canSee(f,u)
  const data=units.filter(allowed).map(u=>{
   let {id,t,f:owner,x,y,a,body,bank,alt,h,construction,flash,dust,open,loaded}=u
   let v={scan:u.scan,ammo:u.ammo,vet:u.vet,disabled:u.disabled,id,t,f:owner,x,y,a,body,bank,alt,h,construction,flash,dust,open,loaded}
   if(owner===f&&u.t===1)v.duty=builderDuty(u)
   if(owner===f)Object.assign(v,{goal:u.dest&&{x:u.dest.x,y:u.dest.y},queue:u.queue,timer:u.timer,rally:u.rally,guard:u.guard,cash:u.cash,fuel:u.fuel,cargo:u.cargo?.length,home:u.home?.id})
   return v
  })
  let shots=events.filter(e=>e.i>=4||canSee(f,e.p)||e.type==='shot'&&canSee(f,e)).map(({lock,source,...e})=>({...e,high:lock?altitude(lock):0}))
  return {type:'state',oil,bulletin,stock:docks.map(p=>p.stock),mines:mines.filter(m=>f<0||allies(m.f,f)),time,units:data,teams:teams.map((t,i)=>i===f||end||f<0?t:{name:t.name,side:t.side,army:t.army,color:t.color,dead:t.dead,energy:allies(i,f)?t.energy:0}),money:money[f]??0,cd:teams[f]?.cool||[0,0],posts,events:shots,marks:marks.slice(-45).filter(p=>canSee(f,p)),scars:scars.slice(-40).filter(p=>canSee(f,p)),end}
 }
 return {action,step,snapshot,forfeit(f){let hq=units.find(v=>!v.t&&v.f===f);if(hq)hq.h=0},get ended(){return !!end}}
}

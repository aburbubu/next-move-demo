'use strict';
const stage=document.getElementById('stage'),message=document.getElementById('message');
let answers={}, current='1', route='A', loaderStep=0, scratch=false;
const values=()=>Array.from(stage.querySelectorAll('button[data-v]')).filter(b=>!b.closest('.sheet'));
const courseForRoute=Object.freeze({A:'GHB',B:'RS',C:'MS'});
const courseTitles=Object.freeze({GHB:'Get Him Back',RS:'Reignite the Spark',MS:'Mixed Signals'});
const handoffKey='next-move-preview-handoff-v1';
const storageKey='next-move-quiz-v15';
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let timers=new Set(), frames=new Set(), locked=false, epoch=0, loader=null, navigationUntil=0;
// Keep the guard across renders: a second tap may hit the new screen's button.
const navigationGuard=()=>performance.now()<navigationUntil;
const later=(fn,ms)=>{const g=epoch,t=setTimeout(()=>{timers.delete(t);if(g===epoch)fn()},ms);timers.add(t);return t};
const nextFrame=fn=>{const g=epoch,x=requestAnimationFrame(ts=>{frames.delete(x);if(g===epoch)fn(ts)});frames.add(x);return x};
function clean(){epoch++;for(const t of timers)clearTimeout(t);for(const f of frames)cancelAnimationFrame(f);timers.clear();frames.clear();locked=false;loader=null;document.querySelectorAll(".confetti").forEach(n=>n.remove())}
function pickRoute(a){if(['relationship','married'].includes(a['3']))return 'B'; if(['single','complicated'].includes(a['3'])&&a['4']&&a['4']!=='ex'&&['crush','man'].includes(a['5']))return 'C';return 'A'}
function sequence(r,a){return ROUTES[r].filter(v=>v!=='11a'||a['11']==='okay')}
function handoff(a,r){return {version:1,course:courseForRoute[r],boundary:r==='A'&&a['12']==='blocked'}}
function wife(a=answers){return a['3']==='married'||a['5']==='husband'}
function suggested(id){
 const a=answers,r=route, age=a['1']||'18-29';
 let key=r;
 if(id==='2')key=r+'-age-'+age;
 if(id==='6')key=r+'-status-'+a['3'];
 if(id==='9')key='A-'+a['5'];
 if(id==='17')key=r+'-'+(['distant','nocontact'].includes(a['16'])?'distant':a['16']?'warmcold':'');
 if(id==='22'&&a['11']==='okay')key='A-okay';
 if(id==='24')key=r+'-'+(['6m','1y','1y+'].includes(a['23'])?'6m':'1m');
 if(id==='28'&&r!=='C'&&wife())key=r+'-wife';
 if(id==='29')key='A-'+(a['26']||'no')+'-'+(a['27']||'no');
 if(id==='33')key=r+'-'+(a['32']||'1m')+'-'+(a['28']==='girlfriend'&&r!=='C'&&wife()?'wife':a['28']||'text');
 if(id==='40')key='A-age-'+age;
 if(id==='41')key=r+'-'+(a['36']||'none');
 if(id==='42')key='A';
 if(id==='46')key=scratch?'revealed':'A';
 const states=FRAMES[id].states;
 return states[key]?key:states[r]?r:states.A?'A':'';
}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify({version:1,answers,current,scratch}))}catch{}}
function restore(){try{
 const raw=JSON.parse(localStorage.getItem(storageKey)||'null');
 if(!raw||raw.version!==1||typeof raw.current!=='string'||!raw.answers||typeof raw.answers!=='object'||Array.isArray(raw.answers)||typeof raw.scratch!=='boolean')return;
 const a={};for(const [k,v] of Object.entries(raw.answers)){
  if(!Object.hasOwn(FRAMES,k)&&!['42_30','42_60','42_85','43_optin'].includes(k))throw Error('bad key');
  if(k==='43_optin'){if(typeof v!=='boolean')throw Error('bad optin')}
  else if(typeof v==='string'){if(v.length>320)throw Error('bad string')}
  else if(!Array.isArray(v)||v.length>30||v.some(x=>typeof x!=='string'||x.length>120))throw Error('bad answer');
  a[k]=v;
 }
 for(const [k,allowed] of Object.entries({1:['18-29','30-39','40-49','50plus'],3:['single','broke','complicated','relationship','married'],4:['ex','obsessed','spark','dream'],5:['ex','boyfriend','husband','crush','man']}))if(a[k]!==undefined&&!allowed.includes(a[k]))throw Error('bad route');
 const r=pickRoute(a);if(!sequence(r,a).includes(raw.current))throw Error('bad screen');
 answers=a;route=r;current=raw.current;scratch=raw.scratch;
 }catch{answers={};current='1';route='A';scratch=false;try{localStorage.removeItem(storageKey)}catch{}}}
function clearSaved(){try{localStorage.removeItem(storageKey)}catch{}}
function event(name,extra={}){const e={event:name,route,...extra};window.dataLayer=window.dataLayer||[];window.dataLayer.push(e);console.info('[Next Move demo]',e)}
function go(id,direction='right'){clean();navigationUntil=performance.now()+450;current=id;loaderStep=0;render(direction);persist();window.scrollTo({top:0,behavior:'instant'});event('screen_view',{screen:current})}
function move(delta){const seq=sequence(route,answers),i=seq.indexOf(current);if(seq[i+delta])go(seq[i+delta],delta<0?'left':'right')}
function accept(v){const id=current,old=route;answers[id]=v;route=pickRoute(answers);
 if(['3','4','5'].includes(id)&&old!==route){for(const k of Object.keys(answers)){if(Object.hasOwn(FRAMES,k)&&!ROUTES[route].includes(k))delete answers[k]}}
 if(id==='43')event('email_submit',{screen:id});else if(!['44','45'].includes(id))event('answer',{screen:id,value:v});
 if(['3','4','5'].includes(id))event('route_assigned',{screen:id,status:answers['3']||null,goal:answers['4']||null,person:answers['5']||null});
 persist();move(1)
}
function note(text){const p=document.createElement('p');p.className='flow-demo';p.textContent=text;return p}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function textAt(root,sel,text){const n=root.querySelector(sel);if(n)n.textContent=text;return n}
function beforeCTA(screen,...nodes){const c=screen.querySelector('.cta-bar');if(c)c.before(...nodes);else screen.querySelector('.body').append(...nodes)}
function demoLabel(t='Illustrative demo data · not verified customer data or research endorsement.'){return el('p','quiz-demo-label',t)}
const ageText={'18-29':'18–29','30-39':'30–39','40-49':'40–49','50plus':'50+'};
const univers=()=>{const n=el('div','quiz-universities');for(const uni of SOCIAL_PROOF.universities)n.append(el('span','',uni));return n};
function avatars(){const n=el('div','avatars');for(const age of Object.keys(ageText)){const im=el('img');im.src='assets/img/avatar_'+age+'.webp';im.alt='';im.loading='lazy';n.append(im)}n.append(el('span','av-ini','+'));return n}
function titleAccent(screen,before,accent,after=''){const h=screen.querySelector('h1');h.replaceChildren(document.createTextNode(before),el('span','acc',accent),document.createTextNode(after))}
function screen2(screen){
 const h=screen.querySelector('h1'),hero=el('div','sp-hero'),num=el('h1','sp-num','0 women'),sub=el('p','sp-sub', 'aged '+(ageText[answers['1']]||'18–29')+' already used our Get Him Back Plan');
 hero.append(num,sub);h.replaceWith(hero);
 const photo=screen.querySelector('.photo'),rating=el('p','rating-row');rating.append(el('span','stars','★★★★★'),document.createTextNode(' '+SOCIAL_PROOF.rating+' rating'));
 const quote=el('blockquote','quote-card',"You don't need to chase him. You need to become the woman he can't stop thinking about.");quote.append(el('cite','','— Next Move Team'));
 const research=el('div','research-badge'),researchText=el('p','', 'Based on relationship psychology research from '+SOCIAL_PROOF.universities.slice(0,-1).join(', ')+' and '+SOCIAL_PROOF.universities.at(-1));research.append(researchText);photo.after(rating,quote,research,demoLabel());
 const max=Number(SOCIAL_PROOF.womenCount.replace(/\D/g,'')),start=performance.now();function tick(t){const p=Math.min(1,(t-start)/1200);num.textContent=(p===1?SOCIAL_PROOF.womenCount:Math.round(max*p).toLocaleString('en-US'))+' women';if(p<1)nextFrame(tick)}
 if(reduced())num.textContent=SOCIAL_PROOF.womenCount+' women';else nextFrame(tick)
}
function screen6(screen){let who=answers['5']||({A:'ex',B:'boyfriend',C:'crush'}[route]);if(route==='B'&&['ex','crush','man'].includes(who))who=answers['3']==='married'?'husband':'boyfriend';const p=screen.querySelector('.lead');p.textContent=p.textContent.replace(/reconnect with their (?:ex|boyfriend|husband|crush|man)\b/,'reconnect with their '+who)}
function screen37(screen){titleAccent(screen,'Your plan is based on ','relationship psychology');const lines=['Why he pulls away and what brings him closer','What makes a man miss you and reach out','What to say, and when to stay quiet'];screen.querySelectorAll('.pillar > div > span').forEach((n,i)=>n.textContent=lines[i]);const study=el('div','research-strip');study.append(el('p','','Inspired by research from'),univers());const sp=el('div','sp-strip');sp.append(avatars(),el('p','',SOCIAL_PROOF.womenCount+' women have already started their journey'));beforeCTA(screen,study,sp,demoLabel())}
function profile(a,r){
 let mood=r==='A'?(a['11']==='most'||['most','firstlast'].includes(a['14'])?'Stressed':a['11']==='okay'?'Calm':'Unsettled'):r==='B'?(a.B8==='often'||a.B10==='yes'?'Unsettled':'Calm'):(a.C8==='barely'?'Unsettled':'Hopeful');
 const confidence=['4','5'].includes(a['19'])&&['time','unsure'].includes(a['35'])?'Low':['1','2'].includes(a['19'])&&a['35']==='today'?'High':'Medium';
 return {chance:{A:'Chance to rebuild the connection',B:'Chance to reignite the spark',C:'Chance to win his attention'}[r],mood,confidence}
}
function chipClass(t){return ['HIGH','High','Calm','Hopeful'].includes(t)?'green':['Medium','Unsettled'].includes(t)?'amber':'red'}
function screen39(screen){
 const body=screen.querySelector('.body'),h=el('h1','title','Your Love Profile'),g=el('div','gauge-card');
 const gauge=el('div','gauge'),ptr=el('div','gauge-ptr');ptr.append(el('span','','High potential'));gauge.append(el('div','gauge-bar'),ptr);
 const scale=el('div','gauge-scale');for(const v of ['Low','Medium','High'])scale.append(el('span','',v));
 g.append(el('div','gauge-label','Your potential'),gauge,scale);
 const {chance,mood,confidence}=profile(answers,route),metrics=el('div','metrics');
 for(const [label,v,remark] of [[chance,'HIGH'],['Emotional state',mood],['Self-confidence',confidence],['Relationship know-how','Low','Your plan fixes this']]){const row=el('div','metric');row.append(el('span','',label),el('span','chip '+chipClass(v),v));if(remark)row.append(el('span','metric-note',remark));metrics.append(row)}
 const cta=el('div','cta-bar'),btn=el('button','cta','CONTINUE');btn.dataset.act='next';cta.append(btn);
 body.replaceChildren(h,g,metrics,el('p','lead center profile-result','Your situation is very common, and very fixable.'),demoLabel('Illustrative profile · not a validated assessment or prediction.'),cta);
 stage.querySelectorAll('template').forEach(n=>n.remove());nextFrame(()=>nextFrame(()=>g.classList.add('go')))
}
function screen40(screen){
 titleAccent(screen,"Here's how your plan can ",'change things');textAt(screen,'.ba2-ph.after .ba2-tag',({'2w':'IN 2 WEEKS','1m':'IN 4 WEEKS','2-3m':'IN 10 WEEKS','norush':'IN 6 WEEKS'})[answers['32']]||'IN 4 WEEKS');
 const a=answers,rows=el('div','ba2-rows');const list=[
  [['most','firstlast'].includes(a['14'])?'Overthinking every move':'Thinking about him a lot','Calm and confident'],
  [a['15']==='avoid'?'Trying not to check his profile':'Checking his profile',a['15']==='avoid'?'Knows exactly what to do':'Focused on her own life'],
  [['distant','nocontact'].includes(a['16'])?'Waiting for his text':'Confused by his mixed signals',['distant','nocontact'].includes(a['16'])?"He's the one reaching out":"He's clear about his feelings"]
 ];list.forEach(([l,r],i)=>{const row=el('div','ba2-row');row.style.setProperty('--i',i);row.append(el('div','ba2-now',l),el('div','ba2-mid','→'),el('div','ba2-after',r));rows.append(row)});beforeCTA(screen,rows,demoLabel('Illustrative scenario · these are not guaranteed outcomes.'))
}
function milestones(a,r,now=new Date()){
 const goal=r==='B'?'rekindle the spark with him':r==='C'?'make him fall for you':({ex:'get him back',obsessed:'make him obsessed with you',spark:'rekindle the spark with him',dream:'attract your dream man'}[a['4']]||'get him back');
 const days=r==='A'?({'2w':14,'1m':30,'2-3m':75,norush:45}[a['32']]||30):30,d=new Date(now);d.setDate(d.getDate()+days);
 const target=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric'}).format(d);
 const list=r==='A'?['you start your plan','calm, no mistakes','he notices the change',a['4']==='dream'?'you meet him':'he reaches out']:r==='B'?['you start your plan','less tension, more warmth','he notices the change',"he's attentive again"]:['you start your plan','you stand out','he starts reaching out','he asks you out'];
 const occasion={birthday:'his birthday',holiday:'the holidays',event:'the event',anniversary:'your anniversary'}[a['36']];
 return {goal,days,target,list,occasion}
}
function screen41(screen){
 const {goal,target,list,occasion}=milestones(answers,route);titleAccent(screen,'Your personal plan to ',goal,' is ready');
 const chart=screen.querySelector('.chart-card'),labs=chart.querySelectorAll('.ch-lab'),tl=screen.querySelector('.timeline');if(occasion)chart.before(el('div','ch-event','🎉 Just in time for '+occasion));
 labs[3].textContent=target;const bubble=el('div','ch-bubble',target+': '+list[3]);chart.append(bubble);
 tl.replaceChildren();const colors=['#E0457B','#E98A5B','#E9B44C','#2E9E5B'];['Today','Week 1','Week 2',target].forEach((label,i)=>{const row=el('li'),dot=el('span','tl-dot');dot.style.background=colors[i];row.style.setProperty('--i',i);row.append(dot,el('b','',label),el('span','',list[i]));tl.append(row)});
 textAt(screen,'.fine.center','Based on the answers of '+SOCIAL_PROOF.womenCount+' women. Individual results may vary.');beforeCTA(screen,demoLabel('Illustrative timeline and unverified demo data · not a prediction of another person’s actions.'));
 nextFrame(()=>nextFrame(()=>{chart.classList.add('drawn');tl.classList.add('drawn')}));
}
const LOADER_Q={30:'Do you usually finish what you start?',60:'Have you heard of the "mirroring" technique?',85:'Are you ready to stop overthinking and take the first step?'};
function setupLoader(screen){
 const body=screen.querySelector('.body'),sheet=screen.querySelector('.sheet-bg'),questions=[30,60,85],reviews=SOCIAL_PROOF.reviews[route],car=el('div','rev-car'),dots=el('div','rev-dots');
 reviews.forEach((r,i)=>{const card=el('article','rev'+(i===0?' on':'')),head=el('div','rv-head'),av=el('div','rv-av c'+i,r.name[0]),meta=el('div');meta.append(el('b','',r.name+', '+r.age),el('span','stars sm','★★★★★'));head.append(av,meta);card.append(head,el('p','',r.text),demoLabel('Fictional demo review'));car.append(card);dots.append(el('i',i===0?'on':''))});
 car.append(dots);sheet.before(car);
 // A fixed descendant of the animated screen uses that screen as its containing block.
 // Mount the sheet on the stable stage instead so its bottom follows the viewport.
 sheet.classList.add('loader-overlay');stage.append(sheet);
 let pct=0,threshold=0,review=0,elapsed=0,last=performance.now(),paused=false;
 loader={answer(v){if(!paused)return;const pctKey=questions[threshold];answers['42_'+pctKey]=v;event('answer',{screen:'42_'+pctKey,value:v});persist();threshold++;paused=false;sheet.classList.remove('show');sheet.setAttribute('aria-hidden','true');last=performance.now();nextFrame(tick)}};
 function draw(v){const f=screen.querySelector('.ring-fg');f.style.strokeDashoffset=String(439.822971502571*(1-v/100));textAt(screen,'.ring-pct',Math.floor(v)+'%');screen.querySelectorAll('.lsteps li').forEach((li,i)=>li.classList.toggle('done',v>=[33,66,100][i]))}
 function tick(ts){let dt=Math.min(150, Math.max(0,ts-last));last=ts;pct=Math.min(100,pct+dt*100/18000);elapsed+=dt;const cap=questions[threshold]||100;
  if(elapsed>=5500){elapsed-=5500;review=(review+1)%reviews.length;car.querySelectorAll('.rev').forEach((n,i)=>n.classList.toggle('on',i===review));dots.querySelectorAll('i').forEach((n,i)=>n.classList.toggle('on',i===review))}
  if(pct>=cap){pct=cap;draw(pct);if(cap===100){later(()=>go('43'),600);return}
   paused=true;textAt(sheet,'.sheet-pre','To move forward, please specify');textAt(sheet,'.sheet-q',LOADER_Q[cap]);sheet.setAttribute('aria-hidden','false');sheet.classList.add('show');nextFrame(()=>sheet.querySelector('button').focus({preventScroll:true}));return}
  draw(pct);nextFrame(tick)}
 sheet.setAttribute('aria-hidden','true');draw(0);nextFrame(tick)
}
const emailValid=v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
function capitalize(v){return v.charAt(0).toLocaleUpperCase('en-US')+v.slice(1)}
function setupInputs(screen,inp,prior){
 const isEmail=current==='43',id=current,cta=screen.querySelector('.cta'),field=inp.closest('.field');
 inp.removeAttribute('readonly');inp.value=typeof prior==='string'?prior:'';inp.autocomplete='off';
 if(isEmail)inp.placeholder='test@example.com';
 const sug=screen.querySelector('.suggest');
 const domains=['gmail.com','yahoo.com','icloud.com','hotmail.com','outlook.com'];
 let choosing=false;
 function suggest(){if(!sug)return;const s=inp.value.trim(),at=s.indexOf('@'),local=at>=0?s.slice(0,at):s,typed=at>=0?s.slice(at+1).toLowerCase():'';sug.replaceChildren();
  if(!local||/\s|@/.test(local)||s.split('@').length>2){sug.classList.remove('show');return}
  for(const d of domains.filter(x=>x.startsWith(typed)&&x!==typed)){const li=el('li'),b=el('button','quiz-suggestion',local+'@'+d);b.type='button';li.setAttribute('role','option');li.append(b);sug.append(li);b.addEventListener('pointerdown',()=>choosing=true);b.addEventListener('mousedown',e=>e.preventDefault());b.addEventListener('click',()=>{choosing=false;inp.value=b.textContent;sug.classList.remove('show');update(false);inp.focus()})}sug.classList.toggle('show',!!sug.children.length)
 }
 function update(show=true){const val=inp.value.trim();cta.disabled=isEmail?!emailValid(val):!val;if(isEmail&&field.classList.contains('bad')&&emailValid(val))field.classList.remove('bad');answers[id]=val;persist();if(show&&isEmail)suggest()}
 inp.addEventListener('input',()=>update());inp.addEventListener('blur',()=>{if(isEmail){if(!choosing&&!emailValid(inp.value.trim()))field.classList.add('bad');if(!choosing)later(()=>sug.classList.remove('show'),140)}});inp.addEventListener('keydown',e=>{if(e.key==='Escape'&&sug)sug.classList.remove('show');if(e.key==='Enter'&&!cta.disabled){e.preventDefault();if(e.repeat||navigationGuard()||locked)return;accept(isEmail?inp.value.trim():capitalize(inp.value.trim()))}});update(false);
 inp.insertAdjacentElement('afterend',note(isEmail?'Preview: use a sample email. No email is sent.':'Preview: you can use a made-up name.'));
 if(isEmail){const cb=screen.querySelector('input[type=checkbox]');cb.checked=answers['43_optin']===true;cb.addEventListener('change',()=>{answers['43_optin']=cb.checked;persist()});const bonus=el('div','bonus');bonus.append(el('span','bonus-ic','🎁'),el('div',''));const info=bonus.lastChild;info.append(el('b','','BONUS: '),document.createTextNode('"7 texts that make him reply" '),el('small','','(PDF · demo offer)'));screen.querySelector('.chk').after(bonus);const join=screen.querySelector('.join');join.append(el('span','','Join '+SOCIAL_PROOF.womenCount+' women'));join.after(el('p','fine center','🔒 We respect your privacy. No spam.'),demoLabel())}
}
function confetti(){if(reduced())return;const cvs=el('canvas','confetti');document.body.append(cvs);cvs.width=innerWidth;cvs.height=innerHeight;const ctx=cvs.getContext('2d'),start=performance.now(),colors=['#B93060','#EDE3F4','#9B7C50','#E9B44C','#2E9E5B'];const parts=Array.from({length:58},(_,i)=>({x:innerWidth/2,y:innerHeight*.35,vx:(Math.random()-.5)*650,vy:-100-Math.random()*500,rot:Math.random()*Math.PI*2,color:colors[i%colors.length]}));function draw(t){if(!cvs.isConnected)return;let sec=(t-start)/1000;ctx.clearRect(0,0,cvs.width,cvs.height);for(const p of parts){ctx.save();ctx.translate(p.x+p.vx*sec,p.y+p.vy*sec+260*sec*sec);ctx.rotate(p.rot+sec*3);ctx.fillStyle=p.color;ctx.fillRect(-3,-5,6,10);ctx.restore()}if(sec<1.45)requestAnimationFrame(draw);else cvs.remove()}requestAnimationFrame(draw)}
function revealScratch(){if(current!=='46'||scratch)return;scratch=true;persist();render();confetti()}
function setupScratch(screen){
 if(scratch)return;const cover=screen.querySelector('.scratch-cover'),box=screen.querySelector('.scratch'),c=el('canvas','scratch-cv');c.width=320;c.height=200;c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-label','Scratch to reveal your offer, or press Enter');cover.replaceWith(c);
 const x=c.getContext('2d',{willReadFrequently:true}),grad=x.createLinearGradient(0,0,320,200);grad.addColorStop(0,'#cfcfcf');grad.addColorStop(.45,'#f4f4f4');grad.addColorStop(1,'#bdbdbd');x.fillStyle=grad;x.fillRect(0,0,320,200);x.fillStyle='#4f494e';x.font='bold 17px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText('SCRATCH HERE',160,100);
 x.globalCompositeOperation='destination-out';x.lineWidth=42;x.lineCap='round';x.lineJoin='round';let last=null,active=false;
 function point(e){const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]}
 function erase(e){const p=point(e);x.beginPath();if(last){x.moveTo(...last);x.lineTo(...p);x.stroke()}else{x.arc(p[0],p[1],21,0,Math.PI*2);x.fill()}last=p;const pixels=x.getImageData(0,0,c.width,c.height).data;let cleared=0;for(let i=3;i<pixels.length;i+=4*4)if(pixels[i]<24)cleared++;if(cleared/(pixels.length/16)>=.5)revealScratch()}
 c.addEventListener('pointerdown',e=>{e.preventDefault();box.classList.add('started');active=true;last=null;c.setPointerCapture(e.pointerId);erase(e)});c.addEventListener('pointermove',e=>{if(active)erase(e)});for(const name of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(name,()=>{active=false;last=null});
 c.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();revealScratch()}})
}
function personalizePaywall(){
 // The validated source uses Maya and Alex as display fixtures. Replace text nodes only.
 const walker=document.createTreeWalker(stage,NodeFilter.SHOW_TEXT);
 let n;while((n=walker.nextNode())){n.nodeValue=n.nodeValue.replace(/\b(Maya|Alex)\b/g,(_,name)=>name==='Maya'?(answers['44']||'You'):(answers['45']||'him'))}
}
function render(direction){
 const f=FRAMES[current];stage.innerHTML=f.states[suggested(current)]||f.base;message.textContent='';
 const screen=stage.querySelector('.screen'),prior=answers[current];if(direction&&!['47','48'].includes(current))screen?.classList.add(direction==='left'?'from-left':'from-right');
 for(const b of values()){let selected=Array.isArray(prior)?prior.includes(b.dataset.v):prior===b.dataset.v;b.classList.toggle('sel',selected);b.setAttribute('aria-pressed',String(selected))}
 if(screen?.classList.contains('t-multi')){const b=stage.querySelector('.cta');if(b)b.disabled=!Array.isArray(prior)||!prior.length}
 const inp=stage.querySelector('.screen input:not([type=checkbox])');
 if(['43','44','45'].includes(current)&&inp)setupInputs(screen,inp,prior);
 if(current==='2')screen2(screen);
 if(current==='6')screen6(screen);
 if(current==='24'&&['6m','1y','1y+'].includes(answers['23']))textAt(screen,'.lead',"You're not the only one who feels this way. It's been a while, but love is still within reach. Your plan will help you build a deeper connection.");
 if(current==='33'){const p=screen.querySelector('.lead');p.append(document.createTextNode(' Women who follow a clear plan see the first changes much sooner than those who wait.'));beforeCTA(screen,demoLabel('Illustrative demo claim · not a verified comparison.'))}
 if(current==='37')screen37(screen);
 if(current==='39')screen39(screen);
 if(current==='40')screen40(screen);
 if(current==='41')screen41(screen);
 if(current==='42')setupLoader(screen);
 if(current==='46'){if(!scratch){const b=stage.querySelector('.cta');if(b)b.disabled=true}setupScratch(screen)}
 if(current==='47'){
  personalizePaywall();for(const b of stage.querySelectorAll('button.primary'))b.disabled=false;
  const age=stage.querySelector('[data-paywall-age]');if(age){age.value=answers['1']||'18-29';updateAge(age);age.closest('label').hidden=true}
  if(handoff(answers,route).boundary){const example=stage.querySelector('[data-block="first-message"]');if(example)example.hidden=true}
 }
 if(current==='48'){
  const plan=handoff(answers,route);
  if(plan.boundary){const row=stage.querySelector('.sum-row.incl');if(row)row.textContent='Included: your private boundary plan';}
  const b=stage.querySelector('[data-act="buy"]');b.removeAttribute('aria-disabled');b.setAttribute('aria-disabled','false');b.disabled=false;b.textContent='COMPLETE DEMO PURCHASE';
  b.insertAdjacentElement('beforebegin',note((plan.boundary?'Your private boundary plan':courseTitles[plan.course])+' · Test checkout only. No account, card details or payment are required. No charge or subscription is created.'));
 }
}
function updateAge(sel){for(const im of stage.querySelectorAll('[data-photo-role]'))im.src='assets/img/pw_'+im.dataset.photoRole+'_'+sel.value+'.webp'}
function finish(){
 const plan=handoff(answers,route);
 // Only the course and the explicit block flag cross this local, one-time bridge.
 try{sessionStorage.setItem(handoffKey,JSON.stringify(plan))}
 catch{message.textContent='Browser storage is unavailable. Enable it to open your chosen preview plan.';return}
 clearSaved();answers={};window.location.assign('../?from=quiz#today');
}
stage.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled||locked||navigationGuard())return;
 if(b.classList.contains('quiz-suggestion'))return;
 if(b.classList.contains('qh-back')){move(-1);return}
 if(current==='48'&&b.dataset.act==='buy'){finish();return}
 if(current==='42'&&b.closest('.sheet')&&b.dataset.v){loader?.answer(b.dataset.v);return}
 if(current==='47'&&b.classList.contains('primary')){move(1);return}
 if(b.dataset.v!==undefined){
  if(stage.querySelector('.t-multi')){const prior=Array.isArray(answers[current])?answers[current]:[];const v=b.dataset.v;const exclusive=values().filter(c=>c.hasAttribute('data-exclusive')).map(c=>c.dataset.v);answers[current]=prior.includes(v)?prior.filter(x=>x!==v):b.hasAttribute('data-exclusive')?[v]:[...prior.filter(x=>!exclusive.includes(x)),v];event('answer',{screen:current,value:answers[current]});persist();for(const opt of values()){const on=answers[current].includes(opt.dataset.v);opt.classList.toggle('sel',on);opt.setAttribute('aria-pressed',String(on))}b.classList.add('tap');later(()=>b.classList.remove('tap'),300);stage.querySelector('.cta').disabled=!answers[current].length}
  else {locked=true;for(const opt of values()){opt.classList.toggle('sel',opt===b);opt.setAttribute('aria-pressed',String(opt===b))}b.classList.add('tap');later(()=>{locked=false;accept(b.dataset.v)},reduced()?0:300)}return
 }
 if(b.dataset.act==='next'||b.classList.contains('cta')){if(['43','44','45'].includes(current)){const v=stage.querySelector('input:not([type=checkbox])').value.trim();accept(current==='43'?v:capitalize(v))}else if(current==='46'&&!scratch)return;else move(1)}
});
document.getElementById('restart').onclick=()=>{clean();answers={};route='A';scratch=false;clearSaved();go('1');clearSaved()};
restore();render();event('screen_view',{screen:current});

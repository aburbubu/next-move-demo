'use strict';
const stage=document.getElementById('stage'),message=document.getElementById('message');
let answers={}, current='1', route='A', loaderStep=0, scratch=false;
const values=()=>Array.from(stage.querySelectorAll('button[data-v]')).filter(b=>!b.closest('.sheet'));
const courseForRoute=Object.freeze({A:'GHB',B:'RS',C:'MS'});
const courseTitles=Object.freeze({GHB:'Get Him Back',RS:'Reignite the Spark',MS:'Mixed Signals'});
const handoffKey='next-move-preview-handoff-v1';
function pickRoute(a){if(['relationship','married'].includes(a['3']))return 'B'; if(['single','complicated'].includes(a['3'])&&a['4']&&a['4']!=='ex'&&['crush','man'].includes(a['5']))return 'C';return 'A'}
function sequence(r,a){return ROUTES[r].filter(v=>v!=='11a'||a['11']==='okay')}
function handoff(a,r){return {version:1,course:courseForRoute[r],boundary:r==='A'&&a['12']==='blocked'}}
function suggested(id){
 const a=answers,r=route, age=a['1']||'18-29';
 let key=r;
 if(id==='2')key=r+'-age-'+age;
 if(id==='6')key=r+'-status-'+a['3'];
 if(id==='9')key='A-'+a['5'];
 if(id==='17')key=r+'-'+(['distant','nocontact'].includes(a['16'])?'distant':a['16']?'warmcold':'');
 if(id==='22'&&a['11']==='okay')key='A-okay';
 if(id==='24')key=r+'-'+a['23'];
 if(id==='28'&&a['3']==='married')key=r+'-wife';
 if(id==='29')key='A-'+(a['26']||'no')+'-'+(a['27']||'no');
 if(id==='33')key=r+'-'+(a['32']||'1m')+'-'+(a['28']==='girlfriend'&&a['3']==='married'?'wife':a['28']||'text');
 if(id==='40')key='A-age-'+age;
 if(id==='41')key=r+'-'+(a['36']||'none');
 if(id==='42')key=['30','60','85','100'][loaderStep]||'100';
 if(id==='46')key=scratch?'revealed':'A';
 const states=FRAMES[id].states;
 return states[key]?key:states[r]?r:states.A?'A':'';
}
function go(id){current=id;loaderStep=0;scratch=false;render();window.scrollTo({top:0,behavior:'instant'})}
function move(delta){const seq=sequence(route,answers),i=seq.indexOf(current);if(seq[i+delta])go(seq[i+delta])}
function accept(v){answers[current]=v;route=pickRoute(answers);move(1)}
function note(text){const p=document.createElement('p');p.className='flow-demo';p.textContent=text;return p}
function personalizePaywall(){
 // The validated source uses Maya and Alex as display fixtures. Replace text nodes only.
 const walker=document.createTreeWalker(stage,NodeFilter.SHOW_TEXT);
 let n;while((n=walker.nextNode())){n.nodeValue=n.nodeValue.replace(/\b(Maya|Alex)\b/g,(_,name)=>name==='Maya'?(answers['44']||'You'):(answers['45']||'him'))}
}
function render(){
 const f=FRAMES[current];stage.innerHTML=f.states[suggested(current)]||f.base;message.textContent='';
 const screen=stage.querySelector('.screen');
 const prior=answers[current];
 for(const b of values()){let selected=Array.isArray(prior)?prior.includes(b.dataset.v):prior===b.dataset.v;b.classList.toggle('sel',selected);b.setAttribute('aria-pressed',String(selected))}
 if(screen?.classList.contains('t-multi')){const b=stage.querySelector('.cta');if(b)b.disabled=!Array.isArray(prior)||!prior.length}
 const inp=stage.querySelector('.screen input:not([type=checkbox])');
 if(['43','44','45'].includes(current)&&inp){
  inp.removeAttribute('readonly');inp.value=typeof prior==='string'?prior:'';inp.autocomplete='off';
  if(current==='43')inp.placeholder='test@example.com';
  const cta=stage.querySelector('.cta');const update=()=>{cta.disabled=current==='43'?!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(inp.value.trim()):!inp.value.trim()};
  inp.addEventListener('input',update);inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!cta.disabled){e.preventDefault();accept(inp.value.trim())}});update();
  inp.insertAdjacentElement('afterend',note(current==='43'?'Preview: use a sample email. No email is sent.':'Preview: you can use a made-up name.'));
 }
 if(current==='42'&&loaderStep===3){const b=document.createElement('button');b.className='cta';b.textContent='Continue to your plan';b.dataset.act='next';screen.append(b)}
 if(current==='46'&&!scratch){const b=stage.querySelector('.cta');if(b)b.disabled=true}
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
 answers={};window.location.assign('../?from=quiz#today');
}
stage.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.classList.contains('qh-back')){move(-1);return}
 if(current==='48'&&b.dataset.act==='buy'){finish();return}
 if(current==='42'&&b.dataset.v){if(loaderStep<3){loaderStep++;render()}return}
 if(current==='46'&&b.classList.contains('scratch-cover')){scratch=true;render();return}
 if(current==='47'&&b.classList.contains('primary')){move(1);return}
 if(b.dataset.v!==undefined){
  if(stage.querySelector('.t-multi')){const prior=Array.isArray(answers[current])?answers[current]:[];const v=b.dataset.v;const exclusive=values().filter(c=>c.hasAttribute('data-exclusive')).map(c=>c.dataset.v);answers[current]=prior.includes(v)?prior.filter(x=>x!==v):b.hasAttribute('data-exclusive')?[v]:[...prior.filter(x=>!exclusive.includes(x)),v];render()}
  else accept(b.dataset.v);return
 }
 if(b.dataset.act==='next'||b.classList.contains('cta')){if(['43','44','45'].includes(current)){accept(stage.querySelector('input:not([type=checkbox])').value.trim())}else if(current==='46'&&!scratch)return;else move(1)}
});
document.getElementById('restart').onclick=()=>{answers={};route='A';go('1')};
render();

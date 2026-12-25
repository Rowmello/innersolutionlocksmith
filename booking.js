/* BOOKING WINDOW
   Any link with data-book="service" opens it. Without JavaScript those links still open a text message.
   Prices come from the price script at the top of index.html (window.SITE_PRICES), and
   holiday deals are read from whichever deal cards are showing on the page. */
(function(){
'use strict';

/* ---------- Settings you may want to change ---------- */
var PHONE='+18575260748', PHONE_TEXT='857-526-0748', EMAIL='innersolutionlocksmith@gmail.com';
var ENDPOINT='';                 // Google web app address (ends in /exec). Empty = customer sends the request by text.
var OPEN_WEEKDAYS=[5,6,0];       // days for booked jobs: 0 = Sunday ... 5 = Friday, 6 = Saturday
var SLOT_STARTS=[9,11,13,15,17,19], SLOT_HOURS=2; // arrival windows, 24-hour clock, Eastern time (9 AM to 9 PM)
var CLOSED_DATES=['2026-12-25']; // days nobody can pick
var NOTICE_HOURS=3;              // earliest slot is this many hours from now
var DAYS_AHEAD=60;
var MAX_PHOTOS=8;

/* ---------- Services, questions and photos ---------- */
var DOOR={k:'door',q:'What kind of door is it?',o:['Standard wood or steel','Glass, patio or sliding','French or double','Storm, screen or aluminum','Not sure']};
var HOLE={k:'hole',q:'Is there a deadbolt on that door now?',o:['Yes','No','Not sure']};
var MODEL={k:'model',q:'Which lock would you like?',o:['Schlage Camelot keypad deadbolt','Kwikset SmartCode 913 deadbolt','Schlage keypad lever','Not sure, help me choose']};
var LOCKS={k:'locks',q:'How many locks need new keys?',n:[1,30],d:1};

var SERVICES={
  rekey:{name:'Re-key my locks',sub:'Old keys stop working. Up to 4 locks, new keys included.',
    ask:[LOCKS,{k:'keys',q:'Extra keys, beyond the ones included?',n:[0,20],d:0},{k:'working',q:'Do you have a key that works?',o:['Yes','No','Some locks']}],shots:['lock','door']},
  keypad:{name:'Keypad or smart lock',sub:'Schlage or Kwikset, installed and set up with your codes.',
    ask:[MODEL,{k:'qty',q:'How many?',n:[1,20],d:1},DOOR,HOLE],shots:['door','lock','edge']},
  airbnb:{name:'Airbnb Host Package',sub:'Keypad deadbolt, lockbox and all your codes in one visit.',ask:[DOOR,HOLE],shots:['door','lock','edge']},
  wholehome:{name:'Whole Home Lock Upgrade',sub:'2 keypad deadbolts and up to 4 interior levers.',
    ask:[{k:'inside',q:'How many inside doors need levers?',n:[0,30],d:4},DOOR],shots:['door','lock','edge','hardware']},
  repair:{name:'Lock or door repair',sub:'Sticking, loose or broken locks.',
    ask:[{k:'problem',q:"What's going on? Pick all that fit.",m:['Sticking or hard to turn','Loose','Key broke off inside',"Door won't latch",'Door was forced','Something else']},DOOR],shots:['lock','edge','door']},
  hardware:{name:'Door hardware install',sub:'Knobs, levers, deadbolts and handle sets.',
    ask:[{k:'items',q:'What should we install?',m:['Knob','Lever','Deadbolt','Handle set','Something else']},{k:'qty',q:'How many doors?',n:[1,30],d:1},{k:'have',q:'Do you already have the hardware?',o:['Yes',"No, please bring it",'Not sure']},DOOR],shots:['door','hardware','edge']},
  security:{name:'Cameras and home security',sub:'Ring, SimpliSafe, cameras and sensors.',
    ask:[{k:'items',q:'What should we install?',m:['Video doorbell','Cameras','SimpliSafe system','Door or window sensors','Something else']},{k:'have',q:'Do you already have the equipment?',o:['Yes','No','Not sure']}],shots:['spot','door']},
  keycopy:{name:'Key made from a photo',sub:'Send a clear photo and we will tell you if we can make it.',
    ask:[{k:'keyfor',q:'What does the key open?',o:['House or apartment','Mailbox','Padlock','Something else']},{k:'copies',q:'How many keys?',n:[1,50],d:1}],shots:['key','keyback','lock'],
    must:'This is my key, or I have the owner\'s permission to copy it. I can show ID if asked.'},
  lockbox:{name:'Key lockbox',sub:'Master Lock 5400D. Holds spare keys behind a code.',ask:[{k:'how',q:'How would you like to get it?',o:['Pick it up','Have it delivered','Add it to a service visit']}],shots:['spot']},
  bundle:{name:'Keypad + Re-Key Bundle',hide:true,ask:[MODEL,{k:'locks',q:'How many other locks should be re-keyed?',n:[1,30],d:4},DOOR,HOLE],shots:['door','lock','edge']},
  other:{name:'Something else or a free quote',sub:'Tell us what you need and show us a photo.',ask:[],shots:['door','lock','hardware','key']}
};
var TOWNS=['Springfield','Longmeadow','East Longmeadow','Chicopee','West Springfield','Agawam','Holyoke','Ludlow','Wilbraham'];
var FAR='Somewhere else';

/* Outlines are drawn in a 300 x 400 box and laid over the camera picture. */
var SHOTS={
  door:{name:'The whole door',tip:'Step back until the full door fits inside the outline.',
    art:'<rect x="75" y="35" width="150" height="330" rx="4"/><rect x="98" y="62" width="104" height="110" rx="3"/><rect x="98" y="205" width="104" height="130" rx="3"/><circle cx="212" cy="190" r="5"/>'},
  lock:{name:'The lock, close up',tip:'Stand about a foot away. Fit the lock and knob inside the outline.',
    art:'<circle cx="150" cy="120" r="50"/><path d="M150 105v30"/><circle cx="150" cy="275" r="68"/><circle cx="150" cy="275" r="20"/><path d="M150 266v18"/>'},
  edge:{name:'The edge of the door',tip:'Open the door and show the thin side, where the bolt and latch come out.',
    art:'<path d="M105 20v360M195 20v360"/><rect x="122" y="85" width="56" height="82" rx="8"/><rect x="136" y="108" width="28" height="36" rx="3"/><rect x="122" y="235" width="56" height="82" rx="8"/><path d="M136 258h28v36q-28 0-28-36z"/>'},
  hardware:{name:'The handle or hardware',tip:'Fit the whole handle or part inside the outline.',
    art:'<rect x="60" y="85" width="72" height="230" rx="30"/><path d="M96 172h130q16 0 16 14t-16 14H96"/><circle cx="96" cy="262" r="14"/>'},
  key:{name:'The key, front',tip:'Lay the key flat on white paper with a quarter beside it. Hold the phone straight above.',
    art:'<circle cx="125" cy="98" r="54"/><circle cx="125" cy="72" r="11"/><path d="M105 149v196l20 25 20-25v-16l-10-11 10-12-13-14 13-13-9-13 9-14-9-12 9-14v-65"/><circle cx="228" cy="290" r="34"/><text x="228" y="295">25¢</text>',big:true},
  keyback:{name:'The key, other side',tip:'Flip the key over and take the same photo again.',
    art:'<circle cx="125" cy="98" r="54"/><circle cx="125" cy="72" r="11"/><path d="M145 149v196l-20 25-20-25v-16l10-11-10-12 13-14-13-13 9-13-9-14 9-12-9-14v-65"/><circle cx="228" cy="290" r="34"/><text x="228" y="295">25¢</text>',big:true},
  spot:{name:'Where it will go',tip:'Show the wall, corner or door frame where you want it.',
    art:'<path d="M40 90V50h40M220 50h40v40M260 310v40h-40M80 350H40v-40"/><rect x="122" y="135" width="56" height="130" rx="22"/><circle cx="150" cy="168" r="13"/><circle cx="150" cy="225" r="17"/>'},
  other:{name:'Anything else',tip:'Get close and hold steady.',art:'<path d="M40 90V50h40M220 50h40v40M260 310v40h-40M80 350H40v-40"/>'}
};
function outline(id){return '<svg class="bk-line" viewBox="0 0 300 400" aria-hidden="true">'+SHOTS[id].art+'</svg>'}

/* ---------- Small helpers ---------- */
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function money(n){return '$'+n.toLocaleString('en-US')}
function pad(n){return (n<10?'0':'')+n}
function hour(h){return (h%12||12)+(h<12||h===24?' AM':' PM')}
function slotText(h){return hour(h)+' to '+hour(h+SLOT_HOURS)}
// Dates are kept as 'YYYY-MM-DD' in Eastern time, so a customer's own time zone never shifts a booking.
function easternNow(){
  var p={};
  new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})
    .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
  return {day:p.year+'-'+p.month+'-'+p.day,hour:+p.hour+p.minute/60};
}
function utc(day){return new Date(day+'T00:00:00Z')}
function addDays(day,n){var d=utc(day);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function dayText(day,o){return utc(day).toLocaleDateString('en-US',Object.assign({timeZone:'UTC',weekday:'long',month:'long',day:'numeric'},o))}

/* ---------- State ---------- */
var S,busy={},dlg,cam,opener,STEPS=[pickService,questions,photos,schedule,contact];
function reset(){S={step:0,service:'',deal:null,a:{},town:'',photos:[],day:'',slot:null,month:'',name:'',phone:'',address:'',notes:'',agree:false,id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),sent:false}}

function deals(){
  return [].filter.call(document.querySelectorAll('#deals .prod.deal'),function(e){return e.offsetParent}).map(function(e){
    var a=e.querySelector('[data-book]'),amt=e.querySelector('.amt').textContent.replace(/\s+/g,' ').trim();
    return {name:e.querySelector('h3').textContent,service:a.dataset.book,amt:amt,gift:e.querySelector('.gift').textContent,
      price:+amt.match(/\$([\d,]+)/)[1].replace(',',''),plusDispatch:/\+/.test(amt),freeKeys:+a.dataset.freeKeys||0,
      lockDispatch:a.dataset.dispatch?+a.dataset.dispatch:0,by:a.dataset.by||''};
  });
}
function prices(){return window.SITE_PRICES}
function dispatchFee(){
  if(S.deal&&S.deal.lockDispatch)return S.deal.lockDispatch;
  var p=prices();
  return S.day>='2027-01-01'?p.dispatch2027:p.dispatch;
}
function listPrice(id){
  var p=prices();
  return {rekey:money(p.rekey)+' + '+money(p.dispatch)+' dispatch',keypad:'from '+money(p.keypad),airbnb:money(p.airbnb),wholehome:'from '+money(p.wholehome),lockbox:money(p.lockbox)}[id]||'Free quote';
}
/* What we can honestly say about the price so far. The owner confirms the final total. */
function estimate(){
  var p=prices(),a=S.a,s=S.service,d=S.deal,far=S.town===FAR,odd=a.door&&a.door!==DOOR.o[0]&&a.door!=='Not sure';
  var lines=[],total=0,from=false;
  function add(t,n){lines.push(t+' '+money(n));total+=n}
  if(odd)return {text:'Quoted before we come',lines:['This door type is priced from your photos']};
  if(s==='rekey'){
    add(d?d.name:'Re-key, up to 4 locks',d?d.price:p.rekey);
    if(a.locks>4)add((a.locks-4)+' extra lock'+(a.locks>5?'s':''),(a.locks-4)*p.extralock);
    var k=Math.max(0,(a.keys||0)-(d?d.freeKeys:0));
    if(k)add(k+' extra key'+(k>1?'s':''),k*5);
    add('Dispatch',dispatchFee());
  }else if(d){
    add(d.name,d.price);
    if(a.locks>4)from=true;
  }else if(s==='keypad'){
    var lever=a.model===MODEL.o[2];
    add(lever?'Keypad lever, installed':'Keypad deadbolt, installed',lever?p.lever:p.keypad);
    if(a.qty>1)return {text:money(total)+' for the first',lines:[a.qty+' locks: we will confirm the total']};
    from=a.model===MODEL.o[3];
  }else if(s==='airbnb')add('Airbnb Host Package',p.airbnb);
  else if(s==='wholehome'){add('Whole Home Lock Upgrade',p.wholehome);from=true}
  else if(s==='lockbox'){add('Lockbox',p.lockbox);from=a.how!=='Pick it up'}
  else return {text:'Free quote',lines:['We price it from your answers and photos']};
  if(far){from=true;lines.push('Travel fee past 15 miles is quoted first')}
  return {text:(from?'from ':'')+money(total),lines:lines};
}

/* ---------- Window ---------- */
function build(){
  dlg=document.createElement('dialog');
  dlg.id='bk';dlg.setAttribute('aria-labelledby','bk-h');
  document.body.appendChild(dlg);
  dlg.addEventListener('cancel',function(e){e.preventDefault();cam?closeCam():close()});
  dlg.addEventListener('click',click);
  dlg.addEventListener('input',input);
  dlg.addEventListener('change',input);
  // The phone's back button goes back one step instead of leaving the site
  window.addEventListener('popstate',function(){
    if(!dlg.open)return;
    if(cam)closeCam();else if(S.step>0&&!S.sent)go(S.step-1);else return hide();
    history.pushState({bk:1},'');
  });
}
function open(service,dealName,model){
  if(!dlg)build();
  if(!S||S.sent)reset();
  if(service){
    var d=dealName?deals().filter(function(x){return x.name===dealName})[0]:null;
    choose(service,d||null);
    if(model)S.a.model=MODEL.o[model];
  }else S.step=0;
  loadBusy();
  opener=document.activeElement;
  dlg.showModal();
  document.documentElement.classList.add('bk-open');
  history.pushState({bk:1},'');
  render();
}
function hide(){closeCam();dlg.close();document.documentElement.classList.remove('bk-open');if(opener)opener.focus()}
function close(){hide();if(history.state&&history.state.bk)history.back()}
function choose(service,deal){
  if(S.service!==service)S.a={};
  S.service=service;S.deal=deal;S.agree=false;
  SERVICES[service].ask.forEach(function(q){if(q.n&&S.a[q.k]===undefined)S.a[q.k]=q.d});
  if(S.day&&!dayOpen(S.day)){S.day='';S.slot=null}
  S.step=1;
}
function go(n){S.step=n;render()}

function frame(title,body,foot){
  var last=STEPS.length;
  dlg.innerHTML='<header>'+(S.step&&!S.sent?'<button type="button" class="ico" data-act="back" aria-label="Back">&lsaquo;</button>':'<span></span>')+
    '<b>'+(S.sent||S.step>=last?'Almost done':S.step===-1?'Locked out':'Step '+(S.step+1)+' of '+last)+'</b><button type="button" class="ico" data-act="close" aria-label="Close booking">&times;</button></header>'+
    '<div class="bar"><i style="width:'+Math.min(100,(S.step+1)/last*100)+'%"></i></div>'+
    '<div class="body"><h2 id="bk-h" tabindex="-1">'+title+'</h2>'+body+'</div>'+(foot?'<footer>'+foot+'</footer>':'');
}
function nextBar(label){return '<div class="est" aria-live="polite"></div><p class="err" role="alert"></p><button type="button" class="bk-go" data-act="next">'+(label||'Continue')+'</button>'}
function showEstimate(){
  var e=dlg.querySelector('.est');if(!e)return;
  var x=estimate();e.innerHTML='<span>'+x.lines.map(esc).join(' + ')+'</span><b>'+esc(x.text)+'</b>';
}
function fail(msg){var e=dlg.querySelector('.err');if(e)e.textContent=msg;return false}
function render(){
  if(S.step===-1)lockout();else if(S.step>=STEPS.length)handoff();else STEPS[S.step]();
  showEstimate();
  dlg.querySelector('.body').scrollTop=0;
  dlg.querySelector('#bk-h').focus({preventScroll:true});
}

/* ---------- Step 1: service ---------- */
function pickService(){
  var html='<div class="stack"><button type="button" class="svc now" data-act="lockout"><b>I\'m locked out of my home</b><em>Call 24/7</em><span>Fastest by phone. Tap here.</span></button></div>',list=deals();
  if(list.length){
    html+='<h3>Holiday deals</h3><div class="stack">'+list.map(function(d,i){
      return '<button type="button" class="svc deal" data-act="deal" data-i="'+i+'"><b>'+esc(d.name)+'</b><em>'+money(d.price)+'</em><span>'+esc(d.amt.replace(/^\$[\d,]+\s*/,'').replace(/^installed/,'Installed'))+'. '+esc(d.gift)+'</span></button>'}).join('')+'</div><h3>All services</h3>';
  }else html+='<h3>Book a visit</h3>';
  html+='<div class="stack">'+Object.keys(SERVICES).filter(function(k){return !SERVICES[k].hide}).map(function(k){
    return '<button type="button" class="svc" data-act="service" data-k="'+k+'"><b>'+SERVICES[k].name+'</b><em>'+listPrice(k)+'</em><span>'+SERVICES[k].sub+'</span></button>'}).join('')+'</div>';
  frame('What do you need?',html);
}
function lockout(){
  var p=prices();
  frame("Let's get you back in",'<p>For a home lockout, calling is fastest. We answer 24/7 and confirm your price and arrival time before we head out.</p><p>Within 15 miles it is <b>'+money(p.lockday)+'</b> in total, or <b>'+money(p.locknight)+'</b> from 9 PM to 7 AM and on holidays.</p><div class="stack"><a class="bk-go" href="tel:'+PHONE+'">Call '+PHONE_TEXT+'</a><a class="bk-alt" href="'+smsLink("Hi, I'm locked out of my home. My address is: ")+'">Text us instead</a><button type="button" class="bk-alt" data-act="back">I can wait, book a visit</button></div><h3>While you wait</h3><p>Have a photo ID with your address, a lease or a utility bill ready to show us in person. For your safety, we check that you live there or own it before opening any door.</p>');
}

/* ---------- Step 2: questions ---------- */
function choice(q,type){
  var v=S.a[q.k]||[];
  return '<fieldset><legend>'+q.q+'</legend><div class="opts">'+(q.o||q.m).map(function(o){
    var on=type==='radio'?v===o:v.indexOf(o)>-1;
    return '<label><input type="'+type+'" name="'+q.k+'" value="'+esc(o)+'"'+(on?' checked':'')+'>'+esc(o)+'</label>'}).join('')+'</div></fieldset>';
}
function questions(){
  var s=SERVICES[S.service];
  frame(esc(S.deal?S.deal.name:s.name),(S.deal?'<p>'+esc(S.deal.gift)+'</p>':'')+
    s.ask.map(function(q){
      if(q.n)return '<fieldset><legend id="l-'+q.k+'">'+q.q+'</legend><div class="count"><button type="button" data-act="less" data-k="'+q.k+'" aria-label="One less">&minus;</button><output aria-labelledby="l-'+q.k+'">'+S.a[q.k]+'</output><button type="button" data-act="more" data-k="'+q.k+'" aria-label="One more">+</button></div></fieldset>';
      return choice(q,q.o?'radio':'checkbox');
    }).join('')+
    '<label class="fld">What town are you in?<select name="town"><option value="">Choose a town</option>'+TOWNS.concat(FAR).map(function(t){return '<option'+(S.town===t?' selected':'')+'>'+t+'</option>'}).join('')+'</select></label>'+
    '<label class="fld">Anything else we should know? <small>'+(S.service==='other'?'':'(optional)')+'</small><textarea name="notes" maxlength="600">'+esc(S.notes)+'</textarea></label>'+
    (s.must?'<label class="ok"><input type="checkbox" name="agree"'+(S.agree?' checked':'')+'><span>'+s.must+'</span></label>':''),nextBar());
}
function checkQuestions(){
  var s=SERVICES[S.service],miss=s.ask.filter(function(q){return !q.n&&!(S.a[q.k]&&S.a[q.k].length)})[0];
  if(miss)return fail('Please answer: '+miss.q);
  if(!S.town)return fail('Please choose your town.');
  if(S.service==='other'&&!S.notes.trim())return fail('Please tell us what you need.');
  if(s.must&&!S.agree)return fail('Please check the box about permission to copy the key.');
  return true;
}

/* ---------- Step 3: photos ---------- */
function photos(){
  var ids=SERVICES[S.service].shots.concat('other');
  frame('Show us what you have','<p>Photos help us give an exact price and bring the right parts. The camera shows an outline to line up with. We use them to quote and do your job.</p><div class="stack">'+ids.map(function(id){
    var x=SHOTS[id];
    return '<div class="shot"><div class="guide">'+outline(id)+'</div><div><b>'+x.name+'</b><p>'+x.tip+'</p><div class="two"><button type="button" data-act="camera" data-id="'+id+'" aria-label="Take photo: '+x.name+'">Take photo</button><button type="button" data-act="upload" data-id="'+id+'" aria-label="Upload: '+x.name+'">Upload</button></div></div><div class="thumbs">'+
      S.photos.map(function(p,i){return p.shot===id?'<div><img src="'+p.url+'" alt="Your photo: '+x.name+'"><button type="button" data-act="drop" data-i="'+i+'" aria-label="Remove this photo">&times;</button></div>':''}).join('')+'</div></div>'}).join('')+'</div>',
    nextBar(S.photos.length?'Continue with '+S.photos.length+' photo'+(S.photos.length>1?'s':''):'Skip photos for now'));
}
function refreshPhotos(msg){
  var top=dlg.querySelector('.body').scrollTop;
  photos();showEstimate();dlg.querySelector('.body').scrollTop=top;
  if(msg)fail(msg);
}
function checkPhotos(){
  if(S.service==='keycopy'&&!S.photos.some(function(p){return p.shot==='key'||p.shot==='keyback'}))return fail('Please add a photo of the key so we can check it.');
  return true;
}
// Redrawing the picture shrinks it and also removes the hidden location that phones save in photos
function addPhoto(source,w,h,shot){
  var max=SHOTS[shot].big?2200:1600,k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');
  c.width=Math.round(w*k);c.height=Math.round(h*k);
  c.getContext('2d').drawImage(source,0,0,c.width,c.height);
  return new Promise(function(done,no){c.toBlob(function(b){
    if(!b)return no(new Error('no image'));
    S.photos.push({shot:shot,blob:b,url:URL.createObjectURL(b)});done();
  },'image/jpeg',.85)});
}
function loadFile(file,shot){
  return new Promise(function(done,no){
    var img=new Image(),u=URL.createObjectURL(file);
    img.onload=function(){addPhoto(img,img.naturalWidth,img.naturalHeight,shot).then(done,no).finally(function(){URL.revokeObjectURL(u)})};
    img.onerror=function(){URL.revokeObjectURL(u);no(new Error('unreadable'))};
    img.src=u;
  });
}
function room(){return S.photos.length<MAX_PHOTOS||fail('That is the most we can take ('+MAX_PHOTOS+'). Remove one to add another.')}
function pickFile(shot,camera){
  if(!room())return;
  var i=document.createElement('input');
  i.type='file';i.accept='image/*';
  if(camera)i.setAttribute('capture','environment');else i.multiple=true;
  i.hidden=true;dlg.appendChild(i); // Safari drops the change event if the input is not on the page
  i.onchange=function(){
    var files=[].slice.call(i.files),space=MAX_PHOTOS-S.photos.length,bad=0;
    files.slice(0,space).reduce(function(p,f){return p.then(function(){return loadFile(f,shot).catch(function(){bad++})})},Promise.resolve()).then(function(){
      refreshPhotos(bad?'We could not open '+bad+' of those. Try a JPG or a screenshot of it.':files.length>space?'We kept the first '+MAX_PHOTOS+' photos.':'');
    });
  };
  i.click();
}
function openCam(shot){
  if(!room())return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return pickFile(shot,true);
  var x=SHOTS[shot],me=cam={shot:shot};
  var el=me.el=document.createElement('div');
  el.className='cam';
  el.innerHTML='<div class="top2"><b>'+x.name+'</b><button type="button" class="ico" data-act="camclose" aria-label="Close camera">&times;</button></div><div class="view"><video playsinline muted autoplay></video>'+outline(shot)+'</div><p class="tip">'+x.tip+'</p><div class="ctl"><button type="button" data-act="torch" hidden>Light</button><span></span><button type="button" class="snap" data-act="snap" aria-label="Take the photo" disabled></button></div>';
  dlg.appendChild(el);
  navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1440}}}).then(function(stream){
    if(cam!==me)return stream.getTracks().forEach(function(t){t.stop()}); // closed while asking permission
    me.stream=stream;
    var v=el.querySelector('video'),t=stream.getVideoTracks()[0];
    v.srcObject=stream;
    v.onloadedmetadata=function(){v.play();var b=el.querySelector('.snap');b.disabled=false;b.focus()};
    var can=t.getCapabilities&&t.getCapabilities();
    el.querySelector('[data-act=torch]').hidden=!(can&&can.torch);
  }).catch(function(){
    if(cam!==me)return;
    var guide=outline(shot);
    stopCam();
    me.el.innerHTML='<div class="top2"><b>'+x.name+'</b><button type="button" class="ico" data-act="camclose" aria-label="Close camera">&times;</button></div><div class="view">'+guide+'</div><p class="tip">'+x.tip+' The live outline needs camera permission, so use this as your guide.</p><div class="ctl"><button type="button" data-act="camupload">Upload</button><span></span><button type="button" class="use" data-act="camnative">Open camera</button></div>';
  });
}
function stopCam(){if(cam&&cam.stream){cam.stream.getTracks().forEach(function(t){t.stop()});cam.stream=null}}
function closeCam(){if(!cam)return;stopCam();cam.el.remove();cam=null}
function snap(){
  var v=cam.el.querySelector('video'),view=cam.el.querySelector('.view'),W=v.videoWidth,H=v.videoHeight;
  // Keep only what was visible on screen, so the photo matches the outline
  var k=Math.max(view.clientWidth/W,view.clientHeight/H),w=view.clientWidth/k,h=view.clientHeight/k;
  var c=cam.shotCanvas=document.createElement('canvas');
  c.width=Math.round(w);c.height=Math.round(h);
  c.getContext('2d').drawImage(v,(W-w)/2,(H-h)/2,w,h,0,0,c.width,c.height);
  v.pause();
  cam.el.querySelector('.tip').textContent='Is it clear and easy to see?';
  cam.el.querySelector('.ctl').innerHTML='<button type="button" data-act="retake">Retake</button><span></span><button type="button" class="use" data-act="use">Use photo</button>';
  cam.el.querySelector('.use').focus();
}
function torch(b){
  var t=cam.stream.getVideoTracks()[0],on=cam.torch=!cam.torch;
  t.applyConstraints({advanced:[{torch:on}]}).catch(function(){b.hidden=true});
}

/* ---------- Step 4: day and time ---------- */
function loadBusy(){
  if(!ENDPOINT)return;
  fetch(ENDPOINT).then(function(r){return r.json()}).then(function(j){
    busy=j.busy||{};
    if(S.slot!==null&&!slotOpen(S.day,S.slot))S.slot=null;
    if(dlg.open&&S.step===3)schedule(),showEstimate();
  }).catch(function(){}); // calendar unreachable: every slot stays a request the owner confirms
}
function slotOpen(day,h){
  var now=easternNow(),left=(utc(day)-utc(now.day))/36e5+h-now.hour;
  return left>=NOTICE_HOURS&&!(busy[day]||[]).some(function(b){return b[0]<h+SLOT_HOURS&&b[1]>h}); // busy = [[from, to], ...] in hours
}
function lastDay(){
  var end=addDays(easternNow().day,DAYS_AHEAD);
  return S.deal&&S.deal.by&&S.deal.by<end?S.deal.by:end;
}
function dayOpen(day){
  return day<=lastDay()&&CLOSED_DATES.indexOf(day)<0&&OPEN_WEEKDAYS.indexOf(utc(day).getUTCDay())>-1&&SLOT_STARTS.some(function(h){return slotOpen(day,h)});
}
function schedule(){
  var first=easternNow().day;
  while(!dayOpen(first)&&first<lastDay())first=addDays(first,1);
  var m=S.month||(S.day||first).slice(0,7),start=utc(m+'-01'),n=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate(),cells='';
  S.month=m;
  ['Su','Mo','Tu','We','Th','Fr','Sa'].forEach(function(d){cells+='<span aria-hidden="true">'+d+'</span>'});
  for(var b=start.getUTCDay();b--;)cells+='<i></i>';
  for(var i=1;i<=n;i++){var d=m+'-'+pad(i);cells+='<button type="button" data-act="day" data-d="'+d+'" aria-label="'+dayText(d)+'" aria-pressed="'+(S.day===d)+'"'+(dayOpen(d)?'':' disabled')+'>'+i+'</button>'}
  frame('Pick a day and time','<p>Choose a '+SLOT_HOURS+'-hour arrival window, Eastern time. We will text you to confirm it.'+(S.deal&&S.deal.by?' This deal is for visits through '+dayText(S.deal.by,{weekday:undefined})+'.':'')+'</p>'+
    '<div class="calhead"><button type="button" class="ico" data-act="month" data-n="-1" aria-label="Previous month"'+(m<=first.slice(0,7)?' disabled':'')+'>&lsaquo;</button><span>'+utc(m+'-01').toLocaleDateString('en-US',{timeZone:'UTC',month:'long',year:'numeric'})+'</span><button type="button" class="ico" data-act="month" data-n="1" aria-label="Next month"'+(m>=lastDay().slice(0,7)?' disabled':'')+'>&rsaquo;</button></div><div class="cal">'+cells+'</div>'+
    (S.day?'<fieldset><legend>'+dayText(S.day)+'</legend><div class="opts slots">'+SLOT_STARTS.filter(function(h){return slotOpen(S.day,h)}).map(function(h){return '<label><input type="radio" name="slot" value="'+h+'"'+(S.slot===h?' checked':'')+'>'+slotText(h)+'</label>'}).join('')+'</div></fieldset>':''),nextBar());
}
function checkSchedule(){
  if(!S.day)return fail('Please pick a day.');
  if(S.slot===null)return fail('Please pick a time.');
  if(!slotOpen(S.day,S.slot)){S.slot=null;schedule();showEstimate();return fail('That time just closed. Please pick another.')}
  return true;
}

/* ---------- Step 5: contact and review ---------- */
function rows(){
  var s=SERVICES[S.service],r=[['Service',S.deal?S.deal.name+' (holiday deal)':s.name]];
  s.ask.forEach(function(q){var v=S.a[q.k];r.push([{door:'Door',hole:'Has deadbolt',model:'Lock',locks:'Locks',keys:'Extra keys',working:'Working key',qty:'How many',inside:'Inside doors',problem:'Problem',items:'Install',have:'Has parts',keyfor:'Key opens',copies:'Keys needed',how:'Pickup'}[q.k],Array.isArray(v)?v.join(', '):String(v)])});
  var e=estimate();
  r.push(['When',dayText(S.day)+', '+slotText(S.slot)],['Town',S.town],['Estimate',e.text]);
  if(S.photos.length)r.push(['Photos',S.photos.length+' ('+S.photos.map(function(p){return SHOTS[p.shot].name.toLowerCase()}).filter(function(x,i,a){return a.indexOf(x)===i}).join(', ')+')']);
  if(S.notes.trim())r.push(['Notes',S.notes.trim()]);
  return r;
}
function table(r){return '<dl>'+r.map(function(x){return '<div><dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd></div>'}).join('')+'</dl>'}
function contact(){
  frame('Your details','<label class="fld" style="margin-top:0">Your name<input name="name" autocomplete="name" maxlength="80" value="'+esc(S.name)+'"></label>'+
    '<label class="fld">Phone number<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="25" value="'+esc(S.phone)+'"></label>'+
    '<label class="fld">Street address <small>(optional, you can share it later)</small><input name="address" autocomplete="street-address" maxlength="160" value="'+esc(S.address)+'"></label>'+
    '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">'+
    '<h3>Check your request</h3>'+table(rows())+'<p>We confirm your total price and time before we head out. <a href="privacy.html" target="_blank">How we handle your information</a></p>',nextBar(ENDPOINT?'Send booking request':'Continue to send'));
}
function checkContact(){
  if(!S.name.trim())return fail('Please enter your name.');
  var n=S.phone.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'');
  if(n.length!==10)return fail('Please enter a 10-digit phone number.');
  return true;
}

/* ---------- Sending ---------- */
function message(){
  var r=[['Name',S.name.trim()],['Phone',S.phone.trim()]].concat(rows());
  if(S.address.trim())r.push(['Address',S.address.trim()]);
  return 'NEW BOOKING\n'+r.map(function(x){return x[0]+': '+x[1]}).join('\n');
}
function smsLink(body){return 'sms:'+PHONE+'?&amp;body='+encodeURIComponent(body)}
function photoFiles(){return S.photos.map(function(p,i){return new File([p.blob],(i+1)+'-'+p.shot+'.jpg',{type:'image/jpeg'})})}
function dataUrl(blob){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result.split(',')[1])};r.onerror=no;r.readAsDataURL(blob)})}
function submit(){
  if(!ENDPOINT)return go(STEPS.length);
  var b=dlg.querySelector('[data-act=next]'),trap=dlg.querySelector('.hp').value;
  b.disabled=true;b.textContent='Sending...';fail('');
  Promise.all(S.photos.map(function(p){return dataUrl(p.blob).then(function(d){return {name:SHOTS[p.shot].name,data:d}})})).then(function(ph){
    // text/plain keeps this a simple request, which is what Google web apps accept from another site
    return fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({id:S.id,website:trap,service:S.deal?S.deal.name:SERVICES[S.service].name,name:S.name.trim(),phone:S.phone.trim(),address:S.address.trim(),town:S.town,day:S.day,slot:S.slot,hours:SLOT_HOURS,details:message(),photos:ph})});
  }).then(function(r){return r.json()}).then(function(j){
    if(j.ok){S.sent=true;return done()}
    if(j.error==='taken'){(busy[S.day]=busy[S.day]||[]).push([S.slot,S.slot+SLOT_HOURS]);S.slot=null;go(3);return fail('Someone just took that time. Please pick another.')}
    throw new Error(j.error);
  }).catch(function(){S.failed=true;go(STEPS.length)});
}
function done(){
  frame('Request sent',"<p>Thanks, "+esc(S.name.trim())+". We'll text you at "+esc(S.phone.trim())+' to confirm your time and total price.</p>'+table(rows())+'<div class="stack"><button type="button" class="bk-go" data-act="close">Done</button><a class="bk-alt" href="tel:'+PHONE+'">Call '+PHONE_TEXT+'</a></div>');
  dlg.querySelector('header b').textContent='Done';
  dlg.querySelector('#bk-h').focus();
}
/* Used when there is no web app, or it could not be reached: the customer's own phone sends the request */
function handoff(){
  var n=S.photos.length,files=n?photoFiles():[],share=n&&navigator.canShare&&navigator.canShare({files:files});
  frame(n?'Two quick taps to send':'One tap to send',(S.failed?'<p>We could not send it from the website just now, so please send it from your phone.</p>':'')+
    '<div class="send"><h3>'+(n?'1. ':'')+'Send your booking</h3><p>Your message is written for you. Press send when it opens. Your request reaches us once you send it.</p><div class="stack"><a class="bk-go" href="'+smsLink(message())+'">Text my booking</a><button type="button" class="bk-alt" data-act="copy">Copy it instead</button></div></div>'+
    (n?'<div class="send"><h3>2. Send your photo'+(n>1?'s':'')+'</h3><p>'+(share?'Choose Messages, then pick <span style="white-space:nowrap">'+PHONE_TEXT+'</span> as the contact.':'Save '+(n>1?'them':'it')+', then add '+(n>1?'them':'it')+' to the same text or email.')+'</p><div class="stack"><button type="button" class="bk-go" data-act="'+(share?'share':'save')+'">'+(share?'Send ':'Save ')+n+' photo'+(n>1?'s':'')+'</button><button type="button" class="bk-alt" data-act="copynum">Copy '+PHONE_TEXT+'</button></div></div>':'')+
    '<p>On a computer? <a href="mailto:'+EMAIL+'?subject='+encodeURIComponent('NEW BOOKING')+'&amp;body='+encodeURIComponent(message())+'">Email your booking</a> or call '+PHONE_TEXT+'.</p><p>We will text you back to confirm your time and total price.</p>');
}
function copy(text,b){
  var was=b.textContent;
  navigator.clipboard.writeText(text).then(function(){b.textContent='Copied'},function(){b.textContent='Could not copy'}).then(function(){setTimeout(function(){b.textContent=was},2000)});
}
function save(){photoFiles().forEach(function(f,i){setTimeout(function(){var a=document.createElement('a');a.href=S.photos[i].url;a.download=f.name;a.click()},i*300)})}

/* ---------- Taps and typing ---------- */
var CHECKS=[null,checkQuestions,checkPhotos,checkSchedule,checkContact];
var ACT={
  close:close,
  back:function(){go(S.step===-1?0:S.step-1)},
  next:function(){if(CHECKS[S.step]())S.step===STEPS.length-1?submit():go(S.step+1)},
  lockout:function(){go(-1)},
  service:function(b){choose(b.dataset.k,null);render()},
  deal:function(b){var d=deals()[b.dataset.i];if(!d)return render();choose(d.service,d);render()},
  less:function(b){count(b,-1)},more:function(b){count(b,1)},
  camera:function(b){openCam(b.dataset.id)},
  upload:function(b){pickFile(b.dataset.id)},
  drop:function(b){URL.revokeObjectURL(S.photos.splice(b.dataset.i,1)[0].url);refreshPhotos()},
  camclose:closeCam,snap:snap,torch:torch,
  retake:function(){var s=cam.shot;closeCam();openCam(s)},
  use:function(){var c=cam.shotCanvas,s=cam.shot;closeCam();addPhoto(c,c.width,c.height,s).then(function(){refreshPhotos()},function(){refreshPhotos('That photo did not save. Please try again.')})},
  camupload:function(){var s=cam.shot;closeCam();pickFile(s)},
  camnative:function(){var s=cam.shot;closeCam();pickFile(s,true)},
  month:function(b){var d=utc(S.month+'-01');d.setUTCMonth(d.getUTCMonth()+ +b.dataset.n);S.month=d.toISOString().slice(0,7);schedule();showEstimate()},
  day:function(b){S.day=b.dataset.d;if(S.slot!==null&&!slotOpen(S.day,S.slot))S.slot=null;schedule();showEstimate();dlg.querySelector('fieldset').scrollIntoView({block:'nearest'});dlg.querySelector('[data-d="'+S.day+'"]').focus({preventScroll:true})},
  copy:function(b){copy(message(),b)},copynum:function(b){copy(PHONE_TEXT,b)},
  share:function(){navigator.share({files:photoFiles()}).catch(function(){})},save:save
};
function count(b,n){
  var q=SERVICES[S.service].ask.filter(function(q){return q.k===b.dataset.k})[0];
  S.a[q.k]=Math.min(q.n[1],Math.max(q.n[0],S.a[q.k]+n));
  b.parentNode.querySelector('output').textContent=S.a[q.k];showEstimate();
}
function click(e){
  var b=e.target.closest('[data-act]');
  if(b&&!b.disabled)ACT[b.dataset.act](b);
}
function input(e){
  var t=e.target,k=t.name;
  if(!k||k==='website')return;
  if(k==='slot')S.slot=+t.value;
  else if(k==='agree')S.agree=t.checked;
  else if(k in {town:1,notes:1,name:1,phone:1,address:1})S[k]=t.value;
  else if(t.type==='radio')S.a[k]=t.value;
  else S.a[k]=[].map.call(dlg.querySelectorAll('input[name="'+k+'"]:checked'),function(x){return x.value});
  fail('');showEstimate();
}

document.addEventListener('click',function(e){
  var a=e.target.closest('[data-book]');
  if(!a||e.defaultPrevented||typeof HTMLDialogElement!=='function')return; // very old phones keep the text link
  e.preventDefault();
  open(a.dataset.book,a.dataset.deal,a.dataset.model);
});
if(/^#book\b/.test(location.hash))window.addEventListener('load',function(){open('')}); // link straight to booking: .../#book
})();

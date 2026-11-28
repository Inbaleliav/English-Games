
(function(){
'use strict';
var D=window.DATA, ST=D.story, W=D.words, BYK={}; W.forEach(function(w){BYK[w.k]=w;});
var $=function(id){return document.getElementById(id);};
var app=$('app');
var KEY='argon9_v1';
var S=load();
function load(){try{var s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v===1)return s;}catch(e){}return {v:1,stars:0,done:[],sets:[],mem:{},mute:false,track:null};}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function mem(k){return S.mem[k]||(S.mem[k]={lv:0,ok:0,bad:0,seen:0});}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function en(s){return '<bdi dir="ltr" class="en">'+esc(s)+'</bdi>';}
function img(k){return 'img/w/'+k+'.webp';}
function isP(k){return BYK[k].p;}
function poolOf(k){return W.filter(function(w){return w.p===BYK[k].p;}).map(function(w){return w.k;});}
/* audio: natural recorded voice only */
var cur=null;
function play(src){try{if(cur){cur.pause();}cur=new Audio(src);cur.play().catch(function(){});}catch(e){}}
function wa(k){return 'audio/w_'+k+'.mp3';} function sa(k){return 'audio/s_'+k+'.mp3';} function ta(k){return 'audio/t_'+k+'.mp3';}
/* effects (can be muted) */
var AC=null;
function fx(good){if(S.mute)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();var o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(AC.destination);var t=AC.currentTime;o.frequency.setValueAtTime(good?660:300,t);if(good)o.frequency.setValueAtTime(880,t+.09);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.start(t);o.stop(t+.26);}catch(e){}}
/* spaced retrieval: pick words, weak words first, mastered words less often */
function weight(k){var m=mem(k);return 1+m.bad*3-Math.min(m.ok,4)*0.6+(m.seen?0:1);}
function pickWords(n,pool){pool=pool||W.map(function(w){return w.k;});var arr=pool.map(function(k){return {k:k,r:Math.random()*Math.max(.3,weight(k))};});arr.sort(function(a,b){return b.r-a.r;});return arr.slice(0,n).map(function(a){return a.k;});}
var SYN=[['begin','start'],['wonderful','excellent'],['time','a_long_time','minute'],['worry','problem'],['easy','simple'],['really','exactly']];
function near(a,b){return SYN.some(function(g){return g.indexOf(a)>=0&&g.indexOf(b)>=0;});}
function distract(k,n,pool){pool=pool||poolOf(k);var p=shuffle((pool||W.map(function(w){return w.k;})).filter(function(x){return x!==k&&!near(x,k)&&BYK[x].he!==BYK[k].he;}));return p.slice(0,n);}
function mark(k,ok){var m=mem(k);m.seen++;if(ok){m.ok++;m.lv=Math.min(4,m.lv+1);}else{m.bad++;m.lv=Math.max(0,m.lv-1);}save();}
var PRAISE=['Very good!','Excellent!','Great!','Well done!','Good job!','Super!','Perfect!'];
function praise(){return PRAISE[Math.floor(Math.random()*PRAISE.length)];}
function head(title){return '<header><button class="ib" id="hHome" type="button" aria-label="למסך הראשי"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor"/></svg></button><b style="color:var(--navy)">'+esc(title||'')+'</b><span class="stars" id="hStars">'+S.stars+' נק׳</span></header>';}
function wireHead(){var h=$('hHome');if(h)h.onclick=home;}
function star(n){S.stars+=n||1;save();var e=$('hStars');if(e){e.textContent=S.stars+' נק׳';e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');}}
var OPEN=/[?&]open=1/.test(location.search);
function unlocked(i){return OPEN||i===0||S.done.indexOf(i-1)>=0||S.done.indexOf(i)>=0;}
var NON='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="18" r="2.5" fill="currentColor"/><circle cx="17" cy="16" r="2.5" fill="currentColor"/></svg>',NOFF='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="18" r="2.5" fill="currentColor"/><circle cx="17" cy="16" r="2.5" fill="currentColor"/><path d="M3 3l18 18" stroke="currentColor" stroke-width="2.2"/></svg>',LOCK='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

/* ===== home ===== */
function digitBox(upto){var c=ST.code,h='<div class="code" aria-label="קוד">';for(var i=0;i<6;i++){var on=S.done.indexOf(i)>=0||(upto!==undefined&&i<=upto);h+='<span class="dg'+(on?' on':'')+'">'+(on?c[i]:'')+'</span>';}return h+'</div>';}
function home(){
  if(!S.name&&!OPEN){askName();return;}
  if(!S.track){chooseTrack();return;}
  var h='<header><button class="ib" id="trk" type="button" aria-label="החלפת הקבצה">'+(S.track==='B'?'ב׳':'ג׳')+'</button><button class="ib" id="mute" type="button" aria-label="'+(S.mute?'הפעלת צלילים':'השתקת צלילים')+'">'+(S.mute?NOFF:NON)+'</button><span class="stars">'+S.stars+' נק׳</span></header>';
  h+='<img class="hero" src="img/s/s0.webp" alt="יעל ושירה"><h1>'+esc(ST.title)+'</h1><p class="sub">'+esc(ST.sub)+'</p><div class="say">'+esc(ST.intro)+'</div>'+digitBox()+'<div class="stl">';
  ST.st.forEach(function(n,i){var ok=S.done.indexOf(i)>=0,lk=!unlocked(i);h+='<button class="st'+(lk?' lock':'')+'" type="button" data-st="'+i+'"'+(lk?' disabled':'')+'><img src="img/s/s'+(i+1)+'.webp" alt=""><span><b>'+(i+1)+'. '+esc(n[0])+'</b><small>'+esc(n[1])+'</small></span>'+(ok?'<span class="ok">'+ST.code[i]+'</span>':(lk?'<span class="lk">'+LOCK+'</span>':''))+'</button>';});
  h+='</div><p class="foot" style="text-align:center;margin-top:14px">ההתקדמות נשמרת במכשיר.</p><button class="lnk" id="reset" type="button">להתחיל מחדש</button>';
  app.innerHTML=h;
  $('mute').onclick=function(){S.mute=!S.mute;save();home();};
  $('trk').onclick=chooseTrack;
  $('reset').onclick=function(){if(confirm('למחוק את כל ההתקדמות?')){localStorage.removeItem(KEY);S=load();home();}};
  app.querySelectorAll('[data-st]').forEach(function(b){b.onclick=function(){story(+b.dataset.st);};});
  window.scrollTo(0,0);
}
function chooseTrack(){
  app.innerHTML='<img class="hero" src="img/s/s0.webp" alt=""><h1>'+esc(ST.title)+'</h1><p class="sub" style="font-size:19px;color:var(--navy);font-weight:600">באיזו הקבצה למדת בשנה שעברה?</p><div class="opts" style="max-width:320px;margin:0 auto">'+
   '<button class="op" type="button" data-t="B"><b>הקבצה ב׳</b></button><button class="op" type="button" data-t="C"><b>הקבצה ג׳</b></button></div>';
  app.querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){S.track=b.dataset.t;save();home();};});window.scrollTo(0,0);
}
function story(i){
  var s=ST.st[i];
  app.innerHTML=head('תחנה '+(i+1))+'<img class="hero" src="img/s/s'+(i+1)+'.webp" alt=""><h2>'+esc(s[0])+'</h2><div class="say">'+esc(s[2])+'</div><button class="btn" id="go" type="button">להתחיל</button>';
  wireHead();$('go').onclick=function(){[st1,st2,st3,st4,st5,st6][i]();};window.scrollTo(0,0);
}
/* ===== generic question runner ===== */
function runQs(title,qs,onEnd,opt){
  opt=opt||{};var i=0,right=0,weak={},learned={},tries=0,clues=0;
  function show(){
    if(i>=qs.length){onEnd({right:right,total:qs.length,weak:Object.keys(weak),learned:Object.keys(learned),clues:clues});return;}
    var q=qs[i];tries=0;
    var h=head(title)+'<div class="prog"><i style="width:'+(i/qs.length*100)+'%"></i></div>';
    if(opt.clueBox)h+='<div id="clues">'+opt.clueBox()+'</div>';
    h+=q.top||'';
    h+='<div class="q" dir="auto">'+q.q+'</div><div class="opts'+(q.pics?' pics':'')+'" id="ops">';
    q.o.forEach(function(o,j){h+='<button class="op" type="button" data-j="'+j+'">'+o.html+'</button>';});
    h+='</div><div class="fb" id="fb"></div><button class="btn hide" id="nx" type="button">הלאה</button>';
    app.innerHTML=h;wireHead();
    
    app.querySelectorAll('[data-snd]').forEach(function(b){b.onclick=function(){play(b.dataset.snd);};});
    app.querySelectorAll('#ops .op').forEach(function(b){b.onclick=function(){answer(b,+b.dataset.j);};});
    $('nx').onclick=function(){i++;show();};
    window.scrollTo(0,0);
  }
  function answer(b,j){
    var q=qs[i],o=q.o[j],fb=$('fb');if(b.disabled)return;
    if(o.ok){b.classList.add('right','pop');fx(true);if(tries===0){right++;star(1);}
      if(q.k){mark(q.k,tries===0);learned[q.k]=1;}
      fb.className='fb good';fb.innerHTML=en(praise())+(q.after?' '+q.after:'')+(q.done?' '+spk(q.done,false,'השמעה'):'');fb.querySelectorAll('[data-snd]').forEach(function(b){b.onclick=function(){play(b.dataset.snd);};});
      app.querySelectorAll('#ops .op').forEach(function(x){x.disabled=true;});
      if(q.onRight)q.onRight();
      if(opt.onRight){var r=opt.onRight(right);if(r){$('clues').innerHTML=opt.clueBox();}}
      
      $('nx').classList.remove('hide');
    }else{tries++;b.classList.add('wrong');b.disabled=true;fx(false);if(q.k){weak[q.k]=1;if(tries===1)mark(q.k,false);}
      fb.className='fb bad';fb.innerHTML=en('Try again!')+' '+(q.hint||'');
    }
  }
  show();
}
function summary(i,r,extra){
  if(S.done.indexOf(i)<0)S.done.push(i);save();recRes(i,r);
  var h=head('סיכום תחנה '+(i+1))+'<h2>סיכום: '+ST.st[i][0]+'</h2>'+digitBox(i)+'<ul class="sum">';
  if(r.learned)h+='<li>מילים שתרגלת: <b>'+r.learned.length+'</b></li>';
  h+='<li>תשובות נכונות בניסיון הראשון: <b>'+r.right+' מתוך '+r.total+'</b></li></ul>';
  if(r.weak&&r.weak.length){h+='<p style="margin:10px 0 4px">כדאי לתרגל שוב:</p><div class="chips">'+r.weak.map(function(k){return '<span class="chip">'+en(BYK[k].w)+' = '+esc(BYK[k].he)+'</span>';}).join('')+'</div><p class="foot">המילים האלה יחזרו אלייך בתחנות הבאות.</p>';}
  else h+='<p style="margin:10px 0">אין מילים לתרגל שוב. '+en('Excellent!')+'</p>';
  h+=extra||'';
  h+=(i<5?'<button class="btn" id="nxs" type="button">לתחנה הבאה</button>':'')+'<button class="btn sec" id="hm" type="button">למסך הראשי</button>';
  app.innerHTML=h;wireHead();$('hm').onclick=home;if($('nxs'))$('nxs').onclick=function(){story(i+1);};window.scrollTo(0,0);
}
function heOpts(k,n){return shuffle([k].concat(distract(k,n||3))).map(function(x){return {html:esc(BYK[x].he),ok:x===k};});}
function enOpts(k,n){return shuffle([k].concat(distract(k,n||3))).map(function(x){return {html:en(BYK[x].w),ok:x===k};});}
function picOpts(k){return shuffle([k].concat(distract(k,3))).map(function(x){return {html:'<img src="'+img(x)+'" alt="">',ok:x===k};});}
var SPK='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
function spk(src,big,label){return '<button class="spk'+(big?' big':'')+'" type="button" data-snd="'+src+'" aria-label="'+(label||'השמעה')+'" title="'+(label||'השמעה')+'">'+SPK+'</button>';}
function sndBtn(src,big,label){return '<div style="text-align:center">'+spk(src,big,label)+'</div>';}
function hintW(k){return 'המילה '+en(BYK[k].w)+' פירושה <b>'+esc(BYK[k].he)+'</b>.';}
/* ===== station 1: meet the words ===== */
var SETS=[];for(var a=0;a<W.length;a+=10)SETS.push(W.slice(a,a+10).map(function(w){return w.k;}));
function st1(){
  var h=head('תחנה 1')+'<h2>'+ST.st[0][0]+': מילים חדשות</h2><p style="margin-bottom:10px">בחרי קבוצת מילים. אחרי כל כרטיס יש שאלה קטנה.</p><div class="stl">';
  SETS.forEach(function(s,i){var ok=S.sets.indexOf(i)>=0;h+='<button class="st" type="button" data-set="'+i+'"><img src="'+img(s[0])+'" alt=""><span><b>קבוצה '+(i+1)+'</b><small class="en">'+s.slice(0,3).map(function(k){return BYK[k].w;}).join(', ')+'...</small></span>'+(ok?'<span class="ok">הושלם</span>':'')+'</button>';});
  h+='</div>';
  if(S.sets.length>=SETS.length||OPEN)h+='<button class="btn" id="fin1" type="button">סיום התחנה</button>';
  app.innerHTML=h;wireHead();
  app.querySelectorAll('[data-set]').forEach(function(b){b.onclick=function(){learnSet(+b.dataset.set);};});
  if($('fin1'))$('fin1').onclick=function(){var lw=[];SETS.forEach(function(s){lw=lw.concat(s);});var weak=lw.filter(function(k){return mem(k).bad>0&&mem(k).ok<2;});summary(0,{right:S.s1right||0,total:S.s1total||0,learned:lw,weak:weak});};
  window.scrollTo(0,0);
}
function learnSet(si){
  var ks=SETS[si],ci=0;
  function card(){
    if(ci>=ks.length){quiz();return;}
    var w=BYK[ks[ci]];
    var h=head('קבוצה '+(si+1))+'<div class="prog"><i style="width:'+(ci/ks.length*100)+'%"></i></div><div class="card"><img class="w" src="'+img(w.k)+'" alt="">'+'<div class="wrow"><span class="word en">'+esc(w.w)+'</span>'+spk(wa(w.k),false,'השמעת המילה')+'</div>'+(w.p?'':'<div class="wrow"><span class="sent en">'+esc(w.s)+'</span>'+spk(sa(w.k),false,'השמעת המשפט')+'</div>')+
      '<div style="margin-top:12px"><button class="btn sec" id="rev" type="button" style="max-width:180px">מה הפירוש?</button><div class="he hide" id="he">'+esc(w.he)+'</div></div></div>'+
      '<button class="btn" id="nx" type="button">הכרטיס הבא</button>';
    app.innerHTML=h;wireHead();
    app.querySelectorAll('[data-snd]').forEach(function(b){b.onclick=function(){play(b.dataset.snd);};});
    $('rev').onclick=function(){$('he').classList.remove('hide');$('rev').classList.add('hide');};
    $('nx').onclick=function(){ci++;card();};
    window.scrollTo(0,0);
  }
  function quiz(){
    var qs=shuffle(ks).map(function(k){return {k:k,q:'מה הפירוש של '+en(BYK[k].w+'?')+' '+spk(wa(k)),top:'',o:heOpts(k),hint:''};});
    runQs('בדיקה: קבוצה '+(si+1),qs,function(r){if(S.sets.indexOf(si)<0)S.sets.push(si);S.s1right=(S.s1right||0)+r.right;S.s1total=(S.s1total||0)+r.total;save();S.res=S.res||{};S.res[0]={right:S.s1right,total:S.s1total,at:new Date().toISOString()};save();sync();
      app.innerHTML=head('קבוצה '+(si+1))+'<h2>הקבוצה הושלמה</h2><ul class="sum"><li>מילים שנלמדו: <b>'+ks.length+'</b></li><li>נכונות בניסיון הראשון: <b>'+r.right+' מתוך '+r.total+'</b></li></ul>'+(r.weak.length?'<p>כדאי לתרגל שוב:</p><div class="chips">'+r.weak.map(function(k){return '<span class="chip">'+en(BYK[k].w)+' = '+esc(BYK[k].he)+'</span>';}).join('')+'</div>':'')+'<button class="btn" id="bk" type="button">חזרה לקבוצות</button>';
      wireHead();$('bk').onclick=st1;});
  }
  card();
}

/* ===== station 2: matching ===== */
function st2(){
  var ks=pickWords(12),qs=ks.map(function(k,i){var w=BYK[k],t=i%4;
    if(t===0)return {k:k,q:'איזו תמונה מתאימה ל־'+en(w.w)+' '+spk(wa(k)),o:picOpts(k),pics:true,hint:hintW(k)};
    if(t===1)return {k:k,q:'מה הפירוש? '+spk(wa(k)),top:'<div class="word en" style="text-align:center">'+esc(w.w)+'</div>',o:heOpts(k),hint:hintW(k)};
    if(t===2)return {k:k,q:'מה מתאים לתמונה?',top:'<img class="qi" src="'+img(k)+'" alt="">',o:enOpts(k),hint:hintW(k)};
    return {k:k,q:'מה באנגלית: <b>'+esc(w.he)+'</b>?',o:enOpts(k),hint:hintW(k)};});
  runQs(ST.st[1][0],qs,function(r){summary(1,r);});
}
/* ===== station 3: sentences ===== */
function cloze(s,w){var re=new RegExp('\\b'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i');return s.replace(re,'_____');}
function st3(){
  var pool=W.filter(function(w){return !w.p;}).map(function(w){return w.k;});
  var ks=pickWords(12,pool),qs=ks.map(function(k,i){var w=BYK[k];
    return {k:k,q:en(cloze(w.s,w.w))+' '+spk(sa(k),false,'הקראת המשפט'),top:i%3===0?'<img class="qi" src="'+img(k)+'" alt="">':'',o:enOpts(k),hint:hintW(k),after:'<br>'+en(w.s),done:sa(k)};});
  var ph=shuffle(W.filter(function(w){return w.p;})).slice(0,3);
  ph.forEach(function(w){qs.push({k:w.k,q:'מה אומרים באנגלית: <b>'+esc(w.he)+'</b>',o:enOpts(w.k),hint:hintW(w.k),done:wa(w.k)});});
  runQs(ST.st[2][0],shuffle(qs),function(r){summary(2,r);});
}
/* ===== station 4: modals ===== */
function st4(){
  var intro=head('תחנה 4')+'<h2>'+esc(ST.st[3][0])+'</h2><div class="rules">'+
   '<div><b class="en">can</b> יכולה</div><div><b class="en">can\'t</b> לא יכולה</div><div><b class="en">should</b> כדאי / צריך</div><div><b class="en">shouldn\'t</b> לא כדאי / אסור</div></div>'+
   '<p class="foot" style="text-align:center">'+en('can / should + verb')+' &nbsp;·&nbsp; '+en('You should practice.')+'</p><button class="btn" id="go" type="button">להתחיל</button>';
  app.innerHTML=intro;wireHead();
  $('go').onclick=function(){
    var qs=shuffle(D.mod).slice(0,10).map(function(m){var full=m.s.replace('___',m.o[0]);return {q:en(m.s)+' '+spk(m.a,false,'הקראת המשפט'),o:shuffle(m.o.map(function(o,j){return {html:en(o),ok:j===0};})),hint:'קראי שוב את כל המשפט. מה מתאים: יכולת, או עצה?',after:'<br>'+en(full),done:m.a};});
    shuffle(D.tips).slice(0,4).forEach(function(t){qs.push({q:'מה העצה הכי טובה?',top:'<div class="seg en" style="text-align:left">'+esc(t.q)+' '+spk(t.qa)+'</div>',o:shuffle(t.o.map(function(o,j){return {html:en(o),ok:j===0};})),hint:'איזו עצה באמת תעזור?',done:t.aa});});
    runQs(ST.st[3][0],qs,function(r){summary(3,r);});
  };
  window.scrollTo(0,0);
}
/* ===== station 5: reading ===== */
function st5(){
  var T=D.txt[S.track||'B'],seg=0,right=0,total=0;
  function lineHTML(l){return '<p class="ln">'+(l.who?'<b class="who">'+esc(l.who)+':</b> ':'')+esc(l.t)+' '+spk(l.a,false,'השמעה')+'</p>';}
  function read(){
    if(seg>=T.segs.length){summary(4,{right:right,total:total,weak:[]});return;}
    var h=head(ST.st[4][0])+'<div class="prog"><i style="width:'+(seg/T.segs.length*100)+'%"></i></div><h2 class="en" style="text-align:left">'+esc(T.title)+' <small style="color:var(--mut);font-size:14px">'+(seg+1)+'/'+T.segs.length+'</small></h2>'+
      '<div class="seg en">'+T.segs[seg].map(lineHTML).join('')+'</div>'+(/[¹²³]/.test(T.segs[seg].map(function(l){return l.t;}).join(''))?'<p class="foot en" style="text-align:left">'+esc(T.foot)+'</p>':'')+
      '<button class="btn" id="go" type="button">לשאלות</button>';
    app.innerHTML=h;wireHead();app.querySelectorAll('[data-snd]').forEach(function(b){b.onclick=function(){play(b.dataset.snd);};});
    $('go').onclick=qsFor;window.scrollTo(0,0);
  }
  function qsFor(){
    var segHTML='<details style="margin-bottom:8px"><summary style="color:var(--blue)">להציג שוב את הקטע</summary><div class="seg en" style="font-size:16px">'+T.segs[seg].map(lineHTML).join('')+'</div></details>';
    var qs=T.rq.filter(function(q){return q.seg===seg;}).map(function(q){return {q:en(q.q),top:segHTML,o:shuffle(q.o.map(function(o,j){return {html:/[\u0590-\u05FF]/.test(o)?esc(o):en(o),ok:j===0};})),hint:'חפשי את התשובה בקטע.'};});
    runQs(ST.st[4][0],qs,function(r){right+=r.right;total+=r.total;seg++;read();});
  }
  read();
}
/* ===== station 6: final ===== */
function st6(){
  var ks=pickWords(9),qs=[];
  ks.forEach(function(k,i){var w=BYK[k],t=i%3;
    if(t===0)qs.push({k:k,q:'מה הפירוש? '+spk(wa(k)),top:'<div class="word en" style="text-align:center">'+esc(w.w)+'</div>',o:heOpts(k),hint:hintW(k)});
    else if(t===1&&!w.p)qs.push({k:k,q:en(cloze(w.s,w.w))+' '+spk(sa(k),false,'הקראת המשפט'),o:enOpts(k),hint:hintW(k),done:sa(k)});
    else qs.push({k:k,q:'מה באנגלית: <b>'+esc(w.he)+'</b>?',o:enOpts(k),hint:hintW(k)});});
  shuffle(D.mod).slice(0,3).forEach(function(m){qs.push({q:en(m.s)+' '+spk(m.a,false,'הקראת המשפט'),o:shuffle(m.o.map(function(o,j){return {html:en(o),ok:j===0};})),hint:'יכולת או עצה?',done:m.a});});
  var T=D.txt[S.track||'B'];
  shuffle(T.rq.filter(function(q){return !/[\u0590-\u05FF]/.test(q.o[0]);})).slice(0,3).forEach(function(q){qs.push({q:en(q.q),o:shuffle(q.o.map(function(o,j){return {html:en(o),ok:j===0};})),hint:'זה מהטקסט שקראת.'});});
  runQs(ST.st[5][0],shuffle(qs),function(r){finale(r);});
}
function finale(r){
  if(S.done.indexOf(5)<0)S.done.push(5);save();star(5);recRes(5,r);
  var h=head('הסיסמה')+'<img class="hero" src="img/s/s6.webp" alt=""><h2>'+en('Unlocked!')+'</h2>'+digitBox()+'<div class="say">'+esc(ST.end)+'</div>'+
    '<ul class="sum"><li>נכונות באתגר: <b>'+r.right+' מתוך '+r.total+'</b></li><li>נקודות: <b>'+S.stars+'</b></li></ul>'+
    (r.weak.length?'<p>כדאי לתרגל שוב:</p><div class="chips">'+r.weak.map(function(k){return '<span class="chip">'+en(BYK[k].w)+' = '+esc(BYK[k].he)+'</span>';}).join('')+'</div>':'')+
    '<button class="btn" id="again" type="button">עוד סבב תרגול</button><button class="btn sec" id="hm" type="button">למסך הראשי</button>';
  app.innerHTML=h;wireHead();$('hm').onclick=home;$('again').onclick=st6;fx(true);window.scrollTo(0,0);
}
var GTITLE="מבצע חודש ארגון: הקוד הנעלם",NAMEHERO_FULL=false;

/* ===== tracking (teacher dashboard) ===== */
function pidGet(){if(!S.pid){var a=new Uint8Array(12);(window.crypto||{getRandomValues:function(x){for(var i=0;i<x.length;i++)x[i]=Math.random()*256|0;return x;}}).getRandomValues(a);S.pid=Array.prototype.map.call(a,function(x){return ('0'+x.toString(16)).slice(-2);}).join('');save();}return S.pid;}
function weakList(){return Object.keys(S.mem).filter(function(k){var m=S.mem[k];return BYK[k]&&m.bad>0&&m.bad>=m.ok-1;}).sort(function(a,b){return S.mem[b].bad-S.mem[a].bad;}).slice(0,10).map(function(k){return BYK[k].w;});}
function sync(visit){if(!S.name||OPEN)return;try{fetch('/api/progress',{method:'POST',headers:{'content-type':'application/json'},keepalive:true,body:JSON.stringify({pid:pidGet(),name:S.name,data:{track:S.track||null,done:S.done,stars:S.stars,res:S.res||{},weak:weakList(),sets:(S.sets||[]).length,finished:S.done.indexOf(5)>=0,visit:!!visit}})}).catch(function(){});}catch(e){}}
function recRes(i,r){S.res=S.res||{};S.res[i]={right:r.right,total:r.total,at:new Date().toISOString()};save();sync();}
function askName(){
  app.innerHTML='<img class="hero'+(NAMEHERO_FULL?' full':'')+'" src="img/s/s0.webp" alt=""><h1>'+esc(GTITLE)+'</h1><div class="card" style="text-align:right"><p style="margin-bottom:8px;font-weight:700;color:var(--navy)">מה השם שלך?</p>'+
   '<input id="nmIn" type="text" maxlength="40" autocomplete="off" placeholder="שם פרטי ושם משפחה" style="width:100%;font:inherit;font-size:18px;padding:12px;border:2px solid #D3D8DF;border-radius:12px;direction:rtl">'+
   '<button class="btn" id="nmGo" type="button">כניסה למשחק</button><p class="foot" id="nmMsg"></p></div>';
  $('nmGo').onclick=function(){var v=$('nmIn').value.replace(/\s+/g,' ').trim();if(v.length<2){$('nmMsg').textContent='כתבי את השם שלך';return;}S.name=v;save();sync(true);home();};
  $('nmIn').onkeydown=function(e){if(e.key==='Enter')$('nmGo').onclick();};window.scrollTo(0,0);
}

window.GAME={S:function(){return S;},home:home,story:story,st:[st1,st2,st3,st4,st5,st6],summary:summary,finale:finale,SETS:SETS};
var qp=new URLSearchParams(location.search),dm=qp.get('demo');
if(qp.get('track'))S.track=qp.get('track');
if(dm==='done'){S.done=[0,1,2,3,4];S.sets=SETS.map(function(_,i){return i;});if(!S.track)S.track='B';save();}
home();
if(S.name)sync(true);
if(dm&&/^st\d$/.test(dm)){[st1,st2,st3,st4,st5,st6][+dm[2]-1]();}
if(dm&&/^story\d$/.test(dm)){story(+dm[5]);}
})();

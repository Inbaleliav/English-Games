
(function(){
'use strict';
var D=window.DATA, ST=window.STORY, W=D.words, BYK={}; W.forEach(function(w){BYK[w.k]=w;});
var $=function(id){return document.getElementById(id);};
var app=$('app');
var KEY='argon_v1';
var S=load();
function load(){try{var s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v===1)return s;}catch(e){}return {v:1,stars:0,done:[],sets:[],mem:{},mute:false};}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
function mem(k){return S.mem[k]||(S.mem[k]={lv:0,ok:0,bad:0,seen:0});}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function en(s){return '<bdi dir="ltr" class="en">'+esc(s)+'</bdi>';}
function img(k){return 'img/w/'+k+'.webp';}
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
var SYN=[['kid','kids','children'],['son','daughter','parents','children'],['watch','movie'],['lunch','dinner','food','snacks'],['climb','mountain'],['buy','market','money'],['strong','brave','hero'],['kind','please'],['town','street','place','country']];
function near(a,b){return SYN.some(function(g){return g.indexOf(a)>=0&&g.indexOf(b)>=0;});}
function distract(k,n,pool){var p=shuffle((pool||W.map(function(w){return w.k;})).filter(function(x){return x!==k&&!near(x,k)&&BYK[x].he!==BYK[k].he;}));return p.slice(0,n);}
function mark(k,ok){var m=mem(k);m.seen++;if(ok){m.ok++;m.lv=Math.min(4,m.lv+1);}else{m.bad++;m.lv=Math.max(0,m.lv-1);}save();}
var PRAISE=['Very good!','Excellent!','Great!','Well done!','Good job!','Super!','Perfect!'];
function praise(){return PRAISE[Math.floor(Math.random()*PRAISE.length)];}
function head(title){return '<header><button class="ib" id="hHome" type="button" aria-label="למסך הראשי"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor"/></svg></button><b style="color:var(--navy)">'+esc(title||'')+'</b><span class="stars" id="hStars">'+S.stars+' כוכבים</span></header>';}
function wireHead(){var h=$('hHome');if(h)h.onclick=home;}
function star(n){S.stars+=n||1;save();var e=$('hStars');if(e){e.textContent=S.stars+' כוכבים';e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');}}
var OPEN=/[?&]open=1/.test(location.search);
function unlocked(i){return OPEN||i===0||S.done.indexOf(i-1)>=0||S.done.indexOf(i)>=0;}
/* ===== home ===== */
function home(){
  if(!S.name&&!OPEN){askName();return;}
  var h='<header><span></span><button class="ib" id="mute" type="button" aria-label="'+(S.mute?'הפעלת צלילים':'השתקת צלילים')+'">'+(S.mute?'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="18" r="2.5" fill="currentColor"/><circle cx="17" cy="16" r="2.5" fill="currentColor"/><path d="M3 3l18 18" stroke="currentColor" stroke-width="2.2"/></svg>':'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="7" cy="18" r="2.5" fill="currentColor"/><circle cx="17" cy="16" r="2.5" fill="currentColor"/></svg>')+'</button><span class="stars">'+S.stars+' כוכבים</span></header>';
  h+='<h1>מבצע חודש ארגון</h1><p class="sub">תעלומת התפאורה הנעלמת</p><img class="hero full" src="img/s/s0.webp" alt="נועה ומיכל">';
  h+='<div class="stl">';
  ST.names.forEach(function(n,i){var ok=S.done.indexOf(i)>=0,lk=!unlocked(i);h+='<button class="st'+(lk?' lock':'')+'" type="button" data-st="'+i+'"'+(lk?' disabled':'')+'><img src="img/s/s'+(i+1)+'.webp" alt=""><span><b>תחנה '+(i+1)+': '+n+'</b><small>'+ST.subs[i]+'</small></span>'+(ok?'<span class="ok">הושלם</span>':'')+'</button>';});
  h+='</div><p class="foot" style="text-align:center;margin-top:14px">ההתקדמות נשמרת במכשיר. אין צורך בהרשמה.</p><button class="lnk" id="reset" type="button">להתחיל מחדש</button>';
  app.innerHTML=h;
  $('mute').onclick=function(){S.mute=!S.mute;save();home();};
  $('reset').onclick=function(){if(confirm('למחוק את כל ההתקדמות?')){localStorage.removeItem(KEY);S=load();home();}};
  app.querySelectorAll('[data-st]').forEach(function(b){b.onclick=function(){story(+b.dataset.st);};});
  window.scrollTo(0,0);
}
function story(i){
  var s=ST.story[i];
  app.innerHTML=head('תחנה '+(i+1))+'<h2>'+esc(s[0])+'</h2><img class="hero" src="img/s/s'+(i+1)+'.webp" alt=""><div class="say">'+esc(s[1])+'</div><button class="btn" id="go" type="button">יוצאות למשימה</button>';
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
  var h=head('סיכום תחנה '+(i+1))+'<h2>סיכום: '+ST.names[i]+'</h2><ul class="sum">';
  if(r.learned)h+='<li>מילים שתרגלת: <b>'+r.learned.length+'</b></li>';
  h+='<li>תשובות נכונות בניסיון הראשון: <b>'+r.right+' מתוך '+r.total+'</b></li></ul>';
  if(r.weak&&r.weak.length){h+='<p style="margin:10px 0 4px">כדאי לתרגל שוב:</p><div class="chips">'+r.weak.map(function(k){return '<span class="chip">'+en(BYK[k].w)+' = '+esc(BYK[k].he)+'</span>';}).join('')+'</div><p class="foot">המילים האלה יחזרו אלייך בתחנות הבאות.</p>';}
  else h+='<p style="margin:10px 0">אין מילים לתרגל שוב. מדהים!</p>';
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
  var h=head('תחנה 1')+'<h2>חדר המדריכות: מגלות את המילים</h2><p style="margin-bottom:10px">בחרי קבוצת מילים. אחרי כל כרטיס יש שאלה קטנה.</p><div class="stl">';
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
    var h=head('קבוצה '+(si+1))+'<div class="prog"><i style="width:'+(ci/ks.length*100)+'%"></i></div><div class="card"><img class="w" src="'+img(w.k)+'" alt="">'+'<div class="wrow"><span class="word en">'+esc(w.w)+'</span>'+spk(wa(w.k),false,'השמעת המילה')+'</div><div class="wrow"><span class="sent en">'+esc(w.s)+'</span>'+spk(sa(w.k),false,'השמעת המשפט')+'</div>'+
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
/* ===== station 2: visual matching ===== */
function st2(){
  var ks=pickWords(12),qs=ks.map(function(k,i){var t=i%4,w=BYK[k];
    if(t===0)return {k:k,q:'איזו תמונה מתאימה למילה '+en(w.w+'?')+' '+spk(wa(k)),o:picOpts(k),pics:true,hint:hintW(k)};
    if(t===1)return {k:k,q:'הקשיבי ובחרי את התמונה המתאימה',top:sndBtn(wa(k),true),auto:wa(k),o:picOpts(k),pics:true,hint:hintW(k)};
    if(t===2)return {k:k,q:'איזו מילה מתאימה לתמונה?',top:'<img class="qi" src="'+img(k)+'" alt="">',o:enOpts(k),hint:hintW(k),done:wa(k)};
    return {k:k,q:'מה הפירוש של '+en(w.w+'?')+' '+spk(wa(k)),o:heOpts(k),hint:hintW(k)};});
  runQs('מחסן האביזרים',qs,function(r){summary(1,r);});
}
/* ===== station 3: sentence completion ===== */
function cloze(s,w){var re=new RegExp('\\b'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i');return s.replace(re,'_____');}
function st3(){
  var ks=pickWords(12,W.filter(function(w){return new RegExp('\\b'+w.w+'\\b','i').test(w.s)||w.t;}).map(function(w){return w.k;}));
  var qs=ks.map(function(k,i){var w=BYK[k],useT=w.t&&(mem(k).lv>=2||i%2===1),s=useT?w.t:w.s;
    if(!new RegExp('\\b'+w.w+'\\b','i').test(s)){s=w.t||w.s;useT=!!w.t;}
    var showPic=i%3!==2;
    return {k:k,q:en(cloze(s,w.w)),top:showPic?'<img class="qi" src="'+img(k)+'" alt="">':'',o:enOpts(k),hint:hintW(k),after:'<br>'+en(s),done:useT?ta(k):sa(k)};});
  runQs('מפת הרמזים',qs,function(r){summary(2,r);});
}
/* ===== station 4: listening ===== */
function st4(){
  var ks=pickWords(12),qs=ks.map(function(k,i){var w=BYK[k],t=i%4;
    if(t===0)return {k:k,q:'הקשיבי למילה ובחרי תמונה',top:sndBtn(wa(k),true),auto:wa(k),o:picOpts(k),pics:true,hint:hintW(k)};
    if(t===1)return {k:k,q:'הקשיבי למילה. מה הפירוש?',top:sndBtn(wa(k),true),auto:wa(k),o:heOpts(k),hint:hintW(k)};
    if(t===2)return {k:k,q:'הקשיבי למשפט. איזו מילה שמעת?',top:sndBtn(sa(k),true),auto:sa(k),o:enOpts(k),hint:'במשפט היה: '+en(w.s)};
    var s=w.t||w.s,src=w.t?ta(k):sa(k);
    return {k:k,q:'הקשיבי והשלימי את המילה החסרה:<br>'+en(cloze(s,w.w)),top:sndBtn(src,true),auto:src,o:enOpts(k),hint:hintW(k)};});
  runQs('ההודעה הסודית',qs,function(r){summary(3,r);});
}
/* ===== station 5: Tamar's diary ===== */
function st5(){
  var seg=0,right=0,total=0,weak={};
  function read(){
    if(seg>=D.tam.length){order();return;}
    var t=D.tam[seg];
    var h=head('היומן של תמר')+'<div class="prog"><i style="width:'+(seg/D.tam.length*100)+'%"></i></div><h2>Tamar\'s Family <small style="color:var(--mut);font-size:15px">קטע '+(seg+1)+' מתוך '+D.tam.length+'</small></h2>'+
      '<div class="seg en">'+esc(t)+'</div>'+(/\*/.test(t)?'<p class="foot">'+(t.indexOf('**')>=0?'<span class="en">** always</span> = תמיד':'<span class="en">* top</span> = פסגה')+'</p>':'')+
      sndBtn('audio/tam'+seg+'.mp3?v=2',false,'השמעת הקטע')+'<button class="btn" id="go" type="button">לשאלות על הקטע</button>';
    app.innerHTML=h;wireHead();app.querySelectorAll('[data-snd]').forEach(function(b){b.onclick=function(){play(b.dataset.snd);};});
    $('go').onclick=qsFor;window.scrollTo(0,0);
  }
  function qsFor(){
    var t=D.tam[seg],sup=seg<2;
    var qs=D.rq.filter(function(q){return q.seg===seg;}).map(function(q){
      var opts=shuffle(q.o.map(function(o,j){return {html:/[\u0590-\u05FF]/.test(o)?esc(o):en(o),ok:j===0};}));
      var top='<details style="margin-bottom:8px"><summary style="color:var(--blue)">להציג שוב את הקטע</summary><div class="seg en" style="font-size:16px">'+esc(t)+'</div></details>';
      if(sup&&q.img)top='<img class="qi" src="'+img(q.img)+'" alt="">'+top;
      return {q:en(q.q),top:top,o:opts,hint:'חפשי את התשובה בקטע.'};});
    runQs('היומן של תמר',qs,function(r){right+=r.right;total+=r.total;seg++;read();});
  }
  function order(){
    var items=D.order[0],imgs=D.order[1],picked=[];
    function draw(msg){
      var h=head('היומן של תמר')+'<h2>מה קרה קודם?</h2><p style="margin-bottom:8px">לחצי על האירועים לפי הסדר בטקסט.</p><div class="opts ordl">';
      shuffleOnce.forEach(function(j){var on=picked.indexOf(j)>=0;h+='<button class="op'+(on?' right':'')+'" type="button" data-j="'+j+'"'+(on?' disabled':'')+'>'+(on?(picked.indexOf(j)+1)+'. ':'')+en(items[j])+'</button>';});
      h+='</div><div class="fb'+(msg?(msg[0]==='g'?' good':' bad'):'')+'" id="fb">'+(msg?msg.slice(1):'')+'</div>'+(picked.length===items.length?'<button class="btn" id="end" type="button">לסיכום</button>':'');
      app.innerHTML=h;wireHead();
      app.querySelectorAll('#app .op').forEach(function(b){b.onclick=function(){var j=+b.dataset.j;if(j===picked.length){picked.push(j);fx(true);if(picked.length===items.length){star(2);right++;draw('g'+en('Excellent! That is the right order.'));}else draw();}else{fx(false);draw('b'+en('Not quite. Try again!')+' מה הם עושים קודם, ביום שישי?');}};});
      if($('end'))$('end').onclick=function(){total++;summary(4,{right:right,total:total+0,weak:[]});};
    }
    var shuffleOnce=shuffle([0,1,2]);draw();
  }
  read();
}
/* ===== station 6: final challenge ===== */
function st6(){
  var ks=pickWords(10),qs=[];
  ks.forEach(function(k,i){var w=BYK[k],t=i%5;
    if(t===0)qs.push({k:k,q:'מה הפירוש של '+en(w.w+'?')+' '+spk(wa(k)),o:heOpts(k),hint:hintW(k)});
    else if(t===1)qs.push({k:k,q:'איזו תמונה מתאימה ל־'+en(w.w+'?')+' '+spk(wa(k)),o:picOpts(k),pics:true,hint:hintW(k)});
    else if(t===2)qs.push({k:k,q:'איזו מילה פירושה <b>'+esc(w.he)+'</b>?',o:enOpts(k),hint:hintW(k)});
    else if(t===3){var s=w.t||w.s;qs.push({k:k,q:en(cloze(s,w.w)),o:enOpts(k),hint:hintW(k),done:w.t?ta(k):sa(k)});}
    else qs.push({k:k,q:'הקשיבי. מה הפירוש?',top:sndBtn(wa(k),true),auto:wa(k),o:heOpts(k),hint:hintW(k)});});
  var QW=[['Who','מי'],['What','מה'],['Where','איפה'],['When','מתי'],['Why','למה'],['How','איך']];
  shuffle(QW).slice(0,2).forEach(function(p){qs.push({q:'מה הפירוש של מילת השאלה '+en(p[0]+'?'),o:shuffle(QW.map(function(x){return x[1];})).slice(0,4).concat([]).filter(function(x,ix,a){return a.indexOf(x)===ix;}).map(function(x){return x;}),qw:p});});
  qs.forEach(function(q){if(q.qw){var opts=shuffle(QW.filter(function(x){return x!==q.qw;})).slice(0,3).map(function(x){return x[1];}).concat([q.qw[1]]);q.o=shuffle(opts).map(function(x){return {html:esc(x),ok:x===q.qw[1]};});q.hint='';}});
  shuffle(D.rq.filter(function(q){return !/[\u0590-\u05FF]/.test(q.o[0]);})).slice(0,3).forEach(function(q){qs.push({q:en(q.q),o:shuffle(q.o.map(function(o,j){return {html:en(o),ok:j===0};})),hint:'זה מהטקסט על תמר.'});});
  qs=shuffle(qs);
  var got=0;
  runQs('התעלומה נפתרת',qs,function(r){finale(r);},{clueBox:function(){return got?'<div class="clue">'+esc(ST.clues[got-1])+'</div>':'<div class="clue">כל 3 תשובות נכונות חושפות רמז</div>';},onRight:function(right){var n=Math.min(ST.clues.length,Math.floor(right/3));if(n>got){got=n;return true;}return false;}});
}
function finale(r){
  if(S.done.indexOf(5)<0)S.done.push(5);save();star(5);recRes(5,r);
  var h=head('התעלומה נפתרה')+'<h2>התעלומה נפתרה!</h2><img class="hero" src="img/s/s6.webp" alt=""><div class="say">'+esc(ST.clues[4])+'\nנועה: תודה רבה! בלעדייך לא היינו מוצאות את התפאורה.\nמיכל: ההצגה של חודש ארגון מצילה! את גיבורה אמיתית.</div>'+
    '<div class="medal pop">מדליית<br>בלשית<br>האנגלית</div><ul class="sum"><li>תשובות נכונות באתגר: <b>'+r.right+' מתוך '+r.total+'</b></li><li>כוכבים: <b>'+S.stars+'</b></li></ul>'+
    (r.weak.length?'<p>כדאי לתרגל שוב:</p><div class="chips">'+r.weak.map(function(k){return '<span class="chip">'+en(BYK[k].w)+' = '+esc(BYK[k].he)+'</span>';}).join('')+'</div>':'')+
    '<button class="btn" id="again" type="button">עוד סבב תרגול</button><button class="btn sec" id="hm" type="button">למסך הראשי</button>';
  app.innerHTML=h;wireHead();$('hm').onclick=home;$('again').onclick=st6;fx(true);window.scrollTo(0,0);
}
var GTITLE="מבצע חודש ארגון",NAMEHERO_FULL=true;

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
var dm=new URLSearchParams(location.search).get('demo');
if(dm==='done'){S.done=[0,1,2,3,4];S.sets=SETS.map(function(_,i){return i;});save();}
home();
if(S.name)sync(true);
if(dm&&/^st\d$/.test(dm)){[st1,st2,st3,st4,st5,st6][+dm[2]-1]();}
if(dm&&/^story\d$/.test(dm)){story(+dm[5]);}
})();

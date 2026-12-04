/* ---------- lightbox ---------- */
var LB={list:[],i:0,trigger:null};
function openLB(list,i){var lb=$('#lb');if(!lb.classList.contains('open'))LB.trigger=document.activeElement;LB.list=list;LB.i=i||0;lb.classList.add('open');document.documentElement.style.overflow='hidden';showLB();duck(true);$('.x',lb).focus()}
function closeLB(){var lb=$('#lb');if(!lb.classList.contains('open'))return;lb.classList.remove('open');document.documentElement.style.overflow='';duck(false);if(LB.trigger&&LB.trigger.isConnected)LB.trigger.focus();LB.trigger=null}
function showLB(){var it=LB.list[LB.i];if(!it)return;var im=$('#lb img');im.classList.remove('ld');var n=new Image();n.onload=function(){im.src=n.src;im.alt=it.b||'';requestAnimationFrame(function(){im.classList.add('ld')})};n.src=it.p.src;
 $('#lb .cap').innerHTML='<b>'+esc(it.a||'')+'</b>'+esc(it.b||'')+'<span>'+(LB.i+1)+' / '+LB.list.length+'</span>'+(it.d?'<span class="d">'+esc(it.d)+'</span>':'');
 [LB.i+1,LB.i-1].forEach(function(j){var x=LB.list[(j+LB.list.length)%LB.list.length];if(x){var q=new Image();q.src=x.p.src}})}
function lbStep(d){if(!LB.list.length)return;LB.i=(LB.i+d+LB.list.length)%LB.list.length;showLB()}
function initLB(){var lb=$('#lb');$('.x',lb).onclick=closeLB;$('.pv',lb).onclick=function(e){e.stopPropagation();lbStep(-1)};$('.nv',lb).onclick=function(e){e.stopPropagation();lbStep(1)};
 lb.addEventListener('click',function(e){if(e.target===lb||e.target.classList.contains('stage'))closeLB()});
 var sx=0,sy=0;lb.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 lb.addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))lbStep(dx<0?1:-1);else if(dy>90)closeLB()})}

/* ---------- music ---------- */
var MU={a:null,on:false,want:false,tracks:['public/audio/bgm-main.mp3','public/audio/bgm-alt.mp3'],ti:0,intro:'public/audio/bgm-intro.mp3',introS:60,introDone:false,fade:0,duck:false};
function musicTarget(){var v=document.body.classList.contains('is-detail')?0.15:0.24;if(MU.duck)v*=0.55;return v}
function fadeTo(v,ms,cb){var a=MU.a;if(!a)return;cancelAnimationFrame(MU.fade);var v0=a.volume,t0=performance.now();function f(now){var t=Math.min(1,(now-t0)/ms);a.volume=Math.max(0,Math.min(1,v0+(v-v0)*t));if(t<1)MU.fade=requestAnimationFrame(f);else if(cb)cb()}MU.fade=requestAnimationFrame(f)}
function ensureAudio(){if(MU.a)return MU.a;var a=new Audio();a.preload='none';a.src=MU.ti===0&&!MU.introDone?MU.intro:MU.tracks[MU.ti];a.volume=0;
 // the first minute of the main piece is a small 64kbps file (~470KB), so entering the site never pulls the full 2MB track; when it ends the full track picks up at the same second
 a.addEventListener('ended',function(){if(!MU.introDone&&MU.ti===0){MU.introDone=true;a.src=MU.tracks[0];a.addEventListener('loadedmetadata',function seek(){a.removeEventListener('loadedmetadata',seek);try{a.currentTime=MU.introS}catch(e){}},{once:true});a.play().catch(function(){});return}MU.ti=(MU.ti+1)%MU.tracks.length;a.src=MU.tracks[MU.ti];a.play().catch(function(){});updTip()});MU.a=a;return a}
function musicOn(){var a=ensureAudio();MU.on=true;try{localStorage.setItem('fp-music','on')}catch(e){}a.volume=0;var p=a.play();if(p&&p.catch)p.catch(function(){MU.on=false;updMusic()});fadeTo(musicTarget(),2000);updMusic()}
function musicOff(){MU.on=false;try{localStorage.setItem('fp-music','off')}catch(e){}if(MU.a)fadeTo(0,1200,function(){if(!MU.on)MU.a.pause()});updMusic()}
function updTip(){var tip=$('#music .tip');if(!tip)return;tip.innerHTML=MU.on?('音乐 <em>'+(MU.ti?'Chopin · Nocturne Op. 9 No. 2':'Satie · Gymnopédie No. 1')+'</em>'):'音乐'}
function updMusic(){var b=$('#music');b.classList.toggle('on',MU.on);b.setAttribute('aria-pressed',MU.on?'true':'false');updTip()}
function duck(d){MU.duck=d;if(MU.on&&MU.a)fadeTo(musicTarget(),900)}
function initMusic(){var b=$('#music');b.addEventListener('click',function(e){e.stopPropagation();disarm();MU.want=false;if(MU.on){musicOff()}else{musicOn()}b.classList.add('flash');clearTimeout(b._ft);b._ft=setTimeout(function(){b.classList.remove('flash')},2600)});
 // Quiet by default. Only the dedicated music control may start playback; browsing never enables sound.
 MU.want=false;disarm();
 document.addEventListener('visibilitychange',function(){if(!MU.a||!MU.on)return;if(document.hidden)fadeTo(0,500,function(){if(document.hidden)MU.a.pause()});else{MU.a.play().catch(function(){});fadeTo(musicTarget(),1500)}});
 updMusic()}
var ARM_EV=['pointerdown','touchend','click','keydown'];
function onArm(e){if(e&&e.target&&e.target.closest&&e.target.closest('#music'))return;if(!MU.want||MU.on)return;var soft=/scroll|wheel|touchstart/.test(e.type),now=Date.now();if(soft&&now-(MU.lt||0)<700)return;MU.lt=now;tryStart()}
function arm(){ARM_EV.forEach(function(n){window.addEventListener(n,onArm,{capture:true,passive:true})})}
function disarm(){ARM_EV.forEach(function(n){window.removeEventListener(n,onArm,{capture:true,passive:true})})}
// play quietly; if the browser blocks autoplay, wait for the next gesture and fade in over 2s
function tryStart(){if(MU.on||MU.trying)return;var a=ensureAudio();MU.trying=true;a.volume=0;var p;try{p=a.play()}catch(e){MU.trying=false;return}
 var ok=function(){MU.trying=false;MU.on=true;MU.want=false;disarm();fadeTo(musicTarget(),2000);updMusic()};
 if(p&&p.then)p.then(ok,function(){MU.trying=false;try{a.pause()}catch(_){}});else ok()}
/* ---------- local-first notebook & favourites ---------- */
var NOTES_KEY='fp-notes-v1',FAVS_KEY='fp-favs-v1',notePending=[],noteURLCache={},noteDBP=null,noteSession=0,noteBusy=0,noteSaving=false;
function uid(prefix){return (prefix||'n')+'_'+Date.now().toString(36)+'_'+(window.crypto&&crypto.randomUUID?crypto.randomUUID().slice(0,8):Math.random().toString(36).slice(2,10))}
function todayLocal(){var d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
function readNotes(){try{var a=JSON.parse(localStorage.getItem(NOTES_KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
function writeNotes(a){try{localStorage.setItem(NOTES_KEY,JSON.stringify(a));return true}catch(e){toast('保存失败：浏览器存储空间不足，请先导出备份');return false}}
function sortedNotes(){return readNotes().sort(function(a,b){return (b.date||'').localeCompare(a.date||'')||(b.createdAt||0)-(a.createdAt||0)})}
function readFavs(){try{var a=JSON.parse(localStorage.getItem(FAVS_KEY)||'[]');return Array.isArray(a)?a.filter(function(id){return BYID[id]}):[]}catch(e){return []}}
function favButton(id,withText){var on=readFavs().indexOf(id)>=0,t=BYID[id];return '<button type="button" class="fav-btn'+(withText?' with-text':'')+(on?' on':'')+'" data-fav="'+esc(id)+'" aria-pressed="'+on+'" aria-label="'+(on?'取消收藏 ':'收藏 ')+esc(t?t.title:id)+'" title="'+(on?'取消收藏':'收藏')+'">'+icon('bookmark')+(withText?'<span>'+(on?'已收藏':'收藏')+'</span>':'')+'</button>'}
function syncFavButtons(){$$('[data-fav]').forEach(function(b){var id=b.getAttribute('data-fav'),on=readFavs().indexOf(id)>=0,title=(BYID[id]||{}).title||'';b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'取消收藏 ':'收藏 ')+title);b.title=on?'取消收藏':'收藏';var s=$('span',b);if(s)s.textContent=on?'已收藏':'收藏'})}
function toggleFav(id){if(!BYID[id])return;var a=readFavs(),i=a.indexOf(id),on=i<0;if(on)a.push(id);else a.splice(i,1);try{localStorage.setItem(FAVS_KEY,JSON.stringify(a))}catch(e){toast('收藏未能保存');return}syncFavButtons();refreshLocalSurfaces(false);toast(on?'已收藏，可在首页和手记里找到':'已取消收藏')}
function noteTrip(n){return n&&n.tripId&&BYID[n.tripId]?BYID[n.tripId]:null}
function noteExcerpt(n,limit){var s=(n.text||'').replace(/\s+/g,' ').trim();return s.length>(limit||100)?s.slice(0,limit||100)+'…':s}
function homeHubHTML(){
 var notes=sortedNotes(),favs=readFavs(),latest=notes[0],progress=readTripProgress(),last=progress&&BYID[progress.id];
 var h='<div class="hub-head"><div><div class="sec-k">Your travel space</div><h2>不只回看，也随时记下。</h2><p>找一个地方，留下一句话。下回打开，从这里继续。</p></div><button class="hub-record" type="button" data-note-new>'+icon('plus')+'<span>记一笔</span><small>文字与照片，只存本机</small></button></div>';
 h+='<div class="hub-grid"><section class="hub-panel hub-notes"><div class="hub-panel-h"><span>我的手记</span><a href="#/notes">全部 '+notes.length+' 条'+ARROW+'</a></div>';
 if(latest)h+='<button class="hub-latest" type="button" data-note-edit="'+esc(latest.id)+'"><span class="hub-date">'+esc(fmtRange(latest.date,latest.date))+(latest.place?' · '+esc(latest.place):'')+'</span><strong>'+esc(noteExcerpt(latest,86)||'未命名片段')+'</strong><span class="hub-edit">继续写'+ARROW+'</span></button>';
 else h+='<div class="hub-empty"><p>第一条手记，不需要是一篇完整日记。</p><button type="button" data-note-new>从现在的一句话开始'+ARROW+'</button></div>';
 h+='</section><section class="hub-panel"><div class="hub-panel-h"><span>快速回去</span><span>'+favs.length+' 段收藏</span></div><div class="hub-links">';
 if(last)h+='<a href="#/trip/'+esc(last.id)+'"><span>继续阅读</span><b>'+esc(last.title)+'</b>'+ARROW+'</a>';
 var ft=favs.slice(0,2);ft.forEach(function(t){h+='<a href="#/trip/'+esc(t)+'"><span>已收藏</span><b>'+esc(BYID[t].title)+'</b>'+ARROW+'</a>'});
 if(!last&&!favs.length)h+='<div class="hub-empty"><p>读过的行程会出现在这里；点一下书签，就能留下想反复看的旅行。</p><a href="#/trips">去找一段旅行'+ARROW+'</a></div>';
 h+='<a href="#/map"><span>按地点</span><b>打开足迹地图</b>'+ARROW+'</a></div></section></div>';
 return h
}
function noteCardHTML(n){
 var t=noteTrip(n),photos=n.photos||[];
 return '<article class="note-card" data-note-search="'+esc([n.date,n.place,n.text,t?t.title:''].join(' ').toLocaleLowerCase())+'"><div class="note-card-top"><time>'+esc(fmtRange(n.date,n.date))+'</time><button type="button" data-note-edit="'+esc(n.id)+'" aria-label="编辑这条手记">编辑'+ARROW+'</button></div>'+
 (n.place?'<h3>'+icon('pin')+esc(n.place)+'</h3>':'')+'<p class="note-text">'+esc(n.text)+'</p>'+
 (photos.length?'<div class="note-photos">'+photos.slice(0,3).map(function(p,i){return '<button type="button" class="note-photo" data-note-photo="'+esc(p.id)+'" data-note-place="'+esc(n.place||'我的手记')+'" aria-label="查看照片 '+(i+1)+'"><img data-photo-ref="'+esc(p.id)+'" alt="'+esc(n.place||'手记照片')+' '+(i+1)+'"></button>'}).join('')+'</div>':'')+
 '<div class="note-card-foot">'+(t?'<a href="#/trip/'+esc(t.id)+'">'+icon('book')+'<span>'+esc(t.title)+'</span>'+ARROW+'</a>':'<span>未关联旅行</span>')+'<span>'+(photos.length?photos.length+' 张照片':'文字记录')+'</span></div></article>'
}
function renderNotebook(view){
 var notes=sortedNotes(),favs=readFavs();
 var h='<section class="notebook"><div class="iw"><header class="nb-head"><div><div class="k latin">My notebook</div><h1>我的手记</h1><p>不为发表，先把那一刻留下来。内容只保存在当前浏览器，不会上传。</p></div><button type="button" class="nb-new" data-note-new>'+icon('plus')+'记一笔</button></header>';
 h+='<div class="nb-tools"><label class="nb-search">'+icon('search')+'<span class="sr">搜索我的手记</span><input id="noteSearch" type="search" placeholder="搜地点、内容或关联旅行…" autocomplete="off"></label><div class="nb-backup"><button type="button" data-note-export="md" '+(notes.length?'':'disabled')+'>'+icon('download')+'导出文字</button><button type="button" data-note-export="json" '+(notes.length?'':'disabled')+'>'+icon('download')+'完整备份</button><button type="button" data-note-import>'+icon('upload')+'导入备份</button></div></div>';
 if(favs.length)h+='<section class="nb-favs"><div class="sec-k">收藏的旅行</div><div>'+favs.map(function(id){var t=BYID[id];return '<a href="#/trip/'+esc(id)+'"><span>'+esc(t.title)+'</span><small>'+esc(fmtRange(t.start,t.end))+'</small>'+ARROW+'</a>'}).join('')+'</div></section>';
 h+='<div class="nb-summary"><span id="noteCount">'+notes.length+' 条手记</span><span>建议定期下载“完整备份”，其中包含照片。</span></div>';
 h+='<div class="notes-list" id="notesList">'+notes.map(noteCardHTML).join('')+'</div><div class="nb-none" id="notesEmpty" '+(notes.length?'hidden':'')+'><span class="nb-none-mark">'+icon('note')+'</span><h2>第一段记忆，从一句话开始。</h2><p>不用选模板，也不用补齐整天。一个地点、一个瞬间，就是一条。</p><button type="button" data-note-new>'+icon('plus')+'写第一条手记</button></div><div class="nb-no-result" id="noteNoResult" hidden>没有匹配的手记，换个关键词试试。</div>';
 h+='<div class="nb-data-note"><b>关于你的数据</b><p>手记、收藏和阅读进度都仅存于这台设备的当前浏览器。清除浏览器数据会删除它们；换设备前请先导出完整备份，再在新设备导入。</p></div></div></section>';
 view.innerHTML=h;
 var q=$('#noteSearch',view);if(q)q.addEventListener('input',function(){var s=q.value.trim().toLocaleLowerCase(),shown=0;$$('.note-card',view).forEach(function(c){var ok=!s||c.getAttribute('data-note-search').indexOf(s)>-1;c.hidden=!ok;if(ok)shown++});$('#noteCount').textContent=s?'找到 '+shown+' 条':'共 '+notes.length+' 条';$('#noteNoResult').hidden=shown>0||!notes.length});
 refreshNoteImages(view)
}
function refreshLocalSurfaces(includeNotebook){var hub=$('#homeHub');if(hub)hub.innerHTML=homeHubHTML();syncFavButtons();if(includeNotebook!==false&&curRoute&&curRoute.v==='notes')renderNotebook($('#view'))}
function noteDB(){if(noteDBP)return noteDBP;noteDBP=new Promise(function(resolve,reject){if(!window.indexedDB){reject(new Error('IndexedDB unavailable'));return}var r=indexedDB.open('fp-local-notebook',1);r.onupgradeneeded=function(){r.result.createObjectStore('photos')};r.onsuccess=function(){var db=r.result;db.onversionchange=function(){db.close();noteDBP=null};resolve(db)};r.onerror=function(){noteDBP=null;reject(r.error)};r.onblocked=function(){noteDBP=null;reject(new Error('照片数据库正被另一个窗口占用，请关闭其他旅行日志窗口后重试'))}});return noteDBP}
function photoPut(p){return noteDB().then(function(db){return new Promise(function(resolve,reject){var tx=db.transaction('photos','readwrite');tx.objectStore('photos').put(p.blob,p.id);tx.oncomplete=resolve;tx.onerror=function(){reject(tx.error)}})})}
function photoGet(id){return noteDB().then(function(db){return new Promise(function(resolve,reject){var r=db.transaction('photos','readonly').objectStore('photos').get(id);r.onsuccess=function(){resolve(r.result)};r.onerror=function(){reject(r.error)}})})}
function photoDelete(id){return noteDB().then(function(db){return new Promise(function(resolve){var tx=db.transaction('photos','readwrite');tx.objectStore('photos').delete(id);tx.oncomplete=resolve;tx.onerror=function(){resolve()}})}).catch(function(){})}
function notePhotoURL(id){if(noteURLCache[id])return Promise.resolve(noteURLCache[id]);return photoGet(id).then(function(blob){if(!blob)throw new Error('Photo missing');var u=URL.createObjectURL(blob);noteURLCache[id]=u;return u})}
function refreshNoteImages(root){$$('[data-photo-ref]',root).forEach(function(im){var id=im.getAttribute('data-photo-ref');notePhotoURL(id).then(function(u){if(!im.isConnected)return;im.onload=function(){im.classList.add('ld')};im.src=u}).catch(function(){if(im.parentNode)im.parentNode.classList.add('missing')})})}
function clearPending(){notePending.forEach(function(p){if(p.owned&&p.url)URL.revokeObjectURL(p.url)});notePending=[];var pv=$('#notePhotoPreview');if(pv)pv.innerHTML=''}
function paintPending(){var pv=$('#notePhotoPreview'),busy=noteBusy>0||noteSaving;if(!pv)return;pv.innerHTML=notePending.map(function(p,i){return '<div class="ne-thumb"><img src="'+p.url+'" alt="待保存照片 '+(i+1)+'"><button type="button" data-note-remove-photo="'+esc(p.id)+'" aria-label="移除照片 '+(i+1)+'" '+(busy?'disabled':'')+'>'+icon('x')+'</button></div>'}).join('');var save=$('#noteSave'),file=$('#notePhotos'),del=$('#noteDelete');if(save)save.disabled=busy;if(file)file.disabled=busy;if(del)del.disabled=busy}
function shrinkPhoto(file){return new Promise(function(resolve,reject){if(!/^image\//.test(file.type)||file.size>20*1024*1024){reject(new Error('不支持或超过 20 MB'));return}var url=URL.createObjectURL(file),im=new Image();im.onload=function(){var max=1600,k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*k)),h=Math.max(1,Math.round(im.naturalHeight*k)),cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(im,0,0,w,h);URL.revokeObjectURL(url);cv.toBlob(function(blob){if(!blob){reject(new Error('照片处理失败'));return}resolve({id:uid('p'),name:(file.name||'photo').replace(/\.[^.]+$/,'')+'.jpg',type:'image/jpeg',blob:blob,w:w,h:h})},'image/jpeg',.84)};im.onerror=function(){URL.revokeObjectURL(url);reject(new Error('无法读取照片'))};im.src=url})}
function openNoteEditor(id,preset){
 var ed=$('#noteEditor'),form=$('#noteForm');if(!ed||!form||noteSaving)return;noteSession++;var session=noteSession;noteBusy=0;clearPending();form.reset();$('#noteStatus').textContent='';$('#noteId').value='';$('#noteDelete').hidden=true;$('#noteEditorTitle').textContent='记一笔';$('#noteSave').textContent='保存到手记';
 var sel=$('#noteTrip');sel.innerHTML='<option value="">不关联已有旅行</option>'+SEQ.map(function(t){return '<option value="'+esc(t.id)+'">'+esc(t.title)+'</option>'}).join('');
 $('#noteDate').value=todayLocal();if(preset){if(preset.trip)sel.value=preset.trip;if(preset.place)$('#notePlace').value=preset.place}
 var n=id?readNotes().filter(function(x){return x.id===id})[0]:null;
 if(n){$('#noteId').value=n.id;$('#noteEditorTitle').textContent='编辑手记';$('#noteSave').textContent='保存修改';$('#noteDate').value=n.date||todayLocal();$('#notePlace').value=n.place||'';sel.value=n.tripId||'';$('#noteText').value=n.text||'';$('#noteDelete').hidden=false}
 if(!ed.open)ed.showModal();paintPending();setTimeout(function(){if(session===noteSession)$('#noteText').focus()},60);
 if(n&&(n.photos||[]).length){noteBusy=1;paintPending();Promise.all(n.photos.map(function(p){return photoGet(p.id).then(function(blob){if(!blob)return null;var url=noteURLCache[p.id];if(!url){url=URL.createObjectURL(blob);noteURLCache[p.id]=url}return {id:p.id,name:p.name,type:p.type,blob:blob,url:url,owned:false}}).catch(function(){return null})})).then(function(items){if(session!==noteSession)return;notePending=items.filter(function(p){return !!p});if(notePending.length!==n.photos.length)$('#noteStatus').textContent='有原照片读取失败；保存后，缺失照片将从这条手记移除。'}).finally(function(){if(session===noteSession){noteBusy=0;paintPending()}})}
}
function saveNoteFromForm(){
 var form=$('#noteForm');if(noteBusy||noteSaving||!form.reportValidity())return;var id=$('#noteId').value,text=$('#noteText').value.trim();if(!text){$('#noteText').focus();return}
 var notes=readNotes(),old=id?notes.filter(function(n){return n.id===id})[0]:null,pending=notePending.slice(),session=noteSession,ed=$('#noteEditor');noteSaving=true;paintPending();$('#noteStatus').textContent='正在保存文字与照片…';
 Promise.all(pending.map(photoPut)).then(function(){var now=Date.now(),n={id:id||uid('n'),date:$('#noteDate').value||todayLocal(),place:$('#notePlace').value.trim(),tripId:$('#noteTrip').value,text:text,createdAt:old?old.createdAt:now,updatedAt:now,photos:pending.map(function(p){return {id:p.id,name:p.name,type:p.type}})};if(old)notes[notes.indexOf(old)]=n;else notes.push(n);if(!writeNotes(notes))throw new Error('metadata');var keep={};pending.forEach(function(p){keep[p.id]=1});if(old)(old.photos||[]).forEach(function(p){if(!keep[p.id]){photoDelete(p.id);if(noteURLCache[p.id]){URL.revokeObjectURL(noteURLCache[p.id]);delete noteURLCache[p.id]}}});noteSaving=false;if(ed.open)ed.close();refreshLocalSurfaces(true);toast(old?'修改已保存':'已保存到我的手记')}).catch(function(){noteSaving=false;if(session===noteSession&&ed.open){paintPending();$('#noteStatus').textContent='保存失败。请减少照片或先导出备份后再试。'}else toast('保存失败，请导出备份后再试')})
}
function downloadBlob(blob,name){var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},1500)}
function blobDataURL(blob){return new Promise(function(resolve,reject){var r=new FileReader();r.onload=function(){resolve(r.result)};r.onerror=reject;r.readAsDataURL(blob)})}
async function exportNotes(kind){var notes=sortedNotes();if(!notes.length){toast('还没有可以导出的手记');return}if(kind==='md'){var md='# 我的旅行手记\n\n导出于 '+todayLocal()+'\n\n';notes.forEach(function(n){var t=noteTrip(n);md+='## '+(n.date||'')+(n.place?' · '+n.place:'')+'\n\n'+(n.text||'')+'\n\n'+(t?'关联旅行：'+t.title+'\n\n':'')+((n.photos||[]).length?'照片：'+n.photos.length+' 张（照片请见 JSON 完整备份）\n\n':'')+'---\n\n'});downloadBlob(new Blob([md],{type:'text/markdown;charset=utf-8'}),'my-travel-notes-'+todayLocal()+'.md');toast('文字已导出');return}
 try{toast('正在打包文字与照片…');var out=[];for(var i=0;i<notes.length;i++){var n=notes[i],copy={id:n.id,date:n.date,place:n.place,tripId:n.tripId,text:n.text,createdAt:n.createdAt,updatedAt:n.updatedAt,photos:[]};for(var j=0;j<(n.photos||[]).length;j++){var p=n.photos[j],blob=await photoGet(p.id);if(blob)copy.photos.push({name:p.name,type:p.type,data:await blobDataURL(blob)})}out.push(copy)}downloadBlob(new Blob([JSON.stringify({kind:'our-footprints.local-notes',version:1,exportedAt:new Date().toISOString(),notes:out},null,2)],{type:'application/json'}),'my-travel-notes-'+todayLocal()+'.json');toast('完整备份已导出')}catch(e){toast('备份失败，请确认照片仍在此浏览器中')}
}
async function importNoteFile(file){if(!file)return;try{var data=JSON.parse(await file.text());if(data.kind!=='our-footprints.local-notes'||!Array.isArray(data.notes))throw new Error('format');if(data.notes.length>500)throw new Error('too many');var imported=[];for(var i=0;i<data.notes.length;i++){var raw=data.notes[i],n={id:uid('n'),date:/^\d{4}-\d{2}-\d{2}$/.test(raw.date||'')?raw.date:todayLocal(),place:String(raw.place||'').slice(0,80),tripId:BYID[raw.tripId]?raw.tripId:'',text:String(raw.text||'').slice(0,4000),createdAt:+raw.createdAt||Date.now(),updatedAt:Date.now(),photos:[]};if(!n.text&&!n.place)continue;var ps=Array.isArray(raw.photos)?raw.photos.slice(0,3):[];for(var j=0;j<ps.length;j++){var p=ps[j];if(!p.data||!/^data:image\//.test(p.data))continue;var blob=await (await fetch(p.data)).blob(),rec={id:uid('p'),name:String(p.name||'photo.jpg').slice(0,120),type:blob.type,blob:blob};await photoPut(rec);n.photos.push({id:rec.id,name:rec.name,type:rec.type})}imported.push(n)}var all=readNotes().concat(imported);if(!writeNotes(all))throw new Error('storage');refreshLocalSurfaces(true);toast('已导入 '+imported.length+' 条手记')}catch(e){toast('导入失败：请选择由本网站导出的完整备份')}}
function initToolkit(){
 var form=$('#noteForm'),ed=$('#noteEditor'),file=$('#notePhotos'),imp=$('#noteImportFile');if(!form||!ed)return;
 form.addEventListener('submit',function(e){e.preventDefault();saveNoteFromForm()});
 file.addEventListener('change',async function(){if(noteSaving)return;var files=Array.from(file.files||[]),session=noteSession;file.value='';for(var i=0;i<files.length;i++){if(session!==noteSession||!ed.open)return;if(notePending.length>=3){toast('每条手记最多 3 张照片');break}noteBusy++;paintPending();$('#noteStatus').textContent='正在处理照片…';try{var p=await shrinkPhoto(files[i]);p.url=URL.createObjectURL(p.blob);p.owned=true;if(session!==noteSession||!ed.open){URL.revokeObjectURL(p.url);return}notePending.push(p);$('#noteStatus').textContent=''}catch(e){if(session===noteSession)$('#noteStatus').textContent='有一张照片无法读取，请换 JPG、PNG 或 WebP。'}finally{if(session===noteSession){noteBusy=Math.max(0,noteBusy-1);paintPending()}}}});
 $('#noteDelete').addEventListener('click',function(){if(noteBusy||noteSaving)return;var id=$('#noteId').value,n=readNotes().filter(function(x){return x.id===id})[0];if(!n||!window.confirm('确定删除这条手记吗？照片也会一起删除。'))return;if(!writeNotes(readNotes().filter(function(x){return x.id!==id})))return;ed.close();(n.photos||[]).forEach(function(p){photoDelete(p.id);if(noteURLCache[p.id]){URL.revokeObjectURL(noteURLCache[p.id]);delete noteURLCache[p.id]}});refreshLocalSurfaces(true);toast('手记已删除')});
 ed.addEventListener('cancel',function(e){if(noteSaving)e.preventDefault()});ed.addEventListener('close',function(){noteSession++;noteBusy=0;noteSaving=false;clearPending()});ed.addEventListener('click',function(e){if(e.target!==ed||noteSaving)return;var r=ed.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)ed.close()});
 imp.addEventListener('change',function(){var f=imp.files&&imp.files[0];imp.value='';if(f)toast('正在导入备份…');importNoteFile(f)});
 document.addEventListener('click',function(e){var b=e.target.closest('[data-note-new]');if(b){e.preventDefault();closeSheet();openNoteEditor('',{trip:b.getAttribute('data-trip')||(curRoute&&curRoute.v==='trip'?curRoute.id:''),place:b.getAttribute('data-place')||''});return}b=e.target.closest('[data-note-edit]');if(b){e.preventDefault();openNoteEditor(b.getAttribute('data-note-edit'));return}b=e.target.closest('[data-fav]');if(b){e.preventDefault();toggleFav(b.getAttribute('data-fav'));return}b=e.target.closest('[data-note-cancel]');if(b){e.preventDefault();if(!noteSaving)ed.close();return}b=e.target.closest('[data-note-remove-photo]');if(b){e.preventDefault();if(noteBusy||noteSaving)return;var id=b.getAttribute('data-note-remove-photo'),p=notePending.filter(function(x){return x.id===id})[0];if(p&&p.owned)URL.revokeObjectURL(p.url);notePending=notePending.filter(function(x){return x.id!==id});paintPending();return}b=e.target.closest('[data-note-export]');if(b){e.preventDefault();exportNotes(b.getAttribute('data-note-export'));return}b=e.target.closest('[data-note-import]');if(b){e.preventDefault();imp.click();return}b=e.target.closest('[data-note-photo]');if(b){e.preventDefault();notePhotoURL(b.getAttribute('data-note-photo')).then(function(u){openLB([{p:{src:u},a:b.getAttribute('data-note-place')||'我的手记',b:''}],0)}).catch(function(){toast('照片读取失败')})}})
}

/* ---------- router ---------- */
var homeY=0,idxY=0,curRoute=null,navJump=false,lastTripKey='fp-last-trip-v1',resumeAfterRoute=null,progressSaveTimer=0,routeRequest=0;
function readTripProgress(){try{return JSON.parse(localStorage.getItem(lastTripKey)||'null')}catch(e){return null}}
function saveTripProgress(){if(!curRoute||curRoute.v!=='trip'||scrollY<80)return;var r={id:curRoute.id,y:Math.round(scrollY),label:'继续这段旅行'};
 var cards=$$('.itin-d');for(var i=0;i<cards.length;i++){if(cards[i].getBoundingClientRect().top<innerHeight*.55){var cue=cards[i].querySelector('h3')||cards[i].querySelector('.itin-k');r.label=cue?cue.textContent:'继续这段旅行'}}
 try{localStorage.setItem(lastTripKey,JSON.stringify(r))}catch(e){}
}
function refreshResume(){var b=$('#resumeJourney');if(!b)return;var off=false;try{off=sessionStorage.getItem('fp-resume-hide')==='1'}catch(e){}var p=readTripProgress(),t=p&&BYID[p.id],show=!!(t&&curRoute&&curRoute.v==='home'&&!off);b.hidden=!show;if(t){var tx=$('.rj-t',b);if(tx)tx.textContent='继续上次 · '+t.title+(p.label&&p.label!=='继续这段旅行'?' · '+p.label:'')}if(show)placeResume()}
function placeResume(){var b=$('#resumeJourney');if(!b||b.hidden)return;var hero=document.querySelector('.hero'),foot=document.querySelector('.foot'),hub=$('#homeHub'),hr=hub&&hub.getBoundingClientRect(),atHub=hr&&hr.top<innerHeight-90&&hr.bottom>100;b.classList.toggle('at-hub',!!atHub);if(atHub){b.style.bottom='';return}var onHero=hero&&hero.getBoundingClientRect().bottom>72,onFoot=foot&&foot.getBoundingClientRect().top<innerHeight-8;b.classList.toggle('park',!!(onHero||onFoot));if(onHero||onFoot){b.style.bottom='';return}var lift=16;var br=b.getBoundingClientRect();$$('.rthumb,.ctile .ci,.ag h4').forEach(function(el){var r=el.getBoundingClientRect();if(br.right<r.left||br.left>r.right||br.bottom<r.top||br.top>r.bottom)return;var need=Math.round(innerHeight-r.top+10);if(need>lift&&need<innerHeight*.55)lift=need});b.style.bottom='calc('+lift+'px + env(safe-area-inset-bottom))'}
function placeQuicknav(){var nav=document.querySelector('.trip-quicknav'),foot=document.querySelector('.dfoot');if(!nav)return;if(!foot){nav.classList.remove('away');return}nav.classList.toggle('away',foot.getBoundingClientRect().top<72)}
var ALIAS={again:'again',places:'again',archive:'archive',countries:'archive',globe:'globe',earth:'globe',intro:'globe'};
function parse(){var h=location.hash.replace(/^#\/?/,'');if(/^trips(\?|$)/.test(h))return {v:'trips'};if(/^map(\?|$)/.test(h))return {v:'map'};if(/^notes(\?|$)/.test(h))return {v:'notes'};var m=h.match(/^trip\/([^\/?]+)(?:\/(\d+))?/);if(m){var tid=decodeURIComponent(m[1]);if(tid==='china')tid='china-diary';return {v:'trip',id:tid,day:m[2]?+m[2]:0}}
 var c=h.match(/^country\/([^?]+)/);if(c){var nm;try{nm=decodeURIComponent(c[1])}catch(e){nm=c[1]}return {v:'country',id:nm}}
 if(/^china/.test(h)||/^trip\/china(\/|$)/.test(h))return {v:'trip',id:'china-diary'};var an=h&&!/^trip\//.test(h)?h:'';if(an&&ALIAS[an])an=ALIAS[an];return {v:'home',anchor:an}}
function cleanup(){routeGen++;if($('#lb').classList.contains('open'))closeLB();var ne=$('#noteEditor');if(ne&&ne.open)ne.close();homeIO.forEach(function(o){o.disconnect()});homeIO=[];dIO.forEach(function(o){o.disconnect()});dIO=[];
 [ovMap,dMap].concat(homeMaps).forEach(function(m){if(m&&m.destroy)try{m.destroy()}catch(e){}});
 if(globeCtl){globeCtl.destroy();globeCtl=null}homeMaps=[];ovMap=null;dMap=null;actTrip=null;closeSheet();
 $('#dtitle').textContent='';$('#top').classList.remove('show-title');$('.back').setAttribute('href','#/trips');$('#dprev').setAttribute('href','#/');$('#dnext').setAttribute('href','#/')}
function errHTML(){return '<section class="miss"><p>这一页加载出了点问题。</p><a href="#/">回到首页'+ARROW+'</a></section>'}
// old trip ids and unknown routes: old ids open their new trip, anything else goes home (replaceState, never the not-found page)
var TRIP_ALIAS={'2019-korea':'2026-korea','2026-seoul':'2026-korea','edinburgh-again':'','china':'china-diary'};
function knownAnchor(a){if(!a||/^(globe|intro|map|met|turn|again|archive)$/.test(a))return true;var m=a.match(/^y(\d{4})$/);return !!m&&SEQ.some(function(t){return (t.start||'').slice(0,4)===m[1]})}
function fixRoute(r){var to=null;
 if(r.v==='trip'&&!BYID[r.id]){var a=TRIP_ALIAS[r.id];to=a&&BYID[a]?'#/trip/'+a:'#/'}
 else if(r.v==='country'&&!countryIndex().by[r.id])to='#/';
 else if(r.v==='home'&&!knownAnchor(r.anchor))to='#/';
 if(to==null)return r;history.replaceState(null,'',location.pathname+location.search+to);return parse()}
function syncDock(r){$$('[data-dock]').forEach(function(a){var k=a.getAttribute('data-dock'),on=(r.v===k)||(r.v==='trip'&&k==='trips')||(r.v==='country'&&k==='trips');a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
function route(first){
 var request=++routeRequest,r=fixRoute(parse()),view=$('#view');
 if(curRoute&&curRoute.v==='home'&&r.v==='home'&&!r.anchor&&!location.hash.replace(/^#\/?/,'')){window.scrollTo(0,0)}
 if(curRoute&&curRoute.v==='home'&&r.v!=='home')homeY=scrollY;
 if(curRoute&&curRoute.v==='trips'&&r.v!=='trips')idxY=scrollY;
 if(curRoute&&r.v==='home'&&curRoute.v==='home'){if(r.anchor)scrollToId(r.anchor);return}
 var jump=navJump;navJump=false;
 var go=function(){if(request!==routeRequest)return;cleanup();
  document.body.classList.toggle('is-detail',r.v==='trip'||r.v==='country');
  document.body.classList.toggle('is-index',r.v==='trips');
  document.body.classList.toggle('is-map',r.v==='map');
  document.body.classList.toggle('is-notes',r.v==='notes');
  try{
   if(r.v==='trip'){renderDetail(view,r.id);window.scrollTo(0,0);document.title=(BYID[r.id]?BYID[r.id].title+' · ':'')+'旅行日志';if(r.id==='china-diary'){var cq=chinaNorm(fpRead());if(cq.city||cq.p)document.title=(cq.city||cq.p)+' · '+document.title}}
   else if(r.v==='country'){renderCountry(view,r.id);window.scrollTo(0,0);document.title=r.id+' · 旅行日志'}
   else if(r.v==='map'){renderFootprint(view);document.title='足迹 · 旅行日志';window.scrollTo(0,0)}
   else if(r.v==='trips'){renderIndex(view);document.title='全部旅行 · 旅行日志';window.scrollTo(0,curRoute&&(curRoute.v==='trip'||curRoute.v==='country')?idxY:0)}
   else if(r.v==='notes'){renderNotebook(view);document.title='我的手记 · 旅行日志';window.scrollTo(0,0)}
   else{renderHome(view);document.title='旅行日志';
    if(r.anchor&&!document.getElementById(r.anchor)){cleanup();view.innerHTML=missHTML();document.body.classList.add('is-detail');window.scrollTo(0,0)}
    else if(r.anchor&&(jump||!curRoute||curRoute.v==='home'||!homeY)){var an=r.anchor;requestAnimationFrame(function(){scrollToId(an,true)})}
    else window.scrollTo(0,curRoute&&curRoute.v!=='home'?homeY:0)}
  }catch(err){console.error(err);try{cleanup()}catch(_){}view.innerHTML=errHTML()}
  curRoute=r;syncDock(r);onScroll();refreshResume();
  if(resumeAfterRoute&&r.v==='trip'&&resumeAfterRoute.id===r.id){var saved=resumeAfterRoute;resumeAfterRoute=null;requestAnimationFrame(function(){window.scrollTo({top:saved.y,behavior:'auto'});onScroll()})}
  if(MU.on&&MU.a)fadeTo(musicTarget(),1500);
  view.classList.remove('out')};
 if(first||RM){go()}else{view.classList.add('out');setTimeout(go,300)}
}
function scrollToId(id,instant,sec){id=ALIAS[id]||id;var el=document.getElementById(id);if(!el)return;var details=el.tagName==='DETAILS'?el:el.closest('details');while(details){details.open=true;details=details.parentElement?details.parentElement.closest('details'):null}
 var off=id==='intro'?0:(id==='met'?innerHeight*.3:40);function tgt(){return el.getBoundingClientRect().top+scrollY-off}
 var y=tgt(),far=Math.abs(y-scrollY)>1.2*innerHeight,v=$('#view');
 if(RM||instant||far){
  if(far&&!instant&&!RM){v.classList.add('jump');v.getBoundingClientRect()}
  window.scrollTo({top:y,behavior:'auto'});
  // sections near the landing point may finish layout after the jump; correct once
  var n=0,ok=0;(function fix(){var y2=tgt();if(Math.abs(y2-scrollY)>2){window.scrollTo({top:y2,behavior:'auto'});ok=0}else ok++;if(n===1)v.classList.remove('jump');if(++n<45&&ok<4)requestAnimationFrame(fix);else v.classList.remove('jump')})();
 }else window.scrollTo({top:y,behavior:'smooth'});
 if(sec&&location.hash!=='#/'+sec)history.replaceState(null,'','#/'+sec)}
function openSheet(){var sh=$('#sheet');sh.classList.add('open');$('#menub').setAttribute('aria-expanded','true');document.documentElement.classList.add('sheet-open')}
function closeSheet(){var sh=$('#sheet');if(!sh)return;sh.classList.remove('open');$('#menub').setAttribute('aria-expanded','false');document.documentElement.classList.remove('sheet-open')}
function randomDay(){var pool=TRIPS.filter(function(t){return t.kind==='trip'||t.visits||t.moments});var cur=parse().id,pick;do{pick=pool[Math.floor(Math.random()*pool.length)]}while(pool.length>1&&pick.id===cur);location.hash='#/trip/'+pick.id}

/* ---------- scroll ui ---------- */
var ticking=false;
function onScroll(){
 if(ticking)return;ticking=true;
 requestAnimationFrame(function(){
  ticking=false;var y=scrollY,H=document.documentElement.scrollHeight-innerHeight,body=document.body;
  $('#progress').style.transform='scaleX('+(H>0?y/H:0)+')';
  var top=$('#top');top.classList.toggle('solid',y>innerHeight*0.45||body.classList.contains('is-detail')||body.classList.contains('is-index')||body.classList.contains('is-map')||body.classList.contains('is-notes'));
  top.classList.toggle('show-title',body.classList.contains('is-detail')&&y>innerHeight*0.7);
  if(body.classList.contains('is-index')){$$('.nav a').forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#/trips')})}
  else if(body.classList.contains('is-map')){$$('.nav a').forEach(function(a){a.classList.toggle('on',a.getAttribute('data-sec')==='map')})}
  else if(body.classList.contains('is-notes')){$$('.nav a').forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#/notes')})}
  if(!body.classList.contains('is-detail')&&!body.classList.contains('is-index')&&!body.classList.contains('is-map')&&!body.classList.contains('is-notes')){var secs=['globe','y2026','y2025','y2024','again','archive'],on='';secs.forEach(function(s){var el=document.getElementById(s);if(el&&el.getBoundingClientRect().top<innerHeight*.5)on=s});$$('.nav a').forEach(function(a){var k=a.getAttribute('data-sec');a.classList.toggle('on',k===on||(k==='trips'&&/^y/.test(on)))})}
  if(curRoute&&curRoute.v==='trip'){clearTimeout(progressSaveTimer);progressSaveTimer=setTimeout(saveTripProgress,450);placeQuicknav()}
  if(curRoute&&curRoute.v==='home')placeResume()
 });
}


/* ---------- toast & share ---------- */
var toastT=0;
function toast(msg){var el=document.getElementById('toast');if(!el){el=document.createElement('div');el.id='toast';el.className='toast';document.body.appendChild(el)}el.textContent=msg;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(function(){el.classList.remove('on')},2400)}
function shareTrip(btn){
 var url=location.href,title=(btn&&btn.getAttribute('data-share'))||document.title;
 try{if(navigator.share&&isMob()){navigator.share({title:title,text:title,url:url}).catch(function(){});return}}catch(e){}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(function(){toast('链接已复制，可以发给家人了')},function(){toast('复制失败，地址栏里的链接也可以直接分享')})}
 else toast('复制浏览器地址栏即可分享')
}
function focusIndexSearch(){var q=document.getElementById('idxQ');if(q){q.focus();q.select();return true}return false}
function initShare(){document.addEventListener('click',function(e){var b=e.target.closest('[data-share]');if(!b)return;e.preventDefault();shareTrip(b)})}

/* ---------- init ---------- */
function init(){
 try{history.scrollRestoration='manual'}catch(e){}
 var q=new URLSearchParams(location.search),storyURL=q.get('story')||'data/trips-story.json';
 Promise.all([J('public/data/trips.json'),J('public/data/places.json'),J(storyURL).catch(function(){return {trips:[]}}),J('public/v9/world.topo.json').then(function(t){return topojson.feature(t,t.objects.c)}),null]).then(function(r){
  WORLD=prepGeo(r[3]);build(r[0],r[1],r[2]);
  initLB();initMusic();initShare();initToolkit();initTripManager();
  window.addEventListener('hashchange',function(){try{route(false)}catch(err){console.error(err);$('#view').innerHTML=errHTML()}});
  window.addEventListener('error',function(e){console.error('[fp]',e.message)});
  window.addEventListener('scroll',onScroll,{passive:true});
  var scrC=0,de=document.documentElement;window.addEventListener('scroll',function(){if(!scrC)de.classList.add('scr');clearTimeout(scrC);scrC=setTimeout(function(){scrC=0;de.classList.remove('scr')},160)},{passive:true});
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){[ovMap,dMap].concat(homeMaps).forEach(function(m){if(m&&m.el.clientWidth&&typeof m.resize==='function')m.resize()});if(globeCtl&&typeof globeCtl.resize==='function')globeCtl.resize()},200)});
  var tsEl=$('#tripSearch');if(tsEl)tsEl.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();var v=tsEl.value.trim();location.hash='#/trips'+(v?'?q='+encodeURIComponent(v):'')}});
  document.addEventListener('click',function(e){var st=e.target.closest('#searchToggle');if(st){e.preventDefault();var panel=$('#tripSearchPanel'),open=st.getAttribute('aria-expanded')==='true';st.setAttribute('aria-expanded',String(!open));panel.classList.toggle('open',!open);panel.setAttribute('aria-hidden',String(open));if(!open)$('#tripSearch').focus();return}var r=e.target.closest('[data-rand]');if(r){e.preventDefault();randomDay();return}var s=e.target.closest('[data-scroll]');if(s){e.preventDefault();scrollToId(s.getAttribute('data-scroll'))}
   var tripTarget=e.target.closest('[data-trip-target]');if(tripTarget){e.preventDefault();var anchor=$('#'+tripTarget.getAttribute('data-trip-target'));if(anchor){if(anchor.tagName==='DETAILS')anchor.open=true;anchor.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}return}
   var resume=e.target.closest('#resumeJourney');if(resume){e.preventDefault();if(e.target.closest('[data-resume-dismiss]')){try{sessionStorage.setItem('fp-resume-hide','1')}catch(err){}resume.hidden=true;return}var p=readTripProgress();if(p&&BYID[p.id]){if(curRoute&&curRoute.v==='trip'&&curRoute.id===p.id)window.scrollTo({top:p.y,behavior:RM?'auto':'smooth'});else{resumeAfterRoute=p;location.hash='#/trip/'+p.id}}return}
   var mb=e.target.closest('#menub');if(mb){e.preventDefault();$('#sheet').classList.contains('open')?closeSheet():openSheet();return}
   var a=e.target.closest('a[data-sec]');if(a){e.preventDefault();closeSheet();var sec=a.getAttribute('data-sec');if(sec==='map'){location.hash='#/map';return}if(parse().v!=='home'){navJump=true;if(location.hash==='#/'+sec){route(false)}else location.hash='#/'+sec}else scrollToId(sec,false,sec);return}
   if($('#sheet').classList.contains('open')&&!e.target.closest('#sheet'))closeSheet()});
  document.addEventListener('keydown',function(e){if(e.metaKey||e.ctrlKey||e.altKey)return;if($('#noteEditor').open||$('#tripManager').open)return;var lb=$('#lb').classList.contains('open');if(e.key==='Escape'&&$('#sheet').classList.contains('open')){closeSheet();return}
   if(lb){if(e.key==='Tab'){var f=$$('#lb button'),first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}else if(e.key==='Escape')closeLB();else if(e.key==='ArrowRight'){e.preventDefault();lbStep(1)}else if(e.key==='ArrowLeft'){e.preventDefault();lbStep(-1)}return}
   var typing=e.target&&e.target.closest&&e.target.closest('input,textarea,select');
   if(e.key==='/'&&!typing&&!document.body.classList.contains('is-detail')){e.preventDefault();if(curRoute&&curRoute.v==='trips')focusIndexSearch();else location.hash='#/trips?focus=1';return}
   if(document.body.classList.contains('is-detail')){if(e.key==='Escape'){location.hash='#/'}else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){var nx=$(e.key==='ArrowRight'?'#dnext':'#dprev');if(nx)location.hash=nx.getAttribute('href')}}});
  try{route(true)}catch(err){console.error(err);$('#view').innerHTML=errHTML()}
  fpLoadCloudTrips().then(function(changed){if(changed)route(false)}).catch(function(e){console.warn('[fp cloud]',e.message||e)});
  setTimeout(function(){$('#veil').classList.add('gone')},60);
  var idleGeo=function(){if(parse().v==='home')loadDetail();else loadDetailHi()};if('requestIdleCallback' in window)requestIdleCallback(idleGeo);else setTimeout(idleGeo,1500);
 }).catch(function(err){console.error(err);$('#view').innerHTML='<div style="padding:30vh 8vw;color:#8C8378;letter-spacing:.2em">加载失败，请刷新一下。</div>';$('#veil').classList.add('gone')});
}
init();
})();

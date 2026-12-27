import {rank} from './search.js'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const {items,sets,sources}=JSON.parse($('#data').textContent), catalog={...items,...sets}
const menu=$('#menu'),nav=$('#nav'),toast=$('#toast'),input=$('#query'),cards=$('#cards'),hints=$('#hints')
const make=(tag,name='')=>{const e=document.createElement(tag);e.textContent=name;return e}
const button=(n,f)=>{const e=make('button',n);e.type='button';e.onclick=f;return e}
function toggleNav(visible){nav.classList.toggle('open',visible);menu.setAttribute('aria-expanded',visible)}
menu.onclick=()=>toggleNav(!nav.classList.contains('open'))
nav.onclick=()=>toggleNav(false)
let timer
function say(message,undo){
 clearTimeout(timer);toast.replaceChildren(message)
 if(undo)toast.append(button('실행 취소',undo))
 toast.hidden=false;timer=setTimeout(()=>toast.hidden=true,undo?9000:4200)
}
const key='selfsign.links.v2'
let saved={},blocked=false,backup
function read(){
 try{
  const data=JSON.parse(localStorage.getItem(key)||'{}')
  if(!data||Array.isArray(data)||typeof data!=='object')throw Error()
  saved=Object.fromEntries(Object.entries(data).filter(([k,v])=>v&&typeof v.url==='string'&&typeof v.name==='string'&&/^[a-z0-9-]+$/.test(k)))
 }catch{blocked=true}
}
function write(next,msg,undo=false){
 if(blocked){say('저장소에 접근할 수 없습니다. 브라우저의 사이트 데이터 설정을 확인하세요.');return}
 try{localStorage.setItem(key,JSON.stringify(next))}
 catch{say('저장할 수 없습니다. 저장 공간과 브라우저 권한을 확인하세요.');return}
 backup=undo?saved:null;saved=next;sync();say(msg,undo?restore:null)
}
function restore(){if(backup)write(backup,'이전 목록으로 복구했습니다.')}
function toggle(id){
 if(!catalog[id]&&!Object.hasOwn(saved,id))return
 let next={...saved}
 if(Object.hasOwn(next,id)){delete next[id];write(next,'저장을 해제했습니다.',true)}
 else{const x=catalog[id];next[id]={name:x.name,url:x.url};write(next,'저장함에 담았습니다.')}
}
function sync(){
 const n=Object.keys(saved).length
 $('#savedNum').textContent=n
 for(const e of all('[data-save]')){
  const on=Object.hasOwn(saved,e.dataset.save);if(!catalog[e.dataset.save])e.disabled=true
  e.setAttribute('aria-pressed',on);e.title=on?'저장 해제':'저장'
  e.setAttribute('aria-label',(catalog[e.dataset.save]?.name||'주소')+' '+e.title)
 }
 if($('#progress'))$('#progress').textContent=blocked?'저장소 차단 · 브라우저 설정을 확인하세요.':saved.passphoto?'여권 사진 규격을 저장했습니다. 저장함에서 확인하세요.':'현재 여권 사진 규격은 저장되어 있지 않습니다.'
 if(!$('#savedItems'))return
 $('#savedCount').textContent='내 링크 '+n
 $('#clearSaved').disabled=!n;$('#clearSaved').onclick=()=>write({},'전체 저장을 해제했습니다.',true)
 let box=$('#savedItems');box.replaceChildren()
 if(backup){let cancel=button('실행 취소',restore);cancel.className='undo';box.append(cancel)}
 if(!n)box.append(make('p',blocked?'저장소가 차단되어 목록을 읽을 수 없습니다.':'아직 저장한 링크가 없습니다. 목록에서 책갈피를 눌러 보세요.'))
 for(const [id,v] of Object.entries(saved)){
  const it=catalog[id],row=make('article'),bar=make('div'),remove=button('저장 해제',()=>toggle(id))
  row.className='savedrow';bar.className='bar'
  let title=make(it&&v.url===it.url?'a':'strong',it?.name||v.name)
  if(title.tagName==='A'){title.href=it.url;title.rel='noreferrer'}
  bar.append(title,remove);row.append(bar)
  if(!it)row.append(make('p','검증 보류 또는 수록 종료 · 자동 이동하지 않습니다.'),makeLink('접속일지 보기','/checks/'))
  else if(v.url!==it.url){
   row.append(make('p','주소가 변경되었습니다. 이전 주소 '+v.url+' → 확인한 새 주소 '+it.url),makeLink('변경 기록','/checks/#log-'+id),button('새 주소로 갱신',()=>write({...saved,[id]:{name:it.name,url:it.url}},'주소를 갱신했습니다.')))
  }else if(items[id])row.append(make('p',it.url),button('주소 복사',()=>copy(id)))
  else row.append(make('p','할 일 묶음 · 제목을 누르면 단계별 링크가 열립니다.'))
  box.append(row)
 }
}
function makeLink(label,href){let e=make('a',label);e.href=href;return e}
async function copy(id){
 const u=items[id]?.url;if(!u)return
 try{await navigator.clipboard.writeText(u);say('주소를 복사했습니다.')}
 catch{let d=$('#manual'),t=d.querySelector('textarea');t.value=u;d.showModal();t.focus();t.select()}
}
read();sync()
window.addEventListener('storage',e=>{if(e.key===key||e.key===null){backup=null;read();sync()}})
const isFilm=q=>/간판|스카시|썬팅|선팅|입체글자|시공영상|설치영상|셀프사인|셀프싸인|selfsign|instruction\.php/i.test(q.replace(/\s/g,''))
const filmLink=()=>makeLink('간판 시공영상 6편 · 장면 비교 →','/instruction.php')
let cat='전체',mode='grid',pool={},page=1,expanded=false
if(cards){
 const nodes=[...cards.children,...$('#functions').content.children]
 for(let x of nodes)pool[x.dataset.id]=x
}
function store(){if(cards)history.replaceState({q:input.value,cat,mode,page,expanded,y:scrollY},'')}
function display(){
 const q=input.value.trim(),ids=rank(items,q,cat),title=$('#resultsHeading')
 const max=Math.max(1,Math.ceil(ids.length/12)),pager=$('#pager')
 page=Math.max(1,Math.min(max,page))
 cards.replaceChildren(...ids.slice((page-1)*12,page*12).map(id=>pool[id]).filter(Boolean))
 pager.replaceChildren()
 const go=n=>{page=n;display();title.focus({preventScroll:true});$('#directory').scrollIntoView();store()}
 if(max>1){
 let prev=button('‹ 이전',()=>go(page-1)),next=button('다음 ›',()=>go(page+1))
 prev.disabled=page===1;next.disabled=page===max;prev.id='prevPage';next.id='nextPage'
 let sel=make('select');sel.id='selectPage';sel.setAttribute('aria-label','결과 페이지 선택')
 for(let j=1;j<=max;j++){let option=make('option',j+' / '+max);option.value=j;sel.append(option)}
 sel.value=page;sel.onchange=()=>go(Number(sel.value))
 pager.append(prev,sel,next)
 }
 categories()
 cards.classList.toggle('list',mode==='list')
 title.replaceChildren(q?'검색 결과 ':cat==='전체'?'분야별 주소모음 ':cat+' ',make('small',ids.length))
 for(let a of all('[data-cat]'))a.setAttribute('aria-pressed',a.dataset.cat===cat)
 for(let a of all('[data-mode]'))a.setAttribute('aria-pressed',a.dataset.mode===mode)
 let box=$('#feedback');box.replaceChildren()
 if(q||cat!=='전체'){
 if(isFilm(q))box.append(filmLink())
 if(q)box.append(button('검색어 수정',()=>{input.focus();input.select();$('#finder').scrollIntoView({block:'center'})}))
 box.append(make('span',!ids.length&&isFilm(q)?'영상 자료를 확인하세요.':!ids.length?'일치하는 주소가 없습니다. 다른 표현으로 찾아보세요.':q?'“'+q+'”'+(ids.length>1?' · 목적에 맞는 화면을 고르세요.':''):'분야 필터 적용 중'))
 if(cat!=='전체')box.append(button('분야 해제',()=>filter('전체')))
 box.append(button('초기화',()=>search('')))
 if(/배송|우편물|택배|운송장/.test(q))box.append(makeLink('택배사별 조회·반품 →','/#parcel'))
 if(/고속버스|버스 시간표|버스 예매/.test(q))box.append(makeLink('모바일 예매처 확인 →','/#coach'))
 if(/실거래가|관리비/.test(q))box.append(makeLink('거래가와 관리비 비교 →','/#home-cost'))
 if(/상표|간판|상호/.test(q))box.append(makeLink('상호·시안 준비 →','/#shop-name'))
 if(/여권/.test(q))box.append(makeLink('사진과 발급 비용 확인 →','/#passport'))
 if(!ids.length&&!isFilm(q))for(const suggestion of ['등본','국내 등기','기차 예매'])box.append(button(suggestion,()=>search(suggestion)))
 }
 sync();return ids
}
function categories(){
 const expand=$('#showCats')
 expand.hidden=false;expand.textContent=expanded?'분야 접기 ⌃':'전체 분야 '+(all('[data-cat]').length-1)+' ⌄'
 expand.setAttribute('aria-expanded',expanded)
 $('#categories').classList.toggle('expanded',expanded)
 all('[data-cat]').forEach((el,i)=>el.hidden=!expanded&&i>=11&&el.dataset.cat!==cat)
 expand.onclick=()=>{expanded=!expanded;categories();store()}
}
function filter(g){cat=g;page=1;display();store();if(expanded)$('#feedback').scrollIntoView({block:'nearest'})}
function search(q,reset=true){
 if(!cards){location.href='/#q='+encodeURIComponent(q);return}
 if(reset)cat='전체'
 page=1;input.value=q;hints.hidden=true;display()
 $('#resultsHeading').focus({preventScroll:true});$('#directory').scrollIntoView()
 store()
}
function handleHash(){
 if(location.hash.startsWith('#q=')&&cards){let q;try{q=decodeURIComponent(location.hash.slice(3))}catch{q=''}
 history.replaceState(null,'','/#directory');search(q);return}
 const target=document.getElementById(location.hash.slice(1))
 if(target?.tagName==='DETAILS'){const fld=target.closest('section')?.querySelector('input[type=search]');if(fld){fld.value='';fld.oninput?.()}target.open=true}
 if(target&&cards&&!history.state)target.scrollIntoView()
 if(target?.classList.contains('log')){$('#resetLog')?.click();target.scrollIntoView()}
 if(cards&&location.hash==='#directory'&&!history.state)search('')
}
if(input){
 $('#finder').onsubmit=e=>{e.preventDefault();search(input.value,false)}
 hints.onmousedown=e=>e.preventDefault()
 input.oninput=()=>{
 page=1;const ids=cards?display():rank(items,input.value)
 hints.replaceChildren()
 if(isFilm(input.value))hints.append(filmLink())
 for(const id of ids.slice(0,5)){
  let it=items[id],e=button(it.name,()=>{search(it.name,false);if(cards)pool[id]?.querySelector('.target').focus()})
  e.append(make('small',new URL(it.url).hostname));hints.append(e)
 }
 hints.hidden=!input.value.trim()||!hints.childElementCount
 if(cards)store()
 }
 input.onkeydown=e=>{if(e.key==='ArrowDown'&&!hints.hidden){e.preventDefault();hints.firstElementChild?.focus()}}
 hints.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();(e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||input)?.focus()}}
 $('#finder').onfocusout=e=>{if(!e.currentTarget.contains(e.relatedTarget))hints.hidden=true}
}
document.addEventListener('click',e=>{
 const el=e.target.closest('a,button')
 if(!e.target.closest('header'))toggleNav(false)
 if(!el)return
 if(el.dataset.save)toggle(el.dataset.save)
 if(el.dataset.copy)copy(el.dataset.copy)
 if(el.dataset.cat)filter(el.dataset.cat)
 if(el.dataset.mode){mode=el.dataset.mode;display();store()}
 if(el.tagName==='A'&&cards){
  const u=new URL(el.href)
  if(u.origin===location.origin&&u.pathname==='/'&&(u.hash.startsWith('#q=')||u.hash==='#directory')){
   e.preventDefault();store();history.pushState(null,'',u.href);handleHash()
  }else store()
 }
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggleNav(false);if(hints&&!hints.hidden){e.preventDefault();hints.hidden=true;input.focus()}}})
if($('#term')){
 const els=['term','day','group','state','role'].map(k=>$('#'+k))
 const filterLog=()=>{let count=0
 for(let log of all('.log')){const {id,day,state}=log.dataset
 log.hidden=!((log.querySelector('h2').textContent+' '+log.dataset.host).replace(/\s/g,'').toLowerCase().includes(els[0].value.replace(/\s/g,'').toLowerCase())&&(!els[4].value||(els[4].value==='최근 회차'?log.dataset.recent==='true':log.dataset.role===els[4].value))&&(!els[1].value||day===els[1].value)&&(!els[2].value||items[log.dataset.service]?.groups.includes(els[2].value))&&(!els[3].value||state===els[3].value));if(!log.hidden)count++}
 $('#logCount').textContent=count+'개 기록'+(count?'':' · 필터를 초기화해 보세요.')
 }
 els.forEach(el=>el.oninput=filterLog)
 $('#resetLog').onclick=()=>{els.forEach(el=>el.value='');filterLog()}
}
if($('#sheet')){
 const resize=()=>all('#sheet textarea').forEach(t=>{t.style.height='auto';t.style.height=t.scrollHeight+6+'px'})
 $('#print').onclick=()=>{resize();window.print()}
 window.addEventListener('beforeprint',resize)
 $('#clearSheet').onclick=()=>{all('#sheet textarea').forEach(e=>e.value='');all('#sheet input').forEach(e=>e.checked=false);resize();say('입력을 지웠습니다.')}
}
function restorePage(){
 if(cards&&history.state?.cat&&!location.hash.startsWith('#q=')){
  const st=history.state
  cat=st.cat;mode=st.mode;page=st.page||1;expanded=!!st.expanded;input.value=st.q;display()
  if(st.y!=null)requestAnimationFrame(()=>scrollTo(0,st.y))
 }else {if(cards)display();handleHash()}
}

if(cards){
 const norm=s=>s.toLowerCase().replace(/\s+/g,'')
 const ref=(item)=>makeLink(item.name+' · 확인 기록 →','/checks/#log-'+item.id)
 const compare=$('#matchURL'),given=$('#given'),result=$('#domainResult')
 $('#compare-url').hidden=false
 compare.onreset=()=>result.replaceChildren()
 $('#testURL').onclick=()=>{given.value=items.copy?.url||'';compare.requestSubmit()}
 compare.onsubmit=e=>{
  e.preventDefault();result.replaceChildren()
  try{
   const raw=given.value.trim()
   if(/[@\\\s]/.test(raw))throw Error()
   const u=new URL(raw.includes('://')?raw:'https://'+raw)
   if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.includes('.'))throw Error()
   const exact=Object.values(items).find(t=>u.href===t.url||u.href===t.final)
   const possible=Object.values(items).filter(t=>[t.url,t.final].some(s=>new URL(s).hostname===u.hostname))
   if(exact){result.append(make('strong','수록 주소와 일치 · '+u.hostname),make('p',exact.notice||exact.name+' · '+exact.checked.slice(0,10)+' 확인. 페이지 안의 내용과 로그인 요청은 별도로 확인하세요.'),ref(exact));return}
   if(!possible.length){result.append(make('p','일치하는 호스트가 없습니다. www와 하위 도메인을 포함한 실제 주소를 확인하세요.'));return}
   result.append(make('strong','호스트만 일치 · '+u.hostname),make('p','경로나 식별 값이 다릅니다. 같은 서비스의 다른 화면일 수 있습니다. 아래 기록에서 원래 목적을 대조하세요.'))
   for(const it of possible.slice(0,6))result.append(ref(it),make('br'))
  }catch{result.append(make('p','공개 HTTPS 주소 또는 호스트 이름만 넣으세요. 사용자 정보와 별도 포트는 제외하세요.'))}
 }
 for(const sel of ['#symptom','#question']){
  const el=$(sel),box=el.closest('.utility'),ds=[...box.closest('section').querySelectorAll('details')]
  box.hidden=false
  el.oninput=()=>{let n=0
   for(let d of ds){d.hidden=!norm(d.textContent).includes(norm(el.value));if(!d.hidden)n++}
   el.nextElementSibling.textContent=n?'총 '+n+'건':'일치하는 내용이 없습니다. 짧은 단어로 다시 찾아보세요.'
  };el.oninput()
 }
 const proof=$('#proofResults'),term=$('#sourceTerm')
 $('#proof').hidden=false
 term.oninput=()=>{
  const q=norm(term.value)
  const ids=q?rank(items,q).map(k=>items[k].s).concat(Object.keys(sources).filter(k=>norm(sources[k][0]).includes(q))):['a40']
  const distinct=[...new Set(ids)].filter(k=>items[k])
  proof.replaceChildren()
  if(!distinct.length){proof.append(make('p','확인 가능한 수록 근거가 없습니다. 서비스 이름을 확인하세요.'));return}
  if(distinct.length>3)proof.append(make('small',distinct.length+'곳 중 앞의 3곳입니다. 서비스 이름으로 범위를 좁혀 보세요.'))
  for(let id of distinct.slice(0,3)){
   const [owner,why,url,at,note]=sources[id],box=make('div'),item=items[id]
   const link=makeLink('근거 원문 ↗',url);link.rel='noreferrer'
   box.append(make('strong',item.name+' · '+owner),make('p',why),make('small',(at||'')+' KST · '+new URL(url).hostname),make('br'),link,make('br'),ref(item))
   if(note)box.append(make('p',note));proof.append(box)
  }
 };term.oninput()
}
window.addEventListener('hashchange',()=>{if(!history.state)handleHash()})


restorePage()
window.addEventListener('popstate',restorePage)
window.addEventListener('pageshow',e=>{if(e.persisted){read();sync();restorePage()}})



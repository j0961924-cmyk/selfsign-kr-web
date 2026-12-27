const films=[...document.querySelectorAll('.film')]
const buttons=[...document.querySelectorAll('[data-pick]')]
const filters=[...document.querySelectorAll('[data-topic-filter]')]
const statusBox=document.querySelector('#film-status')
const moments=document.querySelector('#moments')
const picked=new Map()
const stamp=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const element=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e}
function moment(i){
 const film=films[i], title=film.querySelector('h2').lastChild.textContent
 const block=element('article'),heading=element('h3',title)
 const seek=element('input'),time=element('output'),open=element('a'),remove=element('button','선택 해제')
 const label=element('label','다시 볼 시각 '),notes=element('textarea'),paper=element('p'),noteLabel=element('label','업체에 물어볼 점')
 const url=film.querySelector('a').href
 seek.type='range';seek.min=0;seek.max=Number(film.dataset.seconds)-1;seek.step=1;seek.value=0
 seek.setAttribute('aria-label',title+' 다시 볼 시각')
 open.target='_blank';open.rel='noopener noreferrer'
 const sync=()=>{
  const t=+seek.value
  seek.setAttribute('aria-valuetext',Math.floor(t/60)+'분 '+t%60+'초')
  time.textContent=stamp(t)+' / '+stamp(+film.dataset.seconds)
  open.href=url+'&t='+t+'s';open.textContent=stamp(t)+'부터 YouTube에서 열기 ↗'
  open.setAttribute('aria-label',title+' '+open.textContent+' 새 창')
 }
 seek.oninput=sync;sync()
 label.append(time,seek);notes.maxLength=280;notes.rows=3;notes.autocomplete='off'
 notes.placeholder='예) 글자와 바탕 비용을 나눠 받을 수 있나요?'
 notes.setAttribute('aria-label',title+' 업체에 물어볼 점')
 paper.className='paper-note';paper.textContent='______________________________'
 notes.oninput=()=>{paper.textContent=notes.value||'______________________________'}
 noteLabel.append(notes,paper)
 remove.type='button';remove.setAttribute('aria-label',title+' 선택 해제')
 remove.onclick=()=>{toggle(i);document.querySelector('#jump-compare').focus()}
 block.append(heading,label,open,noteLabel,remove)
 return block
}
function update(){
 document.querySelector('#limit-note').hidden=true
 for(const [i,btn] of buttons.entries()){
  const active=picked.has(i)
  btn.setAttribute('aria-pressed',String(active))
  btn.lastChild.textContent=active?' 비교에서 빼기':' 비교할 영상 선택'
 }
 document.querySelector('#picked').textContent=picked.size
 document.querySelector('#unpick').disabled=!picked.size
 document.querySelector('#print-scenes').disabled=!picked.size
 document.querySelector('#pick-help').hidden=picked.size>0
 statusBox.textContent='비교할 영상 '+picked.size+'편 선택'
}
function toggle(i){
 if(picked.has(i)){picked.get(i).remove();picked.delete(i)}
 else if(picked.size===2){
  statusBox.textContent='최대 두 편까지 비교할 수 있습니다. 아래에서 한 편을 해제하세요.'
  document.querySelector('#limit-note').hidden=false
  document.querySelector('#compare').scrollIntoView({block:'center'})
  document.querySelector('#compare').focus({preventScroll:true})
  return
 }else{const item=moment(i);picked.set(i,item);moments.append(item)}
 update()
}
for(const [i,btn] of buttons.entries()){btn.hidden=false;btn.onclick=()=>toggle(i)}
for(const btn of filters)btn.onclick=()=>{
 const topic=btn.dataset.topicFilter
 for(const el of filters)el.setAttribute('aria-pressed',String(el===btn))
 for(const film of films)film.hidden=topic!=='0'&&topic!==film.dataset.topic
 statusBox.textContent=btn.textContent+' · '+films.filter(f=>!f.hidden).length+'편'
}
document.querySelector('#unpick').onclick=()=>{for(const i of [...picked.keys()])toggle(i)}
document.querySelector('#print-scenes').onclick=()=>window.print()
const compare=document.querySelector('#compare')
compare.tabIndex=-1;compare.hidden=false
document.querySelector('.film-tools').hidden=false
update()

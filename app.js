'use strict'
const $=id=>document.getElementById(id)
const clips=[],frames=[],likes=new Set()
let addedNearby=false,current,visible=[],group='All photos',limit=48,stop=false,busy=false,detector,previewId=0,stripId=0
const labels=['All photos','✧ Through Someone’s Eyes','Top 20','Smiles','Eye contact','Candid moments','Golden light','Hidden gems','♡ Favourites']
const clock=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')
const title=f=>'Clip '+f.c.id+' · '+clock(f.t)
const note=s=>$('notice').textContent+=s+' '
const button=(txt,handler)=>{let b=document.createElement('button');b.textContent=txt;b.onclick=handler;return b}
function explain(html){$('copy').innerHTML=html;$('info').showModal()}
$('guide').onclick=()=>explain(`<h2>From clip to keepsake</h2>
<ol><li>Choose videos your browser can play. Leave AI on to look for smiles and glances. The first scan downloads a model.</li>
<li>We sample about twice a second. Longer clips are sampled more sparsely. We group similar frames and favour sharper photos. Turn on <b>Include similar</b> to see the rest.</li>
<li><b>Top 20</b> ranks individual photos. <b>Through Someone’s Eyes</b> mixes looks, movement and quieter moments across the clips. Hidden gems looks beyond the top picks.</li>
<li>Open a photo and choose <b>More like this</b> for nearby frames. Tap a heart to keep a favourite, or JPEG to download one photo.</li>
<li>Use <b>Download ZIP</b> to save your favourites before closing the tab. Your browser may ask where to save.</li></ol>
<p>JPEGs use the decoded video dimensions. No filters, cropping or upscaling. If a clip fails, try an H.264 MP4.</p>`)
$('local').onclick=$('privacy').onclick=()=>explain(`<h2>Private by design</h2><p>Your clips, frames and selections stay in this tab. There is no account, analytics or upload step. Download your favourites before refreshing or starting over.</p><p>The page requests fonts from Google Fonts. With AI on, it also requests MediaPipe software from jsDelivr and a model from Google. These requests expose normal connection information such as your IP address. The app sends no photos or videos.</p><p>Face landmarks are used locally to estimate expressions and gaze. We keep no identity profiles. Starting over clears this session. Saved downloads remain on your device.</p>`)
$('about').onclick=()=>explain(`<h2>A little help choosing</h2><p>Optional MediaPipe face analysis runs on your device. It estimates smiles, open eyes and camera-facing glances. It can miss expressions, especially in low light. It cannot tell how someone feels.</p><p>With AI off, sharpness, motion and colour still guide the suggestions. Candid moments and Golden light are visual estimates. You always choose what to save.</p>`)
document.querySelectorAll('.x').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('browse').onclick=$('add').onclick=()=>$('files').click()
$('files').onchange=e=>{scan([...e.target.files]);e.target.value=''}
for(const event of ['dragover','dragleave','drop'])window.addEventListener(event,e=>{
 e.preventDefault();$('drop').classList.toggle('over',event==='dragover')
 if(event==='drop'&&!document.querySelector('dialog[open]'))scan([...e.dataTransfer.files])
})
$('stop').onclick=()=>{stop=true;$('status').textContent='Stopping…'}
$('reset').onclick=()=>{
 if(likes.size&&!confirm('Clear your unsaved favourites and clips?'))return
 location.reload()
}
async function loadAI(){
 if(detector||!$('ai').checked)return
 const src='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304'
 const {FaceLandmarker,FilesetResolver}=await import(src+'/vision_bundle.mjs')
 const wasm=await FilesetResolver.forVisionTasks(src+'/wasm')
 return FaceLandmarker.createFromOptions(wasm,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'},numFaces:2,outputFaceBlendshapes:true,runningMode:'IMAGE'})
}
function expression(canvas){
 let best={face:0,smile:0,gaze:false}
 if(!detector)return best
 try{
  const result=detector.detect(canvas)
  result.faceLandmarks.forEach((p,i)=>{
   const size=Math.abs(p[454].x-p[234].x)
   if(size<=best.face)return
   const scores=Object.fromEntries(result.faceBlendshapes[i].categories.map(c=>[c.categoryName,c.score]))
   const pair=k=>(scores[k+'Left']+scores[k+'Right'])/2
   const yaw=Math.abs((p[1].x-p[234].x)/(p[454].x-p[234].x)-.5)
   const gaze=yaw<.156&&pair('eyeBlink')<.38&&Math.max(...['In','Out','Up','Down'].map(d=>pair('eyeLook'+d)))<.49
   best={face:size,smile:pair('mouthSmile'),gaze}
  })
 }catch{detector.close();detector=null;note('Face detection stopped. Continuing with visual cues.')}
 return best
}
function waitFor(v,event,action){
 return new Promise((ok,no)=>{
  const timer=setTimeout(fail,16000)
  function clear(){clearTimeout(timer);v.removeEventListener('error',fail);v.removeEventListener(event,done)}
  function fail(){clear();no(Error('Cannot decode this clip. Try H.264 MP4.'))}
  function done(){clear();ok()}
  v.addEventListener(event,done);v.addEventListener('error',fail)
  try{action()}catch{fail()}
 })
}
async function openClip(file){
 let v=document.createElement('video'),url=URL.createObjectURL(file)
 v.muted=true;v.playsInline=true;v.preload='auto'
 try{
  await waitFor(v,'loadeddata',()=>{v.src=url})
  if(!Number.isFinite(v.duration)||!v.videoWidth||!v.duration)throw Error('Missing video dimensions or duration.')
  return {v,url,name:file.name,id:clips.length+1,d:v.duration,w:v.videoWidth,h:v.videoHeight,queue:Promise.resolve()}
 }catch(e){URL.revokeObjectURL(url);throw e}
}
function canvas(w,h){
 let el=document.createElement('canvas');el.width=Math.max(1,Math.round(w));el.height=Math.max(1,Math.round(h));return el
}
// Serialize seeks so a preview and a download cannot capture one another’s frame.
function capture(c,t,max=Infinity){
 const job=c.queue.then(async()=>{
  const v=c.v
  if(v.seeking||Math.abs(v.currentTime-t)>.00001)await waitFor(v,'seeked',()=>{v.currentTime=t})
  let s=Math.min(1,max/Math.max(c.w,c.h)),el=canvas(c.w*s,c.h*s)
  el.getContext('2d').drawImage(v,0,0,el.width,el.height)
  return el
 })
 c.queue=job.then(()=>{},()=>{})
 return job
}
const sample=canvas(128,96),ctx=sample.getContext('2d',{willReadFrequently:true})
function analyse(el,prev){
 ctx.drawImage(el,0,0,128,96)
 const px=ctx.getImageData(0,0,128,96).data,grey=new Uint8Array(128*96),sig=new Uint8Array(16*12)
 let light=0,warm=0,sharp=0,diff=0
 for(let i=0;i<grey.length;i++){
  let j=i*4,r=px[j],g=px[j+1],b=px[j+2]
  let y=grey[i]=(r+2*g+b)/4
  light+=y
  if(r>b+19&&r>g&&g>b&&y>85&&y<246)warm++
  if(i>128&&i%128)sharp+=Math.abs(2*y-grey[i-1]-grey[i-128])
 }
 for(let i=0;i<sig.length;i++){
  let start=(i>>4)*1024+i%16*8,n=0
  for(let j=0;j<8;j++)for(let k=0;k<8;k++)n+=grey[start+128*j+k]
  sig[i]=n/64
  if(prev)diff+=Math.abs(sig[i]-prev[i])
 }
 const {face,smile,gaze}=expression(el)
 light/=grey.length;warm/=grey.length;sharp/=grey.length;diff/=sig.length
 const score=Math.min(24,sharp)*2+20-Math.abs(light-132)*.17+smile*24+Number(gaze)*11+Math.min(face,.3)*36+warm*10
 return {sig,score,face,smile,gaze,warm,sharp,diff,light}
}
function thumb(el){
 let s=Math.min(1,410/Math.max(el.width,el.height)),a=canvas(el.width*s,el.height*s)
 a.getContext('2d').drawImage(el,0,0,a.width,a.height)
 return a.toDataURL('image/jpeg',.8)
}
async function scan(files){
 if(busy||!files.length)return
 busy=true;stop=false;group=labels[0];$('video').value='';$('similar').checked=false
 $('home').hidden=true;$('album').hidden=false;document.body.classList.add('working')
 $('add').disabled=true;$('tools').hidden=$('basket').hidden=$('more').hidden=true
 $('grid').replaceChildren();$('notice').textContent=''
 $('loading').hidden=false;const bar=document.querySelector('#loading progress')
 bar.value=0
 try{
  if(!detector&&$('ai').checked){
   $('status').textContent='Preparing on-device face detection…'
   try{detector=await Promise.race([loadAI(),new Promise((_,reject)=>setTimeout(reject,30000))])}
   catch{note('AI unavailable. Using sharpness, light and motion instead.')}
  }
  for(const [index,file] of files.entries()){
   if(stop)break
   $('status').textContent='Opening '+file.name
   try{
    let c=await openClip(file)
    clips.push(c)
    const n=Math.min(900,Math.ceil(c.d*2)),start=frames.length
    let last,representative
    for(let i=0;i<n&&!stop;i++){
     const t=(i+.5)*c.d/n
     $('status').textContent='Clip '+(index+1)+' of '+files.length+' · '+clock(t)+' / '+clock(c.d)+' · '+(detector?'AI on':'Visual scan')
     bar.value=(index+i/n)/files.length
     const el=await capture(c,t,512),f={c,t,thumb:thumb(el),...analyse(el,last)}
     last=f.sig
     if(representative&&f.diff<10&&t-representative.t<3){
      if(f.score>representative.score){representative.similar=true;representative=f}
      else f.similar=true
     }else representative=f
     frames.push(f)
    }
    const best=frames.slice(start).sort(rank)
    for(const f of best.slice(1))if(f.sharp<Math.min(5,best[0].sharp*.4)||f.light<12||f.light>247)f.similar=true
   }catch(e){note(file.name+' — '+e.message)}
  }
 }finally{
  if(stop)note('Scan stopped. Showing frames collected so far.')
  if(!frames.length)note('No photos found. Add another video or start over.')
  $('video').replaceChildren(new Option('All videos',''),...clips.map(c=>new Option('Clip '+c.id+' · '+c.name,c.id)))
  busy=false;$('loading').hidden=true;$('add').disabled=false;$('tools').hidden=!frames.length
  render()
 }
}
function rank(a,b){return b.score-a.score}
function timeline(a,b){return a.c.id-b.c.id||a.t-b.t}
function story(list){
 const picks=[],used=new Map()
 const pool=[...list].sort(rank)
 while(pool.length&&picks.length<20){
  let winner=0,max=-Infinity
  pool.forEach((f,i)=>{
   let type=f.smile>.45?'smile':f.gaze?'eyes':f.diff>17?'movement':f.warm>.19?'sun':'still'
   let points=f.score-(used.get(type)||0)*6-(used.get(f.c)||0)*8
   if(picks.some(p=>p.c===f.c&&Math.abs(p.t-f.t)<Math.min(3,f.c.d/10)))points-=45
   if(points>max){max=points;winner=i}
  })
  let f=pool.splice(winner,1)[0]
  let type=f.smile>.45?'smile':f.gaze?'eyes':f.diff>17?'movement':f.warm>.19?'sun':'still'
  for(let k of [type,f.c])used.set(k,(used.get(k)||0)+1)
  picks.push(f)
 }
 return picks
}
function change(name){group=name;render()}
function render(){
 const filter=$('video').value
 const all=frames.filter(f=>!filter||f.c.id==filter)
 const base=all.filter(f=>!f.similar||$('similar').checked||f.manual)
 const top=[...base].sort(rank).slice(0,20)
 const idx=labels.indexOf(group)
 visible=idx===1?story(base):idx===2?top:idx===3?base.filter(f=>f.smile>.4):
 idx===4?base.filter(f=>f.gaze):idx===5?base.filter(f=>!f.gaze&&(f.face||f.diff>6)):
 idx===6?base.filter(f=>f.warm>.15):idx===7?all.filter(f=>!top.includes(f)&&f.sharp>2&&f.light>15&&f.light<246).sort(rank).slice(0,24):
 idx===8?[...likes].filter(f=>!filter||f.c.id==filter):base
 visible.sort($('sort').selectedIndex?rank:timeline)
 $('tabs').replaceChildren(...labels.map((name,i)=>{
  let b=button(name,()=>change(name))
  b.setAttribute('aria-pressed',group===name)
  if((i===3||i===4)&&!detector)b.hidden=true
  return b
 }))
 $('count').textContent=visible.length+' photos · '+all.length+' frames sampled'+(idx===1?' · A mix of glances, movement and quiet moments':idx===7?' · Alternatives beyond the top 20':'')
 if(!visible.length)$('count').textContent=idx===8?'Tap a heart to save a photo. Check your video filter, too.':'No matches here. Try All photos or include similar frames.'
 limit=48;$('grid').replaceChildren();appendCards(0);sync()
}
function appendCards(from){
 const block=document.createDocumentFragment()
 for(let f of visible.slice(from,limit)){
  let a=document.createElement('article'),img=new Image(),line=document.createElement('div'),label=document.createElement('span')
  img.src=f.thumb;img.alt=title(f);img.loading='lazy'
  let open=button('',()=>show(f)),pick=button('',()=>toggle(f)),save=button('↓ JPEG',()=>download([f],false))
  save.innerHTML='<svg><use href="#down"/></svg> JPEG'
  open.className='open' ;open.append(img);pick.className='pick';pick.frame=f
  line.className='row';label.textContent=title(f)
  line.append(label,pick,save);a.append(open,line);block.append(a)
 }
 $('grid').append(block);$('more').hidden=limit>=visible.length
}
$('more').onclick=()=>{limit+=48;appendCards(limit-48);sync()}
for(let id of ['sort','similar','video'])$(id).onchange=render
function sync(){
 for(let b of document.querySelectorAll('.pick')){
  b.innerHTML='<svg><use href="#heart"/></svg>'
  b.classList.toggle('on',likes.has(b.frame))
  b.setAttribute('aria-label',(likes.has(b.frame)?'Remove ':'Save ')+title(b.frame))
 }
 $('like').textContent=likes.has(current)?'♥ Saved':'♡ Save'
 $('basket').hidden=!likes.size
 $('favs').textContent='♥ '+likes.size
 $('select').disabled=!visible.length
 $('select').textContent=visible.length&&visible.every(f=>likes.has(f))?'Deselect visible':'Select visible'
}
function toggle(f){
 if(likes.has(f))likes.delete(f);else likes.add(f)
 if(f.manual&&!frames.includes(f)){frames.push(f);addedNearby=true}
 if(group===labels[8]&&!$('viewer').open)render();else sync()
}
$('like').onclick=()=>toggle(current)
$('favs').onclick=()=>{$('video').value='';change(labels[8]);$('tools').scrollIntoView()}
$('clear').onclick=()=>{likes.clear();if(group===labels[8])render();else sync()}
$('select').onclick=()=>{
 const full=visible.every(f=>likes.has(f))
 for(const f of visible)full?likes.delete(f):likes.add(f)
 if(group===labels[8])render();else sync()
}
let previewURL,anchor
function jpg(el){return new Promise((yes,no)=>el.toBlob(b=>b?yes(b):no(Error('This image is too large for your browser.')),'image/jpeg',.96))}
async function show(f,near=false){
 if(!near){stripId++;$('strip').hidden=true;anchor=f}
 current=f;const id=++previewId
 if(!$('viewer').open)$('viewer').showModal()
 $('caption').textContent=title(f)+' · '+f.c.w+' × '+f.c.h
 $('photo').src=f.thumb;sync()
 $('hint').textContent='Loading full size…'
 try{
  const blob=await jpg(await capture(f.c,f.t))
  if(previewId!==id)return
  if(previewURL)URL.revokeObjectURL(previewURL)
  previewURL=URL.createObjectURL(blob);$('photo').src=previewURL
  $('hint').textContent=''
 }catch(e){$('hint').textContent=e.message}
}
function move(step){show(visible[(visible.indexOf(anchor)+step+visible.length)%visible.length])}
$('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1)
$('viewer').onkeydown=e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)}
$('viewer').onclose=()=>{
 previewId++;stripId++;if(previewURL)URL.revokeObjectURL(previewURL)
 $('photo').removeAttribute('src');$('strip').replaceChildren()
 if(group===labels[8]||addedNearby){addedNearby=false;render()}
}
$('near').onclick=async()=>{
 const s=$('strip'),f=current,id=++stripId
 s.hidden=false;s.replaceChildren()
 try{
  for(let k=-10;k<=10;k++){
   const t=f.t+k/10
   if(t<0||t>=f.c.d)continue
   let item=frames.find(a=>a.c===f.c&&Math.abs(a.t-t)<.0001)
   if(!item){
    let el=await capture(f.c,t,410)
    if(id!==stripId)return
    item={c:f.c,t,thumb:thumb(el),manual:true,...analyse(el)}
   }
   const pic=new Image();pic.src=item.thumb;pic.alt=clock(t)
   let b=button(clock(t),()=>{
    for(let x of s.children)x.setAttribute('aria-pressed',x===b)
    show(item,true)
   })
   b.prepend(pic);b.setAttribute('aria-pressed',k===0);s.append(b)
   if(k===0)s.scrollLeft=b.offsetLeft-s.offsetLeft-s.clientWidth/2+50
  }
 }catch(e){$('hint').textContent=e.message}
}
$('jpeg').onclick=()=>download([current],false)
$('zip').onclick=()=>download([...likes],true)
let abort=false
$('cancel').onclick=()=>{abort=true;$('saving').close()}
$('saving').oncancel=()=>{abort=true}
async function download(items,zip){
 if(busy||!items.length)return
 busy=true;abort=false
 const dlg=$('saving'),msg=$('savingText'),bar=dlg.querySelector('progress')
 bar.value=0;$('cancel').textContent='Cancel';dlg.querySelector('h2').textContent='Preparing photos'
 dlg.querySelector('a')?.remove();dlg.showModal()
 try{
  let files=[],size=0,blob,name
  for(const [i,f] of items.entries()){
   msg.textContent='Photo '+(i+1)+' of '+items.length
   const el=await capture(f.c,f.t)
   blob=await jpg(el);el.width=el.height=1
   if(abort)return
   name='InBetween_clip'+f.c.id+'_'+Math.round(f.t*1000)+'ms'
   if(zip){
    size+=blob.size
    if(size>480*1024*1024)throw Error('This ZIP is over 480 MB. Save fewer favourites at a time.')
    files.push({id:name,data:new Uint8Array(await blob.arrayBuffer())})
   }
   bar.value=(i+1)/items.length
  }
  if(abort)return
  const a=document.createElement('a')
  a.href=URL.createObjectURL(zip?pack(files):blob)
  a.download=zip?'InBetween_'+files.length+'_photos.zip':name+'.jpg'
  a.textContent='Save '+a.download
  dlg.insertBefore(a,$('cancel'))
  setTimeout(()=>URL.revokeObjectURL(a.href),300000)
  dlg.querySelector('h2').textContent='Ready to save'
  msg.textContent='If the download didn’t start, tap the link below.'
  $('cancel').textContent='Done'
  a.click()
 }catch(e){
  dlg.querySelector('h2').textContent='Couldn’t save'
  msg.textContent=e.message;$('cancel').textContent='Close'
 }finally{busy=false}
}

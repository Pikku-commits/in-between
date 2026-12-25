// A lavender valley, drawn entirely in the browser.
function paint(){
 const c=document.querySelector('#art'),g=c.getContext('2d')
 const H=900,W=H*c.clientWidth/c.clientHeight
 c.width=W*1.5;c.height=H*1.5;g.scale(1.5,1.5)
 let seed=5419
 const r=()=> (seed=seed*16807%2147483647)/2147483647
 function oval(x,y,w,h,a,color){g.beginPath();g.ellipse(x,y,w,h,a,0,7);g.fillStyle=color;g.fill()}
 function fade(y,h,colors){let grad=g.createLinearGradient(0,y,0,h);colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));return grad}
 g.fillStyle=fade(0,660,['#ded3fa','#f1e6fa','#fee2d6','#fff0d4']);g.fillRect(0,0,W,H)
 const sun=W*.77
 let glow=g.createRadialGradient(sun,431,25,sun,431,230)
 glow.addColorStop(0,'#fff9e0');glow.addColorStop(1,'#fff1cb00');g.fillStyle=glow;g.fillRect(0,0,W,H)
 oval(sun,431,51,51,0,'#fffced')
 for(let j=0;j<22;j++){
  let x=r()*W,y=125+r()*346
  for(let i=0;i<27;i++)oval(x+r()*165,y+r()*13,15+r()*76,r()*12,-.05,'#fff9f521')
 }
 for(let i=0;i<44;i++){
  let x=r()*W,y=95+r()*360,s=r()*6+2
  g.fillStyle='#fffefa';g.beginPath()
  g.moveTo(x,y-s*1.45);for(let j=0;j<4;j++){let t=Math.PI*j/2;g.quadraticCurveTo(x,y,x+s*Math.cos(t),y+1.45*s*Math.sin(t))}g.fill()
 }
 for(let i=0;i<6;i++){
  let x=W*(i<3?.157:.824)+r()*85,y=286+r()*66,s=5+r()*7
  g.beginPath();g.moveTo(x-s,y-4);g.quadraticCurveTo(x-2,y-5,x,y);g.quadraticCurveTo(x+4,y-7,x+s,y-7);g.strokeStyle='#77628d';g.lineWidth=1.5;g.stroke()
 }
 function ridge(i,x){let d=Math.abs(x/W-.5)*2;return 575+i*39-(112+i*4)*d+30*Math.sin(x/132+i*2)+13*Math.sin(x/58-i*2)+5*Math.sin(x/25+i)}
 ;['#cebad9','#b7a1cf','#9c88bf','#806ba6'].forEach((color,i)=>{
  g.fillStyle=fade(410,692,[color,'#e4d6ee'])
  g.beginPath();g.moveTo(0,H)
  for(let x=0;x<=W+2;x+=2)g.lineTo(x,ridge(i,x)-r()*4)
  g.lineTo(W,H);g.fill()
  if(i>1)for(let x=0;x<W;x+=2){
   const y=ridge(i,x),h=r()*(i-1)*18
   g.fillStyle=i===2?'#ac99c350':'#9580ae77';g.beginPath();g.moveTo(x-4,y+4);g.lineTo(x,y-h);g.lineTo(x+4,y+4);g.fill()
  }
 })
 g.fillStyle=fade(670,900,['#eddbec','#b1a1da']);g.fillRect(0,670,W,230)
 for(let i=0;i<650;i++)oval(r()*W,670+r()*200,r()*33,.65,0,'#ffefdc93')
 for(let side=0;side<2;side++){
  g.save();if(side){g.translate(W,0);g.scale(-1,1)}
  for(let j=0;j<3;j++){
   const edge=x=>602+j*64+260*Math.pow(x/(W*.59),1.13)+12*Math.sin(x/55+side+2*j)
   for(let x=0;x<W*.62;x+=1.5){
    let y=edge(x);g.fillStyle=['#8673a9','#665384','#453459'][j];g.fillRect(x,y,2,350)
    oval(x,y,3+r()*9,r()*10,0,g.fillStyle)
   }
   for(let i=0;i<Math.min(1050,W);i++){
    let x=r()*W*.52,y=edge(x)+r()*150
    if(y>960)continue
    let h=16+r()**4*(40+60*j)*(1-x/W*2),tilt=r()*.9-.34
    g.save();g.translate(x,y);g.rotate(tilt)
    g.strokeStyle=['#796598','#5c487e','#44315f'][j];g.lineWidth=1+j*.5
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-3,-h*.55,0,-h);g.stroke()
    const col=['#9473c8','#b195dc','#d7b8f3','#7550a5','#c7a3ed','#ffdbdb','#573678'][Math.floor(r()*7)]
    for(let k=0;k<9;k++)oval((k%2?1:-1)*h*.017,-h*(1-k*.032),.9+h*.013,1+h*.026,k%2?.55:-.55,col)
    g.restore()
   }
  }
  g.restore()
 }
 let data=g.getImageData(0,0,c.width,c.height)
 for(let i=0;i<data.data.length;i+=4){let n=(r()-.5)*12;for(let j=0;j<3;j++)data.data[i+j]+=n}
 g.putImageData(data,0,0)
}
paint()
let resizeTimer
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(!document.body.classList.contains('working'))paint()},180)})

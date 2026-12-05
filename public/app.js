const $=id=>document.getElementById(id),cv=$('face'),ctx=cv.getContext('2d'),img=new Image(),synth=window.speechSynthesis,R=window.SpeechRecognition||window.webkitSpeechRecognition;
let mode='idle',auto=false,rec=null,restart,commit,epoch=0,controller,history=[],lastResult=0,cadence=640,speech=null,mood='차분함',level=0,round=0,lastDraw=0,tilt=0,nod=0,headYaw=0,lastActivity=performance.now(),watch,nextBlink=2400,blinkStart=0;

let vowelType='A';

const isAgreed=()=>($('adult')?$('adult').checked:true);

function summarize(t){
  const clean=(t||'').replace(/\s+/g,' ').trim();
  if(!clean)return '';
  const first=clean.split(/(?<=[.!?…。！？])\s+/)[0]||clean;
  return first.length>62?first.slice(0,61)+'…':first;
}
function setSummary(t){
  const s=summarize(t);
  if(s&&$('summaryText'))$('summaryText').textContent=s;
}
const sayStatus=t=>{$('status').textContent=t;setSummary(t)},now=()=>performance.now(),clip=(x,a,b)=>Math.max(a,Math.min(b,x));
function line(w,t){
let p=document.createElement('p'),b=document.createElement('b');
  b.textContent=w+'\u3000';
  p.append(b,document.createTextNode(t));
  $('log').append(p);
  $('log').scrollTop=$('log').scrollHeight;
}
img.onload=()=>requestAnimationFrame(draw);
img.onerror=()=>{$('photo').textContent='배포 폴더에 portrait.jpg를 넣어 주세요.';setSummary('portrait.jpg 파일을 확인해 주세요.')};
img.src='portrait.jpg';

function draw(t){
  requestAnimationFrame(draw);
  if(document.hidden||t-lastDraw<32)return;
  lastDraw=t;

  let a=0,o=0;
  if(speech){
    lastActivity=t;
    let f=speech.at+(t-speech.time)/speech.ms,i=Math.floor(f),ch=speech.text[i]||'',c=ch.charCodeAt(0)-44032,v=Math.floor(c/28)%21;
    if(ch.trim()&&!/[.,!?…\s]/.test(ch)){
      let baseAmp=(c>=0&&c<11172?([0,2,4,6].includes(v)?1:[8,12,13,17].includes(v)?.72:.46):.52);
      let env=0.22+0.78*(Math.sin(Math.PI*((f-i)%1))**0.72);
      a=baseAmp*env;
      if([0,1,2,3].includes(v))vowelType='A';
      else if([4,5,6,7,20].includes(v))vowelType='IE';
      else if([8,9,10,11,12].includes(v))vowelType='O';
      else vowelType='U';
      o=(vowelType==='O'||vowelType==='U')?.75:(vowelType==='IE'?-0.3:0.06);
    }else{
      a=0.05;
    }
  }
  if(window.liveMeter){
    a=window.liveMeter();
    o=a*.38;
    if(a>.03)lastActivity=t;
  }

  level+=(a-level)*.55;
  round+=(o-round)*.36;

  const g=window.seraEyes;
  const hasTarget=Boolean(g&&(g.detected!==false)&&(typeof g.tx==='number'||typeof g.x==='number'||typeof g.eyeX==='number'));

  let lookX=0,lookY=0,eyeLookX=0,eyeLookY=0,pitch=0;
  if(g){
    if(typeof g.x!=='number')g.x=0;
    if(typeof g.y!=='number')g.y=0;
    if(typeof g.ex!=='number')g.ex=0;
    if(typeof g.ey!=='number')g.ey=0;
    if(typeof g.pitch!=='number')g.pitch=0;
    if(typeof g.head!=='number')g.head=0;
    let tx=(typeof g.tx==='number')?g.tx:g.x;
    let ty=(typeof g.ty==='number')?g.ty:g.y;
    let rawEx=(typeof g.eyeX==='number')?g.eyeX:(typeof g.ex_t==='number')?g.ex_t:tx;
    let rawEy=(typeof g.eyeY==='number')?g.eyeY:(typeof g.ey_t==='number')?g.ey_t:ty;
    let tp=(typeof g.tpitch==='number')?g.tpitch:g.pitch;
    if(Math.abs(tx)>1.5)tx=tx/512-1;
    if(Math.abs(ty)>1.5)ty=ty/512-1;
    if(Math.abs(rawEx)>1.5)rawEx=rawEx/512-1;
    if(Math.abs(rawEy)>1.5)rawEy=rawEy/512-1;
    if(hasTarget){
      g.x+=(clip(tx,-1,1)-g.x)*.245;
      g.y+=(clip(ty,-1,1)-g.y)*.245;
      g.ex+=(clip(rawEx,-1,1)-g.ex)*.26;
      g.ey+=(clip(rawEy,-1,1)-g.ey)*.26;
      g.pitch+=(clip(tp,-1,1)-g.pitch)*.196;
      g.head+=(g.x-g.head)*.084;
    }else{
      g.x+=(0-g.x)*.112;
      g.y+=(0-g.y)*.112;
      g.ex+=(0-g.ex)*.12;
      g.ey+=(0-g.ey)*.12;
      g.pitch+=(0-g.pitch)*.112;
      g.head+=(0-g.head)*.056;
    }
    lookX=clip(g.x*1.45,-1,1);
    lookY=clip(g.y*1.45,-1,1);
    eyeLookX=clip(g.ex*1.5,-1,1);
    eyeLookY=clip(g.ey*1.5,-1,1);
    pitch=clip(g.pitch*1.35,-1,1);
  }

  let expressive=speech!=null||Boolean(window.liveMeter&&a>.025);
  let joy=expressive&&mood==='기쁨',soft=expressive&&mood==='공감',wow=expressive&&mood==='놀람',qn=expressive&&mood==='질문',sry=expressive&&mood==='미안함';
  let breath=Math.sin(t/1550)*.75+Math.sin(t/4100)*.25;
  let microTilt=hasTarget?0:(expressive?Math.sin(t/820)*.006:0);
  let microNod=expressive?(Math.sin(t/520)*.01+a*.012):0;
  let moodTilt=hasTarget?0:(joy?Math.sin(t/560)*.012:wow?-.012:soft?.012:0);
  let moodNod=joy?-0.014:wow?-0.025:soft?.024:0;

  // Focus head & gaze directly on detected speaker; head turn speed reduced to ~50%
  let targetTurnX=hasTarget?(lookX*56 + (g?g.head*18:0)):(lookX*28);
  headYaw+=(targetTurnX-headYaw)*.06;
  let headTurnX=headYaw;
  let targetTilt=(soft?-.018:joy?.014:wow?.008:qn?.018:sry?-.012:0)-lookX*.065+microTilt+moodTilt;
  let targetNod=(soft?.028:qn?-.02:sry?.03:0)+pitch*.065+microNod+moodNod;

  tilt+=(targetTilt-tilt)*.05;
  nod+=(targetNod-nod)*.05;

  ctx.setTransform(.75,0,0,.75,0,0);
  ctx.translate(512,620);
  ctx.translate(headTurnX*.65,nod*160+lookY*18);
  ctx.rotate(tilt);
  ctx.scale(1.02+breath*.0008,1.02+breath*.0018);
  ctx.translate(-512,-620+breath+(expressive?Math.sin(t/(soft?580:340))*2.0:0));

  let W=img.naturalWidth/1024,H=img.naturalHeight/1024;
  // Restore full portrait background cleanly, then apply head-turn strip warp on face region
  ctx.drawImage(img,0,0,img.naturalWidth,img.naturalHeight,0,0,1024,1024);
  let yawNorm=clip(headTurnX/46,-0.75,0.75);
  if(Math.abs(yawNorm)>0.01){
    for(let sx=276;sx<748;sx+=4){
      let nx=(sx-512)/236;
      let persp=1 - yawNorm*nx*0.14;
      let dx=512 + (sx-512)*persp + yawNorm*18*(1 - nx*nx*0.55);
      let dw=4.1*persp;
      ctx.drawImage(img,sx*W,140*H,4.1*W,640*H,dx,140,dw,640);
    }
  }

  // Emotion-driven facial muscle shifts (cheek/zygomatic, nasolabial, brow muscle & chin/jaw)
  let exprAmp=expressive?1:.65;
  let cheekLift=(joy?-4.4:wow?-2.8:soft?1.9:sry?2.4:0)*exprAmp;
  let cheekPullX=(joy?2.2:wow?-1.2:soft?-0.8:0)*exprAmp;
  let jawShiftY=(joy?-2.0:wow?3.6:soft?1.6:sry?2.2:0)*exprAmp;
  for(let side of [-1,1]){
    let cx=512+side*116;
    for(let mx=cx-52;mx<cx+52;mx+=4){
      let mw=Math.cos((mx-cx)/52*Math.PI/2)**2;
      let pulse=0.75+0.25*Math.sin(t/520+side);
      let mdy=cheekLift*mw*pulse;
      let mdx=side*cheekPullX*mw*pulse;
      if(Math.abs(mdy)>0.15||Math.abs(mdx)>0.15){
        ctx.drawImage(img,mx*W,448*H,4.3*W,108*H,mx+yawNorm*11+mdx,448+mdy,4.3,108);
      }
    }
  }
  if(Math.abs(jawShiftY)>0.2){
    for(let jx=436;jx<588;jx+=4){
      let jw=Math.cos((jx-512)/76*Math.PI/2)**2;
      let jdy=jawShiftY*jw;
      ctx.drawImage(img,jx*W,605*H,4.3*W,125*H,jx+yawNorm*10,605+jdy,4.3,125);
    }
  }

  // Lip center line calibrated to seam: 575, aligned with head turn & emotion
  let mouthLift=(joy?-4.2:wow?3.2:soft?1.4:0);
  let smileBoost=joy?(1.2+Math.max(0,Math.sin(t/450))*.16):wow?1.32:soft?.92:1.0;
  for(let x=474;x<550;x+=2){
    let d=(x-512)/38,k=Math.max(0,1-d*d);
    let seam=575+1.8*Math.cos(d*2.5)+mouthLift*k;
    let heightMult=((vowelType==='A')?1.08:(vowelType==='IE')?.58:(vowelType==='O')?.95:.75)*smileBoost;
    let widthMult=(joy?1.14:wow?.92:(vowelType==='IE')?1.06:(vowelType==='U'||vowelType==='O')?.86:1.0);
    let openH=level*15.5*k*heightMult+(wow&&expressive?3.2*k:0);
    let up=seam-openH*0.38-(joy?2.8:wow?2.2:0)*k;
    let down=seam+openH*0.68+(joy?1.6:wow?2.4:0)*k;
    let dx=512+(x-512)*widthMult-round*1.5*d*k+yawNorm*14;
    let ww=2.25*widthMult;

    ctx.drawImage(img,x*W,553*H,2.2*W,(seam-553)*H,dx,553+mouthLift*.4,ww,Math.max(0,up-(553+mouthLift*.4)));
    if(down-up>0.6){
      ctx.fillStyle='#3b151c';
      ctx.fillRect(dx,up,ww,down-up);
      if(level>0.62&&k>0.38){
        ctx.fillStyle='#78323d';
        ctx.fillRect(dx,up,ww,(down-up)*0.18);
      }
    }
    ctx.drawImage(img,x*W,seam*H,2.2*W,(609-seam)*H,dx,down,ww,Math.max(0,609-down));
  }

  // Emotion-driven brow & eye-lid expression aligned with head turn
  let moodBrow=joy?-4.2:wow?-12:soft?5.0:0;
  for(let cx of [414,610])for(let x=cx-74;x<cx+74;x+=3){
    let w=Math.cos((x-cx)/74*Math.PI/2)**2;
    let isLeftEye=cx===414;
    let qnOffset=qn?(isLeftEye?-6:-2.5):0;
    let sryOffset=sry?(w>.5?-4:1.5):0;
    let dy=w*(wow?-7:soft?-2.5:joy?-1.5:qnOffset+sryOffset)+moodBrow*w;
    if(dy!==0){
      ctx.drawImage(img,x*W,330*H,3.5*W,48*H,x+yawNorm*13,330,3.5,48+dy);
      ctx.drawImage(img,x*W,378*H,3.5*W,34*H,x+yawNorm*13,378+dy,3.5,34-dy);
    }
  }

  // Natural periodic eye blink (fast close, smooth reopen)
  let blinkAmt=0;
  if(t>=nextBlink&&blinkStart===0){
    blinkStart=t;
    let baseInterval=wow?4600:(joy||soft?3100:3600);
    let jitter=((Math.sin(t*0.0017)+1)*0.5)*1600;
    nextBlink=t+baseInterval+jitter;
  }
  if(blinkStart>0){
    let elapsed=t-blinkStart;
    let dur=190;
    if(elapsed<dur){
      let p=elapsed/dur;
      blinkAmt=p<0.42?(p/0.42):Math.max(0,1-(p-0.42)/0.58);
      blinkAmt=blinkAmt*blinkAmt*(3-2*blinkAmt);
    }else{
      blinkStart=0;
    }
  }

  // Gaze atlas tracks speaker's eyes (eyeLookX, eyeLookY) and stays aligned with head turn
  if(g&&g.atlas.naturalWidth){
    let ix=Math.max(-8,Math.min(8,Math.round(8*eyeLookX)));
    let iy=Math.max(-4,Math.min(4,Math.round(4*eyeLookY)));
    ctx.drawImage(g.atlas,(ix+8)*301,(iy+4)*57,301,57,361+yawNorm*14,366,301,57);
  }

  // Smooth full-lid blink aligned with actual eye centers (x: 438, 586 / y: 368..396) & head turn
  if(blinkAmt>0.01){
    for(let cx of [438,586]){
      let halfW=30;
      for(let x=cx-halfW;x<cx+halfW;x+=2){
        let normX=(x-cx)/halfW;
        let env=Math.sqrt(Math.max(0,1-normX*normX));
        let lidSpan=26*blinkAmt*(0.35+0.65*env);
        if(lidSpan>0.4){
          let sx=x+yawNorm*14;
          let topY=368;
          ctx.drawImage(img,x*W,(topY-8)*H,2.2*W,12*H,sx,topY-8+lidSpan*0.45,2.2,12);
          ctx.fillStyle='rgba(212,164,142,'+(0.78*blinkAmt*(0.4+0.6*env)).toFixed(2)+')';
          ctx.fillRect(sx,topY+2,2.2,lidSpan);
        }
      }
    }
  }
}

function endRec(){clearTimeout(restart);clearTimeout(commit);if(rec){let r=rec;rec=null;r.onresult=r.onend=r.onerror=null;try{r.abort()}catch{}}}
function halt(){epoch++;endRec();clearTimeout(watch);auto=false;controller?.abort();speech=null;mode='idle';synth?.cancel();$('mic').textContent='음성 대화 시작';$('tone').textContent='차분함';sayStatus('대화를 멈췄습니다.')}
function again(delay){clearTimeout(restart);if(auto)restart=setTimeout(listen,delay)}
function deadline(s){let open=/(그런데|그리고|그래서|음|어|저기|하면|지만|는데|하고|다가|,|…)$/.test(s),done=/[.!?。！？]$|(?:요|니다|까요|어요)$/.test(s);return Math.round(clip(cadence*.65+(open?1650:done?350:850),650,2900))}
function listen(){if(!auto||rec||mode!=='idle')return;let r=rec=new R();r.lang='ko-KR';r.interimResults=true;r.continuous=true;let base=$('entry').value.trim();sayStatus('듣고 있습니다…');r.onspeechstart=()=>{lastActivity=now();if(rec===r)clearTimeout(commit)};r.onresult=e=>{if(rec!==r)return;let text=Array.from(e.results,z=>z[0].transcript).join(' ').trim(),s=(base+' '+text).trim().slice(0,1000);$('entry').value=s;setSummary(`듣는 중: ${s}`);let t=now(),gap=t-lastResult;if(gap>150&&gap<2500)cadence=.78*cadence+.22*gap;lastResult=t;clearTimeout(commit);if(s)commit=setTimeout(()=>send(s),deadline(s)+(e.results[e.results.length-1].isFinal?0:550))};r.onerror=e=>{if(e.error==='no-speech'||e.error==='aborted')return;halt();sayStatus('마이크를 사용할 수 없습니다. 권한을 확인하거나 글로 입력해 주세요.')};r.onend=()=>{if(rec!==r)return;rec=null;again(220)};try{r.start()}catch{halt();sayStatus('마이크를 시작할 수 없습니다. 글로 입력할 수 있습니다.')}}
function feeling(s){
  return /놀랍|정말[!?]|세상에|깜짝|뜻밖/.test(s)?'놀람':/걱정|힘들|속상|괜찮|천천히|아쉽|그랬군|어려|지쳤/.test(s)?'공감':/기쁘|기뻐|반가|좋[아겠은]|축하|멋|즐거|행복|잘했/.test(s)?'기쁨':'차분함';
}
function pickFemaleKoVoice(){
  if(!synth||!synth.getVoices)return null;
  const voices=synth.getVoices().filter(v=>/ko/i.test(v.lang||''));
  if(!voices.length)return null;
  const femaleHints=/female|woman|girl|seon|yuna|sun-hi|sunhi|sora|jiyeon|minji|heami|nara|다은|서연|유나|지연|민지|소라|선희|여|여성/i;
  const maleHints=/male|man|boy|inhyeok|hyunsu|junho|minho|남|남성/i;
  return voices.find(v=>femaleHints.test(v.name||''))
    || voices.find(v=>!maleHints.test(v.name||''))
    || voices[0];
}
if(synth&&synth.addEventListener){synth.addEventListener('voiceschanged',()=>pickFemaleKoVoice());}

let speed=172;
function speak(text){endRec();mode='talk';let id=epoch,parts=text.match(/[^.!?。！？\n]+[.!?。！？]*|[.!?。！？]+/g)||[text],idx=0;
function finish(failed){if(id!==epoch)return;clearTimeout(watch);speech=null;mode='idle';$('tone').textContent='차분함';sayStatus(failed?'낭독할 수 없어 글로 표시했습니다.':'대답을 마쳤습니다.');again(clip(cadence*.45+120,320,850))}
function next(){if(id!==epoch)return;if(idx>=parts.length)return finish(false);let s=parts[idx++].trim();if(!s)return next();if(!synth)return finish(true);let u=new SpeechSynthesisUtterance(s),start=0;u.lang='ko-KR';u.voice=pickFemaleKoVoice();mood=feeling(s);u.rate=mood==='공감'?.95:1.02;u.pitch=(mood==='놀람'?1.24:1.15);
u.onstart=()=>{if(id!==epoch)return;start=now();lastActivity=start;speech={text:s,at:0,time:start,ms:speed};$('tone').textContent=mood;sayStatus('세라가 말하고 있습니다.')};
u.onboundary=e=>{if(id===epoch&&speech&&e.name!=='sentence'){speech.at=e.charIndex;speech.time=now()}};
u.onend=()=>{if(id!==epoch)return;clearTimeout(watch);if(start&&s.length>3)speed=clip(.65*speed+.35*(now()-start)/s.length,90,280);speech=null;next()};
u.onerror=()=>finish(true);
watch=setTimeout(()=>{if(id!==epoch)return;u.onend=u.onerror=u.onstart=u.onboundary=null;synth.cancel();finish(true)},Math.max(9000,s.length*450+4000));synth.speak(u)}next()}

async function send(s){if(!s.trim()||mode!=='idle')return;s=s.trim().slice(0,1000);endRec();$('entry').value='';mode='wait';sayStatus('세라가 답을 생각하고 있습니다…');line('나',s);let id=epoch,turns=[...history.slice(-8),{role:'user',text:s}];controller=new AbortController();let timer=setTimeout(()=>controller?.abort(),32000);try{let r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Adult-Consent':$('adult').checked?'yes':'no'},body:JSON.stringify({turns}),signal:controller.signal});let d=await r.json();if(id!==epoch)return;if(!r.ok||!d.text)throw Error(d.error||'연결하지 못했습니다.');history=[...turns,{role:'model',text:d.text}];line('세라',d.text);speak(d.text)}catch(e){if(id===epoch){halt();$('entry').value=s;sayStatus(e.name==='SyntaxError'?'서버 배포가 필요합니다. 미리 듣기는 사용할 수 있습니다.':e.message)}}finally{clearTimeout(timer)}}

$('form').onsubmit=e=>{e.preventDefault();if(mode!=='idle'){let was=auto;halt();auto=was;if(was)$('mic').textContent='음성 대화 종료'}send($('entry').value)};
$('mic').onclick=()=>{if(auto)return halt();halt();auto=true;$('mic').textContent='음성 대화 종료';listen()};
$('stop').onclick=halt;
$('demo').onclick=()=>{halt();let s='만나서 반가워요! 힘들 때는 천천히 말해도 괜찮아요. 오늘은 어떤 이야기를 나눌까요?';line('미리 듣기',s);speak(s)};
if(!R||!window.isSecureContext){$('mic').disabled=true;$('mic').textContent='글로 대화 가능'}
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()});

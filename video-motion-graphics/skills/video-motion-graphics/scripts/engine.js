/* Motor dos vídeos em motion graphics.
   Cada página de vídeo carrega motion.css e este arquivo e chama startVideo({...}) com o próprio roteiro. O motor monta
   a cena (abertura, painel de passos, navegador com as telas, barra de progresso e encerramento) e expõe window.render(t),
   que desenha qualquer instante do zero: a captura quadro a quadro é determinística. Nada aqui usa relógio, transições
   CSS nem Math.random. A referência das opções está em references/roteiro.md da skill. */

/* ---------- math ---------- */
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const lerp=(a,b,p)=>a+(b-a)*p;
const E={
  lin:p=>p,
  out:p=>1-Math.pow(1-p,3),
  in:p=>p*p*p,
  io:p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,
  expo:p=>p===1?1:1-Math.pow(2,-10*p),
  back:p=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(p-1,3)+c1*Math.pow(p-1,2)},
  quint:p=>p<.5?16*p*p*p*p*p:1-Math.pow(-2*p+2,5)/2,
};
const prog=(t,a,b,e='lin')=>E[e](clamp((t-a)/(b-a)));
/* keyframes: [[time, value|array, ease]] — ease applies to the segment arriving at that key */
function kf(t,keys){
  if(t<=keys[0][0]) return keys[0][1];
  for(let i=1;i<keys.length;i++){
    const [t1,v1,e='io']=keys[i], [t0,v0]=keys[i-1];
    if(t<=t1){const p=E[e]((t-t0)/(t1-t0)); return Array.isArray(v0)?v0.map((x,j)=>lerp(x,v1[j],p)):lerp(v0,v1,p);}
  }
  return keys[keys.length-1][1];
}
const $=id=>document.getElementById(id);
const css=(el,o)=>{if(el) Object.assign(el.style,o)};
function rnd(seed){let s=seed;return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}}
/* grade de 0,5 s (uma batida a 120 BPM): up arredonda para a batida seguinte, near para a mais próxima */
const up=x=>Math.ceil(x*2-1e-6)/2, near=x=>Math.round(x*2)/2;

/* ---------- constantes ---------- */
const VW=1160, VH=725, S0=VW/1440;
/* destaque em branco dentro do texto corrido dos passos */
const B='<b style="color:#fff">', _B='</b>';

/* Palavras do título com máscara de entrada; '*' no início marca a palavra em destaque (cor de acento).
   lines: [['Como','aderir'],['*trajetória']] ou a string 'Como aderir|*trajetória' ('|' quebra a linha). */
function titleWords(lines,prefix){
  if(typeof lines==='string') lines=lines.split('|').map(l=>l.trim().split(/\s+/));
  let k=0;
  return lines.map(l=>l.map(w=>{k++;const hl=w.startsWith('*');
    return `<span class="mask"><span id="${prefix}${k}"${hl?' class="hl"':''}>${hl?w.slice(1):w}</span></span>`;}).join(' ')).join('<br>');
}

/* ---------- narração ----------
   Lê window.FALAS (textos, de <video>-falas.js) e window.VOZ (durações, de <video>-voz.js, gerado por voz.mjs).
   Uma fala sem duração gerada, ou com texto diferente do gerado, é estimada pelo tamanho do texto. */
function narracao(){
  const FALAS=window.FALAS||{}, VZ=(window.VOZ&&window.VOZ.falas)||{};
  const DUR={}; let estimada=!!(window.VOZ&&window.VOZ.estimada);
  for(const [id,tx] of Object.entries(FALAS)){const v=VZ[id]; if(v&&v.texto===tx) DUR[id]=v.dur; else {DUR[id]=tx.length/15+.2; estimada=true;}}
  if(estimada) console.warn('Narração com durações estimadas: rode node voz.mjs gerar <video>.');
  const FT={}; let T=0;
  return {DUR,FT,estimada,FALAS,
    /* agenda a fala: começa na batida seguinte, pelo menos 0,3 s depois do fim da anterior e não antes de `min` */
    fala(id,min=0){if(!(id in FALAS)) throw new Error(`fala desconhecida: ${id}`); FT[id]=up(Math.max(min,T+.3)); T=FT[id]+DUR[id]; return FT[id];},
    /* fim da fala (instante exato, fora da grade) */
    fim:id=>FT[id]+DUR[id],
    /* fim da última fala agendada */
    agora:()=>T,
    /* instante aproximado em que a fala chega à palavra (proporção de caracteres), na batida mais próxima */
    em(id,palavra){const tx=FALAS[id], i=tx.indexOf(palavra); if(i<0) throw new Error(`"${palavra}" não está na fala ${id}`);
      if(!(id in FT)) throw new Error(`a fala ${id} ainda não foi agendada`); return near(FT[id]+DUR[id]*i/tx.length);},
    voz:()=>Object.keys(FT).map(id=>[id,FT[id]]),
  };
}

/*
  Roteiro (tempos em segundos; os eventos-chave caem em múltiplos de 0,5 s). Referência completa: references/roteiro.md.
    intro   {kicker, lines, sub}                 abertura de 0 a 4 s
    outro   {at, kicker, lines, size, sub}       encerramento a partir de `at`
    duration                                     fim do vídeo (padrão: outro.at + 4, na grade)
    steps   [{n, t, d, a, b, lab}]               painel lateral e barra de progresso
    screens [{img, H, url, a, b, cam, swap, keepUrl, fxIn, fxOut}]
    rings, chips, cursor, clicks                 destaques, etiquetas, cursor e cliques (coordenadas da página)
    veils   [[a, pico, b]]                       clarão branco entre telas
    success {a, out:[a, b], h, p}                selo de sucesso dentro do navegador
    away    [[a, b]]                             o navegador sai de cena (para uma cena própria da página)
    stageHTML, scenes                            HTML extra no palco e funções scene(t) chamadas a cada quadro
    holds   [[a, b, extra]]                      pausas de leitura
    narracao                                     objeto de narracao(), se o vídeo for narrado
    marca   {logos:{abertura:[esq,dir], encerramento:[esq,dir], assinatura:[...]}, host}   padrão: MARCA_PADRAO (TCMRio)
    textos  {passo:(i,n)=>'Passo i de n'}
    sfx                                          eventos de áudio e trilha; tudo tem padrão (ver roteiro.md)
*/
/* Marca padrão: logos do TCMRio em brand/ (versões negativas, para fundo escuro). O roteiro troca só o que passar em
   marca.logos; por exemplo, abertura:[logo do TCMRio, logo da unidade] põe o logo da unidade à direita. Para um vídeo
   sem logos, passe marca:{logos:{abertura:[], assinatura:[]}}. */
const MARCA_PADRAO={logos:{
  abertura:['brand/logo_tcmrio_horizontal_negativo_gradiente.png'],
  assinatura:['brand/logo_tcmrio_sigla_negativo.png'],
}};
function startVideo(V){
  const STEPS=V.steps, SCREENS=V.screens, RINGS=V.rings||[], CHIPS=V.chips||[], CURSOR=V.cursor||[], CLICKS=V.clicks||[];
  const VEILS=V.veils||[], AWAY=V.away||[], SCENES=V.scenes||[];
  const O=V.outro.at, D=V.duration??up(O+4), SUC=V.success;
  const MARCA=V.marca||{}, LOGOS={...MARCA_PADRAO.logos,...(MARCA.logos||{})}, HOST=MARCA.host||'app';
  const rotPasso=(V.textos&&V.textos.passo)||((i,n)=>`Passo ${i} de ${n}`);
  const AV=[]; // avisos do roteiro, impressos pelo render.mjs
  SCREENS.forEach((s,i)=>{if(!s.cam) s.cam=[[s.a,[720,450,1]]]; if(!s.H) AV.push(`tela ${i} (${s.img}) sem H (altura da imagem em px CSS)`);});
  [['rings',RINGS],['chips',CHIPS],['cursor',CURSOR],['clicks',CLICKS]].forEach(([k,L])=>L.forEach((x,i)=>{if(!SCREENS[x.s]) AV.push(`${k}[${i}] aponta para a tela ${x.s}, que não existe`);}));

  /* ---------- pausas de leitura: tempo do roteiro (t) <-> tempo do vídeo (v) ---------- */
  const HOLDS=(V.holds||[]).slice().sort((x,y)=>x[0]-y[0]);
  const EXTRA=HOLDS.reduce((s,h)=>s+h[2],0);
  const W=T=>HOLDS.reduce((v,[a,b,x])=>{
    if(T<=a) return v; if(T>=b) return v+x;
    const u=(T-a)/(b-a); return v+x*(u-Math.sin(2*Math.PI*u)/(2*Math.PI));
  },T);
  const unW=v=>{
    if(!HOLDS.length) return v;
    let lo=v-EXTRA, hi=v; // W(t) >= t, e W(t) - t <= EXTRA
    for(let i=0;i<48;i++){const m=(lo+hi)/2; if(W(m)<v) lo=m; else hi=m;}
    return (lo+hi)/2;
  };

  /* ---------- DOM ---------- */
  const logo=(id,src,st)=>src?`<img class="logo" id="${id}" src="${src}" style="${st}">`:'';
  const [la,ra]=LOGOS.abertura||[], [le,re]=LOGOS.encerramento||LOGOS.abertura||[], ass=LOGOS.assinatura||[];
  document.body.insertAdjacentHTML('afterbegin',`<div id="stage">
  <svg class="graf" id="g-bg" width="1920" height="1080" viewBox="0 0 1920 1080"></svg>
  ${logo('logo-intro',la,'left:96px;top:92px;height:58px')}${logo('logo-intro-dir',ra,'right:96px;top:92px;height:58px')}
  <div id="intro" class="center" style="top:330px">
    <div class="kicker" id="i-k">${V.intro.kicker||''}</div>
    <div class="big" style="margin-top:34px">${titleWords(V.intro.lines,'i-w')}</div>
    <div class="sub" id="i-sub" style="margin-top:36px">${V.intro.sub||''}</div>
  </div>
  <div id="steps"></div>
  <div id="browser">
    <div id="chrome">
      <span class="dot"></span><span class="dot"></span><span class="dot"></span>
      <div id="url"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" style="stroke:var(--acento-2)" stroke-width="2.6"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><span class="host">${HOST}</span><span id="url-path"></span><span class="caret" id="url-caret"></span></div>
    </div>
    <div id="viewport">
      <div id="pages"></div>
      <div id="overlay"></div>
      <div id="success">
        <div class="wrap" id="s-wrap">
          <svg width="190" height="190" viewBox="0 0 190 190">
            <defs><linearGradient id="gs" x1="0" y1="1" x2="1" y2="0"><stop offset="0" style="stop-color:var(--acento-2)"/><stop offset="1" style="stop-color:var(--acento)"/></linearGradient></defs>
            <circle id="s-circle" cx="95" cy="95" r="80" fill="url(#gs)"/>
            <path id="s-check" d="M58 98 L84 123 L134 70" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="120" stroke-dashoffset="120"/>
          </svg>
          <h3 id="s-h">${SUC?SUC.h:''}</h3>
          <p id="s-p">${SUC?SUC.p||'':''}</p>
        </div>
      </div>
      <div id="veil"></div>
      <svg id="cursor" viewBox="0 0 34 34"><path d="M5 3 L5 27 L11.5 21 L16 31 L20.5 29 L16 19.5 L25 19.5 Z" style="fill:var(--primaria)" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg>
    </div>
  </div>
  ${V.stageHTML||''}
  ${ass.length?`<div class="logo-par" id="logo-sigla" style="left:110px;top:928px">${ass.map(s=>`<img src="${s}" style="height:40px">`).join('<span class="logo-divisor"></span>')}</div>`:''}
  <div id="progress"></div>
  <div id="outro" class="center" style="top:320px">
    <div class="kicker" id="o-k">${V.outro.kicker||''}</div>
    <div class="big" style="margin-top:30px;font-size:${V.outro.size||106}px">${titleWords(V.outro.lines,'o-w')}</div>
    <div class="sub" id="o-sub" style="margin-top:30px">${V.outro.sub||''}</div>
    <div class="pill-row" id="o-pills" style="margin-top:56px"></div>
  </div>
  ${logo('logo-outro',le,'left:96px;top:930px;height:58px')}${logo('logo-outro-dir',re,'right:96px;top:930px;height:58px')}
</div>`);
  const introWords=[...$('intro').querySelectorAll('.mask>span')], outroWords=[...$('outro').querySelectorAll('.mask>span')];

  const stepsEl=$('steps');
  STEPS.forEach((s,i)=>{
    const d=document.createElement('div');d.className='step';d.id='st'+i;
    d.innerHTML=`<div class="num">${s.n??String(i+1).padStart(2,'0')}</div><div class="lbl">${rotPasso(i+1,STEPS.length)}</div><h2>${s.t}</h2><p>${s.d}</p><div class="bar"></div>`;
    stepsEl.appendChild(d);
  });
  const prEl=$('progress');
  STEPS.forEach((s,i)=>{const d=document.createElement('div');d.className='seg';d.innerHTML=`<div class="track"><div class="fill"></div></div><div class="t"><b>${String(i+1).padStart(2,'0')}</b>${s.lab||s.t}</div>`;prEl.appendChild(d);});
  $('o-pills').innerHTML=V.outro.pills===false?'':STEPS.map((s,i)=>`<span class="pill"><b>${String(i+1).padStart(2,'0')}</b>${s.lab||s.t}</span>`).join('');
  const pagesEl=$('pages');
  SCREENS.forEach((s,i)=>{
    const d=document.createElement('div');d.className='page';d.id='pg'+i;
    s.imgs=[[s.a,s.img],...(s.swap||[])];
    d.innerHTML=s.imgs.map(([,src],j)=>`<img src="${src}"${j?' style="display:none"':''}>`).join('');
    pagesEl.appendChild(d);
  });
  const ov=$('overlay');
  const mk=(cls)=>{const e=document.createElement('div');e.className=cls;ov.appendChild(e);return e};
  RINGS.forEach(r=>r.el=mk('ring'));
  CHIPS.forEach(c=>{c.wire=mk('wire');c.anc=mk('anchor');c.el=mk('chip');c.el.innerHTML=`<i>${c.ic||'•'}</i>${c.txt}`;});
  CLICKS.forEach(c=>{c.el=mk('ripple');c.el2=mk('ripple');});
  /* trilha do cursor que contém o clique (cada tela pode ter mais de um clique) */
  CLICKS.forEach((q,i)=>{q.k=CURSOR.find(c=>c.s===q.s&&q.t>=c.a&&q.t<=c.b)||CURSOR.find(c=>c.s===q.s); if(!q.k) AV.push(`clicks[${i}] (t ${q.t}) sem trilha de cursor na tela ${q.s}`);});
  /* confetes nas cores da identidade (variáveis do motion.css) */
  const cs=getComputedStyle(document.documentElement), cor=(n,p)=>cs.getPropertyValue(n).trim()||p;
  const colors=[cor('--primaria','#083050'),cor('--acento','#3499B8'),cor('--acento-2','#27708E'),cor('--secundaria','#CBBB85'),cor('--secundaria-escura',cor('--secundaria-2','#91782E')),cor('--destaque','#F26651')];
  const R=rnd(7); const CONF=[];
  for(let i=0;i<46;i++){const e=document.createElement('div');e.className='conf';e.style.background=colors[i%colors.length];$('success').appendChild(e);
    const ang=-Math.PI/2+(R()-.5)*Math.PI*1.5, sp=500+R()*650;CONF.push({e,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,rot:R()*720-360,w:8+R()*8});}
  const BURSTS=[0,1].map(()=>{const e=document.createElement('div');e.className='burst';$('success').appendChild(e);return e});

  /* ---------- grafismo de apoio: duas ondas grandes cruzadas ao fundo ---------- */
  const HH=1080;
  const sPath=(xa,xb)=>`M ${xa},0 C ${xa},${HH*.5} ${xb},${HH*.5} ${xb},${HH}`;
  const rightOf=(xa,xb,edge)=>`${sPath(xa,xb)} L ${edge},${HH} L ${edge},0 Z`;
  const bgEl=$('g-bg');
  function drawBg(t){
    const a=420+70*Math.sin(t*.16), b=1640+70*Math.cos(t*.13);
    bgEl.innerHTML=`<path d="${rightOf(a,b,2000)}" style="fill:var(--primaria-2)" opacity=".55"/>
      <path d="${rightOf(b,a,2000)}" style="fill:var(--acento-2)" opacity=".10"/>`;
  }

  /* ---------- camera ---------- */
  function camera(i,t){
    const s=SCREENS[i];let [cx,cy,z]=kf(t,s.cam);
    const k=S0*z;
    cx=clamp(cx,VW/(2*k),1440-VW/(2*k)); cy=clamp(cy,VH/(2*k),Math.max(VH/(2*k),(s.H||VH/S0)-VH/(2*k)));
    return {k,tx:VW/2-cx*k,ty:VH/2-cy*k};
  }
  const toScr=(c,x,y)=>[c.tx+x*c.k,c.ty+y*c.k];

  /* ---------- render ---------- */
  /* v: tempo do vídeo; t: tempo do roteiro (parado ou mais lento durante as pausas de leitura) */
  function render(v){
    const t=unW(v);
    drawBg(v);
    const logoIn=prog(t,.1,.8)*(1-prog(t,3.2,3.8,'in')), logoY=`translateY(${-14*(1-prog(t,.1,.9,'out'))}px)`;
    css($('logo-intro'),{opacity:logoIn,transform:logoY}); css($('logo-intro-dir'),{opacity:logoIn,transform:logoY});

    /* intro */
    const iOut=prog(t,3.2,3.9,'in');
    css($('intro'),{opacity:1-iOut,transform:`translateY(${-60*iOut}px) scale(${1-.06*iOut})`});
    css($('i-k'),{opacity:prog(t,.15,.8),transform:`translateY(${20*(1-prog(t,.15,.9,'out'))}px)`,letterSpacing:`${.5-.18*prog(t,.15,1.2,'out')}em`});
    introWords.forEach((el,i)=>css(el,{transform:`translateY(${115*(1-prog(t,.35+i*.11,1.05+i*.11,'expo'))}%)`}));
    css($('i-sub'),{opacity:prog(t,1.2,1.8),transform:`translateY(${24*(1-prog(t,1.2,1.9,'out'))}px)`});

    /* browser entrance / exit (e saídas de cena no meio do vídeo) */
    const bin=prog(t,3.5,4.7,'expo'), bout=prog(t,O-.45,O+.45,'quint');
    const aw=AWAY.reduce((m,[a,b])=>Math.max(m,prog(t,a,a+.6,'quint')*(1-prog(t,b-.7,b,'expo'))),0);
    const out=Math.max(bout,aw);
    const drift=Math.sin(v*.6)*1.2;
    const visB=t>3.45&&t<O+.55&&aw<1;
    css($('browser'),{display:visB?'block':'none',opacity:Math.min(bin*1.4,1)*(1-out),
      transform:`perspective(2400px) translate(${(1-bin)*260+out*120}px,${(1-bin)*80-out*40}px) rotateY(${(1-bin)*-24+drift-out*14}deg) rotateX(${(1-bin)*8}deg) scale(${(.9+.1*bin)*(1-.12*out)})`});
    css($('progress'),{opacity:prog(t,4.4,5.2)*(1-bout)});
    css($('logo-sigla'),{opacity:prog(t,4.4,5.2)*(1-bout)});

    /* step panels */
    STEPS.forEach((s,i)=>{
      const el=$('st'+i), last=i===STEPS.length-1;
      const pin=prog(t,s.a+.15,s.a+.9,'expo'), pout=last?prog(t,O-.55,O-.05,'in'):prog(t,s.b-.35,s.b,'in');
      const vis=t>s.a&&t<s.b+.05||(last&&t>s.a&&t<O+.05);
      el.style.display=vis?'block':'none'; if(!vis) return;
      css(el,{opacity:pin*(1-pout),transform:`translateY(${-30*pout}px)`});
      const [num,lbl,h2,p,bar]=el.children;
      css(num,{transform:`translateX(${-60*(1-pin)}px)`,opacity:pin});
      css(lbl,{opacity:prog(t,s.a+.3,s.a+.9),transform:`translateY(${16*(1-prog(t,s.a+.3,s.a+1,'out'))}px)`});
      css(h2,{opacity:prog(t,s.a+.4,s.a+1),transform:`translateY(${26*(1-prog(t,s.a+.4,s.a+1.1,'out'))}px)`});
      css(p,{opacity:prog(t,s.a+.6,s.a+1.3),transform:`translateY(${22*(1-prog(t,s.a+.6,s.a+1.4,'out'))}px)`});
      css(bar,{transform:`scaleX(${prog(t,s.a+.7,s.a+1.6,'expo')})`});
    });

    /* progress */
    [...prEl.children].forEach((seg,i)=>{
      const s=STEPS[i]; const f=prog(v,W(s.a),W(s.b));
      seg.querySelector('.fill').style.width=(f*100)+'%';
      const active=t>=s.a&&t<s.b;
      css(seg.querySelector('.t'),{color:active?'#fff':(t>=s.b?'rgba(255,255,255,.75)':'rgba(255,255,255,.4)')});
    });

    /* screens */
    let top=-1; const cams=[];
    SCREENS.forEach((s,i)=>{
      const el=$('pg'+i);
      const vis=t>=s.a&&t<=s.b;
      el.style.display=vis?'block':'none';
      const c=camera(i,t); cams[i]=c;
      if(!vis) return; top=i;
      if(s.swap){let cur=0;s.imgs.forEach(([ts],j)=>{if(t>=ts)cur=j;});[...el.children].forEach((img,j)=>img.style.display=j===cur?'block':'none');}
      let op, dy, blur=0;
      if(s.fxIn==='scroll'){const p=prog(t,s.a,s.a+.45,'out');op=Math.min(1,p*2.5);dy=(1-p)*VH*.9;blur=(1-p)*8;}
      else{const fi=prog(t,s.a,s.a+.45,'out');op=fi;dy=18*(1-fi);}
      if(s.fxOut==='scroll'){const p=prog(t,s.b-.35,s.b,'in');op*=1-p;dy-=p*VH*.9;blur=Math.max(blur,p*8);}
      else if(i<SCREENS.length-1) op*=1-prog(t,s.b-.3,s.b,'in');
      css(el,{opacity:op,transform:`translate(${c.tx}px,${c.ty+dy}px) scale(${c.k})`,filter:blur>.05?`blur(${blur/c.k}px)`:''});
    });
    /* url typing */
    if(top>=0){const s=SCREENS[top], u=s.url||'';
      const n=s.keepUrl?u.length:Math.round(u.length*prog(t,s.a+.05,s.a+.7,'out'));$('url-path').textContent=u.slice(0,n);
      $('url-caret').style.opacity=!s.keepUrl&&(n<u.length||Math.floor(v*2)%2===0)&&t<s.a+1.6?1:0;}

    /* veil (clarão entre telas) */
    css($('veil'),{opacity:VEILS.reduce((m,[a,p,b])=>Math.max(m,prog(t,a,p,'in')*(1-prog(t,p,b,'out'))),0)});

    /* rings */
    RINGS.forEach(r=>{
      const vis=t>=r.a&&t<=r.b; r.el.style.display=vis?'block':'none'; if(!vis) return;
      const c=cams[r.s], pad=10;
      const [x,y]=toScr(c,r.r[0],r.r[1]); const w=r.r[2]*c.k, h=r.r[3]*c.k;
      const pi=prog(t,r.a,r.a+.5,'back'), po=prog(t,r.b-.3,r.b,'in');
      const pulse=1+Math.sin((v-W(r.a))*5)*.012;
      css(r.el,{left:x-pad+'px',top:y-pad+'px',width:w+pad*2+'px',height:h+pad*2+'px',borderRadius:(r.rad||14)+'px',
        opacity:Math.min(1,pi*1.5)*(1-po),transform:`scale(${(1.12-.12*pi)*pulse})`});
    });
    /* chips */
    CHIPS.forEach(ch=>{
      const vis=t>=ch.a&&t<=ch.b; [ch.el,ch.anc,ch.wire].forEach(e=>e.style.display=vis?'block':'none'); if(!vis) return;
      ch.el.style.display='flex';
      const c=cams[ch.s]; const [ax,ay]=toScr(c,ch.p[0],ch.p[1]);
      const pi=prog(t,ch.a,ch.a+.45,'back'), po=prog(t,ch.b-.25,ch.b,'in'), op=Math.min(1,pi*1.6)*(1-po);
      const o=ch.o||[30,-60], cw=ch.el.offsetWidth, chh=ch.el.offsetHeight;
      /* a etiqueta nunca sai do navegador: se o deslocamento a jogaria para fora, ela encosta na borda */
      const cx=clamp(ax+o[0],14,VW-cw-14), cy=clamp(ay+o[1],chh/2+14,VH-chh/2-14);
      css(ch.el,{left:cx+'px',top:cy-chh/2+'px',opacity:op,transform:`translateY(${10*(1-pi)}px) scale(${.85+.15*pi})`,transformOrigin:'0 50%'});
      css(ch.anc,{left:ax+'px',top:ay+'px',opacity:op,transform:`scale(${pi})`});
      /* wire from anchor to nearest chip edge */
      const ex=clamp(ax,cx+12,cx+cw-12), ey=clamp(ay,cy-chh/2,cy+chh/2);
      const dx=ex-ax, dy=ey-ay, len=Math.hypot(dx,dy)*prog(t,ch.a,ch.a+.35,'out');
      css(ch.wire,{left:ax+'px',top:ay-1+'px',width:len+'px',opacity:op,transform:`rotate(${Math.atan2(dy,dx)}rad)`});
    });

    /* cursor */
    const cur=$('cursor'); let shown=false;
    CURSOR.forEach(k=>{
      if(t<k.a||t>k.b) return; shown=true;
      const c=cams[k.s]; const [px,py]=kf(t,k.keys); const [x,y]=toScr(c,px,py);
      const fade=prog(t,k.a,k.a+.25)*(1-prog(t,k.b-.25,k.b));
      const press=CLICKS.filter(q=>q.k===k).reduce((m,q)=>Math.max(m,Math.exp(-Math.pow((t-q.t)/.07,2))),0);
      css(cur,{display:'block',opacity:fade,transform:`translate(${x-4}px,${y-4}px) scale(${1-.18*press})`});
    });
    if(!shown) cur.style.display='none';
    CLICKS.forEach(q=>{
      const vis=q.k&&t>=q.t&&t<=q.t+.7;
      [q.el,q.el2].forEach((e,j)=>{
        e.style.display=vis?'block':'none'; if(!vis) return;
        const [px,py]=kf(q.t,q.k.keys); const [x,y]=toScr(cams[q.s],px,py);
        const p=prog(t,q.t+j*.12,q.t+.55+j*.12,'out');
        css(e,{left:x+'px',top:y+'px',transform:`scale(${1+p*4.5})`,opacity:(1-p)*(t>=q.t+j*.12?1:0)});
      });
    });

    /* success overlay */
    const sEl=$('success'), sa=SUC?SUC.a:-1, sv=SUC&&t>=sa&&t<=SUC.out[1]; sEl.style.display=sv?'grid':'none';
    if(sv){
      const so=prog(t,SUC.out[0],SUC.out[1],'in');
      css(sEl,{opacity:prog(t,sa,sa+.3)*(1-so)});
      css($('s-wrap'),{transform:`scale(${(.6+.4*prog(t,sa+.1,sa+.7,'back'))*(1+.08*so)})`});
      $('s-check').style.strokeDashoffset=120*(1-prog(t,sa+.5,sa+1.0,'out'));
      css($('s-h'),{opacity:prog(t,sa+.7,sa+1.1),transform:`translateY(${20*(1-prog(t,sa+.7,sa+1.2,'out'))}px)`});
      css($('s-p'),{opacity:prog(t,sa+.9,sa+1.3),transform:`translateY(${16*(1-prog(t,sa+.9,sa+1.4,'out'))}px)`});
      BURSTS.forEach((b,j)=>{const p=prog(t,sa+.35+j*.15,sa+1.2+j*.15,'out');const d=180+p*520;
        css(b,{width:d+'px',height:d+'px',marginLeft:-d/2+'px',marginTop:-d/2+'px',opacity:(1-p)*(t>sa+.35+j*.15?.7:0),borderWidth:(4*(1-p)+1)+'px'});});
      const c0=W(sa+.45), ct=Math.max(0,v-c0), cf=1-prog(v,c0+.65,c0+1.35);
      CONF.forEach(c=>{const x=VW/2+c.vx*ct, y=VH*.4+c.vy*ct+900*ct*ct;
        css(c.e,{left:x+'px',top:y+'px',width:c.w+'px',opacity:ct>0?cf:0,transform:`rotate(${c.rot*ct*2}deg)`});});
    }

    /* cenas próprias da página (recebem o tempo do roteiro e o do vídeo) */
    SCENES.forEach(f=>f(t,v));

    /* outro */
    const oVis=t>=O;
    ['outro','logo-outro','logo-outro-dir'].forEach(id=>{const e=$(id); if(e) e.style.display=oVis?'block':'none';});
    if(oVis){
      css($('o-k'),{opacity:prog(t,O,O+.5),transform:`translateY(${20*(1-prog(t,O,O+.6,'out'))}px)`});
      outroWords.forEach((el,i)=>css(el,{transform:`translateY(${115*(1-prog(t,O+.15+i*.12,O+.85+i*.12,'expo'))}%)`}));
      css($('o-sub'),{opacity:prog(t,O+.8,O+1.4),transform:`translateY(${20*(1-prog(t,O+.8,O+1.5,'out'))}px)`});
      [...$('o-pills').children].forEach((p,i)=>css(p,{opacity:prog(t,O+1.2+i*.12,O+1.6+i*.12),transform:`translateY(${18*(1-prog(t,O+1.2+i*.12,O+1.8+i*.12,'back'))}px)`}));
      const fin=prog(t,D-.6,D,'in'); css($('outro'),{opacity:1-fin});
      const lo=prog(t,O+1.0,O+1.6)*(1-fin); css($('logo-outro'),{opacity:lo}); css($('logo-outro-dir'),{opacity:lo});
    }
  }

  /* ---------- áudio: eventos com padrões tirados da própria timeline ---------- */
  const NARR=V.narracao||null, US=V.sfx||{};
  const dedupe=L=>[...new Set(L.map(x=>+x.toFixed(3)))].sort((a,b)=>a-b);
  const S={
    clicks:CLICKS.map(c=>c.t),
    hovers:[],
    pops:CHIPS.map(c=>c.a),
    whooshes:dedupe([...STEPS.map(s=>near(s.a)),...SCREENS.map(s=>near(s.a)),up(O)-.5].filter(x=>x>=3.5&&x<O)),
    softWhooshes:[],
    chime:SUC?[up(SUC.a+.5)]:[],
    hit:up(O),
    ...US,
  };
  if(NARR){
    S.voz=NARR.voz(); S.vozEstimada=NARR.estimada;
    const sem=Object.keys(NARR.FALAS).filter(id=>!(id in NARR.FT)); if(sem.length) AV.push(`falas sem horário (fala() não chamada): ${sem.join(', ')}`);
    S.voz.forEach(([id,x])=>{if(NARR.fim(id)>D-.5) AV.push(`a fala ${id} termina em ${NARR.fim(id).toFixed(2)} s, perto ou depois do fim do vídeo (${D} s)`);});
    if(HOLDS.length) AV.push('vídeo narrado com holds: as pausas esticam a imagem, mas não a voz; prefira dar tempo pelas falas');
  }
  const narrado=!!S.voz, SA=SUC?up(SUC.a):null;
  const MUS={
    duration:D,
    breaths:SA!=null?[[SA-.5,SA]]:[],
    hatsFrom:narrado?null:6, doubleHatsFrom:narrado?null:(STEPS[Math.floor(STEPS.length/2)]||{}).a??null, clapsFrom:narrado?null:8,
    kick:narrado?.55:1,
    crashes:[[4,narrado?1:1.1],...STEPS.slice(1).filter((s,i)=>i%2===1).map(s=>[up(s.a),narrado?.6:.8])],
    risers:[[2,4,1],[S.hit-2,S.hit,narrado?1.1:1.2],...(SA!=null&&!narrado?[[SA-1,SA,.6]]:[])],
    ...(US.music||{}),
  };
  S.music=MUS;

  /* avisos: eventos fora da grade de 0,5 s e sons dentro de pausas de leitura (tempos do roteiro) */
  const fora=x=>Math.abs(x*2-Math.round(x*2))>1e-3;
  const evs=[...['clicks','hovers','pops','whooshes'].flatMap(k=>(S[k]||[]).map(x=>[k,x])),...[].concat(S.chime??[]).map(x=>['chime',x]),['hit',S.hit],...(S.voz||[]).map(([id,x])=>['fala '+id,x])];
  evs.forEach(([k,x])=>{if(fora(x)) AV.push(`${k} em ${x} está fora da grade de 0,5 s`);});
  HOLDS.forEach(([a,b,x])=>{if(fora(x)) AV.push(`hold [${a}, ${b}]: extra ${x} não é múltiplo de 0,5`);
    evs.forEach(([k,e])=>{if(e>a&&e<b) AV.push(`${k} em ${e} cai dentro da pausa de leitura [${a}, ${b}]`);});});
  if(S.hit>D-1) AV.push(`hit (${S.hit}) muito perto do fim (${D}): deixe uns 4 s de encerramento`);

  /* tudo para o tempo do vídeo */
  const m=x=>HOLDS.length?+W(x).toFixed(4):x;
  for(const k of ['clicks','hovers','pops','whooshes','softWhooshes']) if(S[k]) S[k]=S[k].map(m);
  if(S.chime!=null) S.chime=Array.isArray(S.chime)?S.chime.map(m):m(S.chime);
  S.hit=m(S.hit);
  if(S.voz) S.voz=S.voz.map(([id,x])=>[id,m(x)]);
  {
    const M={...S.music};
    for(const k of ['duration','hatsFrom','doubleHatsFrom','clapsFrom']) if(M[k]!=null) M[k]=m(M[k]);
    if(M.breaths) M.breaths=M.breaths.map(([a,b])=>[m(a),m(b)]);
    if(M.crashes) M.crashes=M.crashes.map(([x,g])=>[m(x),g]);
    if(M.risers) M.risers=M.risers.map(([a,b,g])=>[m(a),m(b),g]);
    if(HOLDS.length) M.drumsOn=m(4.0); // a bateria entra quando a abertura termina
    S.music=M;
  }
  AV.forEach(a=>console.warn('roteiro:',a));
  window.AVISOS=AV;
  window.SFX=S;
  window.DURATION=W(D);
  window.render=render;
  window.ready=Promise.all([document.fonts.ready,...[...document.images].map(i=>i.decode().catch(()=>{}))]);
  /* prévia no navegador: ?t=12 para no segundo 12 do vídeo; sem parâmetro, repete em loop */
  const qs=new URLSearchParams(location.search), DV=W(D);
  if(!navigator.webdriver && !qs.has('render')){
    if(qs.has('t')) window.ready.then(()=>render(+qs.get('t')));
    else{const t0=performance.now();const loop=()=>{render(((performance.now()-t0)/1000)%DV);requestAnimationFrame(loop)};window.ready.then(loop);}
  }
}

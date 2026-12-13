const D=window.DEVOTIONAL_DATA,app=document.querySelector('#app');let view='today';const favKey='md-favorites';let favorites=JSON.parse(localStorage.getItem(favKey)||'[]');const sb=supabase.createClient('https://ftyvjlnrmvtptdbmwvug.supabase.co','sb_publishable_6HysHTrRzTyXhZyE0Pph_g_kUuj-Bnk');function esc(v=''){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}function localToday(){const d=new Date(),y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return`${y}-${m}-${day}`}function released(d){return!d.dbDate||d.dbDate<=localToday()}function norm(r){return{id:'db-'+r.id,date:r.data?new Date(r.data+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'long'}):'',series:r.serie,title:r.titulo,verse:r.versiculo,meditation:r.meditacao,challenge:r.desafio||'',prayer:r.oracao||'',dbDate:r.data,audioUrl:r.audio_url||''}}async function loadRemote(){const[m,s]=await Promise.all([sb.from('meditacoes').select('*').order('data',{ascending:true}),sb.from('series').select('*').order('ano',{ascending:false}).order('mes',{ascending:false})]);if(!s.error&&s.data?.length){const dynamic=s.data.map(x=>({id:x.slug,title:x.nome,subtitle:x.descricao||((x.mes&&x.ano)?String(x.mes).padStart(2,'0')+'/'+x.ano:''),active:x.ativa}));const ids=new Set(dynamic.map(x=>x.id));D.series=D.series.filter(x=>!ids.has(x.id)).concat(dynamic)}if(!m.error){const remote=(m.data||[]).map(norm),ids=new Set(remote.map(x=>x.id));D.devotionals=D.devotionals.filter(x=>!ids.has(x.id)).concat(remote)}render()}function todayDev(){const dated=D.devotionals.filter(d=>d.dbDate&&released(d)).sort((a,b)=>a.dbDate.localeCompare(b.dbDate));if(dated.length){const t=localToday();return dated.find(d=>d.dbDate===t)||dated[dated.length-1]}const releasedItems=D.devotionals.filter(released);return releasedItems[releasedItems.length-1]}function safeAudioUrl(value){try{if(!value)return '';const u=new URL(value,location.href);return u.protocol==='https:'?u.href:''}catch{return ''}}
function audioPlayer(d){const url=safeAudioUrl(d.audioUrl);return url?'<section class="devotional-audio" aria-label="Meditação em áudio"><strong>Ouvir na voz do pastor</strong><p class="hint">Pr. Arley Franco · Meditação em áudio</p><audio controls preload="none" aria-label="'+esc('Ouvir '+d.title)+'" src="'+esc(url)+'"></audio><p class="audio-error hint" hidden>Não foi possível carregar o áudio. Tente novamente mais tarde.</p></section>':''}
app.addEventListener('play',e=>{if(e.target.tagName==='AUDIO')app.querySelectorAll('audio').forEach(a=>{if(a!==e.target)a.pause()})},true);
app.addEventListener('error',e=>{if(e.target.tagName==='AUDIO'){const message=e.target.nextElementSibling;if(message)message.hidden=false}},true);
function paragraphs(text){return String(text||'').trim().split(/\n\s*\n/).filter(Boolean).map(p=>'<p class="meditation">'+esc(p)+'</p>').join('')}
const bookUrl='https://olhardejesus.my.canva.site/jesus-o-amigo-dos-exclu-dos-c-pia-para-vers-o-digital';
const bookInvitation='Onde muitos passavam de longe, Jesus parava e se aproximava. Descubra o que esses encontros nos ensinam sobre acolher quem se sente deixado de lado.';
const shareCoverPath='assets/capa-jesus-amigo-dos-excluidos.jpg';
let shareCoverFile;
if(typeof navigator.share==='function'&&typeof navigator.canShare==='function'){
  fetch(shareCoverPath).then(response=>{
    if(!response.ok)throw new Error('Capa indisponível');
    return response.blob();
  }).then(blob=>{shareCoverFile=new File([blob],'Jesus-o-Amigo-dos-Excluidos.jpg',{type:'image/jpeg'})}).catch(()=>{});
}
function bookRecommendation(){return `
<aside class="book-recommendation" aria-labelledby="book-title">
  <img src="assets/jesus-amigo-dos-excluidos.webp" width="400" height="600" loading="lazy" alt="Capa do livro Jesus, o Amigo dos Excluídos, de A. Arley Franco">
  <div>
    <div class="book-label">Indicação de leitura</div>
    <h3 id="book-title">Jesus, o Amigo dos Excluídos</h3>
    <p>${bookInvitation}</p>
    <a class="btn" href="${bookUrl}" target="_blank" rel="noopener">Conhecer o livro</a>
  </div>
</aside>`}
function bookletRecommendation(){return `
<aside class="book-recommendation booklet-recommendation" aria-labelledby="booklet-title">
  <img src="livretos/assets/volume-1.webp" width="720" height="1127" loading="lazy" alt="Capa do Volume 1 da coleção Meditação Diária 2027, de Pr. Arley Franco">
  <div>
    <div class="book-label">Coleção de livretos</div>
    <h3 id="booklet-title">Meditação Diária 2027</h3>
    <p>Dois anos de meditações reunidos em quatro livretos, um por trimestre. O Volume 1, de janeiro a março, já está disponível.</p>
    <a class="btn" href="livretos/">Conhecer os livretos</a>
  </div>
</aside>`}
function card(d,showBook=false){if(!d)return '<div class="empty">Nenhuma meditação disponível.</div>';const compact=!d.challenge&&!d.prayer;return `<article class="card"><div class="date">${esc(d.date)}</div><h2>${esc(d.title)}</h2>${!compact&&d.verse?'<div class="verse">'+esc(d.verse)+'</div>':''}${audioPlayer(d)}${compact?'':'<div class="section-title">Meditação</div>'}${paragraphs(d.meditation)}${d.challenge?'<div class="section-title">Desafio</div>'+paragraphs(d.challenge):''}${d.prayer?'<div class="section-title">Oração</div>'+paragraphs(d.prayer):''}${showBook===true?bookRecommendation()+bookletRecommendation():''}<div class="actions"><button class="btn" onclick="toggleFav('${d.id}')">${favorites.includes(d.id)?'Remover dos favoritos':'Salvar nos favoritos'}</button><button class="btn secondary" onclick="shareDev('${d.id}')">Compartilhar</button><button class="btn secondary" onclick="shareDev('${d.id}',true)">Compartilhar com a capa do livro</button></div></article>`}
function render(){document.querySelectorAll('.bottom-nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===view));if(view==='today')app.innerHTML=card(todayDev(),true);if(view==='series'){const ss=D.series.filter(s=>s.active!==false);app.innerHTML=`<h2>Séries</h2><div class="series-grid">${ss.map(s=>`<article class="card series-card" onclick="openSeries('${s.id}')"><h3>${esc(s.title)}</h3><p>${esc(s.subtitle||'')}</p></article>`).join('')}</div>`}if(view==='search')app.innerHTML=`<h2>Buscar</h2><input type="search" id="q" placeholder="Busque por título, versículo ou palavra…" oninput="doSearch(this.value)"><div id="results" class="empty">Digite uma palavra para buscar nas meditações.</div>`;if(view==='favorites'){let ds=D.devotionals.filter(d=>released(d)&&favorites.includes(d.id));app.innerHTML=`<h2>Favoritos</h2>${ds.length?ds.map(card).join(''):'<div class="empty">Você ainda não salvou nenhuma meditação.</div>'}`}if(view==='more')app.innerHTML=`<article class="card"><h2>Sobre</h2><p class="meditation">Meditação Diária com Pr. Arley Franco. Uma Palavra para cada dia. Um momento com Deus para fortalecer sua caminhada.</p></article>`}function toggleFav(id){favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];localStorage.setItem(favKey,JSON.stringify(favorites));render()}async function shareDev(id,withCover=false,textOnly=false){let d=D.devotionals.find(x=>x.id===id);if(!d||!released(d))return;const text=`${d.date} — ${d.title}\n\n${[d.verse,d.meditation].filter(Boolean).join('\n\n')}\n\nLeia a Meditação Diária: https://arleyfranco.github.io/meditacao-diaria/\n\nConheça meu livro JESUS, O Amigo dos Excluídos\n\n${bookInvitation}\n\n${bookUrl}`;
  if(!withCover&&!textOnly)return previewDevotional(d,text);
  const data={title:d.title,text};
  if(withCover){
    if(shareCoverFile&&navigator.canShare?.({...data,files:[shareCoverFile]})){
      try{await navigator.share({...data,files:[shareCoverFile]});return}
      catch(error){if(error.name==='AbortError')return}
    }
    showShareCoverHelp(text);
    return;
  }
  try{
    if(navigator.share)await navigator.share(data);
    else{await navigator.clipboard.writeText(text);alert('Meditação copiada.')}
  }catch(error){if(error.name!=='AbortError')showShareCoverHelp(text,false)}
}
function showShareCoverHelp(text,withCover=true){
  const dialog=document.createElement('dialog');
  dialog.className='card';
  dialog.style.cssText='max-width:min(420px,calc(100% - 32px));margin:auto';
  dialog.setAttribute('aria-label',withCover?'Compartilhar com a capa do livro':'Compartilhar meditação');
  dialog.innerHTML=`<p>${withCover?'Para enviar a capa separadamente, baixe a imagem e cole o texto como legenda.':'Copie o texto abaixo para compartilhar a meditação.'}</p>
    <div class="actions"><button class="btn" type="button">Copiar texto</button>
    ${withCover?`<a class="btn secondary" href="${shareCoverPath}" download="Jesus-o-Amigo-dos-Excluidos.jpg" style="text-decoration:none">Baixar capa</a>`:''}
    <form method="dialog"><button class="btn secondary">Fechar</button></form></div>
    <p class="hint" role="status"></p>
    <textarea hidden readonly aria-label="Texto da meditação" rows="5" style="width:100%"></textarea>`;
  const status=dialog.querySelector('[role=status]');
  const field=dialog.querySelector('textarea');
  field.value=text;
  dialog.querySelector('button').onclick=async()=>{
    try{await navigator.clipboard.writeText(text);status.textContent='Texto copiado.'}
    catch{field.hidden=false;field.focus();field.select();status.textContent='Selecione e copie o texto abaixo.'}
  };
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  dialog.showModal();
}
function openSeries(id){let s=D.series.find(x=>x.id===id),ds=D.devotionals.filter(d=>d.series===id&&released(d));app.innerHTML=`<button class="btn secondary" onclick="view='series';render()">Voltar</button><h2>${esc(s?.title||'Série')}</h2><p>${esc(s?.subtitle||'')}</p>${ds.length?ds.map(card).join(''):'<div class="empty">Esta série ainda não possui meditações liberadas.</div>'}`}function doSearch(q){q=q.toLowerCase().trim();let ds=q?D.devotionals.filter(d=>released(d)&&Object.values(d).join(' ').toLowerCase().includes(q)):[];document.querySelector('#results').innerHTML=ds.length?ds.map(card).join(''):'Nenhuma meditação encontrada.'}document.querySelectorAll('.bottom-nav button').forEach(b=>b.onclick=()=>{view=b.dataset.view;render()});if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js');render();loadRemote();
async function devotionalArt(d) {
  const bg=new Image();
  bg.src='./assets/fundo-meditacao.webp';
  await bg.decode();
  const canvas=document.createElement('canvas');
  canvas.width=1080;
  canvas.height=1350;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(bg,0,0,1080,1350);
  const model=new Image();
  model.src='./assets/modelo-compartilhar.webp';
  await model.decode();
  // Only reuse the fixed masthead and signed footer, never the example text.
  ctx.drawImage(model,0,0,1122,159,0,0,1080,153);
  ctx.drawImage(model,0,1100,1122,302,0,1059,1080,291);
  const ink='#1b130f';
  const date=(d.dbDate?new Date(d.dbDate+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'long'}):d.date).toUpperCase();
  const [verse,ref]=(d.verse||'').trim().split(/\s+(?:—|–|-)\s+(?=[^—–\n]*\d+[:.]\d+[^—–\n]*$)|\n+(?=[^\n]*\d+:\d+$)/,2);
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  function badge(text,y,w,h,dark=false){
    ctx.font='bold '+Math.round(h*.63)+'px Arial, "DejaVu Sans", sans-serif';
    ctx.letterSpacing='3px';
    w=Math.min(960,Math.max(w,ctx.measureText(text).width+64));
    if(!dark){
      ctx.fillStyle='#dfba71';
      ctx.fillRect(540-w/2-130,y-2,w+260,4);
    }
    ctx.fillStyle=dark?'#88620f':'#f8d48a';
    ctx.beginPath();
    ctx.roundRect(540-w/2,y-h/2,w,h,h/2);
    ctx.fill();
    ctx.fillStyle=dark?'white':ink;
    ctx.fillText(text,540,y+1,w-28);
    ctx.letterSpacing='0px';
  }
  badge(date,191,435,49,true);
  const blocks=[
    [d.title,85,'bold italic',0,'title'],
    [verse,38,'bold italic',37],
    [ref,33,'italic',1],
    [d.meditation,36,'normal',21],
    [d.challenge && 'DESAFIO DO DIA',43,'',25,'label'],
    [d.challenge,34,'normal',6],
    [d.prayer && 'ORAÇÃO',43,'',23,'label'],
    [d.prayer,33,'italic',6]
  ];
  let rows,height;
  for(let step=100;step>0;step--){
    const scale=step/100;
    height=0;
    rows=[];
    for(const [value,px,weight,gap,kind] of blocks){
      if(!value?.trim())continue;
      height+=gap*scale;
      if(kind==='label'){
        const h=px*scale;
        rows.push({kind,value,y:height+h/2,h});
        height+=h;
        continue;
      }
      const width=kind==='title'?960:838+70*(1-scale);
      let size=px*scale;
      const font=()=>weight+' '+size+'px Georgia,"Times New Roman",serif';
      ctx.font=font();
      if(kind==='title'){
        size=Math.max(56*scale,Math.min(size,size*width/ctx.measureText(value).width));
        ctx.font=font();
      }
      const lh=size*(kind==='title'?1.09:1.14);
      function add(line){
        rows.push({kind,line,font:ctx.font,y:height+lh/2});
        height+=lh;
      }
      for(const paragraph of value.trim().split(/\n+/)){
        let line='';
        for(const word of paragraph.trim().split(/\s+/)){
          const joined=line?line+' '+word:word;
          if(ctx.measureText(joined).width<=width){line=joined;continue}
          if(line)add(line);
          line='';
          for(const ch of word){
            if(ctx.measureText(line+ch).width>width){add(line);line=''}
            line+=ch;
          }
        }
        if(line)add(line);
      }
      if(kind==='title')rows.push({kind:'curve',y:height+9+14*scale});
    }
    if(height<=816)break;
  }
  const top=228+(816-height)/2;
  for(const row of rows){
    const y=top+row.y;
    if(row.kind==='label'){
      badge(row.value,y,row.value==='ORAÇÃO'?260:390,row.h);
    }else if(row.kind==='curve'){
      ctx.fillStyle='#c68b14';
      ctx.beginPath();
      ctx.moveTo(428,y);
      ctx.quadraticCurveTo(530,y-31,652,y-9);
      ctx.quadraticCurveTo(530,y-20,428,y);
      ctx.fill();
    }else{
      ctx.fillStyle=row.kind==='title'?'#081f39':ink;
      ctx.font=row.font;
      ctx.fillText(row.line,540,y);
    }
  }
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG');
  return new File([blob],'meditacao-'+(d.dbDate||d.id)+'.png',{type:'image/png'});
}

async function previewDevotional(d,text){
  const modal=document.createElement('dialog');
  modal.setAttribute('aria-label','Compartilhar meditação');
  modal.style.cssText='width:min(92vw,440px);max-height:92dvh;box-sizing:border-box;border:none;border-radius:18px;padding:16px;color:#102846;text-align:center';
  modal.innerHTML='<img hidden style="max-width:100%;max-height:60dvh" alt="Arte da meditação"><p role="status">Preparando a arte…</p><div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap"><button class="btn" disabled>Compartilhar imagem</button><a class="btn secondary" style="display:none;text-decoration:none">Salvar imagem</a><button class="btn secondary">Compartilhar texto</button><button class="btn secondary">Fechar</button></div>';
  const [send,plain,close]=modal.querySelectorAll('button');
  const save=modal.querySelector('a'),status=modal.querySelector('p'),img=modal.querySelector('img');
  let url;
  modal.onclose=()=>{if(url)URL.revokeObjectURL(url);modal.remove()};
  close.onclick=()=>modal.close();
  plain.onclick=()=>{modal.close();shareDev(d.id,false,true)};
  document.body.append(modal);
  modal.showModal();
  try{
    const file=await devotionalArt(d);
    if(!modal.open)return;
    img.src=save.href=url=URL.createObjectURL(file);
    img.hidden=false;
    save.download=file.name;
    save.style.display='inline-block';
    const payload={files:[file]};
    if(!navigator.share || (navigator.canShare&&!navigator.canShare(payload))){
      send.style.display='none';
      status.textContent='Salve a imagem e publique no WhatsApp ou Instagram.';
      return;
    }
    status.textContent='';
    send.disabled=false;
    send.onclick=async()=>{
      try{await navigator.share(payload)}
      catch(e){if(e.name!=='AbortError')status.textContent='Salve a imagem e compartilhe pela galeria.'}
    };
  }catch{
    send.style.display='none';
    status.textContent='Não foi possível gerar a arte. Verifique a conexão e tente novamente.';
  }
}

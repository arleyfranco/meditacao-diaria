const SUPABASE_URL='https://ftyvjlnrmvtptdbmwvug.supabase.co',SUPABASE_KEY='sb_publishable_6HysHTrRzTyXhZyE0Pph_g_kUuj-Bnk',ADMIN_UID='41ddb5ab-b16c-47d7-bf81-39196947ab29';const sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY),$=id=>document.getElementById(id);let series=[];let originalAudioUrl='';const legacySeries=[{slug:'esperanca',nome:'Esperança',descricao:'Uma jornada de esperança em Deus'},{slug:'pes-de-jesus',nome:'Aos Pés de Jesus',descricao:'Série anterior'},{slug:'fruto',nome:'O Fruto do Espírito',descricao:'Uma caminhada de transformação pelo Espírito'},{slug:'fe',nome:'Fortalecendo a Fé',descricao:'Série anterior'},{slug:'presenca',nome:'A Presença de Deus',descricao:'A diferença que a presença de Deus faz em nossa vida'}];function msg(id,t,e=false){const x=$(id);x.textContent=t;x.classList.remove('hidden');x.style.background=e?'#fdecec':'#eef8f0'}function slug(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+Date.now().toString(36)}async function login(){msg('loginStatus','Entrando...');const{data,error}=await sb.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)return msg('loginStatus','Não foi possível entrar: '+error.message,true);if(!data.session)return msg('loginStatus','Login realizado, mas nenhuma sessão foi criada.',true);show(data.session)}async function logout(){await sb.auth.signOut();show(null)}function show(s){const ok=s?.user?.id===ADMIN_UID;$('login').classList.toggle('hidden',ok);$('panel').classList.toggle('hidden',!ok);if(ok){$('loginStatus').classList.add('hidden');refreshAll()}else if(s?.user)msg('loginStatus','Login válido, mas este usuário não é o administrador autorizado.',true)}async function refreshAll(){await loadSeries();await loadList()}function mergedSeries(db){const map=new Map();legacySeries.forEach(x=>map.set(x.slug,{...x,ativa:true,legado:true}));(db||[]).forEach(x=>map.set(x.slug,x));return[...map.values()]}async function loadSeries(){const{data,error}=await sb.from('series').select('*').order('ano',{ascending:false}).order('mes',{ascending:false});if(error)return msg('serieStatus',error.message,true);series=mergedSeries(data);refreshBatchSeries();$('serie').innerHTML=series.filter(x=>x.ativa!==false).map(x=>`<option value="${x.slug}">${x.nome}${x.mes&&x.ano?' — '+String(x.mes).padStart(2,'0')+'/'+x.ano:x.legado?' — série anterior':''}</option>`).join('');$('seriesList').innerHTML='';(data||[]).forEach(r=>{const d=document.createElement('div');d.className='item';d.innerHTML=`<strong>${r.nome}</strong> <span class="muted">${r.ativa?'Ativa':'Arquivada'}${r.mes&&r.ano?' · '+String(r.mes).padStart(2,'0')+'/'+r.ano:''}</span><br>`;const e=document.createElement('button');e.textContent='Editar';e.onclick=()=>editSerie(r);const a=document.createElement('button');a.textContent=r.ativa?'Arquivar':'Ativar';a.onclick=()=>toggleSerie(r);d.append(e,a);$('seriesList').appendChild(d)})}async function saveSerie(){const nome=$('serieNome').value.trim();if(!nome)return msg('serieStatus','Informe o nome da série.',true);const id=$('serieId').value,p={nome,descricao:$('serieDescricao').value.trim(),mes:$('serieMes').value?Number($('serieMes').value):null,ano:$('serieAno').value?Number($('serieAno').value):null,ativa:$('serieAtiva').checked};if(!id)p.slug=slug(nome);const{error}=await(id?sb.from('series').update(p).eq('id',id):sb.from('series').insert(p));if(error)return msg('serieStatus',error.message,true);msg('serieStatus',id?'Série atualizada.':'Série criada.');clearSerie();loadSeries()}function editSerie(r){$('serieId').value=r.id;$('serieNome').value=r.nome;$('serieDescricao').value=r.descricao||'';$('serieMes').value=r.mes||'';$('serieAno').value=r.ano||'';$('serieAtiva').checked=r.ativa;$('cancelSerieBtn').classList.remove('hidden')}function clearSerie(){$('serieId').value='';$('serieNome').value='';$('serieDescricao').value='';$('serieMes').value='';$('serieAno').value=new Date().getFullYear();$('serieAtiva').checked=true;$('cancelSerieBtn').classList.add('hidden')}async function toggleSerie(r){const{error}=await sb.from('series').update({ativa:!r.ativa}).eq('id',r.id);if(error)return msg('serieStatus',error.message,true);loadSeries()}function ch(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[📖💭🙏🌿🎯:*-]/g,'').trim().toUpperCase()}function parse(t){if(!t.split(/\r?\n/).some(l=>['VERSICULO','MEDITACAO','DESAFIO','ORACAO'].includes(ch(l))))return{versiculo:'',meditacao:t.trim(),desafio:'',oracao:''};const o={versiculo:'',meditacao:'',desafio:'',oracao:''};let c=null;for(const l of t.split(/\r?\n/)){const h=ch(l);if(['VERSICULO','MEDITACAO','DESAFIO','ORACAO'].includes(h)){c=h.toLowerCase();continue}if(c)o[c]+=(o[c]?'\n':'')+l}Object.keys(o).forEach(k=>o[k]=o[k].trim());return o}function compose(r){if(!r.desafio&&!r.oracao)return r.meditacao||'';return`VERSÍCULO\n${r.versiculo||''}\n\nMEDITAÇÃO\n${r.meditacao||''}\n\nDESAFIO\n${r.desafio||''}\n\nORAÇÃO\n${r.oracao||''}`}function payload(){return{data:$('data').value,serie:$('serie').value,titulo:$('titulo').value.trim(),...parse($('conteudo').value)}}async function save(){const p=payload();if(!p.data||!p.serie||!p.titulo||!p.meditacao)return msg('formStatus','Preencha data, série, título e o texto da meditação.',true);const audioUrl=$('audioUrl').value.trim();if(audioUrl){try{if(new URL(audioUrl).protocol!=='https:')throw Error()}catch{return msg('formStatus','Informe um link HTTPS direto e válido para o áudio.',true)}}if(audioUrl||originalAudioUrl)p.audio_url=audioUrl||null;const id=$('editId').value,{error}=await(id?sb.from('meditacoes').update(p).eq('id',id):sb.from('meditacoes').insert(p));if(error)return msg('formStatus',p.audio_url!==undefined&&/audio_url/i.test(error.message)?'O campo de áudio ainda precisa ser configurado no banco. Execute o arquivo supabase/add-audio-url.sql no SQL Editor do Supabase. Sua meditação não foi salva; o conteúdo permanece neste formulário.':error.message,true);msg('formStatus',id?'Meditação atualizada.':'Meditação cadastrada.');clearForm();loadList()}function clearForm(){originalAudioUrl='';$('audioPreview').pause();$('audioPreview').removeAttribute('src');$('audioPreview').hidden=true;['editId','data','titulo','conteudo','audioUrl'].forEach(x=>$(x).value='');$('formTitle').textContent='Nova meditação';$('cancelBtn').classList.add('hidden')}function whatsappText(r){const link='https://arleyfranco.github.io/meditacao-diaria/';return`🙏 *Meditação Diária — Pr. Arley Franco*\n\n*${r.titulo}*\n${r.versiculo}\n\nSepare alguns minutos para estar com Deus e meditar em Sua Palavra.\n\n📖 Leia a meditação completa:\n${link}`}function shareWhatsApp(r){const text=whatsappText(r);const u='https://wa.me/?text='+encodeURIComponent(text);window.open(u,'_blank','noopener,noreferrer')}async function loadList(){const{data,error}=await sb.from('meditacoes').select('*').order('data',{ascending:false});if(error){$('list').textContent=error.message;return}$('list').innerHTML=data?.length?'':'Nenhuma meditação cadastrada.';(data||[]).forEach(r=>{const d=document.createElement('div');d.className='item';const future=r.data>new Date().toLocaleDateString('en-CA');const heading=document.createElement('strong'),status=document.createElement('span');heading.textContent=r.data+' — '+r.titulo;status.className='muted';status.textContent=future?' · Agendada':'';d.append(heading,status,document.createElement('br'));const e=document.createElement('button');e.textContent='Editar';e.onclick=()=>fill(r,false);const cp=document.createElement('button');cp.textContent='Duplicar';cp.onclick=()=>fill(r,true);const wa=document.createElement('button');wa.textContent='📲 Compartilhar no WhatsApp';wa.onclick=()=>shareWhatsApp(r);const del=document.createElement('button');del.textContent='Excluir';del.className='danger';del.onclick=()=>removeRow(r.id,r.titulo);d.append(e,cp,wa,del);$('list').appendChild(d)})}function ensureOption(sl){if(![...$('serie').options].some(o=>o.value===sl)){const old=series.find(x=>x.slug===sl),o=document.createElement('option');o.value=sl;o.textContent=old?old.nome:'Série anterior';$('serie').appendChild(o)}}function fill(r,dup){originalAudioUrl=dup?'':(r.audio_url||'');$('audioUrl').value=r.audio_url||'';updateAudioPreview();$('editId').value=dup?'':r.id;$('data').value=dup?'':r.data||'';ensureOption(r.serie);$('serie').value=r.serie;$('titulo').value=r.titulo||'';$('conteudo').value=compose(r);$('formTitle').textContent=dup?'Duplicar meditação':'Editar meditação';$('cancelBtn').classList.remove('hidden');scrollTo({top:0,behavior:'smooth'})}async function removeRow(id,t){if(!confirm(`Excluir “${t}”?`))return;const{error}=await sb.from('meditacoes').delete().eq('id',id);if(error)return alert(error.message);loadList()}$('loginBtn').onclick=login;$('password').addEventListener('keydown',e=>{if(e.key==='Enter')login()});$('logoutBtn').onclick=logout;$('saveSerieBtn').onclick=saveSerie;$('cancelSerieBtn').onclick=clearSerie;$('saveBtn').onclick=save;$('cancelBtn').onclick=clearForm;sb.auth.getSession().then(({data,error})=>{if(error)msg('loginStatus','Erro ao verificar sessão: '+error.message,true);else show(data.session)});
function updateAudioPreview(){const player=$('audioPreview');player.pause();player.removeAttribute('src');player.hidden=true;try{const u=new URL($('audioUrl').value.trim());if(u.protocol==='https:'){player.src=u.href;player.hidden=false}}catch{}}$('audioUrl').addEventListener('change',updateAudioPreview);

async function importNovember(){
 const button=$('importNovemberBtn');button.disabled=true;msg('importNovemberStatus','Conferindo e importando as 30 meditações...');
 try{
  const {data:sessionData,error:sessionError}=await sb.auth.getSession();if(sessionError||sessionData.session?.user?.id!==ADMIN_UID)throw Error('Entre com seu usuário administrador para importar.');
  const response=await fetch('novembro-2026-curto.json',{cache:'no-store'});if(!response.ok)throw Error('Não foi possível carregar os textos. Tente novamente.');const rows=await response.json();
  if(!Array.isArray(rows)||rows.length!==30||new Set(rows.map(r=>r.data)).size!==30||rows.some((r,i)=>r.data!=='2026-11-'+String(i+1).padStart(2,'0')||r.serie!=='vencendo-a-ansiedade-muskcr4g'||!r.titulo||!r.meditacao.includes('Vamos orar?')))throw Error('O arquivo de importação não passou na conferência.');
  const {data:existing,error:readError}=await sb.from('meditacoes').select('*').eq('serie',rows[0].serie).gte('data','2026-11-01').lte('data','2026-11-30');if(readError)throw readError;
  if((existing||[]).some(old=>{const wanted=rows.find(r=>r.data===old.data);return !wanted||old.titulo!==wanted.titulo||old.meditacao!==wanted.meditacao||old.desafio||old.oracao}))throw Error('Há meditações diferentes em novembro. Nada foi substituído; confira os registros antes de importar.');
  const dates=new Set((existing||[]).map(r=>r.data));if(dates.size!==(existing||[]).length)throw Error('Há datas duplicadas em novembro. Confira os registros antes de importar.');
  const missing=rows.filter(r=>!dates.has(r.data));if(missing.length){const {error}=await sb.from('meditacoes').insert(missing);if(error)throw error}
  const {data:verified,error:verifyError}=await sb.from('meditacoes').select('*').eq('serie',rows[0].serie).gte('data','2026-11-01').lte('data','2026-11-30');if(verifyError)throw verifyError;
  if(verified.length!==30||!rows.every(r=>verified.some(v=>v.data===r.data&&v.meditacao===r.meditacao&&v.titulo===r.titulo)))throw Error('Não foi possível confirmar os 30 dias. Atualize e confira a lista.');
  msg('importNovemberStatus','Concluído! 30 meditações curtas cadastradas e agendadas de 1º a 30 de novembro de 2026, sem duplicações.');await loadList();
 }catch(error){msg('importNovemberStatus','Importação não concluída: '+error.message,true)}finally{button.disabled=false}
}
$('importNovemberBtn').onclick=importNovember;

async function updateOctoberEnd(){
 const button=$('updateOctoberBtn');button.disabled=true;let completed=0;msg('updateOctoberStatus','Conferindo e cadastrando as meditações de 29, 30 e 31 de outubro...');
 try{
  const {data:sessionData,error:sessionError}=await sb.auth.getSession();if(sessionError||sessionData.session?.user?.id!==ADMIN_UID)throw Error('Entre com seu usuário administrador para atualizar.');
  const rows=[{"data":"2026-10-29","titulo":"A presença de Deus nos convida à gratidão","versiculo":"1 Tessalonicenses 5:18","meditacao":"Em 1 Tessalonicenses 5:18, Paulo nos convida a agradecer em todas as circunstâncias. Mesmo nos dias difíceis, podemos reconhecer o cuidado de Deus.\n\nTalvez hoje sua atenção esteja voltada para o que falta, para uma preocupação ou para algo que não aconteceu como esperava. Você não precisa esconder sua tristeza para ter um coração agradecido.\n\nA gratidão nos ajuda a perceber que os problemas não contam nossa história inteira. Hoje, lembre-se de três cuidados que recebeu: uma conversa, uma ajuda, uma presença amiga. Agradeça a Deus e, se possível, a alguém que fez diferença.\n\nVamos orar? Senhor, abre meus olhos para teu cuidado. Acolhe minhas preocupações e ensina-me a cultivar gratidão em meio aos desafios. Em nome de Jesus, amém."},{"data":"2026-10-30","titulo":"Na presença de Deus aprendemos a amar","versiculo":"1 João 4:19","meditacao":"Em 1 João 4:19, aprendemos que amamos porque Deus nos amou primeiro. O amor que recebemos dele pode transformar nossa maneira de tratar as pessoas.\n\nAmar parece mais fácil quando somos compreendidos. O desafio aparece nas diferenças, nas conversas difíceis e nos momentos em que precisamos de paciência. É justamente aí que podemos pedir a direção do Senhor.\n\nHoje, escolha uma atitude simples de amor: ouvir sem interromper, responder com respeito ou oferecer ajuda. Amar também envolve dizer a verdade e estabelecer limites saudáveis. Você não precisa resolver tudo; comece com um gesto sincero.\n\nVamos orar? Pai, obrigado porque me amaste primeiro. Transforma minhas palavras e atitudes. Ensina-me a tratar as pessoas com paciência, verdade e compaixão. Em nome de Jesus, amém."},{"data":"2026-10-31","titulo":"A presença de Deus continua além de outubro","versiculo":"Deuteronômio 31:8","meditacao":"Em Deuteronômio 31:8, Moisés encoraja Josué, lembrando que o Senhor iria adiante dele. Essa passagem nos convida a reconhecer a fidelidade de Deus diante de novos caminhos.\n\nChegamos ao fim de outubro. Talvez você recorde alegrias, desafios e orações que ainda esperam resposta. Nem tudo ficou resolvido, mas podemos agradecer pelo cuidado recebido ao longo da caminhada.\n\nHoje, guarde uma lição deste mês e escolha uma atitude de fé para continuar praticando. O calendário muda, mas a fidelidade de Deus permanece. Você pode seguir com responsabilidade, oração e esperança, mesmo sem conhecer tudo o que virá.\n\nVamos orar? Senhor, obrigado por tua presença neste mês. Guarda tua Palavra em meu coração e orienta meus próximos passos. Em nome de Jesus, amém."}];
  const {data:existing,error:readError}=await sb.from('meditacoes').select('*').gte('data','2026-10-29').lte('data','2026-10-31');if(readError)throw readError;
  if(!Array.isArray(existing)||rows.some(r=>existing.filter(e=>e.data===r.data).length>1)||existing.some(e=>e.serie!=='presenca'))throw Error('Há datas duplicadas ou registros de outra série nesses dias. Nenhum texto foi alterado.');
  for(const row of rows){
   const old=existing.find(e=>e.data===row.data);
   const patch={titulo:row.titulo,versiculo:row.versiculo,meditacao:row.meditacao,desafio:'',oracao:''};
   if(!old){
    const {data:created,error}=await sb.from('meditacoes').insert({...patch,data:row.data,serie:'presenca'}).select('*');
    if(error)throw error;if(created?.length!==1||Object.entries(patch).some(([key,value])=>created[0][key]!==value))throw Error('Não foi possível confirmar o cadastro de '+row.data+'.');
   }else if(Object.entries(patch).some(([key,value])=>old[key]!==value)){
    const {data:updated,error}=await sb.from('meditacoes').update(patch).eq('id',old.id).eq('serie','presenca').eq('data',row.data).select('*');
    if(error)throw error;if(updated?.length!==1||Object.entries(patch).some(([key,value])=>updated[0][key]!==value))throw Error('Não foi possível confirmar a atualização de '+row.data+'.');
   }
   completed++;
  }
  msg('updateOctoberStatus','Concluído! As três meditações de 29, 30 e 31 de outubro estão no formato curto. Datas e áudios foram preservados.');await loadList();
 }catch(error){msg('updateOctoberStatus','Atualização não concluída: '+error.message+(completed?' Já conferidas/atualizadas: '+completed+'. Você pode clicar novamente para continuar.':''),true)}finally{button.disabled=false}
}
$('updateOctoberBtn').onclick=updateOctoberEnd;

function validateDecemberRows(rows){
 const fields=['titulo','versiculo','meditacao','desafio','oracao'];
 if(!Array.isArray(rows)||rows.length!==31||rows.some((r,i)=>r.data!=='2026-12-'+String(i+1).padStart(2,'0')||fields.some(k=>typeof r[k]!=='string'||!r[k].trim())))throw Error('O arquivo de dezembro não passou na conferência.');
}
function checkDecemberExisting(rows,existing){
 if(!Array.isArray(existing)||new Set(existing.map(r=>r.data)).size!==existing.length)throw Error('Há datas duplicadas nesse período. Nenhum texto foi substituído.');
 const fields=['titulo','versiculo','meditacao','desafio','oracao'];
 if(existing.some(old=>{const planned=rows.find(r=>r.data===old.data);return !planned||fields.some(k=>(old[k]||'')!==planned[k])}))throw Error('Há textos diferentes nessas datas. Nenhum registro foi substituído; confira as meditações cadastradas.');
 return rows.filter(r=>!existing.some(old=>old.data===r.data));
}
async function importDecember(){
 const button=$('importDecemberBtn');if(button.disabled)return;button.disabled=true;
 msg('importDecemberStatus','Conferindo as 31 meditações de dezembro — Tempo de Mudança...');
 try{
  const {data:sessionData,error:sessionError}=await sb.auth.getSession();
  if(sessionError||sessionData.session?.user?.id!==ADMIN_UID)throw Error('Entre com seu usuário administrador para importar.');
  const response=await fetch('dezembro-2026-tempo-de-mudanca.json',{cache:'no-store'});
  if(!response.ok)throw Error('Não foi possível carregar os textos de dezembro. Tente novamente.');
  const rows=await response.json();validateDecemberRows(rows);
  const {data:existing,error:readError}=await sb.from('meditacoes').select('*').gte('data',rows[0].data).lte('data',rows[rows.length-1].data);
  if(readError)throw readError;
  const missing=checkDecemberExisting(rows,existing);
  if(missing.length){
   const seriesSlug='tempo-de-mudanca-2026-12';
   const {data:found,error:seriesError}=await sb.from('series').select('*').eq('slug',seriesSlug);
   if(seriesError)throw seriesError;
   if(found.length>1||found.some(s=>s.mes!==12||s.ano!==2026||s.ativa===false))throw Error('O cadastro da série Tempo de Mudança precisa ser conferido antes da importação.');
   if(!found.length){
    const {error:createError}=await sb.from('series').insert({slug:seriesSlug,nome:'Tempo de Mudança',descricao:'Encerrando o ano e preparando o coração para janeiro.',mes:12,ano:2026,ativa:true});
    if(createError)throw createError;
   }
   const {error:insertError}=await sb.from('meditacoes').insert(missing.map(r=>({...r,serie:seriesSlug})));
   if(insertError)throw insertError;
  }
  const {data:verified,error:verifyError}=await sb.from('meditacoes').select('*').gte('data',rows[0].data).lte('data',rows[rows.length-1].data);
  if(verifyError)throw verifyError;
  if(checkDecemberExisting(rows,verified).length)throw Error('A conferência ainda encontrou dias ausentes. Clique novamente para continuar a importação.');
  msg('importDecemberStatus','Concluído! As 31 meditações de Tempo de Mudança estão cadastradas, sem duplicações, de 1º a 31 de dezembro de 2026. Cada leitura será liberada na sua data.');
  await refreshAll();
 }catch(error){msg('importDecemberStatus','Importação não concluída: '+error.message,true)}
 finally{button.disabled=false}
}
$('importDecemberBtn').onclick=importDecember;

const batchVolumeOne = {
 slug:'meditacao-diaria-2027-volume-1', nome:'Meditação Diária 2027 · Volume 1',
 descricao:'Recomeçar, amar e confiar · Janeiro a março', mes:null, ano:2027, ativa:true
};
const batchFields = ['titulo','versiculo','meditacao','desafio','oracao'];

function refreshBatchSeries(){
 const select=$('batchSeries'), chosen=select.value;
 const option=(value,label)=>{
  const entry=document.createElement('option');
  entry.value=value;
  entry.textContent=label;
  return entry;
 };
 const volume=series.find(s=>s.slug===batchVolumeOne.slug);
 const options=[option('','Selecione uma série')];
 if(volume?.ativa!==false)options.push(option(batchVolumeOne.slug,batchVolumeOne.nome));
 for(const s of series.filter(s=>s.ativa!==false&&s.slug!==batchVolumeOne.slug)){
  options.push(option(s.slug,s.nome+(s.mes&&s.ano?' — '+String(s.mes).padStart(2,'0')+'/'+s.ano:'')));
 }
 select.replaceChildren(...options);
 if(options.some(o=>o.value===chosen))select.value=chosen;
}

function parseImportBatch(raw,serie){
 let input;
 try{input=JSON.parse(raw.replace(/^\uFEFF/,''));}catch{throw Error('O arquivo não contém JSON válido. Confira se selecionou o arquivo correto.');}
 if(!Array.isArray(input)||!input.length||input.length>366)throw Error('O arquivo precisa conter de 1 a 366 meditações.');
 const dates=new Set();
 return input.map((row,index)=>{
  const line='Meditação '+(index+1)+': ';
  const date=row?.data;
  if(typeof date!=='string'||!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date)||
     !Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date){
   throw Error(line+'use uma data válida no formato AAAA-MM-DD.');
  }
  if(dates.has(date))throw Error('O arquivo repete a data '+date+'. Corrija antes de importar.');
  if(serie===batchVolumeOne.slug&&(date<'2027-01-01'||date>'2027-03-31')){
   throw Error('A série Volume 1 recebe apenas datas de janeiro a março de 2027.');
  }
  dates.add(date);
  const record={data:date,serie};
  for(const field of batchFields){
   const value=row[field];
   if(typeof value!=='string'||!value.trim()||value.includes('\0'))throw Error(line+'confira o campo '+field+'.');
   record[field]=value.trim();
  }
  return record;
 }).sort((a,b)=>a.data.localeCompare(b.data));
}

async function readBatchDates(rows){
 const records=[];
 for(let i=0;i<rows.length;i+=100){
  const {data,error}=await sb.from('meditacoes').select('data,serie,'+batchFields.join(','))
   .in('data',rows.slice(i,i+100).map(r=>r.data));
  if(error)throw error;
  if(!Array.isArray(data))throw Error('Não foi possível conferir as datas no cadastro.');
  records.push(...data);
 }
 return records;
}

function missingBatchRows(rows,existing){
 const wanted=new Map(rows.map(r=>[r.data,r])), registered=new Set();
 for(const saved of existing){
  const row=wanted.get(saved.data);
  if(!row)throw Error('Não foi possível conferir as datas no cadastro.');
  if(registered.has(saved.data)||saved.serie!==row.serie||batchFields.some(k=>saved[k]!==row[k])){
   throw Error('Já há um cadastro diferente ou duplicado em '+saved.data+'. Confira essa data antes de importar.');
  }
  registered.add(saved.data);
 }
 return rows.filter(r=>!registered.has(r.data));
}

async function importBatch(){
 const button=$('importBatchBtn'), status='importBatchStatus';
 if(button.disabled)return;
 const input=$('batchFile'), select=$('batchSeries'), file=input.files[0], serie=select.value;
 if(!file)return msg(status,'Selecione o arquivo JSON das meditações.',true);
 if(!serie)return msg(status,'Selecione a série deste lote.',true);
 if(file.size>2*1024*1024)return msg(status,'Escolha um arquivo JSON de até 2 MB.',true);
 button.disabled=input.disabled=select.disabled=true;
 let saved=false;
 msg(status,'Conferindo o arquivo e as datas já cadastradas...');
 try{
  const {data,error}=await sb.auth.getSession();
  if(error||data.session?.user?.id!==ADMIN_UID)throw Error('Entre com seu usuário administrador para importar.');
  const rows=parseImportBatch(await file.text(),serie);
  const missing=missingBatchRows(rows,await readBatchDates(rows));
  if(missing.length){
   if(serie===batchVolumeOne.slug){
    const {data:found,error:seriesError}=await sb.from('series').select('slug,ano,ativa').eq('slug',serie).maybeSingle();
    if(seriesError)throw seriesError;
    if(found&&(found.ano!==2027||found.ativa!==true))throw Error('Confira se a série Volume 1 está ativa e cadastrada para 2027.');
    if(!found){
     const {error:createError}=await sb.from('series').insert(batchVolumeOne);
     if(createError)throw createError;
    }
   }else if(!series.some(s=>s.slug===serie&&s.ativa!==false)){
    throw Error('Selecione uma série ativa para este lote.');
   }
   const {error:insertError}=await sb.from('meditacoes').insert(missing);
   if(insertError)throw insertError;
   saved=true;
   if(missingBatchRows(rows,await readBatchDates(rows)).length)throw Error('Ainda há datas sem confirmação.');
  }
  const skipped=rows.length-missing.length;
  msg(status,'Concluído! '+missing.length+' de '+rows.length+' meditações cadastradas; '+skipped+' já estavam no painel.');
  input.value='';
  await refreshAll();
 }catch(error){
  msg(status,(saved?'Confira o lote na lista antes de repetir. ':'Importação não concluída. ')+error.message,true);
 }finally{
  button.disabled=input.disabled=select.disabled=false;
 }
}

$('importBatchBtn').onclick=importBatch;

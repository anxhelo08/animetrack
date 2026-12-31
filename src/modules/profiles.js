/* AnimeTrack 10.1 - personal showcase, insights and privacy-preserving profile. */
window.ATProfiles=function ATProfiles(ctx){
 let profile=null,timer=0,tab='overview',owner='',revision=0,loadSequence=0,renderedOwner='',draft=null;
 const esc=ctx.esc,client=()=>ctx.client(),user=()=>ctx.user(),state=()=>ctx.state(),poster=ctx.poster;
 const dateLabel=value=>{const t=Date.parse(value||'');return Number.isFinite(t)?new Date(t).toLocaleDateString('sq-AL',{month:'long',year:'numeric'}):''};
 function snapshot(visibility=profile?.is_public){
  const anime=state().anime.slice(0,450).map(a=>({key:a.malId?'mal:'+a.malId:a.sourceId?a.source+':'+a.sourceId:'name:'+a.title.toLowerCase(),title:a.title,cover:a.cover,rating:a.rating,genre:a.genre,status:a.status,watched:ctx.count(a)}));
  // Recent watch activity is shared with accepted friends ONLY after explicit opt-in.
  const share=state().preferences?.shareFriendActivity===true&&visibility===false;
  const activity=share?(state().history||[]).slice().reverse().filter(h=>h.action==='watched'&&Date.parse(h.date||'')>Date.now()-30*86400000).slice(0,6).map(h=>{
   const a=state().anime.find(x=>x.id===h.id);if(!a)return null;
   return {title:String(a.title||'').slice(0,180),episode:Math.max(1,Number(h.episode)||1),at:String(h.date||'').slice(0,40)};
  }).filter(Boolean):[];
  return {anime,stats:{titles:anime.length,episodes:anime.reduce((n,a)=>n+a.watched,0),completed:state().anime.filter(a=>a.status==='completed').length,favorites:state().anime.filter(a=>a.favorite).length},activity,updatedAt:new Date().toISOString()};
 }
 const fields='user_id,handle,display_name,bio,avatar_emoji,avatar_url,is_public,snapshot,created_at';
 const cacheKey=id=>'animetrack_user_'+id+'_profile';
 function cacheRead(id){try{const p=JSON.parse(window.localStorage?.getItem(cacheKey(id))||'null');return p?.user_id===id?p:null}catch{return null}}
 function cacheWrite(p){if(!p?.user_id)return;try{const {snapshot,...personal}=p;window.localStorage?.setItem(cacheKey(p.user_id),JSON.stringify(personal))}catch{}}
 function captureDraft(){
  if(tab!=='settings'||renderedOwner!==owner||owner!==String(user()?.id||'')||!ctx.el('pro-name'))return;
  draft={handle:ctx.el('pro-handle')?.value||'',display_name:ctx.el('pro-name')?.value||'',bio:ctx.el('pro-bio')?.value||'',avatar_emoji:ctx.el('pro-avatar')?.value||'',avatar_url:ctx.el('pro-avatar-url')?.value||'',is_public:!!ctx.el('pro-public')?.checked};
 }
 async function load(){
  const account=user(),id=String(account?.id||''),sequence=++loadSequence;
  if(owner!==id){period=7;cachedOverview=null;revision++;clearTimeout(timer);owner=id;renderedOwner='';profile=id?cacheRead(id):null;draft=null;tab='overview'}
  if(!id){profile=null;ctx.rerender?.();return}
  const ticket=revision;
  const current=()=>sequence===loadSequence&&ticket===revision&&String(user()?.id||'')===id;
  const r=await client().from('anime_profiles').select(fields).eq('user_id',id).maybeSingle();
  if(!current())return;
  if(r.error)throw r.error;
  if(r.data){profile=r.data;cacheWrite(profile);return}
  // A cached personal profile is also used when the row needs to be restored.
  const handle='fan_'+id.replace(/[^a-f0-9]/gi,'').slice(0,12).toLowerCase();
  const row={user_id:id,handle,display_name:String(account.user_metadata?.display_name||account.email?.split('@')[0]||'Anime fan').trim().slice(0,40)||'Anime fan',avatar_emoji:'🎌',avatar_url:'',bio:'',...(profile||{}),is_public:false,snapshot:snapshot(false)};
  const inserted=await client().from('anime_profiles').insert(row).select(fields).single();
  if(!current())return;
  if(!inserted.error){profile=inserted.data||row;cacheWrite(profile)}
  else if(inserted.error.code==='23505'){
   const again=await client().from('anime_profiles').select(fields).eq('user_id',id).maybeSingle();
   if(current()&&again.data){profile=again.data;cacheWrite(profile)}
  }else throw inserted.error;
 }
 function analytics(){
  const anime=state().anime||[],logs=ctx.activity()||[],counts=new Map(),days=new Map(),today=new Date(),now=Date.now();
  for(const a of anime)for(const genre of ctx.genres(a)){const k=genre.trim();if(k)counts.set(k,(counts.get(k)||0)+1)}
  for(const row of logs){const t=Number(row.at);if(!Number.isFinite(t)||t>now||t<now-365*86400000)continue;const d=new Date(t),key=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');days.set(key,(days.get(key)||0)+1)}
  let streak=0;const base=new Date(today.getFullYear(),today.getMonth(),today.getDate());
  for(let i=0;i<366;i++){const d=new Date(base);d.setDate(d.getDate()-i);const key=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');if(!days.has(key)){if(i===0)continue;break}streak++}
  const minutes=anime.reduce((n,a)=>n+(ctx.isMovie(a)?100:24)*ctx.count(a),0);
  const favorites=anime.filter(a=>a.favorite).sort((a,b)=>(Number(b.rating)||0)-(Number(a.rating)||0));
  const top=anime.filter(a=>a.rating!=null&&Number(a.rating)>0).sort((a,b)=>Number(b.rating)-Number(a.rating)).slice(0,5);
  const recent=[...logs].filter(e=>Number.isFinite(Number(e.at))).sort((a,b)=>b.at-a.at).slice(0,6);
  const genres=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,5),maxGenre=genres[0]?.[1]||1;
  const rewatches=anime.reduce((n,a)=>n+(a.rewatches||[]).length,0);
  const badges=[];
  if(anime.length>=10)badges.push(['📚','Collector','10+ anime në bibliotekë']);
  if(anime.filter(a=>a.status==='completed').length>=5)badges.push(['🏁','Finisher','5+ anime të përfunduara']);
  if(favorites.length>=3)badges.push(['💜','Curator','3+ anime të preferuara']);
  if(streak>=3)badges.push(['🔥','On a streak',streak+' ditë aktivitet']);
  if(rewatches>=1)badges.push(['🔁','Rewatch fan','Ke nisur një rishikim']);
  if(!badges.length)badges.push(['🌱','First steps','Historia jote anime po merr formë']);
  return {anime,logs,days,streak,minutes,favorites,top,recent,genres,maxGenre,rewatches,badges};
 }
 const heatDate=new Intl.DateTimeFormat('sq-AL',{day:'numeric',month:'short',year:'numeric'});
 const activityDate=new Intl.DateTimeFormat('sq-AL',{day:'numeric',month:'short'});
 function heatmap(a){
  const now=new Date(),first=new Date(now.getFullYear(),now.getMonth(),now.getDate());first.setDate(first.getDate()-83);
  let total=0,activeDays=0;
  const days=Array.from({length:84},(_,i)=>{const d=new Date(first);d.setDate(first.getDate()+i);const key=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'),n=a.days.get(key)||0,level=Math.min(4,n?Math.max(1,Math.ceil(n/2)):0),label=heatDate.format(d);total+=n;if(n)activeDays++;return {level,label,n}});
  const cells=days.map(({level,label,n})=>`<span class="at-heat at-heat-${level}" title="${esc(label)} · ${n} episode" aria-hidden="true"></span>`).join('');
  const summary=`Aktiviteti i 12 javëve të fundit: ${total} episode në ${activeDays} ditë aktive.`;
  return `<div class="at-heatmap" role="img" aria-label="${esc(summary)}">${cells}</div><ul class="sr-only" aria-label="Aktiviteti sipas ditëve">${days.map(({label,n})=>`<li>${esc(label)}: ${n} episode</li>`).join('')}</ul><div class="at-heat-legend"><span>12 javët e fundit · vetëm episodet me datë</span><span>Pak <i class="at-heat at-heat-0"></i><i class="at-heat at-heat-1"></i><i class="at-heat at-heat-2"></i><i class="at-heat at-heat-3"></i><i class="at-heat at-heat-4"></i> Shumë</span></div>`;
 }
 function statsPage(){
  const a=analytics(),all=a.anime,now=new Date(),currentYear=now.getFullYear(),currentMonth=now.getMonth();
  const startWeek=new Date(currentYear,currentMonth,now.getDate()-(now.getDay()+6)%7).getTime();
  const startMonths=new Date(currentYear,currentMonth-11,1).getTime();
  const days=['Hën','Mar','Mër','Enj','Pre','Sht','Die'].map(label=>({label,n:0}));
  const labels=['Jan','Shk','Mar','Pri','Maj','Qer','Kor','Gus','Sht','Tet','Nën','Dhj'];
  const months=Array.from({length:12},(_,i)=>({label:labels[(currentMonth+1+i)%12],n:0}));
  let week=0,year=0;
  for(const event of a.logs){
   const at=Number(event.at);
   if(!(at>=startMonths&&at<=now.getTime()))continue;
   const date=new Date(at);
   months[11+(date.getFullYear()-currentYear)*12+date.getMonth()-currentMonth].n++;
   if(date.getFullYear()===currentYear)year++;
   if(at>=startWeek){week++;days[(date.getDay()+6)%7].n++}
  }
  const month=months[11].n,goal=Math.max(1,Math.min(200,Number(state().preferences?.weeklyGoal)||10)),progress=Math.min(100,Math.round(week/goal*100));
  const statuses=[['watching','▶ Po shikoj'],['completed','✓ Përfunduar'],['planning','◇ Në listë'],['paused','Ⅱ Në pauzë'],['dropped','× E lënë']];
  const chart=(data,tag)=>{const top=Math.max(1,...data.map(x=>x.n));return '<div class="at-h2-stat-chart" role="img" aria-label="'+esc(tag)+'">'+data.map(x=>'<div><b>'+x.n+'</b><span><i class="'+window.ATHTML.percentClass(Math.max(x.n?7:0,Math.round(x.n/top*100)),'h')+'"></i></span><small>'+esc(x.label)+'</small></div>').join('')+'</div>'};
  return '<section class="at-h2-stats-top"><div><span class="pro-eyebrow">RRUGËTIMI IM</span><h3>📊 Statistikat e mia</h3><p>Progresi dhe aktiviteti personal, në një vend.</p></div><button type="button" class="pro-btn" data-pro-action="profile-tab" data-id="overview">← Profili</button></section>'+
   '<section class="pro-panel at-h2-profile-goal"><div><span class="pro-eyebrow">OBJEKTIVI JAVOR</span><h3>'+week+' / '+goal+' episode</h3><p>'+Math.min(100,progress)+'% e objektivit këtë javë</p><div class="at-h2-meter"><span class="'+window.ATHTML.percentClass(progress,'w')+'"></span></div></div><div class="at-h2-goal-form"><label for="at-profile-goal-input">Episode në javë</label><input id="at-profile-goal-input" type="number" min="1" max="200" step="1" value="'+goal+'"><button type="button" class="pro-btn primary" data-pro-action="profile-goal-save">Ruaj objektivin</button></div></section>'+
   '<div class="at-h2-profile-metrics">'+[['Këtë javë',week],['Këtë muaj',month],['Këtë vit',year],['Gjithsej episode',all.reduce((n,x)=>n+ctx.count(x),0).toLocaleString('sq-AL')],['Ditë radhazi',a.streak],['Orë të përafërta',(a.minutes/60).toFixed(1)+'h']].map(([label,val])=>'<div><span>'+label+'</span><strong>'+val+'</strong></div>').join('')+'</div>'+
   '<div class="at-profile-columns"><section class="pro-panel"><span class="pro-eyebrow">KËTË JAVË</span><h3>7 ditët e javës</h3>'+chart(days,'Episode në ditë')+'</section><section class="pro-panel"><span class="pro-eyebrow">RITMI YT</span><h3>12 muajt e fundit</h3>'+chart(months,'Episode në muaj')+'</section></div>'+
   '<section class="pro-panel"><span class="pro-eyebrow">BIBLIOTEKA IME</span><h3>Shpërndarja sipas statusit</h3><div class="at-h2-status-grid">'+statuses.map(([id,label])=>'<div><span>'+label+'</span><strong>'+all.filter(x=>x.status===id).length+'</strong></div>').join('')+'</div></section>'+
   '<section class="pro-panel"><span class="pro-eyebrow">ZHANRET E MIA</span><h3>Top zhanret</h3><div class="at-profile-genres">'+(a.genres.map(([g,n])=>'<div class="at-genre-row"><div><b>'+esc(g)+'</b><small>'+n+'</small></div><span><i class="'+window.ATHTML.percentClass(Math.round(n/a.maxGenre*100),'w')+'"></i></span></div>').join('')||'<p class="pro-muted">Shto anime për të parë zhanret.</p>')+'</div></section>'+
   '<p class="pro-muted">Aktiviteti bazohet në episodet me datë të ruajtur. Koha është vlerësim 24 min/episod dhe 100 min/film, jo kohë e matur.</p>';
 }
 function goalSave(){
  const val=Number(ctx.el('at-profile-goal-input')?.value);
  if(!Number.isInteger(val)||val<1||val>200){ctx.toast('Objektivi duhet të jetë 1–200 episode në javë.');return}
  const previous=state().preferences;
  state().preferences={...previous,weeklyGoal:val};
  if(!ctx.save()){
   state().preferences=previous;
   ctx.toast('Objektivi nuk u ruajt. Provo përsëri.');return;
  }
  ctx.toast('Objektivi javor u ruajt ✓');ctx.rerender();
 }
 let cachedOverview,period=7;
 function setPeriod(id){
  if(!['7','30','90'].includes(id)||period===Number(id))return;
  period=Number(id);
  cachedOverview=null;
  ctx.rerender();
  ctx.el('profile-period')?.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
 }
 function selectBucket(id){
  const root=ctx.el('trend-plot');
  if(!root)return;
  const button=[...root.querySelectorAll('button')].find(b=>b.dataset.id===id);
  if(!button)return;
  root.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
  button.setAttribute('aria-pressed','true');
  ctx.el('trend-selection').textContent=button.getAttribute('aria-label');
  const link=ctx.el('trend-diary');
  link.hidden=!Number(button.dataset.episodes);
  link.dataset.id=id;
 }
 function plot(buckets){
  const peak=Math.max(...buckets.flatMap(b=>[b.episodes,b.chapters]));
  if(!peak)return '<p>Kur të shënosh një episod ose kapitull, këtu do të shfaqet ritmi yt.</p>';
  const day=d=>Number(d.slice(8))+'/'+Number(d.slice(5,7));
  const label=b=>(b.from===b.until?day(b.from):day(b.from)+' – '+day(b.until))+' · '+b.episodes+' episode · '+b.chapters+' kapituj';
  const key=b=>b.from+'~'+b.until;
  const bar=n=>`<i class="${window.ATHTML.percentClass(n*100/peak,'h')}"${n?'':' hidden'}></i>`;
  const last=buckets.findLast(b=>b.episodes||b.chapters);
  const columns=buckets.map(b=>`<button type="button" data-pro-action="profile-bucket" data-id="${key(b)}" data-episodes="${b.episodes}" aria-pressed="${b===last}" aria-label="${label(b)}">
    <span aria-hidden="true">${bar(b.episodes)}${bar(b.chapters)}</span>${day(b.from)}</button>`).join('');
  return `<div class="trend-key"><span>Episode</span><span>Kapituj</span></div>
   <div id="trend-plot" role="group" aria-label="Zgjidh periudhën në grafik">${columns}</div>
   <div class="trend-details"><output id="trend-selection">${label(last)}</output>
   <button type="button" id="trend-diary" data-pro-action="profile-history-range" data-id="${key(last)}"${last.episodes?'':' hidden'}>Shiko episodet →</button></div>`;
 }
 function comparison(a){
  const {totals,prior,top,buckets}=ctx.profilePeriod(a.logs,state().readingLibrary,period);
  const choices=[7,30,90].map(n=>`<button type="button" aria-pressed="${n===period}" data-pro-action="profile-period" data-id="${n}">${n} ditë</button>`).join('');
  const lines=['Episode','Kapituj','Ditë aktive'].map((name,i)=>{
   const change=totals[i]-prior[i];
   return `<tr><th scope="row">${name}</th><td>${prior[i]}</td><td><strong>${totals[i]}</strong></td><td>${change>0?'+':''}${change}</td></tr>`;
  }).join('');
  const best=top.map(([id,n])=>{
   const title=a.anime.find(x=>x.id===id);
   return title?`<button type="button" data-pro-action="profile-title" data-id="${esc(id)}"><span>${esc(title.title)}</span><b>${n} ep.</b></button>`:'';
  }).join('');
  return `<section class="profile-trend" aria-label="Krahasimi i aktivitetit">
   <div class="trend-header"><h3>Ritmi im</h3><div id="profile-period" role="group" aria-label="Periudha e krahasimit">${choices}</div></div>
   <p>${period} ditët e fundit krahasuar me ${period} ditët para tyre</p>
   ${plot(buckets)}
   <div class="trend-columns"><table aria-label="Shikimi dhe leximi sipas periudhës"><thead><tr><th scope="col">Aktiviteti</th><th scope="col">Më parë</th><th scope="col">Tani</th><th scope="col">Diferenca</th></tr></thead><tbody>${lines}</tbody></table>
   <div class="trend-titles"><h4>Më të shikuarat</h4>${best||'<p>Shëno një episod për ta parë këtu.</p>'}</div></div>
   <div class="trend-links"><button type="button" data-pro-action="profile-history" data-id="${period}">Hap historikun</button><button type="button" data-pro-page="calendar">Kalendari</button></div></section>`;
 }

 function overview(){
  const revision=ctx.revision?.(),minute=Math.floor(Date.now()/60000);
  if(revision!=null&&cachedOverview?.revision===revision&&cachedOverview.minute===minute&&cachedOverview.owner===owner&&cachedOverview.state===state())return cachedOverview.html;
  const a=analytics();

  const metrics=[['📚','Anime',a.anime.length],['▶','Episode',a.anime.reduce((n,x)=>n+ctx.count(x),0)],['✓','Përfunduar',a.anime.filter(x=>x.status==='completed').length],['♥','Të preferuarat',a.favorites.length],['◷','Orë të përafërta',(a.minutes/60).toFixed(1)],['↻','Rewatch',a.rewatches]].map(([i,label,val])=>`<div class="at-profile-stat"><span>${i} ${label}</span><strong>${val}</strong></div>`).join('');
  const favorites=a.favorites.slice(0,5).map(x=>`<div class="at-profile-anime">${poster(x.cover)?`<img src="${esc(poster(x.cover))}" loading="lazy" referrerpolicy="no-referrer" alt="">`:'<span>✦</span>'}<div><strong>${esc(x.title)}</strong><small>${x.rating!=null?'★ '+esc(x.rating)+'/10':'♥ E preferuar'}</small></div></div>`).join('');
  const top=a.top.map((x,i)=>`<div class="at-profile-top"><b>${String(i+1).padStart(2,'0')}</b><span>${esc(x.title)}</span><strong>★ ${esc(x.rating)}/10</strong></div>`).join('');
  const genreBars=a.genres.map(([g,n])=>`<div class="at-genre-row"><div><b>${esc(g)}</b><small>${n}</small></div><span><i class="${window.ATHTML.percentClass(Math.round(n/a.maxGenre*100),'w')}"></i></span></div>`).join('');
  const recent=a.recent.map(e=>{const x=a.anime.find(x=>x.id===e.id),d=new Date(e.at);return `<div class="at-profile-history"><span class="at-history-dot"></span><div><strong>${esc(x?.title||'Anime')}</strong><small>${esc(activityDate.format(d))} · Episodi ${esc(e.n||'—')}</small></div></div>`}).join('');
  const html=`${ctx.profilePeriod?comparison(a):''}<div class="at-profile-stats">${metrics}</div><div class="at-profile-columns"><section class="pro-panel at-profile-activity" tabindex="0" aria-label="Aktiviteti yt"><div class="pro-row"><div><span class="pro-eyebrow">RRUGËTIMI YT</span><h3>Aktiviteti yt</h3></div><div class="at-streak">🔥 ${a.streak} ditë radhazi</div></div>${heatmap(a)}<h3 class="at-subheading">Së fundmi</h3><div class="at-profile-recent">${recent||'<p class="pro-muted">Shëno një episod për të nisur historikun.</p>'}</div></section><section class="pro-panel"><span class="pro-eyebrow">SHIJET E MIA</span><h3>Zhanret e tua</h3><div class="at-profile-genres">${genreBars||'<p class="pro-muted">Shto anime për të zbuluar zhanret e preferuara.</p>'}</div><h3 class="at-subheading">Badges</h3><div class="at-badges">${a.badges.map(([icon,title,desc])=>`<div class="at-badge" title="${esc(desc)}"><b>${icon}</b><span>${esc(title)}</span><small>${esc(desc)}</small></div>`).join('')}</div></section></div><div class="at-profile-columns"><section class="pro-panel"><span class="pro-eyebrow">THE COLLECTION</span><h3>♥ Anime të preferuara</h3><div class="at-profile-favorites">${favorites||'<p class="pro-muted">Shëno anime me zemër për t’i shfaqur këtu.</p>'}</div></section><section class="pro-panel"><span class="pro-eyebrow">PERSONAL PICKS</span><h3>Top 5 sipas vlerësimeve të tua</h3><div class="at-profile-top-list">${top||'<p class="pro-muted">Vlerëso disa anime për të krijuar Top 5.</p>'}</div></section></div><p class="pro-muted">Koha është vlerësim 24 min/episod dhe 100 min/film. Aktiviteti bazohet te historiku me datë; nuk shpiken shënimet e vjetra.</p>`;
  cachedOverview={revision,minute,owner,state:state(),html};
  return html;
 }
 function render(){
  captureDraft();renderedOwner=owner;
  const p=tab==='settings'?{...(profile||{}),...(draft||{})}:profile||{},avatar=window.ATAvatar.safeURL(p.avatar_url),handle=p.handle?'@'+p.handle:'Përcakto username',name=p.display_name||ctx.accountName();
  const joined=dateLabel(p.created_at),status=p.is_public?'🌐 Profil publik':'🔒 Privat',social=ctx.socialCounts?.()||{accepted:0,pending:0,outgoing:0};
  const nav=`<div class="at-profile-tabs" role="group" aria-label="Seksionet e profilit"><button type="button" data-pro-action="profile-tab" data-id="overview" class="${tab==='overview'?'active':''}" aria-pressed="${tab==='overview'}">✦ Përmbledhje</button><button type="button" data-pro-action="profile-tab" data-id="stats" class="${tab==='stats'?'active':''}" aria-pressed="${tab==='stats'}">▥ Statistikat e mia</button><button type="button" data-pro-action="profile-tab" data-id="settings" class="${tab==='settings'?'active':''}" aria-pressed="${tab==='settings'}">⚙ Ndrysho profilin</button><button type="button" class="at11-friend-tab" data-pro-page="friends">♧ Miqtë</button></div>`;
  const header=`<header class="at-profile-header"><div class="at-profile-banner"><span class="pro-eyebrow">Profili im · AnimeTrack</span><span class="at-profile-privacy">${status}</span></div><div class="at-profile-identity"><div class="at-profile-avatar">${avatar?`<img src="${esc(avatar)}" alt="Foto profili" referrerpolicy="no-referrer">`:esc(p.avatar_emoji||'🎌')}</div><div class="at-profile-person"><h2>${esc(name)}</h2><span>${esc(handle)}</span><p>${esc(p.bio||'Çdo anime që shikon është pjesë e historisë tënde.')}</p><div class="at-profile-bits"><span>${joined?'✦ Anëtar që nga '+esc(joined):'✦ Historia jote anime'} </span><span>• ${Math.min(450,state().anime.length)} anime në bibliotekë</span></div></div><div class="at-profile-top-actions">${profile?'<button class="pro-btn" data-pro-action="profile-share">↗ Kopjo linkun</button>':''}<button class="pro-btn primary" data-pro-action="profile-tab" data-id="${tab==='overview'?'settings':'overview'}">${tab==='overview'?'Ndrysho profilin':'Shiko profilin'}</button></div></div></header>`;
  const socialStrip=`<section class="at11-profile-social" aria-label="Komuniteti"><button type="button" data-pro-page="friends"><strong>${social.accepted}</strong><span>Miq</span></button><button type="button" data-pro-page="friends"><strong>${social.pending}</strong><span>Kërkesa</span></button><button type="button" data-pro-page="friends"><strong>${social.outgoing}</strong><span>Në pritje</span></button><button type="button" class="at11-find-friends" data-pro-page="friends"><strong>＋</strong><span>Gjej shokë</span></button></section>`;
  const settings=tab==='settings'&&`<section class="pro-panel at-profile-settings"><div><span class="pro-eyebrow">PROFILI IM</span><h3>Personalizo profilin</h3><p class="pro-muted">Ndryshimet ruhen në llogarinë tënde. Biblioteka dhe historiku nuk preken.</p></div>${!user()?'<p class="pro-empty">Hyr në llogari për të ruajtur një profil publik ose privat.</p>':''}<div class="at-settings-grid"><label class="pro-field">Emri i përdoruesit<input class="pro-input" id="pro-handle" maxlength="24" autocomplete="off" placeholder="animefan01" value="${esc(p.handle||'')}"></label><label class="pro-field">Emri publik<input class="pro-input" id="pro-name" maxlength="40" value="${esc(p.display_name||ctx.accountName())}"></label><label class="pro-field">Avatar emoji<input class="pro-input" id="pro-avatar" maxlength="12" value="${esc(p.avatar_emoji||'🎌')}"></label><label class="pro-field">Foto profili · hapësira e AnimeTrack<input class="pro-input" id="pro-avatar-url" type="url" maxlength="500" placeholder="URL nga Supabase Storage i AnimeTrack" value="${esc(p.avatar_url||'')}"></label><label class="pro-field at-full">Bio<textarea class="pro-textarea" id="pro-bio" maxlength="280">${esc(p.bio||'')}</textarea></label></div><label class="at-privacy-setting"><input type="checkbox" id="pro-public" ${p.is_public?'checked':''}><span><strong>Bëje profilin publik</strong><small>Vetëm kur e aktivizon ti. Miqtë e pranuar mund të shohin përmbledhjen edhe në profil privat.</small></span></label><label class="at-privacy-setting"><input type="checkbox" id="at116-share-activity" ${state().preferences?.shareFriendActivity&&!p.is_public?'checked':''} ${p.is_public?'disabled':''}><span><strong>Ndaj aktivitetin e fundit me miqtë</strong><small>Joaktiv si parazgjedhje. Vetëm për profile private dhe miqtë e pranuar; çaktivizohet kur profili bëhet publik.</small></span></label><p class="pro-muted">Nuk publikohen emaili, shënimet private apo fjalëkalimet.</p><div class="pro-actions"><a class="pro-btn" href="/install.html">📱 Instalo AnimeTrack · iPhone / Android</a><button class="pro-btn" data-pro-action="account-open">Llogaria dhe të dhënat</button><button class="pro-btn primary" data-pro-action="profile-save" ${!user()?'disabled':''}>✓ Ruaj ndryshimet</button><button class="pro-btn" data-pro-action="profile-tab" data-id="overview">Kthehu te përmbledhja</button></div></section>`;
  return header+nav+socialStrip+(tab==='settings'?settings:tab==='stats'?statsPage():overview());
 }
 function setTab(next){if(!['overview','settings','stats'].includes(next))return;captureDraft();tab=next;ctx.rerender()}
 async function save(){
  if(!user()){ctx.toast('Hyr në llogari për të ruajtur profilin.');return}
  const handle=String(ctx.el('pro-handle')?.value||'').trim().toLowerCase(),name=String(ctx.el('pro-name')?.value||'').trim(),bio=String(ctx.el('pro-bio')?.value||'').trim(),avatar=String(ctx.el('pro-avatar')?.value||'🎌').trim()||'🎌',avatar_url=String(ctx.el('pro-avatar-url')?.value||'').trim(),is_public=!!ctx.el('pro-public')?.checked;
  if(!/^[a-z0-9_]{3,24}$/.test(handle)){ctx.toast('Emri i përdoruesit: 3–24 shkronja të vogla, numra ose _.');return}
  if(!name||name.length>40){ctx.toast('Emri duhet të ketë 1–40 karaktere.');return}
  if(avatar_url&&!window.ATAvatar.safeURL(avatar_url)){ctx.toast('Përdor një foto nga hapësira e AnimeTrack ose zgjidh një emoji.');return}
  const priorShare=state().preferences?.shareFriendActivity===true,newShare=!is_public&&!!ctx.el('at116-share-activity')?.checked;
  state().preferences=state().preferences||{};state().preferences.shareFriendActivity=newShare;
  const id=user().id,ticket=++revision;
  const row={user_id:id,handle,display_name:name,bio:bio.slice(0,280),avatar_emoji:avatar.slice(0,12),avatar_url:avatar_url.slice(0,500),is_public,snapshot:snapshot(is_public),updated_at:new Date().toISOString()};
  const r=await client().from('anime_profiles').upsert(row,{onConflict:'user_id'}).select('user_id,handle,display_name,bio,avatar_emoji,avatar_url,is_public,snapshot,created_at').single();
  if(String(user()?.id||'')!==id||ticket!==revision)return;
  if(r.error){state().preferences.shareFriendActivity=priorShare;throw r.error}
  revision++;profile={...(profile||{}),...row,...(r.data||{})};cacheWrite(profile);draft=null;
  if(newShare!==priorShare&&!ctx.save()){state().preferences.shareFriendActivity=priorShare;ctx.toast('Preferenca e privatësisë nuk u ruajt lokalisht.');return}
  tab='overview';ctx.toast('Profili u ruajt në cloud ✓');ctx.rerender();
 }
 function scheduleSnapshot(){
  if(!profile||!user())return;clearTimeout(timer);const id=user().id;
  timer=setTimeout(async()=>{if(user()?.id!==id||profile?.user_id!==id)return;try{await client().from('anime_profiles').update({snapshot:snapshot(),updated_at:new Date().toISOString()}).eq('user_id',id)}catch(e){console.warn('Snapshot sync',e)}},2200);
 }
 async function share(){if(!profile)return;try{await navigator.clipboard.writeText(location.origin+'/?profile='+encodeURIComponent(profile.handle));ctx.toast('Linku i profilit u kopjua ✓')}catch{ctx.toast('Kopjimi dështoi.')}}
 return {load,render,save,share,scheduleSnapshot,snapshot,get:()=>profile,setTab,setPeriod,selectBucket,goalSave};
};

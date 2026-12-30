/* AnimeTrack 12.15: Anime, TV and Movies are first-class entries in the same library. */
window.ATUnified119=(()=>{
 let media='all',owner='',last=null,installed=false;
 const $=id=>document.getElementById(id);
 const seen=a=>(a.seasons||[]).reduce((n,s)=>n+(s.watched||[]).length,0);
 const total=a=>(a.seasons||[]).reduce((n,s)=>n+(Number(s.total)||0),0);
 const percent=a=>total(a)?Math.round(seen(a)/total(a)*100):0;
 function selection(uid){
  if(uid&&owner!==uid){owner=uid;media='all'}
  return media;
 }
 function render(state,opts={}){
  const counts=opts.totals;
  if(!counts)return;
  last=true;
  selection(opts.owner);
  document.querySelectorAll('[data-media-filter]').forEach(b=>{
   const key=b.dataset.mediaFilter,on=key===media;
   b.classList.toggle('active',on);
   b.setAttribute('aria-pressed',String(on));
   const counter=b.querySelector('[data-at119-count]');
   if(counter)counter.textContent=counts[key]||0;
  });
  const title=$('library-title');
  if(title)title.textContent=opts.filter==='waiting'?'Në pritje të sezonit të ri':({movies:'Filma',favorites:'Të preferuarat',genres:'Sipas zhanrit',watching:'Po shikoj',completed:'Të përfunduara',planning:'Në plan',paused:'Në pauzë',dropped:'Të lëna'})[opts.filter]||'Biblioteka ime';
  const sub=$('library-subtitle');
  if(sub)sub.textContent=opts.total+' tituj · '+({all:'Anime · Seriale TV · Filma',anime:'Anime',tv:'Seriale TV',movie:'Filma'})[media];
 }
 function mount(){if(installed)return;installed=true;document.addEventListener('click',e=>{const b=e.target.closest('[data-media-filter]');if(!b)return;media=b.dataset.mediaFilter;if(last)window.dispatchEvent(new CustomEvent('at119-library-filter',{detail:media}))})}
 return {render,mount,setSelection:value=>{if(['all','anime','tv','movie'].includes(value))media=value},selection,seen,total,percent};
})();
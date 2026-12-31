import {test,expect} from '@playwright/test';
import assert from 'node:assert/strict';
test('desktop regression',async({browser},testInfo)=>{
 test.skip(!testInfo.project.name.startsWith('desktop'));
 const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
 const page=await context.newPage(),errors=[];
 page.setDefaultTimeout(8500);
 page.on('pageerror',e=>errors.push(e.message));
 const fixture={
  anime:Array.from({length:8},(_,i)=>({
   id:'demo'+i,title:i===7?'Mystery Series 7':'Series '+i,genre:i===7?'Mystery':'Action',status:'watching',
   total:12,watched:[1,2],cover:'',updatedAt:new Date().toISOString(),
   seasons:[{id:'season'+i,title:'Season 1',total:12,watched:[1,2],episodes:[{number:3,title:'Released demo episode',airedAt:new Date(Date.now()-60*60000).toISOString()},{number:4,title:'Future demo episode',airedAt:new Date(Date.now()+90*60000).toISOString()}],releaseStatus:'FINISHED'}]
  })),history:[{eventId:'desktop-diary-1',id:'demo0',seasonId:'season0',episode:1,action:'watched',date:new Date(Date.now()-2*60*60*1000).toISOString(),diaryNote:'',diaryRating:null}],preferences:{weeklyGoal:10,notificationRead:[]}
 };
 const stub='(()=>{const payload='+JSON.stringify(fixture)+';const chain=table=>{const q={};for(const name of ["select","eq","order","limit","in","not","or","insert","upsert","update","delete","range","neq","gte","lte","contains"])q[name]=()=>q;q.update=()=>{if(table==="anime_libraries"&&window.holdWrite)q.maybeSingle=()=>new Promise(resolve=>{window.finishWrite=()=>resolve({data:{updated_at:new Date().toISOString()},error:null})});return q};q.maybeSingle=async()=>({data:table==="anime_libraries"?{payload,updated_at:new Date().toISOString()}:null,error:null});q.single=q.maybeSingle;q.then=(yes,no)=>Promise.resolve({data:[],error:null}).then(yes,no);return q;};window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{id:"desktop-demo",email:"demo@example.com"}}},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},from:chain,rpc:()=>chain("rpc")})};})();';
 await page.route('**/assets/supabase-client.*.js',route=>route.fulfill({status:200,contentType:'application/javascript',body:stub+'\nexport default window.supabase.createClient;'}));
 const seasonalMedia=[
  {id:12801,idMal:12801,title:{romaji:'Parallel World',english:'Parallel World'},episodes:12,averageScore:83,format:'TV',genres:['Action','Fantasy'],description:'A new world.',coverImage:{large:''},siteUrl:'https://anilist.co/anime/12801',seasonYear:2026,startDate:{year:2026,month:9,day:3},tags:[{name:'Isekai',rank:95,isMediaSpoiler:false,isGeneralSpoiler:false}]},
  {id:12802,idMal:12802,title:{romaji:'Hidden Truth',english:'Hidden Truth'},episodes:12,averageScore:81,format:'TV',genres:['Drama','Mystery'],description:'A mystery.',coverImage:{large:''},siteUrl:'https://anilist.co/anime/12802',seasonYear:2026,startDate:{year:2026,month:9,day:3},tags:[{name:'Thriller',rank:86,isMediaSpoiler:false,isGeneralSpoiler:false},{name:'Secret culprit',rank:100,isMediaSpoiler:true,isGeneralSpoiler:false}]},
  {id:12803,idMal:12803,title:{romaji:'Sweet Days',english:'Sweet Days'},episodes:1,averageScore:75,format:'MOVIE',genres:['Romance','Slice of Life'],description:'A romance.',coverImage:{large:''},siteUrl:'https://anilist.co/anime/12803',seasonYear:2026,startDate:{year:2026,month:9,day:5},tags:[]}
 ];
 await page.route('https://graphql.anilist.co',route=>{const query=String(route.request().postDataJSON()?.query||'');const media=query.includes('$season:MediaSeason')?seasonalMedia:[];return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{Page:{media,pageInfo:{hasNextPage:false}}}})});});
 await page.route('https://api.tvmaze.com/search/shows?q=*',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{score:1,show:{id:777,name:'Dexter',premiered:'2006-10-01',genres:['Drama'],image:null,url:'https://www.tvmaze.com/shows/777/dexter'}}])}));
 await page.route('https://api.tvmaze.com/shows/777',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:777,name:'Dexter',status:'Ended',premiered:'2006-10-01',runtime:55,genres:['Drama'],rating:{average:8.6},image:null,url:'https://www.tvmaze.com/shows/777/dexter'})}));
 await page.route('https://api.tvmaze.com/shows/777/episodes',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{id:7771,season:1,number:1,name:'Dexter',airdate:'2006-10-01',runtime:55}])}));
 await page.route('https://api.tvmaze.com/shows/777/cast',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{person:{id:1,name:'Michael C. Hall',image:{medium:'https://example.com/mch.jpg'},url:'https://www.tvmaze.com/people/1/michael-c-hall'},character:{name:'Dexter Morgan'}}])}));
 await page.route('https://api.tvmaze.com/shows/777/crew',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{type:'Creator',person:{id:2,name:'James Manos Jr.',image:null,url:'https://www.tvmaze.com/people/2/james'}}])}));
 await page.route('https://api.tvmaze.com/people/1',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:1,name:'Michael C. Hall',birthday:'1971-02-01',gender:'Male',country:{name:'United States'},image:{medium:'https://example.com/mch.jpg'},url:'https://www.tvmaze.com/people/1/michael-c-hall'})}));
 await page.route('https://api.tvmaze.com/people/1/castcredits?*',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{_embedded:{show:{id:778,name:'Six Feet Under',premiered:'2001-06-03',genres:['Drama'],image:null,rating:{average:8.4},url:'https://www.tvmaze.com/shows/778/six-feet-under'},character:{name:'David Fisher'}}}])}));
 await page.route('https://api.tvmaze.com/people/1/crewcredits?*',route=>route.fulfill({status:200,contentType:'application/json',body:'[]'}));
 await page.route('https://api.tvmaze.com/shows/778',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:778,name:'Six Feet Under',premiered:'2001-06-03',genres:['Drama'],image:null,url:'https://www.tvmaze.com/shows/778/six-feet-under'})}));
 await page.route('https://api.tvmaze.com/shows/778/episodes',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{id:7781,season:1,number:1,name:'Pilot',airdate:'2001-06-03',runtime:55}])}));
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await page.locator('#at-home-lineup .at-h2-lineup-card').first().waitFor();
 assert.equal(await page.locator('#at-home-lineup .at-h2-lineup-card').count(),6);
 await page.keyboard.press('Control+k');
 assert(await page.locator('#at124-command').isVisible(),'Ctrl K opens command search');
 await page.locator('#at124-command-input').fill('Mystery Series 7');
 assert.match(await page.locator('#at124-command-results').innerText(),/Mystery Series 7/);
 await page.keyboard.press('Enter');
 assert(await page.locator('#detail-modal').isVisible(),'Enter opens the selected library title');
 await page.locator('#detail-modal [data-close="detail-modal"]').first().click();
 assert(await page.locator('#at124-command').isHidden(),'Command palette closes after selection');
 console.log('COMMAND_DESKTOP_PASS');
 // 12.8 seasonal catalog: real genre tags, source-backed filters and normal add actions.
 await page.locator('#explore-nav').click();
 await page.locator('#seasons-nav').click();
 await page.locator('#season-catalog-grid .seasonal-tile').first().waitFor({timeout:10000});
 assert.equal(await page.locator('#season-catalog-grid .seasonal-tile').count(),3);
 await page.locator('[data-at128-genre="Thriller"]').click();
 await expect(page.locator('#season-catalog-grid .seasonal-tile')).toHaveCount(1);
 assert.match(await page.locator('#season-catalog-grid').innerText(),/Hidden Truth/);
 assert.doesNotMatch(await page.locator('#season-catalog-grid').innerText(),/Parallel World/);
 await page.locator('[data-at128-genre="Isekai"]').click();
 assert.match(await page.locator('#season-catalog-grid').innerText(),/Parallel World/);
 await expect(page.locator('#season-catalog-grid .seasonal-tile')).toHaveCount(1);
 await page.locator('[data-at128-genre="all"]').click();
 await page.locator('#season-genre-search').fill('Sweet Days');
 await expect(page.locator('#season-catalog-grid .seasonal-tile')).toHaveCount(1);
 await page.locator('#season-filter-reset').click();
 assert.equal(await page.locator('#season-catalog-grid .seasonal-tile').count(),3);
 assert.equal(await page.locator('[data-at128-genre="all"]').getAttribute('aria-pressed'),'true');
 await page.locator('#home-nav').click();
 console.log('SEASONAL_DESKTOP_PASS',JSON.stringify({results:3,genres:['Thriller','Isekai'],reset:true}));

 await expect(page.locator('#at-iphone-feed > *')).toHaveCount(0);
 assert(await page.locator('#at-iphone-feed').isHidden(),'Phone feed must not replace PC Home');
 await page.locator('[data-home-action="more-watching"]').click();
 await expect(page.locator('#at-home-lineup .at-h2-lineup-card')).toHaveCount(8);
 await page.locator('#at-pc-watch-search').fill('Mystery');
 await page.waitForFunction(()=>document.querySelectorAll('#at-home-lineup .at-h2-lineup-card').length===1,null,{timeout:15000}).catch(async err=>{console.error('DESKTOP_SEARCH_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({query:document.querySelector('#at-pc-watch-search')?.value,cards:[...document.querySelectorAll('#at-home-lineup .at-h2-lineup-card')].map(x=>x.innerText.slice(0,80)),view:document.querySelector('#home-view')?.className}))));throw err});
 assert.equal(await page.locator('#at-home-lineup .at-h2-lineup-card').count(),1);
 assert.match(await page.locator('#at-home-lineup').innerText(),/Mystery Series 7/);
 assert.equal(await page.locator('#at-pc-watch-search').inputValue(),'Mystery');
 // Publish the scheduled fourth episode before testing advance and undo.
 await page.evaluate(()=>{const ep=window.ATMobile113.state().anime.find(a=>a.id==='demo7').seasons[0].episodes.find(e=>e.number===4);ep.airedAt=new Date(Date.now()-60000).toISOString()});
 await page.locator('[data-home-action="advance-next"][data-id="demo7"]').click();
 assert.match(await page.locator('#at-home-lineup').innerText(),/S1 · EP 4/);
 await page.locator('#episode-detail-modal .release-feedback > button').click();
 await expect(page.locator('#episode-detail-modal')).toBeHidden();
 await expect(page.locator('#at-home-lineup')).toContainText('S1 · EP 3');
 await page.evaluate(()=>{window.__atOriginalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).startsWith('animetrack_user_'))throw new DOMException('quota exceeded','QuotaExceededError');return window.__atOriginalSetItem.call(this,k,v)}});
 await page.evaluate(()=>document.querySelector('[data-home-action="advance-next"][data-id="demo7"]')?.click());
 await page.locator('#at128-storage-warning').waitFor({state:'visible',timeout:8000});
 assert.match(await page.locator('#at-home-lineup').innerText(),/S1 · EP 3/,'failed storage should not advance progress');
 await page.evaluate(()=>{Storage.prototype.setItem=window.__atOriginalSetItem;delete window.__atOriginalSetItem});
 const recoverPanel=page.locator('#at128-storage-warning');
 if(await recoverPanel.isVisible())await page.evaluate(()=>document.querySelector('#at128-storage-warning [data-at128-retry]')?.click());
 await recoverPanel.waitFor({state:'hidden',timeout:10000});
 assert(await recoverPanel.isHidden(),'quota recovery must clear once browser storage accepts writes again');
 // 12.10 Jikan filler remains a viewing-independent yellow tag.
 await page.route('https://api.jikan.moe/v4/anime/20/episodes?page=1',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:[
  {mal_id:1,title:'Pilot',filler:false,recap:false},
  {mal_id:2,title:'Main story',filler:false,recap:false},
  {mal_id:3,title:'Training sidestory',filler:true,recap:false},
  {mal_id:4,title:'Return to canon',filler:false,recap:false},
  ...Array.from({length:8},(_,i)=>({mal_id:i+5,title:'Story episode '+(i+5),filler:false,recap:false}))
 ],pagination:{has_next_page:false}})}));
 await page.route('https://api.jikan.moe/v4/anime/20/episodes/3',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{mal_id:3,title:'Training sidestory',filler:true,recap:false,synopsis:'Bonus story'}})}));
 await page.evaluate(()=>{const a=window.ATMobile113.state().anime.find(x=>x.id==='demo7');a.seasons[0].malId='20';a.seasons[0].loadedPages=[1];a.seasons[0].episodes.push({number:3,title:'Cached episode, classification unknown',filler:false,recap:false});});
 await page.locator('#at-home-lineup .at-h2-lineup-name[data-id="demo7"]').click();
 assert(await page.locator('#detail-modal').isVisible(),'Anime detail should open');
 assert.equal(await page.locator('#detail-body .at108-franchise').count(),0,'Franchise Hub must be absent');
 assert(await page.locator('#detail-body .at131-franchise').isVisible(),'Release timeline is the single visible season selector');assert(await page.locator('#detail-body .season-scroller').isHidden(),'Legacy duplicate selector is hidden');
 assert.equal(await page.locator('#detail-body .season-tab').count(),1);
 await page.locator('#detail-body .ep-article.at1210-filler').waitFor({state:'visible',timeout:10000});
 assert.match(await page.locator('#detail-body .ep-article.at1210-filler').innerText(),/FILLER/);
 assert.equal(await page.evaluate(()=>window.ATMobile113.state().anime.find(a=>a.id==='demo7').seasons[0].fillerPagesChecked.includes(1)),true,'previously cached episode page is backfilled exactly once');
 assert.equal(await page.locator('#detail-body .ep-article.at1210-filler .ep-toggle-btn').getAttribute('aria-pressed'),'false');
 assert.equal(await page.evaluate(()=>window.ATMobile113.state().anime.find(a=>a.id==='demo7').seasons[0].watched.length),2,'metadata cannot change watched progress');
 await page.locator('#detail-body .ep-info-btn[data-episode-number="3"]').click();
 await page.locator('.episode-card-more summary').click();
 assert(await page.locator('#episode-detail-modal .at1210-chip.filler').isVisible(),'episode details show filler');
 await page.locator('#episode-detail-modal [data-filler-manual]').selectOption('normal');
 assert.equal(await page.locator('#episode-detail-modal .at1210-chip.filler').count(),0,'manual override clears filler inside active detail');
 assert.equal(await page.evaluate(()=>window.ATMobile113.state().anime.find(a=>a.id==='demo7').seasons[0].episodes.find(e=>e.number===3).fillerManual),false,'manual override persists');
 await page.locator('#episode-detail-modal [data-filler-manual]').selectOption('auto');
 assert.equal(await page.locator('#episode-detail-modal .at1210-chip.filler').count(),1,'restoring Jikan status restores filler badge');
 assert.equal(await page.evaluate(()=>window.ATMobile113.state().anime.find(a=>a.id==='demo7').seasons[0].episodes.find(e=>e.number===3).fillerManual),null);
 await page.locator('#episode-detail-modal [data-close="episode-detail-modal"]').click();
 console.log('FILLER_DESKTOP_PASS',JSON.stringify({filler:3,watchedIntact:true,manualOverride:true}));

 await page.locator('#at-home-lineup .at-h2-lineup-name[data-id="demo7"]').click();
 await page.locator('#detail-body .ep-article.at1210-filler').waitFor({state:'visible'});
 await page.locator('#detail-body .ep-info-btn').first().click();
 assert(await page.locator('#episode-detail-modal').isVisible(),'Episode Hub should open');
 await page.locator('.episode-card-more summary').click();
 assert(await page.locator('#ep-detail-body .at108-episode-head').isVisible());
 await page.locator('#ep-detail-body [data-journey-action="tab"][data-tab="discussion"]').click();
 assert.equal(await page.locator('#ep-detail-body').getAttribute('data-at108-tab'),'discussion');
 assert(await page.locator('#ep-detail-body .v98-discussion').isVisible(),'Discussion should be visible');
 await page.locator('#ep-detail-body [data-journey-action="tab"][data-tab="episode"]').click();
 assert.equal(await page.locator('#ep-detail-body').getAttribute('data-at108-tab'),'episode');
 await page.locator('#episode-detail-modal [data-close="episode-detail-modal"]').click();
 await page.locator('#library-nav').click();
 await page.locator('#pro-nav-collections').click();
 assert(await page.locator('#pro-content .at110-page').isVisible(),'My Lists should open');
 await page.locator('#at110-new-list').fill('My Weekend List');
 await page.locator('#at110-create-form button[type="submit"]').click();
 try{await page.locator('.at110-list-top').waitFor({state:'visible',timeout:2500})}
 catch(err){console.log('FILLER_COLLECTION_DIAGNOSTIC',JSON.stringify(await page.evaluate(()=>({proView:document.querySelector('#pro-view')?.className,proText:document.querySelector('#pro-content')?.innerText.slice(0,650),input:document.querySelector('#at110-new-list')?.value,notice:document.querySelector('#toast')?.innerText,lists:window.ATMobile113.state().preferences.customLists,cloud:document.querySelector('#account-sync-pill')?.textContent}))));throw err}
 assert.match(await page.locator('.at110-list-top').innerText(),/My Weekend List/);
 await page.locator('[data-pro-action="collection-toggle"][data-id="demo7"]').first().click();
 assert.match(await page.locator('.at110-list-top').innerText(),/1 anime/);
 await page.locator('[data-pro-action="collection-back"]').click();
 assert(await page.locator('#library-view').isVisible(),'Back to library works');
 assert(await page.locator('#at110-open-lists').isVisible(),'Library offers My Lists shortcut');

 await page.locator('#pro-nav-diary').click();
 await page.locator('#pro-nav-calendar').click();
 assert(await page.locator('#pro-view').isVisible(),'Calendar should open');
 await page.locator('#personal-reminders > summary').click();
 assert(await page.locator('#pro-content .at109-smart-week').isVisible(),'Desktop personal weekly calendar should render');
 assert.match(await page.locator('#pro-content .at109-smart-week').innerText(),/Kjo javë për ty/);
 await page.locator('#at109-default-lead').selectOption('10');
 assert.equal(await page.locator('#at109-default-lead').inputValue(),'10');
 assert(await page.locator('[data-smart-reminder]').count()>0,'Desktop per-event reminder must be available');
 await page.locator('[data-smart-reminder]').first().selectOption('30');
 assert.equal(await page.locator('[data-smart-reminder]').first().inputValue(),'30');
 // 13.2: Personal Diary uses the same dated watch history.
 await page.locator('#pro-nav-diary').click();
 await page.locator('#pro-content .at132-diary').waitFor({state:'visible',timeout:3000});
 assert(await page.locator('#pro-content [data-pro-action="diary-edit"]').count()>0,'Desktop Diary should render editable watch entries');
 const diaryBefore=await page.locator('#pro-content .at132-entry').count();
 await page.locator('#pro-content [data-pro-action="diary-edit"]').first().click();
 await page.locator('#at132-diary-dialog').waitFor({state:'visible',timeout:3000});
 await page.locator('#at132-diary-note').fill('Desktop diary smoke note');
 await page.locator('#at132-diary-rating').selectOption('8.5');
 await page.locator('#at132-diary-form button[type="submit"]').click();
 await page.locator('#at132-diary-dialog').waitFor({state:'hidden',timeout:3000});
 assert.equal(await page.locator('#pro-content .at132-entry').count(),diaryBefore);
 assert.match(await page.locator('#pro-content .at132-entry').first().innerText(),/Desktop diary smoke note/);
 console.log('DIARY_DESKTOP_PASS',JSON.stringify({entries:diaryBefore,rating:8.5}));
 // 13.5: Live provider sync settings render without exposing stored tokens.
 await page.locator('#pro-nav-profile').click();
 await page.locator('[data-product-action="settings"]').click();
 await page.locator('#product-advanced > details > summary').click();
 await page.locator('[data-product-action="external-sync"]').click();
 await page.locator('#pro-content .at135-page').waitFor({state:'visible',timeout:3000});
 assert(await page.locator('#at135-anilist').isVisible(),'AniList sync card renders');
 assert(await page.locator('#at135-mal').isVisible(),'MAL sync card renders');
 assert.equal(await page.locator('#at135-anilist [data-at135-token]').getAttribute('type'),'password');
 assert.equal(await page.locator('#at135-auto').isChecked(),false);
 assert.match(await page.locator('#pro-content .at135-security').innerText(),/token/i);
 console.log('LIVE_SYNC_DESKTOP_PASS');
 // 12.9: Desktop Wrapped and Trophy Room.
 await page.locator('#pro-nav-diary').click();
 await page.locator('#pro-nav-wrapped').click();
 assert(await page.locator('#pro-content .at129-wrapped').isVisible(),'Wrapped 12.9 renders on desktop');
 assert.match(await page.locator('#pro-content .at129-hero').innerText(),/Historia jote/);
 assert.equal(await page.locator('#pro-content .at129-badge').count(),29,'Expanded achievement collection renders');
 await page.locator('[data-pro-action="wrapped-all"]').click();
 assert.equal(await page.locator('[data-pro-action="wrapped-all"]').getAttribute('aria-pressed'),'true');
 await page.locator('[data-pro-action="wrapped-scope"][data-id="tv"]').click();
 assert.equal(await page.locator('[data-pro-action="wrapped-scope"][data-id="tv"]').getAttribute('aria-pressed'),'true');
 await page.locator('[data-pro-action="wrapped-badges"][data-id="unlocked"]').click();
 assert.equal(await page.locator('.at129-badge.locked').count(),0,'Unlocked view excludes locked trophies');
 console.log('WRAPPED_DESKTOP_PASS',JSON.stringify({badgeCount:29,period:'all',scope:'tv'}));
 await page.locator('#library-nav').click();
 assert.equal(await page.locator('#at113-library-head h2').innerText(),'Biblioteka ime');
 await page.locator('#explore-nav').click();
 await page.locator('#global-search').fill('Dexter');
 await page.locator('.at120-tv-result [data-tv-search-preview="777"]').first().waitFor({timeout:12000});
 await page.locator('.at120-tv-result [data-tv-search-preview="777"]').first().click();
 await page.locator('#detail-modal.show').waitFor({timeout:12000});
 assert.match(await page.locator('#detail-body').innerText(),/Dexter/);
 assert(await page.locator('#detail-body .at120-preview-season').count()>0,'TV preview has season overview');
 await page.locator('#detail-body [data-tv-unified-add="watching"]').click();
 assert(await page.locator('#detail-body .season-tab').count()>0,'TV has native season tabs');
 await page.locator('#detail-body .product-secondary').filter({has:page.locator('.at134-rich')}).locator('summary').click();
 await page.locator('#detail-body .at134-rich').waitFor({state:'visible',timeout:10000});
 await page.locator('#detail-body .at134-person-card[data-provider="tvmaze"][data-at134-person="1"]').waitFor({state:'visible',timeout:10000});
 assert.match(await page.locator('#detail-body .at134-rich').innerText(),/Michael C\. Hall/,'Rich Details shows TV cast');
 await page.locator('#detail-body .at134-person-card[data-provider="tvmaze"][data-at134-person="1"]').click();
 await page.locator('#at134-person-dialog').waitFor({state:'visible',timeout:10000});
 assert.match(await page.locator('#at134-person-dialog').innerText(),/Michael C\. Hall/);
 assert.match(await page.locator('#at134-person-dialog').innerText(),/Six Feet Under/,'Person profile shows other credits');
 await page.locator('#at134-person-dialog .at134-work').first().click();
 await page.locator('#detail-modal.show').waitFor({timeout:12000});
 assert.match(await page.locator('#detail-body').innerText(),/Six Feet Under/,'Clicking a cast credit opens the related title inside AnimeTrack');
 assert(await page.locator('#detail-body .at120-preview-season').count()>0,'Related TV work opens as normal AnimeTrack preview');
 await page.locator('#detail-modal [data-close="detail-modal"]').click();
 // 12.5: anime and TV share the same first-premiere-year ordering.
 await page.evaluate(()=>{
  const entries=window.ATMobile113.state().anime;
  // Control all years in the test fixture, avoiding unrelated 2026 demo cards.
  for(const item of entries.filter(a=>a.id.startsWith('demo'))){item.year=null;for(const season of item.seasons||[]){season.year=null;season.releaseStart='';season.episodes=[]}}
  entries.find(a=>a.id==='demo0').year=1999;
  entries.find(a=>a.id==='demo1').year=2025;
 });
 await page.locator('#library-nav').click();
 await page.locator('#sort').evaluate(el=>{el.value='year-new';el.dispatchEvent(new Event('change',{bubbles:true}))});
 let rows=await page.locator('#anime-grid .anime-card').evaluateAll(cards=>cards.filter(x=>!x.hidden).map(x=>({year:x.dataset.releaseYear,media:x.dataset.media})));
 assert.deepEqual(rows.slice(0,3).map(x=>x.year),['2025','2006','1999'],'newest premiere year first, TV and anime mixed');
 assert.equal(rows.at(-1).year,'','titles without a premiere date remain last');
 assert(await page.locator('#at125-sort-hint').isVisible(),'year-sort rule is explained');
 await page.locator('#sort').evaluate(el=>{el.value='year-old';el.dispatchEvent(new Event('change',{bubbles:true}))});
 rows=await page.locator('#anime-grid .anime-card').evaluateAll(cards=>cards.filter(x=>!x.hidden).map(x=>({year:x.dataset.releaseYear,media:x.dataset.media})));
 assert.deepEqual(rows.slice(0,3).map(x=>x.year),['1999','2006','2025'],'oldest premiere year first');
 assert.equal(rows.at(-1).year,'','unknown years remain last in ascending order');
 await page.locator('#sort').evaluate(el=>{el.value='updated';el.dispatchEvent(new Event('change',{bubbles:true}))});
 assert(await page.locator('#at125-sort-hint').isHidden());
 console.log('YEAR_DESKTOP_PASS',JSON.stringify({newest:['2025','2006','1999'],oldest:['1999','2006','2025'],unknownLast:true}));
 await page.locator('#home-nav').click();
 assert(await page.locator('#at-home-main').isVisible(),'PC Home should remain available');

 // Regression: a 1000+-episode series must reopen the actual latest season and 24-item page.
 await page.evaluate(()=>{
  const state=window.ATMobile113.state(),a=state.anime.find(x=>x.id==='demo0');
  a.title='One Piece';a.source='';a.hydrated=true;
  const season=(id,total,watched)=>({id,title:id.toUpperCase(),total,watched,episodes:[],releaseStatus:'FINISHED'});
  a.seasons=[season('s1',25,Array.from({length:25},(_,i)=>i+1)),season('s2',25,Array.from({length:25},(_,i)=>i+1)),season('s3',75,Array.from({length:49},(_,i)=>i+1))];
  state.history.push({id:a.id,seasonId:'s3',episode:49,action:'watched',date:new Date().toISOString()});
 });
 await page.locator('#library-nav').click();
 await page.locator('#anime-grid [data-detail="demo0"]').first().click();
 assert.equal(await page.locator('#detail-body .season-tab.active').getAttribute('data-season'),'s3','One Piece resumes season 3');
 assert.match(await page.locator('#detail-body .episode-pages').innerText(),/Faqja 3/,'resume must navigate to episode 50 page');
 assert(await page.locator('#detail-body [data-season-ep="s3"][data-ep="50"]').isVisible(),'next episode 50 should be on current page');
 assert(await page.locator('#detail-body [data-at123-resume="demo0"]').isVisible(),'resume shortcut is available');
 await page.locator('#detail-body .ep-info-btn').first().click();
 assert(await page.locator('#ep-detail-body .episode-card').isVisible(),'centered episode card is present');
 const cardLayout=await page.locator('#episode-detail-modal .ep-detail-dialog').boundingBox();
 assert(cardLayout.width<=520,'episode card has a compact reading width');
 await page.locator('#episode-detail-modal [data-close="episode-detail-modal"]').click();
 if(await page.locator('#detail-modal').isVisible())await page.locator('#detail-modal [data-close="detail-modal"]').click();
 console.log('RESUME_DESKTOP_PASS',JSON.stringify({title:'One Piece',season:'s3',episode:50,page:3,layout:'centered card'}));


 // 12.6: queued offline episode survives a new session even if cloud has moved on.
 await page.locator('#library-nav').click();
 const beforeOffline=await page.evaluate(()=>window.ATMobile113.state().anime.find(a=>a.id==='demo7').seasons[0].watched.length);
 await page.evaluate(()=>Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>false}));
 await page.locator('#anime-grid [data-next="demo7"]').first().click();
 const local=await page.evaluate(()=>{
  const key='animetrack_user_desktop-demo',state=JSON.parse(localStorage.getItem(key)),pending=JSON.parse(localStorage.getItem(key+'_pending_126'));
  return {watched:state.anime.find(a=>a.id==='demo7').seasons[0].watched.length,pending,indicator:document.querySelector('#account-sync-pill').textContent};
 });
 assert.equal(local.watched,beforeOffline+1,'offline +1 must be durably saved to this account');
 assert(local.pending&&local.pending.baseRevision,'pending journal records the original cloud revision');
 assert.match(local.indicator,/Pa internet/);
 // Hold the conditional write on reconnect so both sides of the acknowledgement are observable.
 await page.addInitScript(()=>{window.holdWrite=true});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!document.body.classList.contains('account-booting')&&window.ATMobile113?.state()?.anime?.some(a=>a.id==='demo7'));
 await page.waitForFunction(()=>!!window.finishWrite);
 const recovered=await page.evaluate(()=>{
  const key='animetrack_user_desktop-demo';return {
   watched:window.ATMobile113.state().anime.find(a=>a.id==='demo7').seasons[0].watched.length,
   pending:!!localStorage.getItem(key+'_pending_126'),
   indicator:document.querySelector('#account-sync-pill').textContent
  };
 });
 assert.equal(recovered.watched,local.watched,'stale cloud snapshot cannot overwrite offline progress on login');
 assert.equal(recovered.pending,true,'merged offline progress remains queued until the safe cloud write completes');
 assert.match(recovered.indicator,/Ndryshime në pritje|Pa internet|Po sinkronizohet/,'timestamp-resolvable divergence stays queued without forcing a false conflict');
 assert.doesNotMatch(recovered.indicator,/Konflikt/,'updated_at ordering should auto-merge resolvable divergence');
 await page.evaluate(()=>{window.holdWrite=false;window.finishWrite()});
 await page.waitForFunction(()=>!localStorage.getItem('animetrack_user_desktop-demo_pending_126'));
 console.log('OFFLINE_RECOVERY_DESKTOP_PASS',JSON.stringify({saved:local.watched,recovered:recovered.watched,conflict:false,pending:true}));
 // 12.7.4: deliberately exhaust writes to the cloud snapshot while auth still succeeds.
 // The app must show a backup/retry gate instead of returning to the login form.
 const quotaContext=await browser.newContext({viewport:{width:1360,height:840},acceptDownloads:true});
 const quotaPage=await quotaContext.newPage(),quotaErrors=[];
 quotaPage.on('pageerror',e=>quotaErrors.push(e.message));
 await quotaPage.addInitScript(()=>{
  const original=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){
   if(String(key).startsWith('animetrack_user_'))throw new DOMException('exceeded the quota','QuotaExceededError');
   return original.call(this,key,value);
  };
 });
 await quotaPage.route('**/assets/supabase-client.*.js',route=>route.fulfill({status:200,contentType:'application/javascript',body:stub+'\nexport default window.supabase.createClient;'}));
 await quotaPage.route('https://graphql.anilist.co',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{Page:{media:[],pageInfo:{hasNextPage:false}}}})}));
 await quotaPage.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 await quotaPage.waitForFunction(()=>!document.body.classList.contains('account-booting'));
 const quotaState=await quotaPage.evaluate(()=>({
  loggedIn:!document.body.classList.contains('auth-required'),
  readOnly:document.body.classList.contains('at128-storage-blocked'),
  backup:!!document.querySelector('[data-at128-export]'),
  retry:!!document.querySelector('[data-at128-retry]'),
  anime:window.ATMobile113?.state()?.anime?.length||0,
  badge:document.querySelector('#account-sync-pill')?.textContent||''
 }));
 assert.equal(quotaState.loggedIn,true,'quota must not reject a valid cloud session');
 assert.equal(quotaState.readOnly,true,'unpersistable cloud data is explicitly read-only');
 assert.equal(quotaState.anime,8,'cloud library remains visible in memory without overwriting local user data');
 assert.equal(quotaState.backup,true,'backup export is available');
 assert.equal(quotaState.retry,true,'safe retry is available');
 assert.match(quotaState.badge,/Kopja lokale nuk u ruajt/);
 assert.equal(quotaErrors.length,0,quotaErrors.join(' | '));
 console.log('QUOTA_RECOVERY_DESKTOP_PASS',JSON.stringify(quotaState));
 await quotaContext.close();
 if(errors.length)throw Error('Desktop runtime errors: '+errors.join(' | '));
 console.log('DESKTOP_BROWSER_PASS',JSON.stringify({cards:8,search:'Mystery',advance:'EP4',undo:'EP3',navigation:'ok'}));
 await context.close();
});

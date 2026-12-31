import {test,expect} from '@playwright/test';
import assert from 'node:assert/strict';
test('iPhone regression',async({browser,browserName},testInfo)=>{
 test.skip(!testInfo.project.name.startsWith('iphone'));
 test.setTimeout(150000);
 console.log('BROWSER_ENGINE',browserName);
 const context=await browser.newContext({serviceWorkers:"block",viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 Version/17.6 Mobile/15E148 Safari/604.1'});
 const page=await context.newPage(),errors=[];
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>errors.push(e.message));
 const fixture={anime:[{id:'demo1',title:'Demo Anime',status:'watching',total:12,watched:[1,2],cover:'',updatedAt:new Date().toISOString(),seasons:[{id:'season1',title:'Season 1',total:12,watched:[1,2],episodes:[{number:3,title:'Recently released demo episode',airedAt:new Date(Date.now()-60*60000).toISOString()},{number:4,title:'Future demo episode',airedAt:new Date(Date.now()+90*60000).toISOString()}],releaseStatus:'FINISHED'}]}],history:[],preferences:{weeklyGoal:10,notificationRead:[]}};
  const data=fixture,old=new Date(Date.now()-12*86400000).toISOString(),aired=new Date(Date.now()-60*60000).toISOString();
  data.anime.push({
   id:'mental127',title:'The Mentalist',source:'TVMaze',sourceId:'627',tvmazeId:'627',format:'TV_SERIES',year:2008,status:'completed',
   cover:'',createdAt:old,updatedAt:new Date().toISOString(),seasons:[
    {id:'mental-s1',title:'Sezoni 1',source:'TVMaze',sourceId:'627',total:2,watched:[1,2],episodes:[],releaseStatus:'FINISHED'},
    {id:'mental-s2',title:'Sezoni 2',source:'TVMaze',sourceId:'627',total:1,watched:[],episodes:[{number:1,title:'Surprise Premiere',airedAt:aired}],releaseStatus:'RELEASING'}
   ]
  });
  data.anime.push({id:'stale127',title:'Old Detective',status:'watching',cover:'',createdAt:old,updatedAt:new Date().toISOString(),
   seasons:[{id:'old-s1',title:'Season 1',total:5,watched:[1],episodes:[],releaseStatus:'FINISHED'}]});
  data.history.push({id:'stale127',seasonId:'old-s1',episode:1,action:'watched',date:old});
 const stub=`(()=>{
 const payload=${JSON.stringify(fixture)};
 const chain=table=>{const q={};for(const name of ['select','eq','order','limit','in','not','or','insert','upsert','update','delete','range','neq','gte','lte','contains'])q[name]=()=>q;q.maybeSingle=async()=>({data:table==='anime_libraries'?{payload,updated_at:new Date().toISOString()}:null,error:null});q.single=q.maybeSingle;q.then=(yes,no)=>Promise.resolve({data:[],error:null}).then(yes,no);return q;};
 window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:{user:{id:'demo-user',email:'demo@example.com'}}},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},from:chain,rpc:()=>chain('rpc')})};
 })();`;
 await page.route('**/assets/supabase-client.*.js',route=>route.fulfill({status:200,contentType:'application/javascript',body:stub+'\nexport default window.supabase.createClient;'}));
 const seasonalMedia=[
  {id:12801,idMal:12801,title:{romaji:'Parallel World',english:'Parallel World'},episodes:12,averageScore:83,format:'TV',genres:['Action','Fantasy'],description:'A new world.',coverImage:{large:''},siteUrl:'https://anilist.co/anime/12801',seasonYear:2026,startDate:{year:2026,month:9,day:3},tags:[{name:'Isekai',rank:95,isMediaSpoiler:false,isGeneralSpoiler:false}]},
  {id:12802,idMal:12802,title:{romaji:'Hidden Truth',english:'Hidden Truth'},episodes:12,averageScore:81,format:'TV',genres:['Drama','Mystery'],description:'A mystery.',coverImage:{large:''},siteUrl:'https://anilist.co/anime/12802',seasonYear:2026,startDate:{year:2026,month:9,day:3},tags:[{name:'Thriller',rank:86,isMediaSpoiler:false,isGeneralSpoiler:false}]},
  {id:12803,idMal:12803,title:{romaji:'Sweet Days',english:'Sweet Days'},episodes:1,averageScore:75,format:'MOVIE',genres:['Romance'],description:'A romance.',coverImage:{large:''},siteUrl:'https://anilist.co/anime/12803',seasonYear:2026,startDate:{year:2026,month:9,day:5},tags:[]}
 ];
 await page.route('https://graphql.anilist.co',route=>{const query=String(route.request().postDataJSON()?.query||'');const media=query.includes('$season:MediaSeason')?seasonalMedia:[];return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{Page:{media,pageInfo:{hasNextPage:false}}}})});});
 await page.route('https://api.tvmaze.com/shows/777',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:777,name:'Dexter',premiered:'2006-10-01',genres:['Drama'],rating:{average:8.5},image:null,url:'https://www.tvmaze.com/shows/777/dexter'})}));
 await page.route('https://api.tvmaze.com/search/shows?q=*',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{score:1,show:{id:777,name:'Dexter',premiered:'2006-10-01',genres:['Drama'],rating:{average:8.5},image:null,url:'https://www.tvmaze.com/shows/777/dexter'}}])}));
 await page.route('https://api.tvmaze.com/shows/777/episodes',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{id:7771,season:1,number:1,name:'Dexter',airdate:'2006-10-01',runtime:55},{id:7772,season:1,number:2,name:'Future',airdate:'2099-01-01',runtime:55}])}));
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'});
 const next = page.locator('#mobile-continue');
 const demo = next.locator('.watch-row').filter({has:page.locator('[data-id="demo1"]')});
 await expect(demo).toBeVisible();
 await expect(demo).toContainText('Demo Anime');
 await expect(page.locator('#at-iphone-feed')).toBeHidden();
 // 12.8 mobile Discover exposes the seasonal catalog and touch-friendly genre filters.
 await page.locator('[data-mobile-nav="explore"]').click();
 assert(await page.locator('#seasons-nav').isVisible(),'iPhone must have a direct seasonal entry');
 await page.locator('#seasons-nav').click();
 assert(await page.locator('#seasons-view').isVisible(),'seasonal catalogue must open on iPhone');
 await page.locator('#season-catalog-grid .seasonal-tile').first().waitFor({timeout:10000});
 await page.locator('[data-at128-genre="Isekai"]').click();
 assert.equal(await page.locator('#season-catalog-grid .seasonal-tile').count(),1);
 assert.match(await page.locator('#season-catalog-grid').innerText(),/Parallel World/);
 await page.locator('[data-at128-genre="Drama"]').click();
 assert.match(await page.locator('#season-catalog-grid').innerText(),/Hidden Truth/);
 await page.locator('#season-genre-search').fill('Missing Title');
 await expect(page.locator('#season-catalog-grid .seasonal-tile')).toHaveCount(0);
 await page.locator('#season-filter-reset').click();
 assert.equal(await page.locator('#season-catalog-grid .seasonal-tile').count(),3);
 const mobileSeason=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,searchFont:parseFloat(getComputedStyle(document.querySelector('#season-genre-search')).fontSize)}));
 assert(mobileSeason.width<=mobileSeason.viewport+2,'seasonal page must not scroll horizontally: '+JSON.stringify(mobileSeason));
 assert(mobileSeason.searchFont>=16,'seasonal title search must not trigger iOS focus zoom');
 await page.locator('[data-mobile-nav="home"]').click();
 await page.locator('[data-mobile-action="search"]').click();
 await expect(page.locator('#global-search')).toBeVisible();
 await page.locator("#global-search").blur(); await page.keyboard.press("Control+k");
 assert(await page.locator('#at124-command').isVisible(),'iPhone search opens');
 await page.locator('#at124-command-input').fill('Demo Anime');
 assert.match(await page.locator('#at124-command-results').innerText(),/Demo Anime/);
 await page.keyboard.press('Escape');
 assert(await page.locator('#at124-command').isHidden(),'Escape closes mobile search');
 await page.locator('[data-mobile-nav="home"]').click();
 await expect(demo).toContainText('Recently released demo episode');
 await expect(demo).not.toContainText('Future demo episode');
 const mental=next.locator('.watch-row--fresh').filter({has:page.locator('[data-id="mental127"]')});
 await expect(mental).toHaveCount(1);
 await expect(mental).toContainText('NEW · EP');
 await expect(mental).toContainText('Surprise Premiere');
 const stale=page.locator('#mobile-stale [data-ios-action="advance"][data-id="stale127"]');
 await expect(stale).toBeVisible();
 await mental.locator('[data-ios-action="advance"]').click();
 const closeEpisode=page.locator('#episode-detail-modal.show [data-close="episode-detail-modal"]');
 await closeEpisode.click();
 await expect(mental).toHaveCount(0);
 assert.equal(await page.evaluate(()=>window.ATMobile113.state().anime.find(a=>a.id==='mental127').status),'watching','an ongoing season stays watching after catching up');
 await stale.click();
 await closeEpisode.click();
 await expect(stale).toHaveCount(0);
 await expect(next.locator('[data-ios-action="advance"][data-id="stale127"]')).toBeVisible();
 await page.locator('[data-mobile-home-tab="upcoming"]').click();
 await expect(page.locator('#mobile-upcoming')).toContainText('Future demo episode');
 await expect(page.locator('#mobile-upcoming .watch-row-pending').first()).toBeVisible();
 await expect(page.locator('#mobile-upcoming .watch-row-mark')).toHaveCount(0);
 await page.locator('[data-mobile-home-tab="watch"]').click();
 // The advance/undo flow starts after the previously future fourth episode has aired.
 await page.evaluate(()=>{const ep=window.ATMobile113.state().anime.find(a=>a.id==='demo1').seasons[0].episodes.find(e=>e.number===4);ep.airedAt=new Date(Date.now()-60000).toISOString()});
 await demo.locator('[data-ios-action="advance"]').click();
 await expect(demo.locator('.watch-row-episode')).toHaveAttribute('data-mobile-episode','4');
 const undo = page.locator('.release-feedback:visible').getByRole('button',{name:'Zhbëj',exact:true});
 await undo.click();
 await expect(demo.locator('.watch-row-episode')).toHaveAttribute('data-mobile-episode','3');
 await expect(undo).toHaveCount(0);
 if(await closeEpisode.isVisible())await closeEpisode.click();
 const touchInfo=await page.evaluate(()=>({
  touchAction:getComputedStyle(document.body).touchAction,
  font:parseFloat(getComputedStyle(document.querySelector('#global-search')||document.querySelector('input')).fontSize),
  scale:window.visualViewport?.scale||1
 }));
 assert.equal(touchInfo.touchAction,'manipulation','Touch handling should block accidental double-tap zoom');
 assert(touchInfo.font>=16,'iPhone inputs should not cause Safari focus zoom');
 const activeTab=page.locator('[data-mobile-home-tab="watch"]');
 await activeTab.scrollIntoViewIfNeeded();
 const zoomTarget=await activeTab.boundingBox();
 assert(zoomTarget&&zoomTarget.width>0,'Feed heading should be present for zoom regression');
 await page.touchscreen.tap(zoomTarget.x+zoomTarget.width/2,zoomTarget.y+zoomTarget.height/2);
 await page.waitForTimeout(75);
 await page.touchscreen.tap(zoomTarget.x+zoomTarget.width/2,zoomTarget.y+zoomTarget.height/2);
 await page.waitForTimeout(280);
 const postTapScale=await page.evaluate(()=>window.visualViewport?.scale||1);
 assert(postTapScale<1.05,'Double-tap should not enlarge the mobile screen: '+postTapScale);
 console.log('DOUBLE_TAP_SCALE',postTapScale);
 await page.locator('#mobile-continue [data-mobile-action="episode"][data-id="demo1"]').first().click();
 await page.locator('#episode-detail-modal').waitFor({state:'visible',timeout:5000});
 assert(await page.locator('#episode-detail-modal').isVisible(),'iPhone Episode Hub should open');
 assert(await page.locator('#ep-detail-body .episode-card').isVisible(),'Episode Hub should render mobile');
 assert(await page.locator('#episode-detail-modal .episode-card-mark').isVisible(),'Sticky episode action should be visible');
 assert((await page.locator('#episode-detail-modal .episode-card-mark').boundingBox()).height>=44,'Sticky action has touch-friendly height');
 // 12.10 manual fallback is usable on mobile where no MAL episode mapping exists.
 const beforeFiller=await page.evaluate(()=>window.ATMobile113.state().anime.find(x=>x.id==='demo1').seasons[0].watched.length);
 await page.locator('.episode-card-more summary').click();
 const fillerPicker=page.locator('#episode-detail-modal [data-filler-manual]');
 assert(await fillerPicker.isVisible(),'filler type selector available on phone');
 assert((await fillerPicker.boundingBox()).height>=44,'mobile filler control is touch friendly');
 await fillerPicker.selectOption('filler');
 assert(await page.locator('#episode-detail-modal .at1210-chip.filler').isVisible(),'manual filler has yellow badge');
 await page.locator('#episode-detail-modal [data-filler-manual]').selectOption('auto');
 assert.equal(await page.locator('#episode-detail-modal .at1210-chip.filler').count(),0,'unknown filler must not remain yellow');
 assert.equal(await page.evaluate(()=>window.ATMobile113.state().anime.find(x=>x.id==='demo1').seasons[0].watched.length),beforeFiller,'label never changes viewing progress');
 console.log('FILLER_IPHONE_PASS',JSON.stringify({manualFallback:true,watchedIntact:true}));
 await page.locator('#ep-detail-body [data-journey-action="tab"][data-tab="discussion"]').click();
 assert.equal(await page.locator('#ep-detail-body').getAttribute('data-at108-tab'),'discussion');
 await page.locator('#ep-detail-body [data-journey-action="tab"][data-tab="episode"]').click();
 assert.equal(await page.locator('#ep-detail-body').getAttribute('data-at108-tab'),'episode');
 await page.locator('#episode-detail-modal [data-close="episode-detail-modal"]').click();
 for(const [tab,selector] of [['explore','#explore-view'],['library','#library-view'],['diary','#pro-view'],['profile','#pro-view'],['home','#mobile-home']]){
   await page.locator('[data-mobile-nav="'+tab+'"]').click();
   await expect(page.locator('[data-mobile-nav="'+tab+'"]')).toHaveAttribute('aria-current','page');
   const el=page.locator(selector);
   assert(await el.isVisible(),tab+' destination should display');
   if(tab==='explore'){assert(await page.locator('.mobile-browse-grid').isVisible(),'Personal discovery must render on iPhone');assert(await page.locator('#global-search').isVisible(),'Anime search must remain accessible');}
   if(tab==='library'){
    await page.locator('#mobile-library-controls summary').click();
    await page.locator('#sort').selectOption('title');
    await expect(page.locator('#sort')).toHaveValue('title');
    await page.locator('#mobile-library-controls summary').click();
    await page.locator('#pro-nav-collections').click();
    assert(await page.locator('#pro-content .at110-page').isVisible(),'Lists page should open on iPhone');
    await page.locator('#at110-new-list').fill('For Sunday');
    await page.locator('#at110-create-form button[type="submit"]').click();
    assert.match(await page.locator('.at110-list-top').innerText(),/For Sunday/);
    await page.locator('[data-pro-action="collection-toggle"][data-id="demo1"]').first().click();
    assert.match(await page.locator('.at110-list-top').innerText(),/1 anime/);
    await page.locator('[data-pro-action="collection-back"]').click();
    assert(await page.locator('#library-view').isVisible(),'Back to library should work on iPhone');
   }
   if(tab==='diary'){
    const diary=page.locator('#pro-content .at132-diary');
    await diary.waitFor({state:'visible',timeout:3000});
    assert(await page.locator('#pro-content [data-pro-action="diary-edit"]').count()>0,'Diary should expose editable watch entries');
    await page.locator('#pro-content [data-pro-action="diary-edit"]').first().click();
    await page.locator('#at132-diary-dialog').waitFor({state:'visible',timeout:3000});
    assert(await page.locator('#at132-diary-date').inputValue(),'Diary editor keeps the watch date');
    await page.locator('#at132-diary-dialog [data-at132-close]').first().click();
    await page.locator('#at132-diary-dialog').waitFor({state:'hidden',timeout:3000});
    console.log('DIARY_IPHONE_PASS');
   }
   if(tab==='profile'){
    assert(await page.locator('#pro-content .at129-profile-preview').isVisible(),'Profile displays earned achievement icons');
    assert(!(await page.locator('#product-advanced .at135-profile-card').isVisible()),'Provider details stay under Advanced');
    await page.locator('[data-product-action="settings"]').click();
    await page.locator('#product-advanced > details > summary').click();
    assert(await page.locator('#product-advanced .at135-profile-card').isVisible(),'Provider shortcut is available under Advanced');
    await page.getByRole('button',{name:'Kthehu te përmbledhja',exact:true}).click();
    await page.locator('#pro-content .at129-profile-preview [data-pro-page="wrapped"]').click();
    assert(await page.locator('#pro-content .at129-wrapped').isVisible(),'Wrapped opens from iPhone profile');
    assert.equal(await page.locator('#pro-content .at129-badge').count(),29,'Achievement collection renders on mobile');
    await page.locator('[data-pro-action="wrapped-year"]').click();
    assert.equal(await page.locator('[data-pro-action="wrapped-year"]').getAttribute('aria-pressed'),'true');
    const fit=await page.evaluate(()=>({width:document.documentElement.scrollWidth,view:window.innerWidth}));
    assert(fit.width<=fit.view+2,'Wrapped causes no horizontal overflow: '+JSON.stringify(fit));
    console.log('WRAPPED_IPHONE_PASS',JSON.stringify({badges:29,layout:fit}));
   }
   console.log('NAV_OK',tab);
 }

 await page.locator('.at-mobile-nav [data-mobile-nav="library"]').click();
 const filterMenu=page.locator('#mobile-library-controls summary');
 if(!await page.locator('#sort').isVisible())await filterMenu.click();
 assert(await page.locator('[data-media-filter="all"]').isVisible(),'Unified library filter must be visible');
 assert.equal(await page.locator('#at113-library-head h2').innerText(),'Biblioteka ime','Library heading must not retain waiting filter title');
 await page.locator('[data-mobile-nav="explore"]').click();
 await page.locator('#global-search').fill('Dexter');
 await page.locator('.at120-tv-result [data-tv-search-preview="777"]').first().waitFor({timeout:12000});
 assert(await page.locator('.at120-tv-result').isVisible(),'Dexter appears in the SAME global search');
 await page.locator('.at120-tv-result [data-tv-search-preview="777"]').first().click();
 await page.locator('#detail-modal.show').waitFor({timeout:12000});
 assert.match(await page.locator('#detail-body').innerText(),/Dexter/);
 assert(await page.locator('#detail-body .at120-preview-season').count()>0,'TV preview shows seasons without adding');
 assert.equal(await page.evaluate(()=>window.ATMobile113.state().anime.some(a=>a.title==='Dexter')),false,'Preview does not mutate the library');
 await page.locator('#detail-body [data-tv-unified-add="watching"]').click();
 assert(await page.locator('#detail-body .season-tab').count()>0,'TV seasons use native anime detail tabs');
 assert(await page.locator('#detail-body [data-ep="2"]').count()===0,'Unaired episode must not be markable');
 await page.locator('#detail-modal [data-ep="1"]').first().click();
 await expect.poll(()=>page.evaluate(()=>window.ATMobile113.state().anime.find(a=>a.title==='Dexter')?.seasons[0].watched)).toEqual([1]);
 if(await closeEpisode.isVisible())await closeEpisode.click();
 if(await page.locator("#detail-modal").isVisible())await page.locator('#detail-modal [data-close="detail-modal"]').click();
 await page.locator('.at-mobile-nav [data-mobile-nav="library"]').click();
 assert(await page.locator('#anime-grid .anime-card[data-media="tv"]').first().isVisible(),'Dexter uses native anime card');
 assert(await page.locator('#anime-grid .anime-card').count()>=2,'Unified library shows anime and TV');
 if(!await page.locator('#sort').isVisible())await filterMenu.click();
 await page.locator('[data-media-filter="tv"]').click();
 assert.equal(await page.locator('#anime-grid .anime-card[data-media="anime"]:visible').count(),0,'TV filter hides anime');
 await page.locator('[data-media-filter="anime"]').click();
 assert.equal(await page.locator('#anime-grid .anime-card[data-media="tv"]:visible').count(),0,'Anime filter hides TV');
 await page.locator('[data-media-filter="all"]').click();
 assert(await page.locator('#anime-grid .anime-card[data-media="tv"]').first().isVisible(),'All restores TV');
 if(!await page.locator('#sort').isVisible())await page.locator('#mobile-library-controls summary').click();
 await page.locator('#sort').selectOption('title');
 await expect(page.locator('#sort')).toHaveValue('title');
 await page.evaluate(()=>{window.ATMobile113.state().anime.find(a=>a.id==='demo1').year=2024;});
 await page.locator('#sort').selectOption('year-new');
 assert.equal(await page.locator('#sort').inputValue(),'year-new');
 let years=await page.locator('#anime-grid .anime-card').evaluateAll(cards=>cards.filter(x=>!x.hidden).map(x=>x.querySelector('small')?.textContent.slice(0,4)));
 assert.deepEqual(years.slice(0,3),['2024','2008','2006'],'iPhone newest sort combines anime and TV by premiere');
 await page.locator('#sort').selectOption('year-old');
 assert.equal(await page.locator('#sort').inputValue(),'year-old');
 years=await page.locator('#anime-grid .anime-card').evaluateAll(cards=>cards.filter(x=>!x.hidden).map(x=>x.querySelector('small')?.textContent.slice(0,4)));
 assert.deepEqual(years.slice(0,3),['2006','2008','2024'],'iPhone oldest premiere first');
 console.log('YEAR_IPHONE_PASS',JSON.stringify({newest:['2024','2008','2006'],oldest:['2006','2008','2024']}));
 await page.locator('#sort').selectOption('updated');
 await page.locator('[data-mobile-nav="home"]').click();
 await expect(page.locator('#mobile-continue')).toBeVisible();
 await expect(page.locator('#mobile-history')).toContainText('Dexter');
 console.log('TV_BROWSER_PASS',JSON.stringify({show:'Dexter',watched:1,animeIntact:true}));

 for(const [width,height] of [[320,700],[375,812],[390,844],[430,932],[844,390]]){
  await page.setViewportSize({width,height});
  await page.locator('[data-mobile-nav="home"]').click();
  assert(await page.locator('#mobile-home').isVisible(),'iPhone feed should remain visible at '+width+'x'+height);
  const sheet=await page.evaluate(()=>({
   width:document.documentElement.scrollWidth,viewport:window.innerWidth,
   nav:document.querySelector('.at-mobile-nav')?.getBoundingClientRect().height,
   touch:getComputedStyle(document.body).touchAction
  }));
  assert(sheet.width<=sheet.viewport+2,'Unexpected horizontal document overflow at '+width+'x'+height+': '+JSON.stringify(sheet));
  assert(sheet.nav>=44,'Bottom navigation should be usable at '+width+'x'+height);
  assert.equal(sheet.touch,'manipulation');
  await page.locator('#mobile-continue [data-mobile-action="detail"][data-id="demo1"]').first().click();
  await page.locator('#detail-modal').waitFor({state:'visible',timeout:3000});
  assert(await page.locator('#detail-modal').isVisible(),'Anime details must be visible at '+width);
  const safe=await page.evaluate(()=>{
   const back=document.querySelector('#detail-modal .detail-back'),
         nav=document.querySelector('.at-mobile-nav'),
         modal=document.querySelector('#detail-modal'),
         rect=back.getBoundingClientRect(),
         hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
   return {top:rect.top,bottom:rect.bottom,height:rect.height,visible:back.contains(hit),
     modalZ:Number(getComputedStyle(modal).zIndex),navZ:Number(getComputedStyle(nav).zIndex),
     width:window.innerWidth,heightView:window.innerHeight};
  });
  assert(safe.top>=7&&safe.bottom<=safe.heightView+1,'Back button outside visible safe header at '+width+'x'+height+': '+JSON.stringify(safe));
  assert(safe.height>=44,'Back button touch target too small at '+width+'x'+height);
  assert(safe.visible,'Back button blocked by another layer at '+width+'x'+height);
  assert(safe.modalZ>safe.navZ,'Modal must appear above mobile nav at '+width+'x'+height);
  await page.locator('#detail-modal .detail-back').click();
  assert(await page.locator('#detail-modal').isHidden(),'Back button must close details at '+width+'x'+height);
  console.log('IPHONE_SAFE_AREA',width+'x'+height,JSON.stringify(safe));
 }
 await page.setViewportSize({width:390,height:844});

 // Realistic long-series resume and mobile-specific episode presentation.
 await page.evaluate(()=>{
  const state=window.ATMobile113.state(),a=state.anime.find(x=>x.id==='demo1');
  a.title='One Piece';a.source='';a.hydrated=true;
  const season=(id,total,watched)=>({id,title:id.toUpperCase(),total,watched,episodes:[],releaseStatus:'FINISHED'});
  a.seasons=[season('s1',25,Array.from({length:25},(_,i)=>i+1)),season('s2',25,Array.from({length:25},(_,i)=>i+1)),season('s3',75,Array.from({length:49},(_,i)=>i+1))];
  state.history.push({id:a.id,seasonId:'s3',episode:49,action:'watched',date:new Date().toISOString()});
 });
 await page.locator('.at-mobile-nav [data-mobile-nav="library"]').click();
 await page.locator('#anime-grid [data-detail="demo1"]').first().click();
 assert.equal(await page.locator('#detail-body .season-tab.active').getAttribute('data-season'),'s3','iPhone resumes One Piece season 3');
 assert.match(await page.locator('#detail-body .episode-pages').innerText(),/Faqja 3/);
 assert(await page.locator('#detail-body [data-season-ep="s3"][data-ep="50"]').isVisible(),'iPhone shows episode 50 without manual paging');
 await page.locator('#detail-body .ep-info-btn').first().click();
 assert(await page.locator('#ep-detail-body .episode-card').isVisible());
 const phoneLayout=await page.locator('#episode-detail-modal .ep-detail-dialog').boundingBox();
 assert(phoneLayout.width>=390*.75&&phoneLayout.width<=390,'Episode card fits the phone');
 assert(phoneLayout.x>=0&&phoneLayout.x+phoneLayout.width<=390,'No horizontal overflow');
 console.log('RESUME_IPHONE_PASS',JSON.stringify({season:'s3',episode:50,page:3,width:phoneLayout.width}));
 await page.locator('#episode-detail-modal [data-close="episode-detail-modal"]').click();
 if(await page.locator('#detail-modal').isVisible())await page.locator('#detail-modal .detail-back').click();

 if(errors.length)throw Error('Browser JavaScript errors: '+errors.join(' | '));
 console.log('IPHONE_BROWSER_PASS',browserName);
 await context.close();
});

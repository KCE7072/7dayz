const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const target = process.env.SITE_URL || 'http://127.0.0.1:4173/';
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox'] });
  try {
    for (const width of [360,375,390,414,430,1280,1440,1536,1920]) {
      const page = await browser.newPage({ viewport:{width,height:width<=430?844:1024}, reducedMotion:'reduce' });
      const errors=[];
      page.on('pageerror', e=>errors.push(e.message));
      page.on('console', m=>{if(m.type()==='error') errors.push(m.text());});
      page.on('response', r=>{if(r.status()>=400 && new URL(r.url()).origin === new URL(target).origin) errors.push(r.status()+' '+r.url());});
      await page.addInitScript(() => {
        const handlers={};
        window.phantom={solana:{isPhantom:true,on:(name,fn)=>handlers[name]=fn,connect:async()=>({publicKey:{toString:()=> '11111111111111111111111111111111'}}),disconnect:async()=>handlers.disconnect?.()}};
      });
      const res=await page.goto(target,{waitUntil:'load'}); assert.equal(res.status(),200);
      await page.locator('h1').waitFor();
      const size = await page.evaluate(()=>({viewport: innerWidth,body:document.documentElement.scrollWidth}));
      assert.equal(size.body,size.viewport,'page overflow at '+width);
      assert.equal(await page.locator('.signal-art img').evaluate(el=>el.complete && el.naturalWidth>0),true);
      assert.equal(await page.locator('.signal-token img').count(),1);
      assert.match(await page.locator('.signal-brand').innerText(),/7DayZ/);
      assert.match(await page.locator('.footer-brand').innerText(),/7DayZ/);
      assert.match(await page.locator('#about').innerText(),/One winner is paid in SOL/);
      assert.match(await page.locator('#roadmap').innerText(),/Staking[\s\S]+take your share in the boat[\s\S]+Coming Soon/);
      assert.equal(await page.locator('#roadmap .roadmap-stop p').count(),4);
      assert.equal(await page.locator('#roadmap .roadmap-status').count(),1);
      for(const item of ['#about','#roadmap']) {
        assert.equal(await page.locator(item).evaluate(el=>el.scrollHeight <= el.clientHeight+1 && el.scrollWidth <= el.clientWidth+1),true,'clipped content: '+item+' '+width);
      }
      assert.equal(await page.locator('.signal-token img').evaluate(el=>el.complete && el.naturalWidth>0),true);
      assert.equal(await page.locator('#tokenomics img').getAttribute('src'),await page.locator('.signal-token img').getAttribute('src'));
      await page.evaluate(()=>document.fonts.ready);
      const hero = await page.evaluate(() => {
        const art=document.querySelector('.signal-art').getBoundingClientRect();
        const title=document.querySelector('#signal-title');
        const text=document.createRange(); text.selectNodeContents(title);
        const r=text.getBoundingClientRect();
        const buttons=document.querySelector('.signal-actions').getBoundingClientRect();
        return {overlays:r.left<art.right && r.right>art.left && r.top<art.bottom && r.bottom>art.top,
          fits:r.left>=0 && r.right<=innerWidth, buttons:buttons.bottom<=innerHeight, font:document.fonts.check('80px "Pirata One"')};
      });
      assert.deepEqual(hero,{overlays:true,fits:true,buttons:true,font:true},'Signal Fire above-the-fold layout at '+width);
      for(const [selector, anchor] of [['.signal-token','#tokenomics'],['.signal-secondary','#about'],['.signal-dock a:nth-child(2)','#draws'],['.signal-dock a:nth-child(3)','#roadmap']]) {
        await page.locator(selector).click();
        assert.equal(new URL(page.url()).hash,anchor);
        assert.equal(await page.locator(anchor).evaluate(el=>el.getBoundingClientRect().bottom>0 && el.getBoundingClientRect().top<innerHeight),true);
      }
      if (width<=430) {
        await page.locator('#mobile-menu-button').click(); assert.equal(await page.locator('#mobile-menu-button').getAttribute('aria-expanded'),'true');
        await page.locator('#mobile-nav').getByText('Draws',{exact:true}).click(); assert.equal(await page.locator('#mobile-menu-button').getAttribute('aria-expanded'),'false');
      }
      if (width===1536 || width===390) {
        await page.evaluate(()=>{window.scrollTo(0,0);document.querySelector('.dashboard-column').scrollTo(0,0);});
        if(process.env.QA_SCREENSHOTS) { await page.setViewportSize({width:width===1536?1440:390,height:width===1536?768:710}); await page.screenshot({path:process.env.QA_SCREENSHOTS+'/'+width+'.png'}); }
      }
      await page.getByRole('button',{name:/SATURDAY/}).click();
      assert.equal(await page.locator('#draw-info-title').innerText(),'Saturday Treasure Draw');
      await page.locator('#faq details summary').first().click();
      assert.equal(await page.locator('#faq details[open]').count(),1);
      await page.locator('#wallet-connect').click(); await page.getByRole('button',{name:'Disconnect Phantom wallet'}).waitFor();
      await page.locator('#wallet-connect').click(); await page.getByRole('button',{name:'Connect Phantom wallet'}).waitFor();
      assert.match(await page.locator('#treasury-state').innerText(),/ADDRESS-ONLY CONNECTION/);
      assert.equal(await page.locator('.countdown-grid').count(),0);
      assert.match(await page.locator('.signal-art img').getAttribute('src'),/crew-galleon/);
      assert.match(await page.locator('#signal-title').innerText(),/Follow the\s+black flag\./);
      assert.equal(await page.locator('.captain-dispatch, #launch').count(),0);
      assert.match(await page.locator('.signal-primary').getAttribute('href'),/t.me\/SevenDaysOfficialAnnouncements/);
      assert.equal(await page.locator('.raydium-link').first().isVisible(),false);
      assert.deepEqual(errors.filter(e=>!/fonts.googleapis|fonts.gstatic|ERR_CERT_AUTHORITY_INVALID/.test(e)),[]);
      console.log(width+'px: layout, tabs, FAQ, simulated address-only Phantom, safe unconfigured states PASS');
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

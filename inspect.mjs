import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
  const page=await browser.newPage({viewport:{width:1400,height:850}});
  page.on('pageerror',e=>console.error(e));
  page.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,700));});
  await page.goto(pathToFileURL('鹈鹕飞骑.html').href);
  await page.waitForSelector('#loader[hidden]',{state:'attached',timeout:18000});
  await page.screenshot({path:'menu.jpg',quality:95});
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>parseInt(document.getElementById('metres').textContent)>=13);
  await page.screenshot({path:'play.jpg',quality:95});
  await page.keyboard.press('p');
  await page.screenshot({path:'pause.jpg',quality:94});
  await page.click('#home');
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(540);
  await page.screenshot({path:'mobile.jpg',quality:94});
  await page.click('#start');
  await page.waitForFunction(()=>parseInt(document.getElementById('metres').textContent)>=5);
  await page.screenshot({path:'phoneplay.jpg',quality:94});
}finally{await browser.close();}

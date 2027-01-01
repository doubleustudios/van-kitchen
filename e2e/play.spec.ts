import { stationNames, words } from '../src/ui/words.ts';
import { finishRound, game, isPaused, round } from './game.ts';
import { expect, named, openAndPlay, settled, test } from './site.ts';
import type { Page } from '@playwright/test';

async function mouseBurger(page:Page, toppingCount=0){
  await named(page,stationNames.pantry).click();
  await expect.poll(async()=>(await round(page)).carry).toBe('raw');
  await named(page,stationNames.grill).click();
  await expect.poll(async()=>(await round(page)).grill).toBe('ready');
  await named(page,stationNames.grill).click();
  await expect.poll(async()=>(await round(page)).carry).toBe('cooked');
  await named(page,stationNames.assembly).click();
  await expect.poll(async()=>(await round(page)).carry).toBe('classic');
  for(let i=0;i<toppingCount;i++){
    await named(page,stationNames.assembly).click();
    await expect.poll(async()=>(await round(page)).carry).toBe(i===0?'cheese':'deluxe');
  }
  await named(page,stationNames.serve).click();
  await expect.poll(async()=>(await round(page)).carry).toBe('empty');
}

test('can complete a real order with only a mouse, then restart', async ({page,site})=>{
  await openAndPlay(page,site);
  await mouseBurger(page);
  await expect(page.getByRole('img',{name:`${words.score}: 1`})).toBeVisible();
  await finishRound(page,game.winningScore);
  await expect(page.getByRole('heading',{name:words.won})).toBeVisible();
  await settled(page);await named(page,words.playAgain).click();
  await expect(page.getByRole('img',{name:`${words.score}: 0`})).toBeVisible();
});

test('all recipes work, correct orders pay, upgrades persist',async({page,site})=>{
  test.setTimeout(120_000); // one 90-second shift plus results/reload; in-game deadline unchanged.
  await openAndPlay(page,site);
  for(let i=0;i<3;i++){await mouseBurger(page,i);await expect.poll(async()=>(await round(page)).score).toBe(i+1);}
  await mouseBurger(page);
  await expect.poll(async()=>(await round(page)).score).toBe(4);
  await finishRound(page,4);await expect(named(page,words.playAgain)).toBeVisible();
  await settled(page);await named(page,words.leave).click();await settled(page);
  await named(page,words.upgrade(words.grillUpgrade,0,25)).click();
  await page.reload();
  await expect(named(page,words.upgrade(words.grillUpgrade,1,60))).toBeVisible();
  await expect(page.getByText(words.best(4))).toBeVisible();
});

test('keyboard movement and E completes an order; pause releases held input',async({page,site})=>{
  await page.goto(site.url('my-game'));await expect(named(page,words.play)).toBeFocused();
  await page.keyboard.press('Enter');await expect(named(page,words.pause)).toBeVisible();await settled(page);
  await page.keyboard.press('e');await expect.poll(async()=>(await round(page)).carry).toBe('raw');
  async function moveTo(x:number){
    // Drive with actual short key presses and read the player's position
    // after each. A held key plus network polling can overshoot by more
    // than the interaction radius before Playwright can release it.
    for(let attempt=0;attempt<30;attempt++){
      const dx=x-(await round(page)).playerX;
      if(Math.abs(dx)<=35)return;
      await page.keyboard.press(dx>0?'ArrowRight':'ArrowLeft',{
        delay:Math.min(220,Math.max(65,Math.abs(dx)/390*1000)),
      });
    }
    expect(Math.abs(x-(await round(page)).playerX)).toBeLessThanOrEqual(35);
  }
  await moveTo(490);await page.keyboard.press('e');await expect.poll(async()=>(await round(page)).grill).toBe('ready');
  await page.keyboard.press('e');await expect.poll(async()=>(await round(page)).carry).toBe('cooked');
  await moveTo(790);await page.keyboard.press('e');await expect.poll(async()=>(await round(page)).carry).toBe('classic');
  await moveTo(1090);await page.keyboard.press('e');await expect.poll(async()=>(await round(page)).score).toBe(1);
  await page.keyboard.down('ArrowLeft');await page.keyboard.press('Escape');await expect(page.getByRole('dialog',{name:words.paused})).toBeVisible();
  await page.keyboard.up('ArrowLeft');await page.keyboard.press('Enter');await expect.poll(()=>isPaused(page)).toBe(false);
  const {playerX}=await round(page);await page.waitForTimeout(200);expect((await round(page)).playerX).toBe(playerX);
  await finishRound(page,game.losingScore);await expect(page.getByRole('heading',{name:words.lost})).toBeVisible();
  await settled(page);await expect(named(page,words.playAgain)).toBeFocused();
  await page.keyboard.press('Space');await expect(named(page,words.pause)).toBeVisible();
});
test('playing ten times leaves one canvas and no errors',async({page,site})=>{
  await openAndPlay(page,site);
  for(let n=1;n<=10;n++){
    await finishRound(page,n);await expect(named(page,words.playAgain)).toBeVisible();await settled(page);
    await named(page,words.playAgain).click();await expect(named(page,words.pause)).toBeVisible();await settled(page);
    expect((await round(page)).score).toBe(0);await expect(page.locator('canvas')).toHaveCount(1);
  }
});
test('keeps game undistorted at different window sizes',async({page,site})=>{
  await openAndPlay(page,site);
  for(const [width,height] of [[1920,1080],[1024,576],[900,900],[1600,500],[700,1100]] as const){
    await page.setViewportSize({width,height});const canvas=page.locator('canvas');
    await expect.poll(async()=>{const b=(await canvas.boundingBox())!;return Math.min(Math.abs(b.width-width),Math.abs(b.height-height));}).toBeLessThan(1.5);
    const b=(await canvas.boundingBox())!;expect(b.width/b.height).toBeCloseTo(16/9,1);expect(b.x).toBeGreaterThanOrEqual(-0.5);expect(b.y).toBeGreaterThanOrEqual(-0.5);expect(b.x+b.width).toBeLessThanOrEqual(width+0.5);expect(b.y+b.height).toBeLessThanOrEqual(height+0.5);
  }
});
test.describe('Retina',()=>{
  test.use({deviceScaleFactor:2});
  test('draws every pixel and retains game units',async({page,site})=>{
    await openAndPlay(page,site);
    const size=await page.locator('canvas').evaluate((canvas:HTMLCanvasElement)=>({width:canvas.width,height:canvas.height,shown:canvas.getBoundingClientRect().width}));
    expect(size).toEqual({width:2560,height:1440,shown:1280});
    await named(page,stationNames.grill).click();await expect.poll(async()=>(await round(page)).playerX).toBeGreaterThan(470);
  });
});

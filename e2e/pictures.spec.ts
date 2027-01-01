import { words, stationNames } from '../src/ui/words.ts';
import { finishRound, game } from './game.ts';
import { expect, named, openAndPlay, settled, test } from './site.ts';

// Not a check: pictures of every screen, to look at in test-results/pictures.
test.use({ deviceScaleFactor: 2 });
test('pictures of every screen', async ({ page, site }) => {
  test.setTimeout(120_000); // five high-resolution captures, not gameplay timing
  const picture = (name: string) => page.screenshot({ path: `test-results/pictures/${name}.png`, scale: 'css' });
  await page.goto(site.url('my-game'));
  await expect(named(page, words.play)).toBeVisible();
  await picture('1-title');
  await openAndPlay(page, site);
  await named(page,stationNames.pantry).click();
  await page.waitForTimeout(500);
  await picture('2-playing');
  await named(page, words.pause).click();
  await page.waitForTimeout(400);
  await picture('3-paused');
  await named(page, words.carryOn).click();
  await finishRound(page, game.losingScore);
  await expect(named(page, words.playAgain)).toBeVisible();
  await settled(page);
  await picture('4-end');
  await named(page,words.leave).click();
  await settled(page);
  await picture('5-progress');
});

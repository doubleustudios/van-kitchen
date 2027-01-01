import type { Page } from '@playwright/test';
import { progressSave } from '../src/logic/progress.ts';
import { theme } from '../src/theme.ts';
import { words } from '../src/ui/words.ts';
import { earnPoint, finishRound, game } from './game.ts';
import { expect, named, openAndPlay, settled, test } from './site.ts';

const SAVE = `${game.id}.save`;

test.describe('saving', () => {
  const put = (page: Page, raw: string) =>
    page.addInitScript(
      ([key, value]) => {
        if (!sessionStorage.getItem('done')) localStorage.setItem(key!, value!);
        sessionStorage.setItem('done', '1');
      },
      [SAVE, raw],
    );

  test('the best score is there after closing and opening the browser', async ({ page, site, browser }) => {
    await openAndPlay(page, site);
    await finishRound(page, game.winningScore);
    await expect(page.getByText(words.newBest)).toBeVisible();

    const later = await browser.newContext({ storageState: await page.context().storageState() });
    const again = await later.newPage();
    await again.goto(site.url('my-game'));
    await expect(again.getByText(words.best(game.winningScore))).toBeVisible();
    await later.close();
  });

  test('a save from an older version is upgraded', async ({ page, site }) => {
    test.skip(progressSave.version === 1, 'This game has only ever had one version of its save.');
    // The first version of the sample's save. A new game puts its own here.
    await put(page, JSON.stringify({ version: 1, data: { best: 9 } }));
    await page.goto(site.url('my-game'));
    await expect(page.getByText(words.best(9))).toBeVisible();
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE);
    expect(saved.version).toBe(progressSave.version);
    expect(progressSave.validate(saved.data)).toBe(true);
  });

  test('a damaged save is copied, and the game starts fresh', async ({ page, site }) => {
    await put(page, '{"version":1,"data":{"bestSc');
    await openAndPlay(page, site);
    const backup = await page.evaluate((key) => localStorage.getItem(`${key}.backup`), SAVE);
    expect(JSON.parse(backup!)).toContain('{"version":1,"data":{"bestSc');
  });

  test('with storage blocked, the game plays and says that progress is not kept', async ({ page, site }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
    });
    await page.goto(site.url('my-game'));
    await expect(page.getByText(words.notKept)).toBeVisible();
    await named(page, words.play).click();
    await expect(named(page, words.pause)).toBeVisible();
    await settled(page);
    await finishRound(page, game.winningScore);
    await expect(page.getByRole('heading', { name: words.won })).toBeVisible();
  });
});

test.describe('sound', () => {
  /** Notes the length of every sound that starts, and how loud it is. */
  const listen = (page: Page) =>
    page.addInitScript(() => {
      const heard: number[] = [];
      const volumes: GainNode[] = [];
      Object.assign(window, { heard, volumes });
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...values) {
        heard.push(this.buffer!.length);
        return start.apply(this, values);
      };
      const createGain = AudioContext.prototype.createGain;
      AudioContext.prototype.createGain = function () {
        const gain = createGain.call(this);
        volumes.push(gain);
        return gain;
      };
    });
  const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: number[] }).heard.splice(0));
  const volume = (page: Page) =>
    page.evaluate(() => (window as unknown as { volumes: GainNode[] }).volumes[0]!.gain.value);

  test('tap, collect, win and lose each sound different', async ({ page, site }) => {
    await listen(page);
    await openAndPlay(page, site);
    const [tap] = await heard(page);
    await earnPoint(page);
    await expect(page.getByRole('img', { name: `${words.score}: 1` })).toBeVisible();
    const [collect] = await heard(page);
    await finishRound(page, game.winningScore);
    await expect(named(page, words.playAgain)).toBeVisible();
    const [win] = await heard(page);
    await settled(page);
    await named(page, words.playAgain).click();
    await expect(named(page, words.pause)).toBeVisible();
    await settled(page);
    await heard(page);
    await finishRound(page, game.losingScore);
    await expect(named(page, words.playAgain)).toBeVisible();
    const [lose] = await heard(page);
    for (const sound of [tap, collect, win, lose]) expect(sound).toBeGreaterThan(0);
    expect(new Set([tap, collect, win, lose]).size).toBe(4);
  });

  test('mute silences everything at once and is kept after reloading', async ({ page, site }) => {
    await listen(page);
    await page.goto(site.url('my-game'));
    await named(page, 'Turn sound off').click();
    expect(await volume(page)).toBe(0);
    await page.reload();
    await expect(named(page, 'Turn sound on')).toBeVisible();
    expect(await volume(page)).toBe(0);
    await heard(page);
    await named(page, words.play).click();
    await expect(named(page, words.pause)).toBeVisible();
    expect(await heard(page)).toEqual([]);
  });

  test('a browser without audio plays on', async ({ page, site }) => {
    await page.addInitScript(() => Reflect.deleteProperty(window, 'AudioContext'));
    await openAndPlay(page, site);
    await finishRound(page, game.winningScore);
    await expect(page.getByRole('heading', { name: words.won })).toBeVisible();
  });
});

test.describe('changing screens', () => {
  /** Notes when the curtain starts and stops moving, and which screens appear. */
  const watch = (page: Page) =>
    page.evaluate(() => {
      const log = { times: [] as number[], screens: 0 };
      Object.assign(window, { log });
      const curtain = document.querySelector('.curtain')!;
      let moving = false;
      new MutationObserver(() => {
        const now = curtain.classList.contains('is-moving');
        if (now !== moving) log.times.push(performance.now());
        moving = now;
      }).observe(curtain, { attributes: true });
      new MutationObserver((changes) => {
        for (const change of changes) log.screens += change.addedNodes.length;
      }).observe(document.querySelector('.layer')!, { childList: true });
    });
  const log = (page: Page) =>
    page.evaluate(() => (window as unknown as { log: { times: number[]; screens: number } }).log);

  test('fades for the time in the theme, and a double tap starts one change', async ({ page, site }) => {
    await page.goto(site.url('my-game'));
    // Wait for the initial screen (including the decoded artwork) before
    // observing transitions; initial title construction is not a transition.
    await expect(named(page, words.play)).toBeVisible();
    await settled(page);
    await watch(page);
    await named(page, words.play).dblclick();
    await expect.poll(async () => (await log(page)).times.length).toBe(2);
    await page.waitForTimeout(600);
    const { times, screens } = await log(page);
    expect(screens).toBe(1);
    expect(times).toHaveLength(2);
    const took = times[1]! - times[0]!;
    expect(took).toBeGreaterThanOrEqual(theme.motion.screenMs - 5);
    expect(took).toBeLessThan(theme.motion.screenMs + 250);
  });

  test('does not fade or move when the player asked for less movement', async ({ page, site }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(site.url('my-game'));
    // Wait for the initial screen (including the decoded artwork) before
    // observing transitions; initial title construction is not a transition.
    await expect(named(page, words.play)).toBeVisible();
    await settled(page);
    await watch(page);
    await named(page, words.play).click();
    await expect(named(page, words.pause)).toBeVisible();
    expect(await log(page)).toEqual({ times: [], screens: 1 });
    await finishRound(page, game.winningScore);
    await expect(named(page, words.playAgain)).toBeVisible();
    expect((await log(page)).times).toEqual([]);
  });
});

test.describe('reading aloud', () => {
  const fakeSpeech = (page: Page) =>
    page.addInitScript(() => {
      const spoken: string[] = [];
      Object.assign(window, { spoken });
      Object.defineProperty(window, 'speechSynthesis', {
        value: {
          speak: (utterance: { text: string }) => spoken.push(utterance.text),
          cancel: () => spoken.push('(stopped)'),
        },
      });
    });
  const spoken = (page: Page) =>
    page.evaluate(() => (window as unknown as { spoken: string[] }).spoken.splice(0).join(' | '));

  test('every screen and dialog can be read, stopped, and stops when left', async ({ page, site }) => {
    await fakeSpeech(page);
    await page.goto(site.url('my-game'));
    await named(page, 'Read aloud').click();
    expect(await spoken(page)).toContain(game.title);
    await named(page, 'Stop reading').click();
    expect(await spoken(page)).toBe('(stopped)');
    await named(page, 'Read aloud').click();
    await named(page, words.play).click();
    await expect(named(page, words.pause)).toBeVisible();
    expect(await spoken(page)).toContain('(stopped)');
    await settled(page);

    await named(page, words.pause).click();
    await page.getByRole('dialog',{name:words.paused}).getByRole('button',{name:'Read aloud',exact:true}).click();
    expect(await spoken(page)).toContain(words.paused);
    await named(page, words.carryOn).click();
    expect(await spoken(page)).toBe('(stopped)');

    await finishRound(page, game.winningScore);
    await expect(named(page, words.playAgain)).toBeVisible();
    await settled(page);
    await named(page, 'Read aloud').click();
    expect(await spoken(page)).toContain(game.scoreWords(game.winningScore));

    await named(page, words.leave).click();
    await expect(named(page,words.play)).toBeVisible();
    await settled(page);
    expect(await spoken(page)).toContain('(stopped)');
  });

  test('the button is hidden without speech, and the game plays', async ({ page, site }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(Window.prototype, 'speechSynthesis');
      Reflect.deleteProperty(window, 'speechSynthesis');
      Reflect.deleteProperty(window, 'SpeechSynthesisUtterance');
    });
    await page.goto(site.url('my-game'));
    await expect(named(page, words.play)).toBeVisible();
    await expect(named(page, 'Read aloud')).toHaveCount(0);
    await named(page, words.play).click();
    await expect(named(page, words.pause)).toBeVisible();
  });
});


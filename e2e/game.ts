import type { Page } from '@playwright/test';
import { gameConfig } from '../src/game.config.ts';
import { RULES } from '../src/logic/kitchen.ts';
import type { Progress } from '../src/logic/progress.ts';
import type { PlayScene } from '../src/scenes/play-scene.ts';
import { theme } from '../src/theme.ts';
import { words } from '../src/ui/words.ts';
export const game = {
  ...gameConfig,winningScore:RULES.goal+1,losingScore:RULES.goal-2,titleWords:words.howToPlay,
  scoreWords:words.served,primarySpot:{x:27,y:22},primary:theme.colors.primary,
  saved:(score:number):Progress=>({bestScore:score,roundsPlayed:1,coins:score*7,speedLevel:0,grillLevel:0}),
} as const;
interface TestWindow { __test: {game:{scene:{getScene(name:string):PlayScene;isPaused(name:string):boolean}}} }
export const round=(page:Page)=>page.evaluate(()=>(window as unknown as TestWindow).__test.game.scene.getScene('play').round);
export const isPaused=(page:Page)=>page.evaluate(()=>(window as unknown as TestWindow).__test.game.scene.isPaused('play'));
export const finishRound=(page:Page,score:number)=>page.evaluate(points=>{
  const scene=(window as unknown as TestWindow).__test.game.scene.getScene('play');
  scene.round={...scene.round,score:points,coins:points*7,tips:points*2,timeLeftMs:60};
},score);
export const earnPoint=(page:Page)=>page.evaluate(()=>{
  const scene=(window as unknown as TestWindow).__test.game.scene.getScene('play');
  scene.round={...scene.round,playerX:1090,playerY:468,carry:scene.round.recipe};
  scene.useNearest();
});

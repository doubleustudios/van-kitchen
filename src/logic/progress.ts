import type { SaveDefinition } from '../kit/save.ts';
export interface Progress { bestScore: number; roundsPlayed: number; coins: number; grillLevel: number; speedLevel: number }
const isCount = (v:unknown):v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
export const progressSave: SaveDefinition<Progress> = {
  version:1, defaults:()=>({bestScore:0,roundsPlayed:0,coins:0,grillLevel:0,speedLevel:0}),
  validate: (data): data is Progress => typeof data==='object' && data!==null &&
    'bestScore' in data && isCount(data.bestScore) && 'roundsPlayed' in data && isCount(data.roundsPlayed) &&
    'coins' in data && isCount(data.coins) && 'grillLevel' in data && isCount(data.grillLevel) && data.grillLevel<=2 &&
    'speedLevel' in data && isCount(data.speedLevel) && data.speedLevel<=2,
  migrations:{},
};
export const addRound = (p:Progress, score:number, coins:number):Progress => ({...p, bestScore:Math.max(p.bestScore,score), roundsPlayed:p.roundsPlayed+1,coins:p.coins+coins});
export type Upgrade = 'grillLevel'|'speedLevel';
export const upgradeCost = (level:number) => level===0? 25:60;
export function buyUpgrade(p:Progress, key:Upgrade):Progress {
  const level=p[key], cost=upgradeCost(level);
  return level>=2 || p.coins<cost ? p : {...p,[key]:level+1,coins:p.coins-cost};
}

/** Pure kitchen rules. Coordinates belong to the 1280 × 720 stage. */
export const RECIPES = ['classic', 'cheese', 'deluxe'] as const;
export type Recipe = typeof RECIPES[number];
export const STATIONS = ['pantry', 'grill', 'assembly', 'serve'] as const;
export type Station = typeof STATIONS[number];
export const POSITIONS: Record<Station, {x: number; y: number}> = {
  pantry: {x: 190, y: 468}, grill: {x: 490, y: 468},
  assembly: {x: 790, y: 468}, serve: {x: 1090, y: 468},
};
export const RULES = {roundMs: 90_000, orderMs: 30_000, goal: 4, range: 76, speed: 390, cookMs: 3200, burnMs: 9600} as const;
export type Carry = 'empty' | 'raw' | 'cooked' | Recipe;
export type Grill = 'empty' | 'cooking' | 'ready' | 'burnt';
export type Feedback = 'welcome' | 'raw' | 'handsFull' | 'needRaw' | 'cooking' | 'wait' | 'ready' | 'cooked' | 'burnt' | 'needCooked' | 'assembled' | 'needBurger' | 'wrong' | 'served' | 'expired' | 'near';
export interface Round {
  playerX: number; playerY: number; timeLeftMs: number; patienceMs: number;
  score: number; coins: number; tips: number; missed: number; orderIndex: number;
  recipe: Recipe; carry: Carry; grill: Grill; grillMs: number; feedback: Feedback;
  grillLevel: number; speedLevel: number;
}
export const startRound = (grillLevel = 0, speedLevel = 0): Round => ({
  playerX: 190, playerY: 495, timeLeftMs: RULES.roundMs, patienceMs: RULES.orderMs,
  score: 0, coins: 0, tips: 0, missed: 0, orderIndex: 0, recipe: 'classic',
  carry: 'empty', grill: 'empty', grillMs: 0, feedback: 'welcome', grillLevel, speedLevel,
});
export const cookTime = (r: Round) => RULES.cookMs - r.grillLevel * 600;
export const isOver = (r: Round) => r.timeLeftMs <= 0;
export const hasWon = (score: number) => score >= RULES.goal;
export const isBurger = (carry: Carry): carry is Recipe => RECIPES.some(recipe => recipe === carry);
export const distance = (r: Round, station: Station) => Math.hypot(r.playerX - POSITIONS[station].x, r.playerY - POSITIONS[station].y);
export const nearest = (r: Round) => STATIONS.reduce((a,b) => distance(r,a) < distance(r,b) ? a : b);
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const nextOrder = (r: Round): Round => ({
  ...r, orderIndex: r.orderIndex + 1, recipe: RECIPES[(r.orderIndex + 1) % RECIPES.length]!, patienceMs: RULES.orderMs,
});
export function stepRound(r: Round, x: number, y: number, ms: number, movementMs = ms): Round {
  if (isOver(r)) return r;
  const elapsed = Math.min(Math.max(0, ms), r.timeLeftMs);
  const movement = Math.min(elapsed, Math.max(0,movementMs));
  const length = Math.max(1, Math.hypot(x,y));
  const speed = RULES.speed + r.speedLevel * 65;
  let next: Round = { ...r,
    playerX: clamp(r.playerX + x / length * speed * movement / 1000, 80, 1200),
    playerY: clamp(r.playerY + y / length * speed * movement / 1000, 448, 548),
    timeLeftMs: r.timeLeftMs - elapsed, patienceMs: Math.max(0, r.patienceMs - elapsed),
  };
  if (r.grill === 'cooking' || r.grill === 'ready') {
    next.grillMs = r.grillMs + elapsed;
    const grill = next.grillMs >= RULES.burnMs ? 'burnt' : next.grillMs >= cookTime(r) ? 'ready' : 'cooking';
    if (grill !== r.grill && grill === 'ready') next.feedback = 'ready';
    if (grill === 'burnt') next.feedback = 'burnt';
    next.grill = grill;
  }
  if (next.patienceMs === 0 && !isOver(next)) next = nextOrder({...next, missed: next.missed + 1, feedback:'expired'});
  return next;
}
export function interact(r: Round, station: Station): Round {
  if (isOver(r)) return r;
  if (distance(r, station) > RULES.range) return {...r, feedback:'near'};
  const withFeedback = (feedback: Feedback, change: Partial<Round> = {}): Round => ({...r,...change,feedback});
  switch(station) {
    case 'pantry':
      return r.carry === 'empty' && r.grill === 'empty' ? withFeedback('raw',{carry:'raw'}) : withFeedback('handsFull');
    case 'grill':
      if (r.grill === 'burnt') return withFeedback('burnt',{grill:'empty',grillMs:0});
      if (r.grill === 'cooking') return withFeedback('wait');
      if (r.grill === 'ready') return r.carry === 'empty' ? withFeedback('cooked',{grill:'empty',grillMs:0,carry:'cooked'}) : withFeedback('handsFull');
      return r.carry === 'raw' ? withFeedback('cooking',{carry:'empty',grill:'cooking',grillMs:0}) : withFeedback('needRaw');
    case 'assembly':
      if (r.carry === 'cooked') return withFeedback('assembled',{carry:'classic'});
      if (isBurger(r.carry)) return withFeedback('assembled',{carry:RECIPES[(RECIPES.indexOf(r.carry)+1)%RECIPES.length]!});
      return withFeedback('needCooked');
    case 'serve':
      if (!isBurger(r.carry)) return withFeedback('needBurger');
      if (r.carry !== r.recipe) return withFeedback('wrong');
      const tip = r.patienceMs >= 16000 ? 2 : r.patienceMs >= 7000 ? 1 : 0;
      return nextOrder(withFeedback('served',{score:r.score+1,coins:r.coins+5+tip,tips:r.tips+tip,carry:'empty'}));
  }
}

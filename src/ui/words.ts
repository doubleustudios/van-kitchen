import type { Carry, Feedback, Grill, Recipe, Station } from '../logic/kitchen.ts';
export const recipeNames: Record<Recipe,string> = {classic:'Classic burger',cheese:'Cheeseburger',deluxe:'Deluxe burger'};
export const recipeIcons: Record<Recipe,string> = {classic:'🍔',cheese:'🍔 🧀',deluxe:'🍔 🧀 🥬'};
export const stationNames: Record<Station,string> = {pantry:'1. Pantry',grill:'2. Grill',assembly:'3. Build',serve:'4. Serve'};
export const carryNames:Record<Carry,string> = {empty:'Empty hands',raw:'Raw patty',cooked:'Cooked patty',...recipeNames};
export const grillNames:Record<Grill,string> = {empty:'Grill empty',cooking:'Cooking…',ready:'Ready! Collect it',burnt:'Oops! Clear the grill'};
export const feedbackWords:Record<Feedback,string> = {
  welcome:'Start at the pantry!',raw:'Got a patty! Take it to the grill.',handsFull:'Finish this burger first.',
  needRaw:'Pick up a patty at the pantry.',cooking:'Sizzle! Wait for the grill to turn ready.',wait:'Nearly there!',
  ready:'Patty ready! Go to the grill.',cooked:'Take your patty to Build.',burnt:'Clear the grill and try a new patty.',
  needCooked:'You need a cooked patty.',assembled:'Tap Build again to change toppings, then serve.',
  needBurger:'Build a burger first.',wrong:'Not that recipe. Change the toppings at Build.',
  served:'Great job! A happy customer!',expired:'New customer! Keep going.',near:'Move closer to a station.',
};
export const words = {
  howToPlay:'Cook, build and serve delicious burgers!',
  controls:'Tap a station, or move with arrows / joystick and press E.',
  goal:'Serve four burgers in 90 seconds. Earn coins and upgrade your kitchen!',
  best:(score:number)=>`Best shift: ${score} burgers`,
  wallet:(coins:number)=>`${coins} coins in your bank`,
  notKept:'Your progress can’t be kept on this device today, but you can still play.',
  play:'Start shift',score:'Burgers served',timeLeft:'Time left',pause:'Pause',paused:'Game paused',
  pausedHelp:'Your kitchen is waiting. Take a break!',carryOn:'Keep playing',leave:'Go to the start',
  won:'Kitchen superstar!',lost:'Nice work, chef!',served:(score:number)=>`You served ${score} ${score===1?'burger':'burgers'}.`,
  earned:(coins:number,tips:number)=>`Earned ${coins} coins, including ${tips} tips.`,
  newBest:'That’s your best score ever!',playAgain:'Next shift',interact:'Use station',
  upgrade:(name:string,level:number,cost:number)=>level>=2?`${name}: MAX`:`${name} • ${cost} coins`,
  grillUpgrade:'Faster grill',speedUpgrade:'Faster chef',order:'Next order',timer:(seconds:number)=>`${seconds}s`,
  holding:(carry:Carry)=>`Holding: ${carryNames[carry]}`,instructions:'Tap a station to walk there and use it.',
} as const;

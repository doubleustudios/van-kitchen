import {describe, expect, it} from 'vitest';
import {interact,startRound,stepRound,POSITIONS,RULES,cookTime,hasWon,type Round,type Station} from './kitchen.ts';
const at = (r:Round, s:Station) => interact({...r,playerX:POSITIONS[s].x,playerY:POSITIONS[s].y},s);
function cook(r:Round) {
  r=at(r,'pantry'); r=at(r,'grill'); r=stepRound(r,0,0,cookTime(r)); return at(r,'grill');
}
describe('kitchen',()=>{
  it('completes all three recipes with correct rewards and loops',()=>{
    let r=startRound();
    for (let i=0;i<3;i++){
      r=cook(r);
      for(let j=0;j<=i;j++)r=at(r,'assembly');
      r=at(r,'serve');
      expect(r.score).toBe(i+1); expect(r.carry).toBe('empty');
    }
    expect(r.coins).toBe(21); expect(r.tips).toBe(6); expect(r.recipe).toBe('classic');
  });
  it('checks distance, raw food, busy grill, and wrong order',()=>{
    let r=startRound(); expect(interact(r,'serve').feedback).toBe('near');
    expect(at(r,'grill').feedback).toBe('needRaw');
    r=at(at(r,'pantry'),'grill'); expect(at(r,'grill').feedback).toBe('wait');
    r=at(stepRound(r,0,0,cookTime(r)),'grill');
    r=at(at(r,'assembly'),'assembly'); r=at(r,'serve');
    expect(r.feedback).toBe('wrong'); expect(r.coins).toBe(0); expect(r.carry).toBe('cheese');
  });
  it('burns forgotten food and permits recovery',()=>{
    let r=at(at(startRound(),'pantry'),'grill'); r=stepRound(r,0,0,RULES.burnMs);
    expect(r.grill).toBe('burnt'); r=at(r,'grill'); expect(r.grill).toBe('empty'); expect(at(r,'pantry').carry).toBe('raw');
  });
  it('expires orders without paying and ends safely',()=>{
    let r=stepRound(startRound(),0,0,RULES.orderMs); expect(r.missed).toBe(1); expect(r.recipe).toBe('cheese');
    r=stepRound(r,0,0,RULES.roundMs); expect(r.timeLeftMs).toBe(0); expect(interact(r,'pantry')).toBe(r);
    expect(stepRound(r,1,0,50)).toBe(r);
  });
  it('normalizes diagonal input, clamps position and allows upgrades',()=>{
    let r=startRound(); const moved=stepRound(r,1,1,100);
    expect(Math.hypot(moved.playerX-r.playerX,moved.playerY-r.playerY)).toBeCloseTo(39);
    expect(stepRound(r,100,0,10000).playerX).toBe(1200);
    expect(cookTime(startRound(2))).toBeLessThan(cookTime(r));
    expect(stepRound(startRound(0,1),1,0,100).playerX).toBeGreaterThan(stepRound(r,1,0,100).playerX);
  });
  it('cooking clock advances at low frame rates without teleporting movement',()=>{
    const r=at(at(startRound(),'pantry'),'grill');
    const next=stepRound(r,1,0,1000,100);
    expect(next.grillMs).toBe(1000);
    expect(next.timeLeftMs).toBe(RULES.roundMs-1000);
    expect(next.playerX-r.playerX).toBeCloseTo(39);
  });
  it('a reasonable player can reach the goal inside a shift',()=>{
    let r=startRound();
    for(let i=0;i<4;i++){
      r=cook(r); for(let j=0;j<=i%3;j++)r=at(r,'assembly'); r=at(r,'serve');
      r=stepRound(r,0,0,6000);
    }
    expect(hasWon(r.score)).toBe(true); expect(r.timeLeftMs).toBeGreaterThan(0);
  });
});

import { expect, it } from 'vitest';
import { openSave } from '../kit/save.ts';
import { addRound, progressSave, buyUpgrade } from './progress.ts';
it('keeps score, coins and levels, not just the latest result',()=>{
  const p=addRound(addRound(progressSave.defaults(),6,36),2,12);
  expect(p).toMatchObject({bestScore:6,roundsPlayed:2,coins:48});
  const next=buyUpgrade(p,'grillLevel'); expect(next).toMatchObject({grillLevel:1,coins:23});
  expect(buyUpgrade(next,'grillLevel')).toBe(next);
});
it('saves and reopens purchases',()=>{
  const save=openSave('kitchen-test',progressSave,localStorage);
  save.update(p=>buyUpgrade(addRound(p,5,40),'speedLevel'));
  const next=openSave('kitchen-test',progressSave,localStorage);
  expect(next.data).toMatchObject({coins:15,speedLevel:1,bestScore:5});
});
it('rejects invalid levels or currency',()=>{
  expect(progressSave.validate({...progressSave.defaults(),coins:-1})).toBe(false);
  expect(progressSave.validate({...progressSave.defaults(),grillLevel:3})).toBe(false);
});

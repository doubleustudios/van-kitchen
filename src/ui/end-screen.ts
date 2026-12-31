import {icon} from '../kit/icons.ts';
import {button,panel,row,text} from '../kit/parts.ts';
import type {Screen} from '../kit/screens.ts';
import {words} from './words.ts';
export interface Ending {won:boolean;score:number;coins:number;tips:number;newBest:boolean;kept:boolean}
export function endScreen(ending:Ending,options:{readAloud:(words:()=>string)=>HTMLElement;onPlayAgain:()=>void;onHome:()=>void}):Screen{
  const title=ending.won?words.won:words.lost;
  const again=button({label:words.playAgain,kind:'go',icon:'again',onPress:options.onPlayAgain});
  const home=button({label:words.leave,kind:'plain',icon:'home',onPress:options.onHome});
  const count=document.createElement('div');count.className='end-score';count.append(icon('coin'),String(ending.score));count.setAttribute('role','img');count.setAttribute('aria-label',words.served(ending.score));
  const lines=[words.served(ending.score),words.earned(ending.coins,ending.tips),...(ending.newBest?[words.newBest]:[]),...(!ending.kept?[words.notKept]:[])];
  const element=document.createElement('section');element.className='end-screen';
  element.append(panel(text('h2',title),count,...lines.map(line=>text('p',line)),row(options.readAloud(()=>[title,...lines].join('. ')),again),home));
  return {element,focus:again};
}

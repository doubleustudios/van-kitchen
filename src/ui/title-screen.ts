import {button,row,text} from '../kit/parts.ts';
import type { Screen } from '../kit/screens.ts';
import {upgradeCost,type Progress,type Upgrade} from '../logic/progress.ts';
import {words} from './words.ts';
import {artwork} from '../assets/art.ts';
export function titleScreen(options:{
  title:string; progress:Progress; kept:boolean; readAloud:(words:()=>string)=>HTMLElement; onPlay:()=>void; onUpgrade:(key:Upgrade)=>Progress;
}):Screen{
  let p=options.progress;
  const element=document.createElement('section');element.className='title-screen';
  const logo=document.createElement('img');logo.className='burger-logo';logo.alt='';logo.src=artwork.deluxe;
  const play=button({label:words.play,kind:'go',icon:'play',onPress:options.onPlay});
  const best=text('p',words.best(p.bestScore),'best'), wallet=text('p',words.wallet(p.coins),'bank');
  const grill=button({label:'',onPress:()=>{p=options.onUpgrade('grillLevel');refresh();}});
  const speed=button({label:'',onPress:()=>{p=options.onUpgrade('speedLevel');refresh();}});
  const refresh=()=>{
    wallet.textContent=words.wallet(p.coins);
    for(const [btn,key,name] of [[grill,'grillLevel',words.grillUpgrade],[speed,'speedLevel',words.speedUpgrade]] as const){
      const level=p[key],cost=upgradeCost(level);btn.querySelector('span')!.textContent=words.upgrade(name,level,cost);btn.disabled=level>=2||p.coins<cost;
    }
  };refresh();
  const speak=options.readAloud(()=>[options.title,words.howToPlay,words.controls,words.goal,best.textContent,wallet.textContent].join('. '));
  element.append(logo,text('h1',options.title),text('p',words.howToPlay),text('p',words.controls,'small'),text('p',words.goal,'small'),row(speak,play),row(best,wallet),row(grill,speed));
  if(!options.kept)element.append(text('p',words.notKept,'small warning'));
  return {element,focus:play};
}

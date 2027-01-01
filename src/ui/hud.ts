import {button,iconButton,progressBar,scoreCounter,text} from '../kit/parts.ts';
import {joystick} from '../kit/joystick.ts';
import type {Screen} from '../kit/screens.ts';
import {STATIONS,RULES,type Round,type Station} from '../logic/kitchen.ts';
import {words,recipeNames,stationNames,feedbackWords,grillNames} from './words.ts';
import {artwork} from '../assets/art.ts';
export interface Hud extends Screen { update(r:Round):void; release():void }
export function hud(options:{
  onPause:()=>void; onStation:(s:Station)=>void; onStick:(x:number,y:number)=>void; onUse:()=>void; readAloud:(words:()=>string)=>HTMLElement;
}):Hud{
  const section=document.createElement('section');section.className='kitchen-hud';
  const header=document.createElement('div');header.className='hud';
  const score=scoreCounter(words.score,'coin'),time=progressBar(words.timeLeft,1),clock=text('p',words.timer(90),'clock');
  const ticket=document.createElement('div');ticket.className='ticket';
  const order=text('p',words.order,'ticket-label'), recipe=text('p','','ticket-recipe'), patience=progressBar(words.order,1);
  const recipeArt=document.createElement('img');recipeArt.className='ticket-art';recipeArt.alt='';
  ticket.append(order,recipeArt,recipe,patience.element);
  header.append(score.element,clock,time.element,iconButton({icon:'pause',label:words.pause,onPress:options.onPause}));
  const stations=document.createElement('div');stations.className='stations';
  for(const name of STATIONS)stations.append(button({label:stationNames[name],onPress:()=>options.onStation(name)}));
  const controls=document.createElement('div');controls.className='controls';
  const stick=joystick(options.onStick);
  const messages=document.createElement('div');messages.className='messages';
  const carried=text('p','','carry'),grill=text('p','','grill'),feedback=text('p','','feedback');
  feedback.setAttribute('role','status');
  messages.append(carried,grill,feedback);
  const read=options.readAloud(()=>[recipe.textContent,carried.textContent,grill.textContent,feedback.textContent].join('. '));
  const use=button({label:words.interact,kind:'go',onPress:options.onUse});
  controls.append(stick.element,messages,read,use);
  section.append(header,ticket,stations,controls);
  const onKey=(event:KeyboardEvent)=>{if(!event.repeat&&(event.key==='Escape'||event.key.toLowerCase()==='p'))options.onPause();};
  window.addEventListener('keydown',onKey);
  const say=(el:HTMLElement,value:string)=>{if(el.textContent!==value)el.textContent=value;};
  let lastTime=-1,lastPatience=-1,lastRecipe='';
  return {element:section,release:stick.release,
    update:r=>{
      score.set(r.score);
      const timeBucket=Math.round(r.timeLeftMs/100),patienceBucket=Math.round(r.patienceMs/100);
      if(timeBucket!==lastTime){time.set(r.timeLeftMs/RULES.roundMs);lastTime=timeBucket;}
      if(patienceBucket!==lastPatience){patience.set(r.patienceMs/RULES.orderMs);lastPatience=patienceBucket;}
      say(clock,words.timer(Math.ceil(r.timeLeftMs/1000)));say(recipe,recipeNames[r.recipe]);
      if(lastRecipe!==r.recipe){recipeArt.src=artwork[r.recipe];lastRecipe=r.recipe;}
      say(carried,words.holding(r.carry));say(grill,grillNames[r.grill]);say(feedback,feedbackWords[r.feedback]);
    },
    onLeave:()=>{stick.dispose();window.removeEventListener('keydown',onKey);}
  };
}

import {artwork} from './assets/art.ts';
import {gameConfig} from './game.config.ts';
import {createKit} from './kit/kit.ts';
import {keepOffline} from './kit/offline.ts';
import {createPhaserGame} from './kit/phaser-game.ts';
import {hasWon,type Round} from './logic/kitchen.ts';
import {addRound,buyUpgrade,progressSave} from './logic/progress.ts';
import {PlayScene,type PlayEvents} from './scenes/play-scene.ts';
import {sounds} from './sounds.ts';
import {theme} from './theme.ts';
import {endScreen} from './ui/end-screen.ts';
import {hud,type Hud} from './ui/hud.ts';
import {openPauseDialog} from './ui/pause-dialog.ts';
import {titleScreen} from './ui/title-screen.ts';
import './ui/game.css';
const PLAY='play';
let playing=false;
let screen:Hud|null=null;
let game:Awaited<ReturnType<typeof createPhaserGame>>|null=null;
const kit=createKit({config:gameConfig,theme,sounds,save:progressSave,
  onPause:()=>{screen?.release();if(game?.scene.isActive(PLAY))game.scene.pause(PLAY);},
  onResume:()=>{if(playing)game?.scene.resume(PLAY);}
});
const {screens,dialogs,readAloud,save,sound}=kit;
game=await createPhaserGame({stage:kit.stage,width:gameConfig.width,height:gameConfig.height,backgroundColor:theme.colors.background,renderer:'canvas',scenes:{[PLAY]:PlayScene}});
// Decode the small art pack once, before starting a scene. Subsequent shifts
// can start/pause synchronously and reuse the cached textures.
await Promise.all(Object.entries(artwork).map(async ([key,url])=>{
  const picture=new Image();picture.src=url;await picture.decode();
  game!.textures.addImage(key,picture);
}));
const scene=()=>game!.scene.getScene(PLAY) as PlayScene;
function showTitle(){
  screens.show(()=>{
    playing=false;screen=null;game!.scene.stop(PLAY);
    save.refresh();
    return titleScreen({title:gameConfig.title,progress:save.data,kept:save.kept,readAloud,onPlay:showPlay,
      onUpgrade:key=>{save.refresh();save.update(p=>buyUpgrade(p,key));return save.data;}});
  });
}
function showPlay(){
  screens.show(()=>{
    save.refresh();
    const allowed=()=>playing&&!dialogs.isOpen&&!screens.changing&&game!.scene.isActive(PLAY);
    screen=hud({readAloud,
      onStation:s=>{if(allowed())scene().goTo(s);},
      onStick:(x,y)=>{if(allowed())scene().push(x,y);},
      onUse:()=>{if(allowed())scene().useNearest();},
      onPause:()=>{if(!allowed())return;openPauseDialog({dialogs,readAloud,onLeave:()=>{playing=false;dialogs.closeAll();showTitle();}});}
    });
    const events:PlayEvents={grillLevel:save.data.grillLevel,speedLevel:save.data.speedLevel,onUpdate:r=>screen?.update(r),onServe:()=>sound.play('collect'),onOver:showEnd};
    playing=true;game!.scene.start(PLAY,events);game!.scene.pause(PLAY);
    const letGo=kit.hold.take();
    return {...screen,onShown:letGo};
  });
}
function showEnd(r:Round){
  if(!playing)return;
  playing=false;screen?.release();
  save.refresh();
  const newBest=r.score>save.data.bestScore;
  save.update(p=>addRound(p,r.score,r.coins));
  const ending={won:hasWon(r.score),score:r.score,coins:r.coins,tips:r.tips,newBest,kept:save.kept};
  sound.play(ending.won?'win':'tryAgain');
  screens.show(()=>{screen=null;game!.scene.stop(PLAY);return endScreen(ending,{readAloud,onPlayAgain:showPlay,onHome:showTitle});});
}
showTitle();keepOffline();
if(import.meta.env.DEV||import.meta.env.MODE==='e2e')Object.assign(window,{__test:{kit,game}});

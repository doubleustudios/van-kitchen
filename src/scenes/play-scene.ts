import Phaser from 'phaser';
import { useGameUnits } from '../kit/phaser-game.ts';
import { toPhaserColor } from '../kit/theme-css.ts';
import { theme } from '../theme.ts';
import { prefersReducedMotion } from '../kit/motion.ts';
import { isOver, interact, nearest, POSITIONS, RULES, startRound, stepRound, type Round, type Station } from '../logic/kitchen.ts';
export interface PlayEvents {
  onUpdate: (r:Round)=>void;
  onServe: (score:number)=>void;
  onOver: (r:Round)=>void;
  grillLevel:number;
  speedLevel:number;
}
const c = Object.fromEntries(Object.entries(theme.colors).map(([key,value])=>[key,toPhaserColor(value)])) as Record<keyof typeof theme.colors,number>;
export class PlayScene extends Phaser.Scene {
  round:Round=startRound();
  private report!:PlayEvents;
  private chef!:Phaser.GameObjects.Container;
  private food!:Phaser.GameObjects.Image;
  private chefArt!:Phaser.GameObjects.Image;
  private grillFood!:Phaser.GameObjects.Image;
  private reducedMotion=false;
  private grillArt!:Phaser.GameObjects.Graphics;
  private keys!: Record<'LEFT'|'RIGHT'|'UP'|'DOWN'|'A'|'D'|'W'|'S',Phaser.Input.Keyboard.Key>;
  private target:Station|null=null;
  private stick={x:0,y:0};
  private lastCarry='';
  private lastGrill='';
  private lastFrame: number | null = null;
  init(events:PlayEvents){
    this.report=events; this.round=startRound(events.grillLevel,events.speedLevel);
    this.target=null; this.stick={x:0,y:0}; this.lastCarry=''; this.lastGrill=''; this.lastFrame=null;
  }
  create(){
    useGameUnits(this);
    this.cameras.main.setBackgroundColor(c.background);
    this.reducedMotion=prefersReducedMotion();
    this.drawKitchen();
    this.grillArt=this.add.graphics();
    this.grillFood=this.add.image(490,280,'raw').setVisible(false);
    this.food=this.add.image(43,-5,'raw').setVisible(false);
    this.chef=this.drawChef();
    this.keys=this.input.keyboard!.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S',false) as typeof this.keys;
    // React to the key event itself. A quick tap can start and end between
    // rendered frames on a busy browser, so polling JustDown can miss it.
    const onUseKey = (event: KeyboardEvent) => {
      if (!event.repeat && event.key.toLowerCase()==='e') this.useNearest();
    };
    window.addEventListener('keydown',onUseKey);
    this.events.on(Phaser.Scenes.Events.PAUSE,this.letGo,this);
    this.game.events.on(Phaser.Core.Events.BLUR,this.letGo,this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>{
      window.removeEventListener('keydown',onUseKey);
      this.events.off(Phaser.Scenes.Events.PAUSE,this.letGo,this);
      this.game.events.off(Phaser.Core.Events.BLUR,this.letGo,this);
    });
    this.report.onUpdate(this.round);
  }
  goTo(station:Station){ if (!isOver(this.round) && this.scene.isActive()) this.target=station; }
  push(x:number,y:number){this.stick={x,y:-y};if(x||y)this.target=null;}
  useNearest(){if(!isOver(this.round) && this.scene.isActive()){this.target=null;this.use(nearest(this.round));}}
  private use(station:Station){
    const before=this.round.score;
    this.round=interact(this.round,station);
    this.report.onUpdate(this.round);
    if(this.round.score>before)this.report.onServe(this.round.score);
  }
  override update(_time:number,delta:number){
    let x=Number(this.keys.RIGHT.isDown||this.keys.D.isDown)-Number(this.keys.LEFT.isDown||this.keys.A.isDown);
    let y=Number(this.keys.DOWN.isDown||this.keys.S.isDown)-Number(this.keys.UP.isDown||this.keys.W.isDown);
    if(x||y){this.target=null;}else{x=this.stick.x;y=this.stick.y;}
    // Use actual active elapsed time for game clocks. Limit movement separately.
    const now=performance.now();
    const elapsed=this.lastFrame===null?Math.min(delta,100):Math.min(1000,Math.max(0,now-this.lastFrame));
    this.lastFrame=now;
    const ms=Math.min(100,elapsed);
    if(this.target){
      const p=POSITIONS[this.target], dx=p.x-this.round.playerX, dy=p.y-this.round.playerY;
      const d=Math.hypot(dx,dy), travel=(RULES.speed+65*this.round.speedLevel)*ms/1000;
      if(d<=Math.max(12,travel)){
        const chosen=this.target;this.target=null;this.round={...this.round,playerX:p.x,playerY:p.y};this.use(chosen);x=0;y=0;
      }else {x=dx/d;y=dy/d;}
    }
    const previousX=this.round.playerX, previousY=this.round.playerY;
    this.round=stepRound(this.round,x,y,elapsed,ms);
    this.chef.setPosition(this.round.playerX,this.round.playerY);
    const moving=Math.hypot(this.round.playerX-previousX,this.round.playerY-previousY)>0.2;
    if(Math.abs(x)>0.1) this.chefArt.setFlipX(x<0);
    this.chefArt.y=28+(moving&&!this.reducedMotion?Math.sin(now/62)*2.5:0);
    this.paintFood();this.paintGrill();
    this.report.onUpdate(this.round);
    if(isOver(this.round)){this.scene.pause();this.report.onOver(this.round);}
  }
  private letGo(){this.input.keyboard?.resetKeys();this.target=null;this.stick={x:0,y:0};this.lastFrame=null;}
  private drawKitchen(){
    // One compressed, static background; no per-frame vector rendering.
    this.add.image(0,168,'kitchen').setOrigin(0,0).setDisplaySize(1280,391);
    const trim=this.add.graphics();
    trim.fillStyle(c.shadow);trim.fillRect(0,164,1280,4);trim.fillRect(0,555,1280,4);
  }
  private drawChef(){
    // Keep the landing marker theme-driven and easy to see against detailed art.
    const marker=this.add.graphics();
    marker.fillStyle(c.ink,0.42);marker.fillEllipse(0,33,94,24);
    marker.fillStyle(c.primary);marker.fillEllipse(0,28,88,22);
    this.chefArt=this.add.image(0,28,'chef').setOrigin(0.5,1);
    this.chefArt.setScale(134/this.chefArt.height);
    return this.add.container(this.round.playerX,this.round.playerY,[marker,this.chefArt,this.food]).setDepth(2);
  }
  private paintFood(){
    if(this.lastCarry===this.round.carry)return;
    this.lastCarry=this.round.carry;
    if(this.round.carry==='empty'){this.food.setVisible(false);return;}
    this.food.setTexture(this.round.carry).setVisible(true);
    this.food.setScale(59/Math.max(this.food.width,this.food.height));
  }
  private paintGrill(){
    if(this.lastGrill===this.round.grill)return;
    this.lastGrill=this.round.grill;this.grillArt.clear();
    if(this.round.grill==='empty'){this.grillFood.setVisible(false);return;}
    const key=this.round.grill==='cooking'?'raw':this.round.grill==='ready'?'cooked':'burnt';
    this.grillFood.setTexture(key).setVisible(true);
    this.grillFood.setScale(76/this.grillFood.width);
    if(this.round.grill==='ready'){
      this.grillArt.lineStyle(6,c.highlight);this.grillArt.strokeEllipse(490,280,90,64);
    }
  }
}

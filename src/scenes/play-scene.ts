import Phaser from 'phaser';
import { useGameUnits } from '../kit/phaser-game.ts';
import { toPhaserColor } from '../kit/theme-css.ts';
import { theme } from '../theme.ts';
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
  private food!:Phaser.GameObjects.Graphics;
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
    this.cameras.main.setBackgroundColor(c.floor);
    this.drawKitchen();
    this.grillArt=this.add.graphics();
    this.food=this.add.graphics();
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
    this.round=stepRound(this.round,x,y,elapsed,ms);
    this.chef.setPosition(this.round.playerX,this.round.playerY);
    this.paintFood();this.paintGrill();
    this.report.onUpdate(this.round);
    if(isOver(this.round)){this.scene.pause();this.report.onOver(this.round);}
  }
  private letGo(){this.input.keyboard?.resetKeys();this.target=null;this.stick={x:0,y:0};this.lastFrame=null;}
  private drawKitchen(){
    const key='kitchen-backdrop';
    if(this.textures.exists(key)){this.add.image(0,0,key).setOrigin(0,0);return;}
    const g=this.add.graphics();
    // Warm checkerboard linoleum and a shopfront wall.
    for(let y=168;y<560;y+=64)for(let x=0;x<1280;x+=64){
      if((x/64+Math.floor((y-168)/64))%2===0){g.fillStyle(c.tile);g.fillRect(x,y,64,64);}
    }
    g.fillStyle(c.floor);g.fillRect(0, 0, 1280,168);
    g.fillStyle(c.background);g.fillRect(0,0,1280,165);
    g.fillStyle(c.shadow);g.fillRoundedRect(34,191,1212,145,24);
    g.fillStyle(c.panel);g.fillRoundedRect(34,174,1212,145,24);
    for(const station of Object.keys(POSITIONS) as Station[]){
      const x=POSITIONS[station].x;
      g.fillStyle(c.shadow);g.fillRoundedRect(x-125,210,250,110,16);
      g.fillStyle(station==='serve'?c.mint:c.counter);g.fillRoundedRect(x-125,198,250,110,16);
      g.fillStyle(c.panel);g.fillRoundedRect(x-113,209,226,80,12);
      if(station==='pantry'){
        for(let i=0;i<3;i++){
          g.fillStyle(c.bun);g.fillEllipse(x-69+i*68,241,58,30);
          g.fillStyle(c.raw);g.fillEllipse(x-69+i*68,259,58,21);
        }
      }else if(station==='grill'){
        g.fillStyle(c.grill);g.fillRoundedRect(x-103,214,206,68,10);
        g.lineStyle(3,c.steel);for(let i=0;i<8;i++)g.lineBetween(x-84+i*24,220,x-84+i*24,276);
      }else if(station==='assembly'){
        g.fillStyle(c.cheese);g.fillRoundedRect(x-98,222,50,50,5);
        g.fillStyle(c.lettuce);g.fillCircle(x,247,27);
        g.fillStyle(c.tomato);g.fillCircle(x+77,247,27);
      }else{
        g.fillStyle(c.window);g.fillRoundedRect(x-98,217,196,64,10);
        for(let i=0;i<3;i++){g.fillStyle(c.skin);g.fillCircle(x-60+i*60,243,22);g.fillStyle(c.ink);g.fillCircle(x-66+i*60,238,3);g.fillCircle(x-54+i*60,238,3);}
      }
    }
    g.fillStyle(c.background);g.fillRect(0,559,1280,161);
    g.fillStyle(c.shadow);g.fillRect(0,551,1280,8);
    // Bake the static room once; hundreds of vector commands need not be
    // submitted again at every frame, especially on Retina/software rendering.
    g.generateTexture(key,1280,720);g.destroy();this.add.image(0,0,key).setOrigin(0,0);
  }
  private drawChef(){
    const g=this.add.graphics();
    g.fillStyle(c.shadow,0.65);g.fillEllipse(0,31,84,24);
    g.fillStyle(c.primary);g.fillRoundedRect(-33,-4,66,47,18);
    g.fillStyle(c.chef);g.fillRoundedRect(-22,2,44,33,7);
    g.fillStyle(c.skin);g.fillCircle(0,-23,28);
    g.fillStyle(c.ink);g.fillCircle(-9,-23,3);g.fillCircle(9,-23,3);
    g.lineStyle(3,c.ink);g.beginPath();g.arc(0,-19,7,0.3,Math.PI-0.3);g.strokePath();
    g.fillStyle(c.chef);g.fillRoundedRect(-29,-62,58,29,8);g.fillCircle(-22,-61,17);g.fillCircle(0,-70,20);g.fillCircle(22,-61,17);
    g.fillStyle(c.apron);g.fillRect(-29,-47,58,7);
    return this.add.container(this.round.playerX,this.round.playerY,[g,this.food]).setDepth(2);
  }
  private paintFood(){
    if(this.lastCarry===this.round.carry)return;
    this.lastCarry=this.round.carry;const g=this.food;g.clear();
    if(this.round.carry==='empty')return;
    const x=45,y=11;
    g.fillStyle(c.panel);g.fillEllipse(x,y+13,49,19);
    if(this.round.carry==='raw'||this.round.carry==='cooked'){
      g.fillStyle(this.round.carry==='raw'?c.raw:c.patty);g.fillEllipse(x,y,44,26);
    }else{
      g.fillStyle(c.bun);g.fillRoundedRect(x-22,y+2,44,15,6);
      g.fillStyle(c.patty);g.fillRoundedRect(x-24,y-7,48,12,5);
      if(this.round.carry!=='classic'){g.fillStyle(c.cheese);g.fillRect(x-23,y-10,46,6);}
      if(this.round.carry==='deluxe'){g.fillStyle(c.lettuce);g.fillRoundedRect(x-24,y-17,48,7,3);}
      g.fillStyle(c.bun);g.fillRoundedRect(x-22,y-28,44,16,8);
    }
  }
  private paintGrill(){
    if(this.lastGrill===this.round.grill)return;
    this.lastGrill=this.round.grill;const g=this.grillArt;g.clear();
    if(this.round.grill==='empty')return;
    g.fillStyle(this.round.grill==='burnt'?c.ink:this.round.grill==='cooking'?c.raw:c.patty);g.fillEllipse(490,246,68,40);
    if(this.round.grill==='ready'){g.lineStyle(6,c.highlight);g.strokeCircle(490,246,42);}
  }
}

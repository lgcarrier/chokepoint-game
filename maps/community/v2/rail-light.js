import {skySource} from '../../../engine/world.js';
import {startLights} from './facility-light.js';

const sky=`precision highp float;
    varying vec3 vDir;
    uniform float uEnv;
    uniform vec3 uSunDir,uZen,uHor,uHorAway,uSunCol;
    float skyHash(vec2 q){ vec3 p=fract(q.xyx*vec3(.103,.117,.138)); p+=dot(p,p.yzx+31.75);return fract((p.x+p.y)*p.z); }
    float skyField(vec2 q){
      vec2 k=floor(q), f=fract(q);f=f*f*(3.-2.*f);
      return mix(mix(skyHash(k),skyHash(k+vec2(1.,0.)),f.x),mix(skyHash(k+vec2(0.,1.)),skyHash(k+1.),f.x),f.y);
    }
    void main(){
      vec3 d=normalize(vDir);float h=max(d.y,0.);
      float s=max(dot(d,uSunDir),0.);
      vec3 col=mix(mix(uHorAway,uHor,.21+.79*s),uZen,pow(h,.48));
      vec2 q=d.xz*vec2(2.7,4.8)/(h+.158);
      float cloud=skyField(q)*.57+skyField(q*2.19)*.26+skyField(q*5.2)*.12+skyField(q*11.)*.05;
      col=mix(col,vec3(.96,.923,.849),smoothstep(.49,.76,cloud)*.61*smoothstep(.01,.33,h));
      col+=uSunCol*(.117*pow(s,12.)+.39*pow(s,364.)+2.5*pow(s,4000.));
      if(d.y<0.)col=mix(uHor,vec3(.24,.21,.17),smoothstep(0.,.6,-d.y));
      gl_FragColor=vec4(col,1.);
    }`;

export function configure(api,data) {
  const [sun,zenith,horizon,away,fog]=data.colors;
  api.Mn.dir.set(...data.sun).normalize();
  api.Mn.color.setRGB(...sun);
  api.Mn.intensity=data.graphics.initial.sun;
  api.en.zenith.setRGB(...zenith);
  api.en.horizon.setRGB(...horizon);
  api.en.horizonAway.setRGB(...away);
  api.en.fog.setRGB(...fog);
  api.H6=sky;
  skySource.directSun=false;
  skySource.gain=2;
  skySource.interiorGain=1;
  for(const preset of Object.values(api.Pr))preset.rain=0;
}

function ambience(G,weather) {
  const loops={hum:[],wind:[]},next=new Map(),pending=[];
  const jet=weather.triggers.find(source=>source.id==='jet');
  let time=0,jetUntil=0;
  function fallback(audio,pos,playing){
    for(const kind of ['hum','wind']){
      if(!loops[kind].length&&playing&&typeof audio?.loop==='function'){
        for(let i=0;i<2;i++)loops[kind].push(audio.loop(kind==='hum'?'relay_hum':'wind',
          {gain:0,pos:[0,0,0],ref:8,roll:1,fade:2}));
      }
      const near=weather[kind].map(p=>({p,d:(p[0]-pos.x)**2+(p[1]-pos.y)**2+(p[2]-pos.z)**2}));
      near.sort((a,b)=>a.d-b.d);
      loops[kind].forEach((loop,i)=>{
        if(near[i])loop.setPos(near[i].p);
        loop.setGain(playing&&near[i]?.d<900?(kind==='hum'?.16:.09):0);
      });
    }
  }
  return dt=>{
    const audio=G.audio,managed=!!audio?.emitGameplaySound;
    const playing=G.game?.state==='playing'&&audio?.ctx?.state==='running';
    const pos=G.spectator?.active?G.camera.position:G.player?.pos;
    if(!pos)return;
    if(!managed){
      fallback(audio,pos,playing);
      if(!loops.hum.length)return;
    }
    if(!playing)return;
    time+=dt;
    for(const cue of weather.triggers){
      if(time<(next.get(cue)||0))continue;
      const {min,max}=cue;
      const touches=p=>p.x>=min[0]-.32&&p.x<=max[0]+.32&&p.z>=min[2]-.32&&p.z<=max[2]+.32&&
        p.y+1.8>=min[1]&&p.y<=max[1];
      const inside=G.matchRounds?G.matchRounds.state.players.some(a=>a.alive&&touches(a.position)):
        G.player?.alive&&touches(pos);
      if(inside){
        next.set(cue,time+cue.wait);
        pending.push({at:time+cue.delay,cue});
      }
    }
    for(let i=pending.length-1;i>=0;i--){
      if(time<pending[i].at)continue;
      const {cue}=pending.splice(i,1)[0];
      if(managed)G.events.emit('world:ambient',{id:cue.id});
      else if(cue.id==='wren')audio.play?.('gull_cry',{pos:cue.pos,gain:.12,ref:12});
      else jetUntil=time+4;
    }
    if(jet&&time<jetUntil){
      loops.wind[1]?.setPos(jet.pos);
      loops.wind[1]?.setGain(.28);
    }
  };
}

export function installWeather(G,data,level) {
  const lights=startLights(G,data.weather.lamps,level.root);
  const sounds=ambience(G,data.weather);
  level.shedLights=level.root.children.filter(o=>o.isPointLight);
  for(const lamp of level.shedLights)lamp.intensity=0;
  G.render.post.wet=G.mats.uniforms.wet.value=0;
  // Both simulation and ground passes advance the shared timers.
  const update=(dt=0)=>{sounds(dt);lights(dt)};
  const tick=level.update;
  level.update=function(dt){
    update(dt);
    G.render.post.wet=0;
    tick?.call(this,dt);
  };
  return update;
}

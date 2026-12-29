import test from 'node:test';
import assert from 'node:assert/strict';
import {createPainter} from '../rendering/VintageFinish.js';

test('switching native HUD cells keeps one WebGL buffer and a tightly cropped draw source', t => {
  const sizes=[], blits=[], viewports=[], contexts=[];
  const gl=new Proxy({
    viewport:(...args)=>viewports.push(args),
    isContextLost:()=>false, getProgramParameter:()=>true,
  },{get:(target,key)=>target[key] ?? (()=>({}))});
  const previous=globalThis.document;
  t.after(()=>{ if (previous) globalThis.document=previous; else delete globalThis.document; });
  globalThis.document={createElement(){
    const c={_w:300,_h:150};
    Object.defineProperties(c,{
      width:{get:()=>c._w,set:n=>{c._w=n;if(c.gpu)sizes.push(n);}},
      height:{get:()=>c._h,set:n=>{c._h=n;if(c.gpu)sizes.push(n);}}
    });
    c.getContext=(kind,options)=>{
      if(kind==='webgl2'){c.gpu=true;contexts.push(c);return gl;}
      return {clearRect(){}, drawImage:(source,...args)=>{if(source.gpu)blits.push(args);}};
    };
    return c;
  }};
  const state={gain:1,gloss:.7,wet:.2,keyX:0,keyY:1,tint:[1,1,1],revision:1,paints:0};
  const painter=createPainter(state);
  const sheet={image:{},gunImage:{}};
  for(const [width,height] of [[960,489],[1296,555],[1998,561],[1152,648],[960,489]]){
    const cell=[[0,0,width,height],0,0,width,height];
    const pose={width,height},frame={};
    const paint=()=>painter.paint('high',pose,sheet,frame,cell,cell,1,'moretti_twin_40');
    const art=paint();
    assert.equal(state.path,'layered');
    assert.deepEqual([art.width,art.height],[width,height]);
    assert.deepEqual(viewports.at(-1),[0,0,width,height]);
    assert.deepEqual(blits.at(-1),[0,contexts[0].height-height,width,height,0,0,width,height]);
    assert.equal(paint(),art);
  }
  assert.equal(contexts.length,1);
  assert.deepEqual(sizes,[]);
  assert.equal(blits.length,5);
  painter.dispose();
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { validateRoutes } from '../maps/community/v2/routes.js';

const box = (min,max) => ({min,max});
const file = new URL('../examples/industrial.cpmap',import.meta.url);
const {brushes,spawns,variants,playerStart,vantage} = JSON.parse(readFileSync(file,'utf8'));
const {A,B} = variants[0].sites;
const targets = [...spawns.OPS,...spawns.MRC,...A.posts,...B.posts,playerStart];

test('Industrial spawns, posts and the loading platform share a route', () => {
  assert.equal(targets.length,15);
  validateRoutes(brushes,[...targets,vantage.stairsFoot,vantage.roof]);
  validateRoutes(brushes,targets.toReversed());
});

test('A sealed yard or an unreachable loading platform fails preflight', () => {
  const barrier = box([-18,0,10],[18,4,11]);
  assert.throws(()=>validateRoutes([...brushes,barrier],targets), /Disconnected/);
  const withoutStairs = brushes.filter(b=>b.material!=='metalGrate');
  assert.equal(brushes.length-withoutStairs.length,2);
  assert.throws(()=>validateRoutes(withoutStairs,targets), /Disconnected.*-11/);
});

test('Feet, headroom and radius are checked at the exact requested position', () => {
  const floor = box([-4,-1,-4],[4,0,4]);
  const origin = [[0,0,0]];
  assert.throws(()=>validateRoutes([floor],[[0,.11,0]]), /Unsupported/);
  assert.throws(()=>validateRoutes([floor],[[3.8,0,0]]), /Unsupported/);
  assert.throws(()=>validateRoutes(brushes,[...targets,[-11,0,-10]]), /Obstructed/);
  assert.throws(()=>validateRoutes([floor,box([.31,0,-1],[1,2,1])],origin), /Obstructed/);
  assert.throws(()=>validateRoutes([floor,box([-.1,1.79,-1],[1,2,1])],origin), /Obstructed/);
  validateRoutes([floor,box([-1,1.8,-1],[1,2,1])],origin);
  validateRoutes([floor,box([-1,0,-1],[-.32,3,1])],[[0,0,0],[1,0,0]]);
  const finish = box([-1,0,-1],[1,.03,1]);
  validateRoutes([floor,finish],origin);
  assert.throws(()=>validateRoutes([floor,finish,box([-1,1.82,-1],[1,2,1])],origin), /Obstructed/);
});

test('Independent layers at the same coordinates require a climbable path', () => {
  const lower = box([-5,-.5,-3],[5,0,3]), upper = box([0,1.9,-3],[5,2,3]);
  const points = [[2,0,0],[2,2,0]];
  assert.throws(()=>validateRoutes([lower,upper],points), /Disconnected/);
  const steps = Array.from({length:5},(_,i)=>box([i-5,0,-1],[i-4,(i+1)*.4,1]));
  validateRoutes([lower,upper,...steps],points);
  assert.throws(()=>validateRoutes([lower,upper,...steps.slice(1)],points), /Disconnected/);
});

test('A narrow passage cannot join sealed areas', () => {
  // Wall halfway between raster samples with the doorway on a sample row.
  const floor = box([-4.125,-1,-3.9375],[4,0,4]);
  const left = box([-.01,0,-3.9375],[.01,4,-.3]), right = box([-.01,0,.3],[.01,4,4]);
  const points = [[-3,0,0],[3,0,0]];
  assert.throws(()=>validateRoutes([floor,left,right],points), /Disconnected/);
  validateRoutes([floor,left],points);
});

// Optional local QA only. Install the probe dependencies in the isolated
// directory described in docs/frimas-headless.md. No game state goes on the wire.
import { strict as assert } from 'node:assert';
import { createServer } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createNodeMatch } from './frimas-headless.mjs';
import { TICK_RATE } from '../engine/simulation/frimas.js';

const cache = new URL('../.cache/frimas-phase0/colyseus/', import.meta.url);
const load = createRequire(new URL('probe.cjs', cache));
const { Server, Room, matchMaker } = load('@colyseus/core');
const { WebSocketTransport } = load('@colyseus/ws-transport');
const { Client } = load('@colyseus/sdk');

// Start in live play, after the freeze. The only client is a connection probe.
const game = createNodeMatch({seed:1});
const seat = game.state.players.find(p=>p.id==='OPS-0');
const start = 600;
while (game.tick < start) game.step();
assert.equal(game.state.phase, 'live');

const stats = {
  node:process.version,
  versions:Object.fromEntries(['core','sdk','ws-transport','schema'].map(key=>[
    key, JSON.parse(readFileSync(new URL('./node_modules/@colyseus/'+key+'/package.json',cache))).version
  ])),
  ticks:0, zeroClientTicks:0, anomalies:0, joins:0, drops:0, reconnects:0, leaves:0, disposed:0,
};
class Probe extends Room {
  onCreate() {
    this.autoDispose = false;
    this.maxClients = 1;
    this.setFixedTimestep(({ tick, dt }) => {
      if ((stats.last !== undefined && tick !== stats.last + 1) || dt !== 1/TICK_RATE) stats.anomalies++;
      game.step(seat.human ? {[seat.id]:{forward:1}} : undefined);
      stats.last = tick;
      stats.ticks++;
      if (this.clients.length === 0) stats.zeroClientTicks++;
    }, TICK_RATE);
  }
  onJoin(client) {
    this.owner = client.sessionId;
    game.setController(seat.id,'human');
    stats.joins++;
  }
  onDrop(client) {
    game.setController(seat.id,'bot');
    stats.drops++;
    this.allowReconnection(client, 5);
  }
  onReconnect(client) {
    assert.equal(client.sessionId,this.owner);
    game.setController(seat.id,'human');
    stats.reconnects++;
  }
  onLeave() {
    game.setController(seat.id,'bot');
    stats.leaves++;
  }
  onDispose() { stats.disposed++; }
}
async function until(test, description) {
  const start = performance.now();
  while (!test()) {
    if (performance.now() - start > 2000) throw Error('Timed out at '+description);
    await sleep(10);
  }
}
async function measureEmpty(room) {
  assert.equal(room.clients.length, 0);
  assert.equal(seat.human,false);
  assert.ok(game.diagnostics().ai.bots.some(b=>b.id===seat.id));
  const then = performance.now(), begin = stats.zeroClientTicks, initialTick = game.tick;
  const positions = game.state.players.map(p=>({...p.position}));
  await sleep(1000);
  const elapsedMs = performance.now() - then, steps = stats.zeroClientTicks - begin;
  assert.equal(room.clients.length, 0);
  assert.equal(game.tick-initialTick,steps);
  const moved = game.state.players.filter((p,i)=>CZ.distance(p.position,positions[i])>.01).length;
  assert.ok(moved>0, 'Bots must advance during disconnect');
  assert.ok(Math.abs(1000 * steps / elapsedMs - TICK_RATE) < 4, 'Unexpected idle step frequency');
  const takeoverMetres = CZ.distance(seat.position,positions[game.state.players.indexOf(seat)]);
  return {elapsedMs:+elapsedMs.toFixed(1), steps, moved, takeoverMetres:+takeoverMetres.toFixed(3)};
}
const listener = createServer();
const server = new Server({
  transport:new WebSocketTransport({ server:listener }), gracefullyShutdown:false, greet:false,
});
server.define('probe',Probe);
try {
  await server.listen(0,'127.0.0.1');
  const { port, address } = listener.address();
  assert.equal(address,'127.0.0.1');
  const client = new Client('ws://127.0.0.1:'+port);
  const first = await client.create('probe');
  const room = matchMaker.getLocalRoomById(first.roomId);
  await until(()=>room.clients.length === 1 && stats.ticks > 5,'initial fixed steps');
  assert.equal(seat.human,true);
  assert.equal(game.diagnostics().ai.bots.length,9);
  first.reconnection.enabled = false;
  const token = first.reconnectionToken;
  await first.leave(false);
  await until(()=>stats.drops===1 && room.clients.length === 0, 'drop');
  stats.duringReservation = await measureEmpty(room);
  assert.ok(stats.duringReservation.takeoverMetres>.01,'Replacement bot must move the vacated player');
  const resumed = await client.reconnect(token);
  assert.equal(resumed.sessionId,first.sessionId);
  assert.equal(resumed.roomId,first.roomId);
  assert.ok(resumed.reconnectionToken !== token);
  stats.sameSession = true;
  stats.rotatedToken = true;
  await until(()=>stats.reconnects===1 && room.clients.length===1, 'rejoin');
  assert.equal(seat.human,true);
  assert.equal(game.state.players.find(p=>p.id===seat.id),seat);
  assert.equal(game.diagnostics().ai.bots.length,9);
  stats.reclaimedSeat=seat.id;
  await resumed.leave();
  await until(()=>stats.leaves===1 && room.clients.length===0,'consented leave');
  stats.noReservation = await measureEmpty(room);
  assert.equal(stats.disposed,0);
  assert.equal(matchMaker.getLocalRoomById(first.roomId),room);
  assert.equal(stats.joins,1);
  assert.equal(stats.anomalies,0);
  await room.disconnect();
  await until(()=>stats.disposed===1 && !matchMaker.getLocalRoomById(first.roomId),'room disposal');
  const stopped = stats.ticks;
  await sleep(100);
  assert.equal(stats.ticks,stopped);
  assert.equal(game.tick,start+stopped);
} finally {
  await server.gracefullyShutdown(false);
}
assert.equal(listener.listening,false);
console.log(JSON.stringify({...stats,listenerClosed:!listener.listening}));

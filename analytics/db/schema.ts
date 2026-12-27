import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const counter = (name:string) => integer(name).notNull().default(0);

// The bucket contains only public game dimensions and the UTC date.
export const daily = sqliteTable('solo_daily', {
  id: integer('id').primaryKey({autoIncrement:true}),
  day: text('day').notNull(),
  bucket: text('bucket').notNull().unique(),
  reports: counter('reports'),
  first: counter('first'),
  completed: counter('completed'),
  won: counter('won'),
  seconds: counter('seconds'),
  deaths: counter('deaths'),
  takeovers: counter('takeovers'),
  plants: counter('plants'),
  defuses: counter('defuses'),
  rescues: counter('rescues'),
  vipEscapes: counter('vipEscapes'),
  drills: counter('drills'),
  stalledMs: counter('stalledMs'),
  routeFailures: counter('routeFailures'),
  fps: counter('fps'),
  fpsSamples: counter('fpsSamples'),
  stalls: counter('stalls')
}, table => [index('solo_daily_day').on(table.day)]);

export const items = sqliteTable('solo_items', {
  dailyId: integer('dailyId').notNull().references(() => daily.id, {onDelete:'cascade'}),
  item: text('item').notNull(),
  shots: counter('shots'),
  hits: counter('hits'),
  kills: counter('kills'),
  headshots: counter('headshots'),
  damage: counter('damage'),
  buys: counter('buys')
}, table => [primaryKey({columns:[table.dailyId,table.item]})]);

// Short-lived anti-replay state. Never referenced by either aggregate table.
export const sessions = sqliteTable('solo_sessions', {
  digest: text('digest').primaryKey(),
  created: integer('created').notNull(),
  seq: counter('seq'),
  recent: counter('recent'),
  receipt: text('receipt')
}, table => [index('solo_sessions_created').on(table.created)]);

// No link to account identity or to the round and equipment aggregates.
export const visitors = sqliteTable('solo_visitors', {
  visitor: text('visitor').notNull(),
  day: text('day').notNull(),
  recent: integer('recent').notNull(),
  visits: counter('visits'),
  returned: counter('returned'),
  played: counter('played')
}, table => [primaryKey({columns:[table.visitor,table.day]}), index('solo_visitors_day').on(table.day)]);

// Short-lived page capabilities. Only playable pages receive their token.
export const presence = sqliteTable('solo_presence', {
  digest: text('digest').primaryKey(),
  visitor: text('visitor').notNull(),
  map: text('map'),
  entryDay: text('entryDay'),
  entryMap: text('entryMap'),
  outcome: text('outcome'),
  created: integer('created').notNull(),
  recent: integer('recent').notNull(),
  active: counter('active'),
  seq: counter('seq'),
  receipt: text('receipt')
}, table => [index('solo_presence_created').on(table.created), index('solo_presence_recent').on(table.recent)]);

// Once page state expires, retain only daily totals per official map.
export const mapEntries = sqliteTable('solo_map_entries', {
  day: text('day').notNull(),
  map: text('map').notNull(),
  entered: counter('entered'),
  played: counter('played'),
  spectated: counter('spectated'),
  left: counter('left')
}, table => [primaryKey({columns:[table.day,table.map]})]);

// Independent of reporting and inaccessible from the analytics API.
export const owner = sqliteTable('solo_owner', {
  slot: integer('slot').primaryKey(),
  subject: text('subject').notNull()
});

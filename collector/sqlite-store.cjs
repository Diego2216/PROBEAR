'use strict';
// Local single-process persistent observational storage. Requires Node with node:sqlite.
const {DatabaseSync}=require('node:sqlite');
const {normalize}=require('./telemetry.cjs');
function createSqliteStore({filename,limit=100}={}){
 if(typeof filename!=='string'||!filename||filename===':memory:'||!Number.isInteger(limit)||limit<1||limit>1000)throw Error('explicit local file and valid limit required');
 const db=new DatabaseSync(filename);
 try{
  db.exec('CREATE TABLE IF NOT EXISTS observations (id INTEGER PRIMARY KEY, payload TEXT NOT NULL); CREATE TABLE IF NOT EXISTS watermark (source TEXT PRIMARY KEY, captured INTEGER NOT NULL);');
  const last=db.prepare('SELECT captured FROM watermark WHERE source=?');
  const mark=db.prepare('INSERT INTO watermark(source,captured) VALUES(?,?) ON CONFLICT(source) DO UPDATE SET captured=excluded.captured');
  const add=db.prepare('INSERT INTO observations(payload) VALUES(?)');
  const trim=db.prepare('DELETE FROM observations WHERE id NOT IN (SELECT id FROM observations ORDER BY id DESC LIMIT ?)');
  const all=db.prepare('SELECT payload FROM observations ORDER BY id');
  const count=db.prepare('SELECT count(*) AS n FROM observations');
  trim.run(limit);
  return Object.freeze({
   ingest(value,now=Date.now()){
    const event=normalize(value,now);
    db.exec('BEGIN IMMEDIATE');
    try{
     if(event.capturedAt<=(last.get(event.source)?.captured??0))throw Error('duplicate or out of order');
     mark.run(event.source,event.capturedAt);add.run(JSON.stringify(event));trim.run(limit);db.exec('COMMIT');return event;
    }catch(e){db.exec('ROLLBACK');throw e;}
   },
   history(){return all.all().map(row=>JSON.parse(row.payload));},
   status(){return {scope:'observational-only',stored:count.get().n,limit,persistence:'local-sqlite',externalExecution:false};},
   close(){db.close();}
  });
 }catch(e){db.close();throw e;}
}
module.exports={createSqliteStore};

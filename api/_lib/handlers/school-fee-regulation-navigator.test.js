import { Buffer } from 'node:buffer';
import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { SOURCES } from '../../../src/features/schoolFeeRegulationNavigator/catalog.js';
import { createFeeNavigatorHandler, validatePrivatePng } from './school-fee-regulation-navigator.js';

function memoryDb() {
  const data = new Map();
  const snap = path => ({ id:path.split('/').at(-1),exists:data.has(path),data:() => data.has(path) ? structuredClone(data.get(path)) : undefined });
  const doc = path => ({ path,get:async () => snap(path),set:async value => { data.set(path,structuredClone(value)); },delete:async () => data.delete(path) });
  const query = (name,filter=()=>true,max=Infinity) => ({
    doc:id => doc(name+'/'+id),limit:n => query(name,filter,n),where:(k,op,v) => query(name,d => op==='==' && d[k]===v,max),
    get:async () => ({ docs:[...data.entries()].filter(([p,d]) => p.startsWith(name+'/') && filter(d)).slice(0,max).map(([p]) => snap(p)) }),
  });
  return { collection: name => query(name),runTransaction:async fn => fn({ get:r => r.get(),set:(r,v) => r.set(v) }) };
}
function harness() {
  const db = memoryDb();
  const handler = createFeeNavigatorHandler({ getDb:async () => db, verify:async req => req.actor
    ? { ok:true,actorId:req.actor,role:req.actor.startsWith('admin') ? 'admin' : 'citizen',
      jurisdiction:req.actor === 'admin-up' ? 'IN-UP' : '*' } : { ok:false,status:401 } });
  return async (action,method='GET',actor,body) => {
    let status,result;
    const res = { setHeader(){},status(n){status=n;return this;},json(v){result=v;return this;} };
    await handler({ url:'/?action='+action,method,actor,body },res);
    return { status,result };
  };
}
function png() {
  const chunk = (type,body) => {
    const payload = Buffer.concat([Buffer.from(type),body]), len=Buffer.alloc(4), sum=Buffer.alloc(4);
    let crc=0xffffffff;
    for (const byte of payload) { crc ^= byte; for(let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0); }
    len.writeUInt32BE(body.length); sum.writeUInt32BE((crc^0xffffffff)>>>0);
    return Buffer.concat([len,payload,sum]);
  };
  const header=Buffer.alloc(13); header.writeUInt32BE(1); header.writeUInt32BE(1,4); header[8]=8; header[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    chunk('tEXt',Buffer.from('private metadata')),chunk('IDAT',deflateSync(Buffer.from([0,1,2,3]))),chunk('IEND',Buffer.alloc(0))]);
}
describe('fee navigator API', () => {
  it('isolates drafts and evidence and rejects unsafe files', async () => {
    const call=harness();
    expect((await call('mine')).status).toBe(401);
    await call('draft','POST','alice',{ draft:{ jurisdiction:'IN-UP',name:'private' } });
    expect((await call('mine','GET','bob')).result.draft).toBeNull();
    expect((await call('mine','GET','alice')).result.draft.name).toBeUndefined();
    const image={ type:'image/png',name:'redacted.png',base64:png().toString('base64') };
    expect(Buffer.from(validatePrivatePng(image),'base64').includes(Buffer.from('private metadata'))).toBe(false);
    expect((await call('receipt','POST','alice',image)).status).toBe(200);
    expect((await call('mine','GET','bob')).result.receipt).toBeNull();
    expect((await call('receipt','POST','alice',{ ...image,name:'file.svg' })).status).toBe(400);
    await call('receipt','DELETE','alice');
    expect((await call('mine','GET','alice')).result.receipt).toBeNull();
  });
  it('deduplicates corrections and enforces jurisdiction and admin review', async () => {
    const call=harness();
    const body={ targetId:'mh-fee-act',reason:'outdated',requestId:'request-1' };
    await call('correction','POST','alice',body); await call('correction','POST','alice',body);
    expect((await call('queue','GET','alice')).status).toBe(403);
    const q=(await call('queue','GET','admin')).result.items;
    expect(q).toHaveLength(1); expect(q[0].owner).toBeUndefined();
    const review={ id:q[0].id,decision:'approve',reason:'correction',candidate:{ ...SOURCES[1],version:2,status:'uncertain' } };
    expect((await call('review','POST','admin-up',review)).status).toBe(409);
    expect((await call('review','POST','admin',{ ...review,candidate:{ ...review.candidate,version:1 } })).status).toBe(409);
    expect((await call('review','POST','admin',review)).status).toBe(200);
    expect((await call('catalog')).result.sources[1].version).toBe(2);
    expect((await call('history','GET','admin')).result.items[0].previous.version).toBe(1);
  });
  it('reviews new district references before publication', async () => {
    const call=harness();
    const candidate={ ...SOURCES[0],id:'district-reference',title:'District reference',level:'district',district:'example-district' };
    expect((await call('propose','POST','alice',{ candidate,reason:'missing' })).status).toBe(403);
    expect((await call('propose','POST','admin',{ candidate,reason:'missing' })).status).toBe(200);
    const item=(await call('queue','GET','admin')).result.items[0];
    expect((await call('catalog')).result.sources).toHaveLength(3);
    expect((await call('review','POST','admin',{ id:item.id,decision:'approve',reason:'missing' })).status).toBe(200);
    expect((await call('catalog')).result.sources).toHaveLength(4);
    expect((await call('propose','POST','admin',{ candidate,reason:'missing' })).result.duplicate).toBe(true);
  });
});

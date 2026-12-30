import { describe, expect, it } from 'vitest';
import { Buffer } from 'node:buffer';
import { deflateSync } from 'node:zlib';
import { createDiagnosticPriceHandler, sanitizeDiagnosticImage } from '../../../api/_lib/handlers/diagnostic-price-comparison.js';
import { SOURCES } from './catalog.js';

function memoryDb() {
  const data=new Map();
  const snap=path => ({ exists:data.has(path),data:() => data.get(path) });
  const doc=path => ({ path,id:path.split('/').at(-1),get:async () => snap(path),
    set:async value => { data.set(path,value); },delete:async () => { data.delete(path); } });
  const collection=(name,filters=[],limit=Infinity) => ({
    doc:id => doc(name+'/'+id),
    where:(key,op,value) => collection(name,[...filters,[key,value]],limit),
    limit:n => collection(name,filters,n),
    get:async () => ({ docs:[...data.keys()].filter(k => k.startsWith(name+'/') &&
      filters.every(([key,value]) => data.get(k)[key] === value)).slice(0,limit)
      .map(k => ({ ...snap(k),id:k.split('/').at(-1) })) }),
  });
  return { collection,runTransaction:async fn => fn({ get:async ref => snap(ref.path),
    set:(ref,value) => data.set(ref.path,value) }) };
}
function chunk(type,bytes) {
  const name=Buffer.from(type), body=Buffer.concat([name,bytes]);
  let crc=0xffffffff;
  for (const b of body) { crc ^= b; for (let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0); }
  const size=Buffer.alloc(4), sum=Buffer.alloc(4);
  size.writeUInt32BE(bytes.length); sum.writeUInt32BE((crc^0xffffffff)>>>0);
  return Buffer.concat([size,body,sum]);
}
function png() {
  const header=Buffer.alloc(13); header.writeUInt32BE(1,0); header.writeUInt32BE(1,4); header[8]=8; header[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    chunk('tEXt',Buffer.from('author private')),chunk('IDAT',deflateSync(Buffer.from([0,1,2,3]))),chunk('IEND',Buffer.alloc(0))]);
}
function harness() {
  const db=memoryDb();
  const handler=createDiagnosticPriceHandler({ getDb:async () => db,verify:async req => {
    const actor=req.headers.authorization;
    return actor ? { ok:true,actorId:actor,role:actor === 'admin' ? 'admin' : 'citizen' } : { ok:false,status:401 };
  } });
  return async (action,method='GET',actor,body) => {
    let status=200,result;
    const res={ setHeader() {},status(n) { status=n; return this; },json(value) { result=value; return this; } };
    await handler({ method,url:'/api/diagnostic-price-comparison?action='+action,headers:{ authorization:actor },body },res);
    return { status,body:result };
  };
}
describe('diagnostic price API', () => {
  it('isolates drafts and corrections and rejects unauthorized review', async () => {
    const call=harness();
    expect((await call('catalog')).body.records.length).toBeGreaterThan(0);
    expect((await call('mine')).status).toBe(401);
    expect((await call('draft','POST','alice',{ draft:{ filters:{ location:'delhi',query:'private' },checks:['price'] } })).status).toBe(200);
    expect((await call('mine','GET','bob')).body.draft).toBeNull();
    expect((await call('mine','GET','alice')).body.draft.filters.location).toBe('delhi');
    expect((await call('correction','POST','alice',{ targetId:SOURCES[0].id,reason:'stale',requestId:'request-1' })).status).toBe(200);
    expect((await call('mine','GET','bob')).body.corrections).toEqual([]);
    expect((await call('queue','GET','alice')).status).toBe(403);
    expect((await call('review','POST','alice',{})).status).toBe(403);
    const id=(await call('queue','GET','admin')).body.items[0].id;
    const candidate={ ...SOURCES[0],version:2,context:'Reviewed institutional listing.' };
    expect((await call('review','POST','admin',{ id,decision:'approve',reason:'stale',candidate })).status).toBe(200);
    expect((await call('catalog')).body.sources[0].version).toBe(2);
    expect((await call('review','POST','admin',{ id,decision:'approve',reason:'stale',candidate })).status).toBe(409);
    expect((await call('history','GET','admin')).body.items[0].previous.version).toBe(1);
  });
  it('validates proposals and records retirement', async () => {
    const call=harness();
    expect((await call('propose','POST','admin',{ kind:'source',reason:'correction',candidate:SOURCES[0] })).status).toBe(409);
    await call('correction','POST','alice',{ targetId:'aiims-b12',reason:'conflict',requestId:'request-2' });
    const id=(await call('queue','GET','admin')).body.items[0].id;
    expect((await call('review','POST','admin',{ id,decision:'retire',reason:'conflict' })).status).toBe(200);
    expect((await call('catalog')).body.records.find(r => r.id === 'aiims-b12').availability).toBe('retired');
  });
  it('rejects invalid images and strips metadata before private storage', async () => {
    const call=harness(), body={ type:'image/png',name:'notice.png',base64:png().toString('base64') };
    expect(Buffer.from(sanitizeDiagnosticImage(body),'base64').includes(Buffer.from('author private'))).toBe(false);
    expect((await call('image','POST','alice',{ ...body,type:'image/jpeg' })).status).toBe(400);
    expect((await call('image','POST','alice',body)).status).toBe(200);
    expect((await call('mine','GET','bob')).body.image).toBeNull();
    expect((await call('mine','GET','alice')).body.image.base64).toBeTruthy();
    await call('image','DELETE','alice');
    expect((await call('mine','GET','alice')).body.image).toBeNull();
  });
  it('serves the snapshot when private storage is unavailable', async () => {
    const handler=createDiagnosticPriceHandler({ getDb:async () => null,verify:async () => ({ ok:true,actorId:'alice' }) });
    let status,result;
    const res={ setHeader() {},status(n) { status=n; return this; },json(v) { result=v; } };
    await handler({ method:'GET',url:'/?action=catalog',headers:{} },res);
    expect(result.offlineStore).toBe(true);
    await handler({ method:'GET',url:'/?action=mine',headers:{} },res);
    expect(status).toBe(503);
  });
});

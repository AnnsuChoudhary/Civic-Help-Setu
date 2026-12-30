import { describe, expect, it } from 'vitest';
import { createStockoutHandler } from '../../../api/_lib/handlers/essential-medicine-stockout.js';
import { SOURCES } from './model.js';

function memoryDb() {
  const data=new Map();
  const snap=path => ({ exists:data.has(path),data:() => data.get(path) });
  const doc=path => ({ path,id:path.split('/').at(-1),get:async () => snap(path),
    set:async value => { data.set(path,value); },delete:async () => { data.delete(path); } });
  const collection=(name,filters=[],limit=Infinity) => ({
    doc:id => doc(name+'/'+id),where:(key,op,value) => collection(name,[...filters,[key,value]],limit),
    limit:n => collection(name,filters,n),
    get:async () => ({ docs:[...data.keys()].filter(k => k.startsWith(name+'/') &&
      filters.every(([key,value]) => data.get(k)[key] === value)).slice(0,limit)
      .map(k => ({ ...snap(k),id:k.split('/').at(-1) })) }),
  });
  return { collection,runTransaction:async fn => fn({ get:async ref => snap(ref.path),set:(ref,value) => data.set(ref.path,value) }) };
}
function harness(db=memoryDb()) {
  const handler=createStockoutHandler({ getDb:async () => db,verify:async req => {
    const actor=req.headers.authorization;
    return actor ? { ok:true,actorId:actor,role:actor === 'admin' ? 'admin' : 'citizen' } : { ok:false,status:401 };
  } });
  return async (action,method='GET',actor,body) => {
    let status=200,result;
    const res={ setHeader() {},status(n) { status=n; return this; },json(value) { result=value; return this; } };
    await handler({ method,url:'/api/essential-medicine-stockout?action='+action,headers:{ authorization:actor },body },res);
    return { status,body:result };
  };
}
describe('private stockout workflow', () => {
  it('isolates drafts and reports and restricts review to administrators', async () => {
    const call=harness();
    expect((await call('catalog')).body.sources.length).toBe(SOURCES.length);
    expect((await call('mine')).status).toBe(401);
    await call('draft','POST','alice',{ draft:{ state:'delhi',name:'secret',checks:['counter'] } });
    expect((await call('mine','GET','bob')).body.draft).toBeNull();
    expect((await call('mine','GET','alice')).body.draft).not.toHaveProperty('name');
    const report={ state:'delhi',category:'source',sourceId:'delhi-grievance',requestId:'request-1',consent:true };
    expect((await call('report','POST','alice',{ ...report,consent:false })).status).toBe(400);
    expect((await call('report','POST','alice',{ ...report,sourceId:'mmc-charter' })).status).toBe(400);
    expect((await call('report','POST','alice',report)).status).toBe(200);
    await call('report','POST','alice',report);
    expect((await call('mine','GET','alice')).body.reports).toHaveLength(1);
    expect((await call('mine','GET','bob')).body.reports).toHaveLength(0);
    expect((await call('queue','GET','alice')).status).toBe(403);
    expect((await call('review','POST','alice',{})).status).toBe(403);
    const item=(await call('queue','GET','admin')).body.items[0];
    expect(item).not.toHaveProperty('owner');
    const base=SOURCES.find(s => s.id === report.sourceId);
    const review={ id:item.id,decision:'approve',reason:'rechecked',sourceUpdate:{
      title:base.title,url:base.url,note:base.note,publishedOn:null,status:'reference',verifiedOn:'2026-08-09',refreshDays:30,
    } };
    expect((await call('review','POST','admin',{ ...review,sourceUpdate:{ ...review.sourceUpdate,url:'https://evil.test/' } })).status).toBe(409);
    expect((await call('review','POST','admin',review)).status).toBe(200);
    expect((await call('review','POST','admin',review)).status).toBe(409);
    expect((await call('catalog')).body.sources.find(s => s.id === base.id).version).toBe(2);
    expect((await call('history','GET','admin')).body.items[0].previous.version).toBe(1);
    await call('draft','DELETE','alice');
    expect((await call('mine','GET','alice')).body.draft).toBeNull();
  });
  it('keeps the public directory available without private storage', async () => {
    const handler=createStockoutHandler({ getDb:async () => null,verify:async () => ({ ok:true,actorId:'alice' }) });
    let status,body;
    const res={ setHeader() {},status(n) { status=n; return this; },json(v) { body=v; } };
    await handler({ method:'GET',url:'/?action=catalog',headers:{} },res);
    expect(body.privateAvailable).toBe(false);
    await handler({ method:'GET',url:'/?action=mine',headers:{} },res);
    expect(status).toBe(503);
  });
});

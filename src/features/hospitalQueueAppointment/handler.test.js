import { describe, expect, it } from 'vitest';
import { createHospitalQueueHandler } from '../../../api/_lib/handlers/hospital-queue-appointment.js';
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
function harness(getDb=async () => memoryDb()) {
  const dbPromise=getDb();
  const handler=createHospitalQueueHandler({ getDb:() => dbPromise,verify:async req => {
    const actor=req.headers.authorization;
    return actor ? { ok:true,actorId:actor,role:actor === 'admin' ? 'admin' : 'citizen' } : { ok:false,status:401 };
  } });
  return async (action,method='GET',actor,body) => {
    let status=200,result;
    const res={ setHeader() {},status(n) { status=n; return this; },json(value) { result=value; } };
    await handler({ method,url:'/?action='+action,headers:{ authorization:actor },body },res);
    return { status,body:result };
  };
}
describe('private hospital queue workflow', () => {
  it('isolates drafts and observations, validates source corrections and audits review', async () => {
    const call=harness();
    expect((await call('catalog')).body.sources.length).toBe(SOURCES.length);
    expect((await call('mine')).status).toBe(401);
    await call('draft','POST','alice',{ draft:{ jurisdiction:'central',facility:'aiims-delhi',name:'private' } });
    expect((await call('mine','GET','bob')).body.draft).toBeNull();
    expect((await call('mine','GET','alice')).body.draft).not.toHaveProperty('name');
    const report={ jurisdiction:'central',facility:'aiims-delhi',category:'source',sourceId:'aiims-surgery',consent:true,requestId:'req-1' };
    expect((await call('report','POST','alice',{ ...report,consent:false })).status).toBe(400);
    expect((await call('report','POST','alice',{ ...report,sourceId:'delhi-registration' })).status).toBe(400);
    await call('report','POST','alice',report); await call('report','POST','alice',report);
    expect((await call('mine','GET','alice')).body.reports).toHaveLength(1);
    expect((await call('mine','GET','bob')).body.reports).toHaveLength(0);
    expect((await call('queue','GET','alice')).status).toBe(403);
    expect((await call('review','POST','alice',{})).status).toBe(403);
    const item=(await call('queue','GET','admin')).body.items[0];
    expect(item).not.toHaveProperty('owner');
    const s=SOURCES.find(x => x.id === report.sourceId);
    const update={ title:s.title,url:s.url,detail:s.detail,publishedOn:s.publishedOn,updatedOn:s.updatedOn,
      checkedOn:s.checkedOn,refreshDays:s.refreshDays,status:s.status };
    const review={ id:item.id,decision:'approve',reason:'rechecked',sourceUpdate:update };
    expect((await call('review','POST','admin',{ ...review,sourceUpdate:{ ...update,url:'https://evil.test/' } })).status).toBe(409);
    expect((await call('review','POST','admin',review)).status).toBe(200);
    expect((await call('review','POST','admin',review)).status).toBe(409);
    expect((await call('catalog')).body.sources.find(x => x.id === s.id).version).toBe(2);
    expect((await call('history','GET','admin')).body.items[0].previous.version).toBe(1);
    await call('draft','DELETE','alice');
    expect((await call('mine','GET','alice')).body.draft).toBeNull();
  });
  it('serves public references when private storage is unavailable', async () => {
    const call=harness(async () => null);
    expect((await call('catalog')).body.privateAvailable).toBe(false);
    expect((await call('mine','GET','alice')).status).toBe(503);
  });
});

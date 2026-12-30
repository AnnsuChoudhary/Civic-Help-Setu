import { createHash, randomUUID } from 'node:crypto';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { defaultVerifyMedicinePriceActor } from './medicine-price-reports.js';
import { SOURCES, cleanDraft, mergeSources, validateSource } from '../../../src/features/hospitalQueueAppointment/model.js';

const digest=value => createHash('sha256').update(value).digest('hex');
const reasons=['rechecked','correction','conflict','unavailable','superseded'];
export function createHospitalQueueHandler({ getDb=getFirestoreAdmin,verify=defaultVerifyMedicinePriceActor } = {}) {
  const limiter=createRateLimiter({ limit:90,windowMs:60000 });
  return async (req,res) => {
    res.setHeader('Cache-Control','no-store');
    const send=(status,data) => res.status(status).json(data);
    const fail=(status,error) => send(status,{ ok:false,error });
    const rate=limiter.take(clientKey(req.headers) || 'unknown');
    if (!rate.allowed) { res.setHeader('Retry-After',String(rate.retryAfterSeconds)); return fail(429,'Try again later.'); }
    const action=new URL(req.url || '/', 'http://localhost').searchParams.get('action') || 'catalog';
    if (!['GET','POST','DELETE'].includes(req.method)) return fail(405,'Method not allowed.');
    try {
      const db=await getDb();
      const readSources=async () => {
        if (!db) return SOURCES;
        const snap=await db.collection('hospitalQueueSources').limit(301).get();
        if (snap.docs.length > 300) throw new Error('Catalog limit');
        return mergeSources(snap.docs.map(d => d.data()));
      };
      if (req.method === 'GET' && action === 'catalog') return send(200,{ ok:true,sources:await readSources(),privateAvailable:Boolean(db) });
      const actor=await verify(req);
      if (!actor.ok || !actor.actorId) return fail(actor.status || 401,actor.error || 'Sign in required.');
      if (!db) return fail(503,'Private storage unavailable.');
      const owner=digest(actor.actorId), draft=db.collection('hospitalQueueDrafts').doc(owner);
      const reports=db.collection('hospitalQueueReports');
      if (req.method === 'GET' && action === 'mine') {
        const [d,r]=await Promise.all([draft.get(),reports.where('owner','==',owner).limit(100).get()]);
        return send(200,{ ok:true,draft:d.data()?.draft || null,reports:r.docs.map(x => ({ id:x.id,status:x.data().status,category:x.data().category })) });
      }
      if (req.method === 'GET' && ['queue','history'].includes(action)) {
        if (actor.role !== 'admin') return fail(403,'Administrator access required.');
        const snap=await (action === 'queue' ? reports : db.collection('hospitalQueueHistory')).limit(200).get();
        return send(200,{ ok:true,items:snap.docs.map(d => {
          const { owner:ignored,...item }=d.data(); void ignored;
          return { ...item,id:d.id };
        }) });
      }
      if (req.method === 'DELETE' && action === 'draft') { await draft.delete(); return send(200,{ ok:true }); }
      if (req.method !== 'POST') return fail(404,'Unknown action.');
      const body=req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
      if (JSON.stringify(body).length > 4096) return fail(413,'Request too large.');
      const limit=db.collection('hospitalQueueLimits').doc(owner);
      const allowed=await db.runTransaction(async tx => {
        const snap=await tx.get(limit), prev=snap.data(), now=Date.now();
        const count=prev && now-prev.start < 60000 ? prev.count : 0;
        if (count >= 20) return false;
        tx.set(limit,{ start:count ? prev.start : now,count:count+1 }); return true;
      });
      if (!allowed) return fail(429,'Try again later.');
      if (action === 'draft') {
        await draft.set({ draft:cleanDraft(body.draft || {}),updatedAt:new Date().toISOString() });
        return send(200,{ ok:true });
      }
      if (action === 'report') {
        const d=cleanDraft(body);
        if (body.consent !== true || !d.jurisdiction || !d.category || typeof body.requestId !== 'string' ||
            !/^[a-z0-9-]{1,80}$/i.test(body.requestId) || (body.facility && !d.facility) ||
            (body.date && (!d.date || d.date > new Date().toISOString().slice(0,10)))) return fail(400,'Invalid observation.');
        const sources=await readSources();
        if (d.category === 'source' && !sources.some(s => s.id === body.sourceId && s.jurisdiction === d.jurisdiction &&
            (!d.facility || s.facility === d.facility))) return fail(400,'Select an applicable source.');
        const ref=reports.doc(digest(owner+'|'+body.requestId));
        await db.runTransaction(async tx => {
          const snap=await tx.get(ref);
          if (!snap.exists) tx.set(ref,{ owner,jurisdiction:d.jurisdiction,facility:d.facility,department:d.department,
            category:d.category,date:d.date || null,sourceId:d.category === 'source' ? body.sourceId : null,
            status:'pending',createdAt:new Date().toISOString() });
        });
        return send(200,{ ok:true });
      }
      if (action === 'review') {
        if (actor.role !== 'admin') return fail(403,'Administrator access required.');
        if (!/^[a-f0-9]{64}$/.test(body.id || '') || !['approve','reject','revise','retire'].includes(body.decision) ||
            !reasons.includes(body.reason)) return fail(400,'Invalid review.');
        const sources=await readSources(), ref=reports.doc(body.id);
        const result=await db.runTransaction(async tx => {
          const snap=await tx.get(ref), item=snap.data();
          if (!item || item.status !== 'pending') return 'Observation is no longer pending.';
          if (item.category === 'source' && body.decision === 'approve' && !body.sourceUpdate) return 'Source update required.';
          if (body.decision === 'retire' && !body.sourceUpdate) return 'Source update required.';
          let previous=null,next=null;
          if (body.sourceUpdate) {
            if (item.category !== 'source' || !['approve','retire'].includes(body.decision)) return 'Invalid source update.';
            const base=sources.find(s => s.id === item.sourceId);
            if (!base) return 'Source unavailable.';
            const target=db.collection('hospitalQueueSources').doc(base.id), latest=await tx.get(target);
            if (latest.data() && latest.data().version !== base.version) return 'Source changed. Retry.';
            const u=body.sourceUpdate;
            next={ ...base,version:base.version+1,status:body.decision === 'retire' ? 'retired' : u.status,
              title:u.title,detail:u.detail,url:u.url,publishedOn:u.publishedOn,updatedOn:u.updatedOn,
              checkedOn:u.checkedOn,refreshDays:u.refreshDays };
            if (!validateSource(next) || next.checkedOn > new Date().toISOString().slice(0,10)) return 'Invalid source update.';
            if (sources.some(s => s.id !== next.id && s.url === next.url)) return 'Duplicate source URL.';
            previous=base;
            tx.set(target,next);
          }
          const at=new Date().toISOString();
          tx.set(ref,{ ...item,status:body.decision,reviewedAt:at });
          tx.set(db.collection('hospitalQueueHistory').doc(randomUUID()),{ reportId:body.id,decision:body.decision,
            reason:body.reason,reviewer:owner,at,previous,next });
          return '';
        });
        return result ? fail(409,result) : send(200,{ ok:true });
      }
      return fail(404,'Unknown action.');
    } catch { return fail(503,'Service temporarily unavailable.'); }
  };
}
export default createHospitalQueueHandler();

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const LIMIT = 80 * 1024 * 1024;
const RETENTION = 300_000;
const MAX_PENDING = 100;

function json(res, code, data) {
  res.writeHead(code, {'Content-Type':'application/json', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(data));
  return true;
}

async function body(req) {
  const parts = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes <= LIMIT) parts.push(chunk);
  }
  if (bytes > LIMIT) throw new RangeError('Request too large');
  let data;
  try { data = JSON.parse(Buffer.concat(parts).toString('utf8')); }
  catch { throw new Error('Invalid JSON'); }
  if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error('Expected a JSON object');
  return data;
}

module.exports = function createBridge({root, port, now = Date.now}) {
  const token = crypto.randomBytes(32).toString('hex');
  const jobs = new Map();
  const sessionPath = path.join(root,'work','local-api-session.json');
  fs.mkdirSync(path.dirname(sessionPath),{recursive:true});
  fs.writeFileSync(sessionPath,JSON.stringify({url:'http://127.0.0.1:'+port,token}),{mode:0o600});
  const hosts = ['127.0.0.1:'+port, 'localhost:'+port];
  const expected = Buffer.from('Bearer '+token);

  // Never requeue a claimed command. It may already have changed the document.
  function sweep() {
    const t = now();
    let pending = 0;
    const completed = [];
    for (const [id, job] of jobs) {
      if (job.expires <= t) jobs.delete(id);
      else if (job.status === 'queued' || job.status === 'running') pending++;
      else completed.push(job);
    }
    completed.sort((a,b)=>a.expires-b.expires);
    for (const old of completed.slice(0, -MAX_PENDING)) jobs.delete(old.id);
    return pending;
  }

  return async function handle(req,res,pathname) {
    if (!pathname.startsWith('/api/')) return false;
    if (!hosts.includes(req.headers.host)) return json(res,403,{error:'Invalid host'});
    if (req.headers.origin && !hosts.some(h=>req.headers.origin==='http://'+h)) return json(res,403,{error:'Invalid origin'});
    if (pathname === '/api/session') {
      if (req.method !== 'GET' || req.headers['sec-fetch-site'] !== 'same-origin') return json(res,403,{error:'Same-origin browser session required'});
      return json(res,200,{token});
    }
    const actual = Buffer.from(String(req.headers.authorization||''));
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual,expected)) return json(res,401,{error:'Invalid token'});
    const methodError = () => json(res,405,{error:'Method not allowed'});
    const missing = () => json(res,404,{error:'Job not found or expired'});
    try {
      sweep();
      if (pathname === '/api/jobs') {
        if (req.method !== 'POST') return methodError();
        const input = await body(req);
        if (!['commands','project','png'].includes(input.op)) return json(res,400,{error:'Unsupported operation'});
        if (input.op === 'commands' && (!Array.isArray(input.commands) || input.commands.length > 100)) return json(res,400,{error:'Invalid commands'});
        // Check capacity after the asynchronous read so concurrent uploads cannot overbook.
        if (sweep() >= MAX_PENDING) return json(res,429,{error:'Queue full'});
        const id = crypto.randomUUID(), created = now();
        jobs.set(id,{id, op:input.op, commands:input.op==='commands'?input.commands:undefined,
          status:'queued', created, expires:created+60_000});
        return json(res,202,{id});
      }
      if (pathname === '/api/jobs/next') {
        if (req.method !== 'GET') return methodError();
        const job = [...jobs.values()].find(j=>j.status==='queued');
        if (job) {
          job.status='running';
          job.expires=now()+RETENTION;
        }
        return json(res,200,job || null);
      }
      const id = /^\/api\/jobs\/([^/]+)$/.exec(pathname)?.[1];
      const job = jobs.get(id);
      if (!job) return missing();
      if (req.method === 'GET') {
        const {commands, ...status} = job;
        return json(res,200,status);
      }
      if (req.method !== 'PUT') return methodError();
      const input = await body(req);
      if (jobs.get(id)!==job || job.expires<=now()) return missing();
      if (job.status!=='running') return json(res,409,{error:'Job is not running'});
      const error = typeof input.error==='string' ? input.error.slice(0,2000) : '';
      if (!error && !Object.hasOwn(input,'result')) return json(res,400,{error:'Missing result or error'});
      delete job.commands;
      job.expires=now()+RETENTION;
      if (error) { job.error=error; job.status='failed'; }
      else { job.result=input.result; job.status='done'; }
      sweep();
      return json(res,200,{ok:true});
    } catch (e) {
      return json(res,e instanceof RangeError?413:400,{error:e.message});
    }
  };
};

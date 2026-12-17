// Local demo: authenticate with Firebase and request only records owned by that UID.
const defaultKey = 'AIzaSyA0ZMmsSH4s3TKrczev5Wf_fYcjNNO9VkQ';
const defaultDatabase = 'https://tele-med-sign-in-default-rtdb.asia-southeast1.firebasedatabase.app';

export function createAppointmentsHandler({ paymentFor, fetcher = fetch,
  apiKey = process.env.VITE_FIREBASE_API_KEY || defaultKey,
  databaseURL = process.env.VITE_FIREBASE_DATABASE_URL || defaultDatabase } = {}) {
  return async function handle(req, send) {
    if (new URL(req.url, 'http://localhost').pathname !== '/api/appointments') return false;
    if (!['GET','PATCH'].includes(req.method)) { send(405,{error:'Method not allowed.'}); return true; }
    const token = /^Bearer ([^\s]+)$/.exec(req.headers.authorization || '')?.[1];
    if (!token || token.length > 10000) { send(401,{error:'Please sign in first.'}); return true; }
    try {
      const account = await fetcher('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(apiKey), {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({idToken:token}), signal:AbortSignal.timeout(10000)
      });
      if (!account.ok) {
        send(account.status >= 500 ? 503 : 401,{error:account.status >= 500 ? 'Firebase authentication is temporarily unavailable.' : 'Your sign-in has expired. Please sign in again.'}); return true;
      }
      const user = (await account.json())?.users?.[0];
      if (!user?.localId || user.disabled) { send(401,{error:'Please sign in again.'}); return true; }
      const uid = user.localId;
      if (req.method === 'PATCH') {
        let raw = '';
        for await (const chunk of req) { raw += chunk.toString(); if (raw.length > 4096) {send(413,{error:'Request too large.'});return true;} }
        let p; try {p=JSON.parse(raw);} catch {send(400,{error:'Invalid JSON.'});return true;}
        if (!p || !['new','existing'].includes(p.kind) || typeof p.id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(p.id) || !['cancel','reschedule'].includes(p.action)) {send(400,{error:'Invalid appointment change.'});return true;}
        if (p.action === 'reschedule' && (typeof p.dateTime !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(p.dateTime) || !(Date.parse(p.dateTime)>Date.now()))) {send(400,{error:'Choose a future date and time.'});return true;}
        const url = new URL(databaseURL.replace(/\/$/,'')+'/appointments/'+p.kind+'/'+p.id+'.json');
        url.searchParams.set('auth',token);
        const current = await fetcher(url,{headers:{'X-Firebase-ETag':'true'},signal:AbortSignal.timeout(10000)});
        if (!current.ok) {send(503,{error:'Cannot read appointment.'});return true;}
        const a = await current.json();
        if (!a || a.userId !== uid) {send(404,{error:'Appointment not found.'});return true;}
        if (a.status === 'cancelled' || !(Date.parse(a.dateTime)>Date.now())) {send(409,{error:'Only upcoming appointments can be changed.'});return true;}
        const etag = current.headers.get('etag');
        if (!etag) {send(503,{error:'Cannot safely update appointment.'});return true;}
        const updated = p.action === 'cancel' ? {...a,status:'cancelled'} : {...a,dateTime:p.dateTime};
        const saved = await fetcher(url,{method:'PUT',headers:{'Content-Type':'application/json','If-Match':etag},body:JSON.stringify(updated),signal:AbortSignal.timeout(10000)});
        if (!saved.ok) {send(saved.status===412?409:503,{error:'Appointment could not be updated. Refresh and try again.'});return true;}
        send(200,{ok:true});return true;
      }
      const groups = await Promise.all(['new','existing'].map(async kind => {
        const url = new URL(databaseURL.replace(/\/$/,'')+'/appointments/'+kind+'.json');
        url.searchParams.set('orderBy',JSON.stringify('userId'));
        url.searchParams.set('equalTo',JSON.stringify(uid));
        url.searchParams.set('auth',token);
        const response = await fetcher(url, { signal:AbortSignal.timeout(10000) });
        if (!response.ok) {
          const info = await response.json().catch(()=>({}));
          const error = new Error('Unable to read appointments.');
          error.code = /index/i.test(info.error || '') ? 'INDEX_REQUIRED' : response.status === 401 || response.status === 403 ? 'RULES_REQUIRED' : 'READ_FAILED';
          throw error;
        }
        const data = await response.json();
        return await Promise.all(Object.entries(data || {}).filter(([,a])=>a?.userId === uid).map(async ([id,a]) => ({
          id, kind, doctor:String(a.doctor || ''), speciality:String(a.speciality || ''), dateTime:String(a.dateTime || ''), communication:String(a.communication || ''),
          status:a.status === 'cancelled' ? 'cancelled' : 'scheduled', payment:await paymentFor(kind,id)
        })));
      }));
      const appointments = groups.flat().sort((a,b) => (Date.parse(a.dateTime)||0) - (Date.parse(b.dateTime)||0));
      send(200,{appointments});
    } catch (error) {
      // Do not log request URLs, auth tokens or patient data.
      const message = error.code === 'INDEX_REQUIRED' ? 'Firebase needs a userId index on both appointment collections. See the project README.'
        : error.code === 'RULES_REQUIRED' ? 'Firebase denied access to the appointment query. Check the owner-only rules in the README.'
        : 'Could not load appointments. Check your connection and try again.';
      send(503,{error:message});
    }
    return true;
  };
}

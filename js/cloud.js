import { CLOUD } from './config.js';
import { state, clean, merge, replace, save, onSave } from './store.js';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const enabled = !!(CLOUD.url && CLOUD.key);
export const status = { text: enabled ? 'עוד לא גובה' : 'הענן עוד לא חובר. ההתקדמות נשמרת על המכשיר הזה.', ok: false };
const newCode = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => ABC[b % 32]).join('');
export const pretty = c => c.match(/.{5}/g)?.join('-') || '';

async function rpc(name, body) {
  const r = await fetch(`${CLOUD.url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CLOUD.key }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`cloud ${r.status}`);
  return r.status === 204 ? null : r.json();
}
let busy = false, again = false, timer;
export async function sync() {
  if (!enabled || !state.name) return;
  if (busy) { again = true; return; }
  busy = true;
  try {
    if (!state.code) { state.code = newCode(); save({ quiet: true }); }
    const code = state.code, remote = await rpc('progress_load', { p_code: code });
    if (remote) replace({ ...merge(state, clean(remote)), code });
    const { code: _secret, ...data } = state;
    await rpc('progress_save', { p_code: code, p_data: data });
    status.ok = true; status.text = `גובה בענן ב־${new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}`;
  } catch { status.ok = false; status.text = 'אין כרגע חיבור לענן. הכול שמור במכשיר ויגובה כשהחיבור יחזור.'; }
  busy = false;
  if (again) { again = false; sync(); }
}
export async function restore(input) {
  const code = input.toUpperCase().replace(/[^A-Z2-9]/g, '');
  if (code.length !== 20) return 'בקוד צריכים להיות 20 תווים.';
  if (!enabled) return 'הענן עוד לא חובר.';
  try {
    const remote = await rpc('progress_load', { p_code: code });
    if (!remote) return 'לא נמצא גיבוי עם הקוד הזה.';
    replace({ ...merge(state, clean(remote)), code });
    return '';
  } catch { return 'אין חיבור לענן. נסו שוב בעוד רגע.'; }
}
if (enabled) {
  onSave(() => { clearTimeout(timer); timer = setTimeout(sync, 1500); });
  addEventListener('online', sync);
}

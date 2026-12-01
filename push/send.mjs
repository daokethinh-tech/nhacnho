// Máy gửi thông báo đẩy của Nhắc Hạn — chạy bằng GitHub Actions mỗi ~5 phút.
// Đọc lời nhắc + danh sách thiết bị từ gist đồng bộ, gửi Web Push khi tới mốc nhắc.
import webpush from 'web-push';

const TOKEN = process.env.GIST_TOKEN;
if (!TOKEN) { console.log('Chưa có secret GIST_TOKEN → bỏ qua.'); process.exit(0); }
const SYNC = 'nhac-han-sync.json', PUSH = 'nhac-han-push.json', STATE = 'nhac-han-push-state.json';
const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const TZ = 'Asia/Ho_Chi_Minh';

async function gh(path, opt = {}) {
  const res = await fetch('https://api.github.com' + path, { ...opt, headers: { Authorization: 'Bearer ' + TOKEN, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'nhac-han-push' } });
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${await res.text()}`);
  return res.json();
}
async function readFile(g, name, fallback) {
  const f = g.files?.[name]; if (!f) return fallback;
  const txt = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
  try { return JSON.parse(txt); } catch { return fallback; }
}
const pad = n => String(n).padStart(2, '0');
function fmtTime(ts) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(ts)).map(x => [x.type, x.value]));
  const wd = { Sun: 'CN', Mon: 'T2', Tue: 'T3', Wed: 'T4', Thu: 'T5', Fri: 'T6', Sat: 'T7' }[p.weekday];
  return `${p.hour}:${p.minute} ${wd}, ${p.day}/${p.month}`;
}
function fmtLeft(ms) {
  const a = Math.abs(ms); let s;
  if (a < MIN) s = 'dưới 1 phút';
  else if (a < HOUR) s = Math.round(a / MIN) + ' phút';
  else if (a < DAY) { const h = Math.floor(a / HOUR), m = Math.round((a % HOUR) / MIN); s = h + ' giờ' + (m ? ' ' + m + ' phút' : ''); }
  else { const d = Math.floor(a / DAY), h = Math.round((a % DAY) / HOUR); s = d + ' ngày' + (h ? ' ' + h + ' giờ' : ''); }
  return ms < 0 ? 'Quá hạn ' + s : 'Còn ' + s;
}

// Tìm gist đồng bộ
const list = await gh('/gists?per_page=100');
const meta = list.find(g => g.files && g.files[SYNC]);
if (!meta) { console.log('Không thấy gist đồng bộ (chưa bật đồng bộ trong app).'); process.exit(0); }
const g = await gh('/gists/' + meta.id);
const items = (await readFile(g, SYNC, {})).items || [];
const push = await readFile(g, PUSH, null);
const state = await readFile(g, STATE, { sent: {} });
state.sent ||= {};
const now = Date.now();

if (!push?.vapid || !push.subs?.length) {
  console.log('Chưa có thiết bị nào bật thông báo đẩy.');
} else {
  webpush.setVapidDetails(push.vapid.subject || 'https://daokethinh-tech.github.io/nhacnho/', push.vapid.publicKey, push.vapid.privateKey);
  const msgs = [];
  for (const it of items) {
    if (it.done || it.deleted || !it.deadline) continue;
    if (now - it.deadline > 12 * HOUR) continue;
    const offs = (it.remind?.length ? it.remind : [0]).map(Number).sort((a, b) => a - b); // mốc gần hạn trước
    let hit = null;
    for (const m of offs) {
      const key = `${it.id}:${m}:${it.deadline}`;
      const t = it.deadline - m * MIN;
      if (state.sent[key] || t > now) continue;
      if (hit === null && now - t < 6 * HOUR) hit = m;   // chỉ báo mốc mới nhất, bỏ mốc quá cũ
      state.sent[key] = now;
    }
    if (hit !== null) msgs.push({ title: '⏰ ' + it.title, body: `${hit === 0 && now - it.deadline < 10 * MIN ? 'Đã tới hạn!' : fmtLeft(it.deadline - now)} · Hạn ${fmtTime(it.deadline)}`, tag: it.id, id: it.id });
  }
  if (push.testAt && state.testDone !== push.testAt) {
    msgs.push({ title: '✅ Nhắc Hạn', body: 'Thông báo đẩy hoạt động! Bạn sẽ được nhắc kể cả khi đã tắt app.', tag: 'test' });
    state.testDone = push.testAt;
  }
  let subsChanged = false;
  for (const msg of msgs) {
    for (const s of [...push.subs]) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(msg), { TTL: 6 * 3600, urgency: 'high' });
        console.log('Đã gửi:', msg.title, '→', s.device || s.endpoint.slice(0, 40));
      } catch (e) {
        console.log('Lỗi gửi', s.device, e.statusCode, e.body || e.message);
        if (e.statusCode === 404 || e.statusCode === 410) { push.subs = push.subs.filter(x => x.endpoint !== s.endpoint); subsChanged = true; }
      }
    }
  }
  if (!msgs.length) console.log('Không có mốc nào tới hạn.');
  if (subsChanged) await gh('/gists/' + meta.id, { method: 'PATCH', body: JSON.stringify({ files: { [PUSH]: { content: JSON.stringify(push) } } }) });
}

// Dọn mốc cũ, lưu trạng thái
for (const [k, v] of Object.entries(state.sent)) if (now - v > 40 * DAY) delete state.sent[k];
state.lastRun = now;
await gh('/gists/' + meta.id, { method: 'PATCH', body: JSON.stringify({ files: { [STATE]: { content: JSON.stringify(state) } } }) });
console.log('Xong lúc', new Date(now).toISOString());

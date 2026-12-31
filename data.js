// Data layer. To add Supabase later, replace load/save (and make callers await them).
const KEY = 'fcc-prototype-v1';
const day = (back = 0) => new Date(Date.now() - back * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
function sample() {
  const names = ['Adaeze Okafor','Tunde Bakare','Grace Effiong','Ibrahim Danjuma','Funmi Adeyemi','Chinedu Eze','Blessing Ovie','Samuel Ajayi','Ngozi Nwosu','David Etim'];
  const tribes = ['Igbo','Yoruba','Efik','Hausa','Yoruba','Igbo','Urhobo','Yoruba','Igbo','Ibibio'];
  const members = names.map((name, i) => ({ id: 'FCC-' + String(i + 1).padStart(4, '0'), card: 'RF' + (10001 + i), name, age: 21 + i * 4,
    address: `${i + 2} Sample Close, Ojodu Berger`, phone: '0800000' + String(1000 + i), email: `member${i + 1}@example.com`, tribe: tribes[i], active: true, joined: day(60) }));
  const sessions = [[21,'Sunday Service'],[14,'Sunday Service'],[7,'Digging Deep'],[0,'Sunday Service']].map(([b, name], i) => ({ id: i + 1, name, date: day(b) }));
  const attendance = [];
  sessions.forEach(s => members.forEach((m, i) => { if ((i + s.id) % (s.id === 4 ? 2 : 4)) attendance.push({ member: m.id, session: s.id, at: s.date + ' 09:00' }); }));
  return { members, sessions, attendance, followups: {} };
}
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || sample(); } catch { return sample(); } }
function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { alert('This browser could not save the data.'); } }

// Attendance rule, shared by the Scan button now and a real RFID reader later.
function clockIn(db, cardId, sessionId) {
  const m = db.members.find(x => x.card === cardId.trim().toUpperCase());
  if (!m) return { ok: false, text: 'Card not recognised.' };
  if (!m.active) return { ok: false, text: `${m.name} is marked inactive.` };
  if (db.attendance.some(a => a.member === m.id && a.session === sessionId)) return { ok: false, text: `${m.name} is already recorded for this service.` };
  db.attendance.push({ member: m.id, session: sessionId, at: new Date().toLocaleString('en-GB', { timeZone: 'Africa/Lagos' }) });
  save(db);
  return { ok: true, text: `Welcome, ${m.name}. Attendance recorded.` };
}

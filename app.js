const db = load(), app = document.getElementById('app');
const $ = s => app.querySelector(s), $$ = s => app.querySelectorAll(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let current = db.sessions[db.sessions.length - 1].id, message = '';
const table = (heads, rows) => `<div class="wide"><table><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${heads.length}">No records yet.</td></tr>`}</table></div>`;
const cards = list => `<div class="row">${list.map(([k, v]) => `<div class="card">${k}<b>${v}</b></div>`).join('')}</div>`;
const label = s => `${esc(s.name)}, ${s.date}`;
const picker = () => `<select id="session" aria-label="Church service">${db.sessions.map(s => `<option value="${s.id}" ${s.id === current ? 'selected' : ''}>${label(s)}</option>`).reverse().join('')}</select>`;
function report(id) {
  const s = db.sessions.find(x => x.id === id), here = new Set(db.attendance.filter(a => a.session === id).map(a => a.member));
  const list = db.members.filter(m => here.has(m.id) || (m.active && m.joined <= s.date));
  const present = list.filter(m => here.has(m.id)), absent = list.filter(m => !here.has(m.id));
  return { s, list, present, absent, rate: list.length ? Math.round(present.length * 100 / list.length) : 0 };
}
const summary = r => cards([['Active members', r.list.length], ['Present', r.present.length], ['Absent', r.absent.length], ['Attendance', r.rate + '%']]);

const pages = {
  dashboard() {
    const r = report(current);
    app.innerHTML = `<h1>Dashboard</h1>${picker()}${cards([['Registered members', db.members.length], ['Present', r.present.length], ['Absent', r.absent.length], ['Attendance', r.rate + '%']])}
    <h2>Attendance by service</h2>${db.sessions.slice(-6).map(s => { const x = report(s.id); return `<div>${label(s)}: ${x.present.length} present (${x.rate}%)<div class="bar" style="width:${x.rate}%"></div></div>`; }).join('')}
    <h2>Recent attendance</h2>${table(['Name', 'Service', 'Time'], db.attendance.slice(-6).reverse().map(a => [esc(db.members.find(m => m.id === a.member).name), label(db.sessions.find(s => s.id === a.session)), a.at]))}`;
  },
  register() {
    const link = location.href.split('#')[0] + '#register';
    const fields = [['name', 'Full name'], ['age', 'Age', 'number'], ['address', 'Address'], ['phone', 'Phone number', 'tel'], ['email', 'Email address', 'email'], ['tribe', 'Tribe']];
    app.innerHTML = `<h1>Member registration</h1><div class="row"><input id="link" readonly value="${esc(link)}" aria-label="Registration link"><button id="copy">Copy link</button></div>
    <form class="stack">${fields.map(([n, l, t = 'text']) => `<input name="${n}" type="${t}" placeholder="${l}" aria-label="${l}" ${t === 'number' ? 'min="0" max="120"' : ''} required>`).join('')}
    <label><input type="checkbox" required> I consent to the church keeping these details. For a child, I am the parent or guardian.</label><button>Register</button></form>`;
    $('#copy').onclick = () => { $('#link').select(); navigator.clipboard?.writeText(link); $('#copy').textContent = 'Copied'; };
    $('form').onsubmit = e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      for (const k in d) d[k] = d[k].trim();
      if (Object.values(d).some(v => !v)) return show('Please fill in every field.');
      d.email = d.email.toLowerCase(); d.phone = d.phone.replace(/\D/g, '').replace(/^234/, '0');
      if (db.members.some(m => m.email === d.email || m.phone === d.phone)) return show('That email or phone number is already registered.');
      const n = db.members.length + 1;
      const m = { ...d, age: +d.age, id: 'FCC-' + String(n).padStart(4, '0'), card: 'RF' + (10000 + n), active: true, joined: day() };
      db.members.push(m); save(db); e.target.reset();
      show(`Registration successful. Member ID ${m.id}, card ID ${m.card}.`);
    };
  },
  members() {
    app.innerHTML = `<h1>Members</h1>${table(['Member ID', 'Card ID', 'Name and contact', 'Age', 'Address', 'Tribe', 'Status'], db.members.map((m, i) => [m.id, m.card, `${esc(m.name)}<br>${esc(m.phone)}<br>${esc(m.email)}`, m.age, esc(m.address), esc(m.tribe), `<button data-i="${i}">${m.active ? 'Active' : 'Inactive'}</button>`]))}`;
    $$('[data-i]').forEach(b => b.onclick = () => { const m = db.members[b.dataset.i]; m.active = !m.active; save(db); render(); });
  },
  clockin() {
    app.innerHTML = `<h1>Clock in</h1>${picker()}<form id="scan" class="row"><input id="card" placeholder="Card ID, e.g. RF10001" aria-label="Card ID" autocomplete="off" required><button>Scan card</button></form>
    <div class="note" role="status">${esc(message) || 'Ready to scan.'}</div>
    <h2>Add a service</h2><form id="add" class="row"><select name="name">${['Sunday Service', 'Digging Deep', 'Faith Clinic', 'Holy Ghost Service', 'Special Programme'].map(n => `<option>${n}</option>`).join('')}</select><input name="date" type="date" value="${day()}" required><button>Add service</button></form>`;
    $('#scan').onsubmit = e => { e.preventDefault(); message = clockIn(db, $('#card').value, current).text; render(); $('#card').focus(); };
    $('#add').onsubmit = e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      let s = db.sessions.find(x => x.name === d.name && x.date === d.date);
      if (!s) { s = { id: db.sessions.length + 1, ...d }; db.sessions.push(s); db.sessions.sort((a, b) => a.date.localeCompare(b.date)); save(db); }
      current = s.id; render();
    };
  },
  reports() {
    const r = report(current);
    app.innerHTML = `<h1>Attendance report</h1>${picker()}${summary(r)}<h2>Attended</h2>${table(['Member ID', 'Name'], r.present.map(m => [m.id, esc(m.name)]))}<h2>Absent</h2>${table(['Member ID', 'Name'], r.absent.map(m => [m.id, esc(m.name)]))}`;
  },
  followup() {
    const r = report(current);
    app.innerHTML = `<h1>Absent member follow-up</h1>${picker()}${table(['Name', 'Phone', 'History', 'Status', 'Notes'], r.absent.map(m => {
      const f = db.followups[current + ':' + m.id] || {}, past = db.sessions.filter(s => s.date >= m.joined && s.date <= r.s.date);
      return [esc(m.name), `<a href="tel:${esc(m.phone)}">${esc(m.phone)}</a>`, past.slice(-4).map(s => `${s.date}: ${db.attendance.some(a => a.member === m.id && a.session === s.id) ? 'present' : 'absent'}`).join('<br>'),
        `<select data-k="${current}:${m.id}" data-f="status">${['Not contacted', 'Contacted', 'Needs visit', 'Resolved'].map(o => `<option ${o === f.status ? 'selected' : ''}>${o}</option>`).join('')}</select>`,
        `<textarea data-k="${current}:${m.id}" data-f="notes" aria-label="Notes">${esc(f.notes)}</textarea>`];
    }))}`;
    $$('[data-k]').forEach(el => el.oninput = () => { (db.followups[el.dataset.k] ||= {})[el.dataset.f] = el.value; save(db); });
  }
};
const titles = { dashboard: 'Dashboard', register: 'Register', members: 'Members', clockin: 'Clock in', reports: 'Reports', followup: 'Follow-up' };
function show(text) { let n = $('#msg'); if (!n) { n = document.createElement('div'); n.id = 'msg'; n.className = 'note'; n.setAttribute('role', 'status'); app.append(n); } n.textContent = text; }
function render() {
  const page = pages[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
  document.getElementById('nav').innerHTML = Object.entries(titles).map(([k, t]) => `<a href="#${k}" class="${k === page ? 'on' : ''}">${t}</a>`).join('');
  pages[page]();
  const p = $('#session'); if (p) p.onchange = () => { current = +p.value; message = ''; render(); };
}
addEventListener('hashchange', () => { message = ''; render(); });
render();

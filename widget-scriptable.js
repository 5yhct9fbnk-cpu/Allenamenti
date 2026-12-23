// Allenamenti: widget per l'app gratuita Scriptable. Il nome dello script deve essere: Allenamenti
// I dati arrivano dall'app con il tasto "Aggiorna il widget" e restano in un file sul telefono: niente internet.
const DAY = 864e5;
const fm = FileManager.local();
const FILE = fm.joinPath(fm.documentsDirectory(), 'allenamenti-widget.json');

function readData() {
  try { return fm.fileExists(FILE) ? JSON.parse(fm.readString(FILE)) : null; } catch (e) { return null; }
}
function midnight(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
function daysAgo(ts) { return Math.round((midnight(Date.now()) - midnight(ts)) / DAY); }
function int(n) { return Math.round(n).toLocaleString('it-IT'); }
function weekStart(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }

// Quello che il widget deve dire oggi, a partire dall'ultimo invio dell'app
function view(d) {
  const same = Math.abs(weekStart(Date.now()) - d.week.start) < DAY / 2; // tolleranza per fuso orario e ora legale
  const w = same ? d.week : { n: 0, vol: 0, prev: d.week.vol, swims: 0, swimM: 0 };
  const gap = d.last ? daysAgo(d.last.t) : null;
  const left = Math.max(0, d.goal - w.n);
  let head, sub;
  if (gap === 0) { head = 'Fatto!'; sub = d.last.min + ' min, ' + d.last.sets + ' serie' + (d.last.prs ? ', ' + d.last.prs + ' record' : ''); }
  else if (gap === 1) { head = 'Oggi riposo'; sub = 'Prossimo: giorno ' + d.next.day + ', ' + d.next.name; }
  else { head = 'Giorno ' + d.next.day; sub = d.next.name + (gap ? ', ultimo ' + gap + ' giorni fa' : ''); }
  const goal = left === 0 ? 'Obiettivo raggiunto' : left === 1 ? 'Ne manca 1' : 'Ne mancano ' + left;
  const tip = d.tips.length ? d.tips[Math.floor(Math.max(0, daysAgo(d.sent)) % d.tips.length)] : null;
  return { w, head, sub, goal, tip };
}

const WHITE = Color.white();
function txt(parent, s, font, opacity, lines) {
  const t = parent.addText(String(s));
  t.font = font; t.textColor = WHITE; t.textOpacity = opacity == null ? 1 : opacity;
  t.lineLimit = lines || 1; t.minimumScaleFactor = 0.7;
  return t;
}
function dots(parent, n, goal, size) {
  const row = parent.addStack(); row.spacing = 5;
  for (let i = 0; i < Math.max(goal, n); i++) {
    const s = row.addStack(); s.size = new Size(size, size); s.cornerRadius = size / 2;
    s.backgroundColor = new Color('#ffffff', i < n ? 1 : 0.28);
  }
}
function background(w) {
  const g = new LinearGradient();
  g.colors = [new Color('#0a84ff'), new Color('#5e5ce6')]; g.locations = [0, 1];
  g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1);
  w.backgroundGradient = g;
}

function weekBlock(parent, d, v) {
  txt(parent, 'QUESTA SETTIMANA', Font.boldSystemFont(11), 0.8);
  parent.addSpacer(2);
  const row = parent.addStack(); row.bottomAlignContent();
  txt(row, v.w.n, Font.boldRoundedSystemFont(38));
  txt(row, ' / ' + d.goal, Font.boldRoundedSystemFont(18), 0.8);
  parent.addSpacer(4);
  dots(parent, v.w.n, d.goal, 11);
}

function build(d, family) {
  const w = new ListWidget();
  w.refreshAfterDate = new Date(midnight(Date.now()) + DAY + 60000); // a mezzanotte cambia giorno
  const lock = String(family).startsWith('accessory');
  if (!lock) { background(w); w.setPadding(16, 16, 16, 16); }
  if (!d) {
    txt(w, 'Allenamenti', Font.boldSystemFont(lock ? 13 : 17));
    txt(w, 'Nell’app: Altro, Widget, Aggiorna il widget', Font.systemFont(lock ? 11 : 13), 0.85, 4);
    return w;
  }
  const v = view(d);

  if (family === 'accessoryInline') { txt(w, v.w.n + '/' + d.goal + ' · ' + v.head, Font.systemFont(12)); return w; }
  if (family === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    const t = txt(w, v.w.n + '/' + d.goal, Font.boldRoundedSystemFont(20)); t.centerAlignText();
    const s = txt(w, 'sett.', Font.systemFont(10), 0.8); s.centerAlignText();
    return w;
  }
  if (family === 'accessoryRectangular') {
    txt(w, 'Settimana ' + v.w.n + '/' + d.goal, Font.boldSystemFont(14));
    txt(w, v.head, Font.semiboldSystemFont(13));
    txt(w, v.sub, Font.systemFont(12), 0.85);
    return w;
  }
  if (family === 'small') {
    weekBlock(w, d, v);
    w.addSpacer();
    txt(w, v.head, Font.boldSystemFont(16));
    txt(w, v.sub, Font.systemFont(12), 0.85, 2);
    return w;
  }

  // medio e grande
  const top = w.addStack(); top.topAlignContent();
  const a = top.addStack(); a.layoutVertically(); a.size = new Size(118, 0);
  weekBlock(a, d, v);
  top.addSpacer(14);
  const b = top.addStack(); b.layoutVertically();
  txt(b, v.head, Font.boldSystemFont(18));
  txt(b, v.sub, Font.systemFont(13), 0.88, 2);
  b.addSpacer(4);
  txt(b, v.goal, Font.semiboldSystemFont(13), 0.95);
  top.addSpacer();
  w.addSpacer();
  if (family === 'large') {
    const stat = (k, val) => {
      const r = w.addStack(); r.centerAlignContent();
      txt(r, k, Font.systemFont(14), 0.85); r.addSpacer(); txt(r, val, Font.boldRoundedSystemFont(16));
      w.addSpacer(7);
    };
    stat('Volume', int(v.w.vol) + ' kg');
    if (v.w.prev) stat('Settimana scorsa', int(v.w.prev) + ' kg');
    stat('Nuoto', v.w.swims ? int(v.w.swimM) + ' m' : 'ancora niente');
    if (d.ups.length) stat('Pronti a salire di carico', d.ups.length);
    w.addSpacer();
    d.tips.slice(0, 2).forEach((t, i) => {
      if (i) w.addSpacer(8);
      txt(w, t.t, Font.boldSystemFont(14));
      txt(w, t.x, Font.systemFont(12), 0.88, 3);
    });
  } else if (v.tip) {
    txt(w, v.tip.t, Font.boldSystemFont(13));
    txt(w, v.tip.x, Font.systemFont(12), 0.88, 2);
  }
  return w;
}

let data = readData();
const incoming = args.queryParameters && args.queryParameters.d;
if (incoming) {
  try {
    const d = JSON.parse(incoming);
    if (d.v !== 1) throw new Error('formato');
    fm.writeString(FILE, JSON.stringify(d));
    data = d;
  } catch (e) { console.error('Dati non validi: ' + e); }
}
if (config.runsInWidget) Script.setWidget(build(data, config.widgetFamily));
else await build(data, 'medium').presentMedium();
Script.complete();

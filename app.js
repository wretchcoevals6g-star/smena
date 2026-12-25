'use strict';
{
const $ = id => document.getElementById(id);
const KEY = 'smena.v1';
// Ссылка для благодарности автору (банка monobank). Если пусто, блок не показывается
const THANKS = 'https://send.monobank.ua/jar/2cJ1A7xxc2';
const VER = 26; // то же число, что в sw.js
const CURS = ['₴', '$', '€', 'zł', '£', '₸', '₽'];
/* ---------- язык ---------- */
// Переводим только тексты приложения. Записи человека не трогаем: tr и T видят лишь то, что написано в этом файле
const LANGS = [['ru', 'Русский'], ['uk', 'Українська']];
let lang = 'ru';
const t_ = s => { const k = s.trim(); return k && UK[k] ? s.replace(k, () => UK[k]) : s; };
const tr = s => lang === 'uk' && /[А-Яа-яЁё]/.test(s) ? s.split(/([<>"\n])/).map(t_).join('') : s;
const T = (a, ...v) => a.reduce((o, x, i) => o + tr(x) + (i < v.length ? v[i] : ''), '');
const FIX = ['Масло и фильтры', 'Тормоза', 'Ходовая', 'Резина', 'Двигатель', 'Ремень ГРМ', 'Цепь', 'Свечи', 'Аккумулятор', 'Антифриз', 'Коробка', 'Электрика', 'Кузов и стёкла', 'Страховка', 'Техосмотр', 'Другое'];
const NOTES = { '₴': [20, 50, 100, 200, 500, 1000], '$': [1, 5, 10, 20, 50, 100], '€': [5, 10, 20, 50, 100, 200], 'zł': [10, 20, 50, 100, 200, 500], '£': [5, 10, 20, 50], '₸': [500, 1000, 2000, 5000, 10000, 20000], '₽': [50, 100, 200, 500, 1000, 2000, 5000] };
// Слова и подписи; пересобираются при смене языка. Роль меняет только подписи и быстрые кнопки
let CATS, ROLES, BPER, BILLS, PERS, MODES, WEEKS, MON, MONG, WD, WDL, PN, START, picks, PAID;
function words() {
  CATS = { in: [tr('Подработка'), tr('Чаевые'), tr('Премия'), tr('Продажа')], out: [tr('Продукты'), tr('Дом'), tr('Транспорт'), tr('Топливо'), tr('Развлечения')] };
  ROLES = {
    taxi: { n: tr('Такси, водитель'), in: [tr('Чаевые'), tr('Премия'), tr('Подработка')], out: [tr('Еда'), tr('Мойка'), tr('Аренда авто'), tr('Связь'), tr('Запчасти')], svc: ['Uklon', 'Bolt', tr('Свои клиенты')] },
    courier: { n: tr('Курьер'), in: [tr('Чаевые'), tr('Премия'), tr('Подработка')], out: [tr('Еда'), tr('Транспорт'), tr('Связь'), tr('Ремонт')], svc: ['Glovo', 'Bolt Food', tr('Свои заказы')] },
    rot: { n: tr('Вахта, стройка'), in: [tr('Аванс'), tr('Вахтовые'), tr('Премия')], out: [tr('Дорога'), tr('Еда'), tr('Связь'), tr('Снаряжение'), tr('Домой')] },
    free: { n: tr('Фриланс, мастер'), in: [tr('Заказ'), tr('Аванс'), tr('Продажа')], out: [tr('Материалы'), tr('Инструмент'), tr('Реклама'), tr('Транспорт'), tr('Еда')] },
    office: { n: tr('Оклад, офис') }, other: { n: tr('Другое') }
  };
  BPER = [['month', tr('Каждый месяц')], ['week', tr('Каждую неделю')], ['year', tr('Раз в год')], ['once', tr('Один раз')]];
  BILLS = [tr('Аренда'), tr('Коммуналка'), tr('Свет'), tr('Газ'), tr('Вода'), tr('Связь'), tr('Интернет'), tr('Кредит'), tr('Страховка')];
  PERS = [['day', tr('За день')], ['week', tr('За неделю')], ['month', tr('За месяц')], ['year', tr('За год')]];
  MODES = [['mix', tr('По-разному')], ['hour', tr('За час')], ['month', tr('Оклад')]];
  WEEKS = [['5', '5/2'], ['6', '6/1'], ['2', '2/2'], ['7', tr('Каждый день')]];
  MON = [tr('Январь'),tr('Февраль'),tr('Март'),tr('Апрель'),tr('Май'),tr('Июнь'),tr('Июль'),tr('Август'),tr('Сентябрь'),tr('Октябрь'),tr('Ноябрь'),tr('Декабрь')];
  MONG = [tr('января'),tr('февраля'),tr('марта'),tr('апреля'),tr('мая'),tr('июня'),tr('июля'),tr('августа'),tr('сентября'),tr('октября'),tr('ноября'),tr('декабря')];
  WD = [tr('Пн'),tr('Вт'),tr('Ср'),tr('Чт'),tr('Пт'),tr('Сб'),tr('Вс')];
  WDL = [tr('понедельник'),tr('вторник'),tr('среда'),tr('четверг'),tr('пятница'),tr('суббота'),tr('воскресенье')];
  PN = { day: tr('за день'), week: tr('за неделю'), month: tr('за месяц'), year: tr('за год') };
  START = [[tr('Продукты'), 3], [tr('Долги'), 3], [tr('Доллары'), 2], [tr('Дом'), 2], [tr('Запас'), 1], [tr('На себя'), 1], [tr('Аренда'), 2]];
  picks = new Set([tr('Продукты'), tr('Долги'), tr('Доллары'), tr('Запас')]);
  PAID = [['', tr('Картой')], ['1', tr('Наличными')]];
  
}
words();
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- данные ---------- */
// Курс берём прямо у Нацбанка, средние цены топлива раз в день собирает GitHub с minfin.com.ua
const FUELS = { a95: 1, a95p: 1, a92: 1, dt: 1, gas: 1 };
const fuelName = k => ({ a95: tr('А-95'), a95p: tr('А-95+'), a92: tr('А-92'), dt: tr('ДТ'), gas: tr('Газ') })[k];
function goodRates(d) {
  if (!d || typeof d !== 'object') return null;
  const pick = (o, ok, max) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => ok(k) && v > 0 && v <= max).map(([k, v]) => [k, +v]));
  return { date: isDate(d.date) ? d.date : '', cur: pick(d.cur, k => CURS.includes(k), 1e6), fuelDate: isDate(d.fuelDate) ? d.fuelDate : '', fuel: pick(d.fuel, k => Object.hasOwn(FUELS, k), 1e4), got: pos(d.got, 1e15) };
}
const autoRate = c => { const m = S.rates ? { ...S.rates.cur, '₴': 1 } : {}; return S.rates && S.rates.date && m[c] && m[S.cur] ? Math.round(m[c] / m[S.cur] * 1e4) / 1e4 : 0; };
const autoFuel = k => S.cur === '₴' && S.rates && S.rates.fuel[k] || 0;
function applyRates() {
  if (S.cur2 && !S.cur2.own) S.cur2.rate = autoRate(S.cur2.c) || S.cur2.rate;
  for (const j of S.jars) if (j.cur && j.cur !== S.cur && !j.own) j.rate = autoRate(j.cur) || j.rate;
  const p = S.fuel && autoFuel(S.fauto);
  if (p && p !== S.fuel.p) { S.fuel.p = p; const k = S.km[today()]; if (k) k.cost = kmCost(k.km); }
}
const rateText = (c, r) => T`1 ${c} = ${num(Math.round(r * 100) / 100)} ${S.cur}, Нацбанк, ${short3(S.rates.date)}`;
const NBU = { USD: '$', EUR: '€', PLN: 'zł', GBP: '£', KZT: '₸', RUB: '₽' };
const getJson = async u => { const a = await fetch(u, { cache: 'no-store' }); if (!a.ok) throw 0; return a.json(); };
async function loadRates() {
  if (!site || S.rates && S.rates.date === today() && Date.now() - S.rates.got < 3 * 36e5 && S.rates.got <= Date.now()) return;
  const day = today(), [c, f] = await Promise.allSettled([getJson('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json&date=' + day.replace(/-/g, '')),
    getJson('https://raw.githubusercontent.com/wretchcoevals6g-star/smena/main/fuel.json').catch(() => getJson('fuel.json'))]);
  const d = { ...(S.rates || { date: '', cur: {}, fuelDate: '', fuel: {}, got: 0 }) };
  if (Array.isArray(c.value)) { const cur = goodRates({ cur: Object.fromEntries(c.value.filter(x => x && NBU[x.cc]).map(x => [NBU[x.cc], x.rate])) }).cur; if (cur.$) { d.cur = cur; d.date = day; } }
  const p = f.value && goodRates({ fuelDate: f.value.date, fuel: f.value.fuel });
  if (p && p.fuelDate && Object.keys(p.fuel).length) { d.fuel = p.fuel; d.fuelDate = p.fuelDate; }
  if (d.date !== day && !p) return; // нет сети, остаются прошлые цены
  if (d.date === day && p) d.got = Date.now();
  S.rates = d; save();
}
const blank = () => ({ items: [], swaps: [], cur: '₴', goals: [], jars: [], fuel: null, km: {}, split: {}, full: {}, pay: null, car: null, odo: 0, cash: {}, saved: 0, role: '', svcs: [], rot: null, cars: [], carId: '', cur2: null, bills: [], debts: [], guide: { intro: false, steps: false, seen: [] }, timer: null, tip: true, rates: null, fauto: '', wpct: 2.1 });
const VTYPE = ['car', 'moto', 'other'];
const HINTED = ['calendar', 'jars', 'goals', 'totals', 'pay', 'car'];
const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && iso(parse(s)) === s;
const pos = (v, max) => Math.min(max, Math.max(0, Number(v) || 0));
const onlyPos = (o, ok) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => ok(k) && v > 0 && v <= 1e9).map(([k, v]) => [k, +v]));
// Всё, что пришло из памяти или из копии, проверяем поле за полем
function clean(d) {
  const o = blank();
  if (!d || typeof d !== 'object') return o;
  if (CURS.includes(d.cur)) o.cur = d.cur;
  o.tip = d.tip !== false;
  // Кто уже пользуется приложением, тому знакомство не показываем
  { const g = d.guide, all = !g && ((Array.isArray(d.items) && d.items.length > 0) || !!d.pay); o.guide = { intro: all || !!(g && g.intro === true), steps: all || !!(g && g.steps === true), seen: all ? [...HINTED] : HINTED.filter(x => g && Array.isArray(g.seen) && g.seen.includes(x)) }; }
  const okId = x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x);
  if (Array.isArray(d.goals)) {
    const seen = new Set();
    for (const g of d.goals) {
      if (!g || !(pos(g.sum, 1e9) > 0)) continue;
      const kind = g.kind === 'save' ? 'save' : 'earn', per = PERS.some(p => p[0] === g.per) ? g.per : kind === 'save' ? 'once' : 'day';
      const id = okId(g.id) ? g.id : newId(), key = per === 'once' ? id : kind + per;
      if (seen.has(key)) continue; seen.add(key);
      o.goals.push({ id, kind, per, sum: pos(g.sum, 1e9), name: String(g.name || '').slice(0, 40), have: pos(g.have, 1e9), due: isDate(g.due) ? g.due : '', off: g.off === true });
    }
  } else for (const per of ['day', 'month']) if (pos(d[per], 1e9)) o.goals.push({ id: newId(), kind: 'earn', per, sum: pos(d[per], 1e9), name: '', have: 0, due: '' });
  if (Array.isArray(d.jars)) for (const j of d.jars) {
    if (!j || !okId(j.id) || j.id === 'fuel' || o.jars.some(x => x.id === j.id)) continue;
    o.jars.push({ id: j.id, name: String(j.name || 'Банка').slice(0, 40), mode: j.mode === 'pct' ? 'pct' : 'auto', v: pos(j.v, 100), w: [1, 2, 3].includes(j.w) ? j.w : 2, have: Math.max(-1e9, Math.min(1e9, Number(j.have) || 0)), haveAt: isDate(j.haveAt) ? j.haveAt : '', cap: pos(j.cap, 1e9),
      per: j.per === 'week' || j.per === 'month' || (j.per === 'date' && isDate(j.due) && j.cap > 0) ? j.per : '', day: Math.min(31, Math.round(pos(j.day, 31))), due: isDate(j.due) ? j.due : '', off: j.off === true, soft: j.soft === true && j.per === 'date', keep: 'keep' in j ? j.keep === true : /продукт|еда/i.test(j.name), cur: CURS.includes(j.cur) ? j.cur : '', rate: pos(j.rate, 1e6), own: j.own === true, goal: okId(j.goal) ? j.goal : '' });
  }
  if (d.fuel && d.fuel.l > 0 && d.fuel.p > 0) o.fuel = { l: pos(d.fuel.l, 100), p: pos(d.fuel.p, 1e6) };
  for (const k in d.km || {}) if (isDate(k) && d.km[k]) o.km[k] = { km: pos(d.km[k].km, 5000), cost: pos(d.km[k].cost, 1e9) };
  const parts = x => { const p = {}; for (const i in x) if (okId(i)) p[i] = pos(x[i], 1e9); return p; };
  for (const k in d.split || {}) if (isDate(k) && d.split[k]) o.split[k] = parts(d.split[k]);
  for (const k in d.full || {}) if (isDate(k) && d.full[k]) o.full[k] = { inc: pos(d.full[k].inc, 1e9), parts: parts(d.full[k].parts) };
  const y = d.pay;
  if (y && MODES.some(m => m[0] === y.mode)) o.pay = { mode: y.mode, sum: pos(y.sum, 1e9), hours: Math.min(24, pos(y.hours, 24)) || 8, week: WEEKS.some(w => w[0] === y.week) ? y.week : '5' };
  if (Array.isArray(d.items)) o.items = d.items.filter(e => e && isDate(e.date)).map(e => ({
    id: newId(), date: e.date, type: ['out', 'save'].includes(e.type) ? e.type : 'in', goal: okId(e.goal) ? e.goal : '', jar: okId(e.jar) ? e.jar : '',
    sum: pos(e.sum, 1e9), min: Math.round(pos(e.min, 6000)),
    note: String(e.note || '').slice(0, 80), at: pos(e.at, 1e14),
    ...(e.km > 0 ? { km: pos(e.km, 5000) } : {}), ...(e.svc ? { svc: String(e.svc).slice(0, 24), fee: pos(e.fee, 1e9) } : {}), ...(okId(e.from) ? { from: e.from } : {}), ...(e.type === 'out' && e.short >= 0 ? { short: pos(e.short, pos(e.sum, 1e9)) } : {}), ...(e.type === 'out' && e.parts ? { from: '', parts: onlyPos(e.parts, okId), took: onlyPos(e.took, okId), ...(e.pay ? { pay: true } : {}) } : {}), ...(e.cash > 0 && e.type !== 'save' ? { cash: e.type === 'in' ? pos(e.cash, 1e9) : Math.min(pos(e.cash, 1e9), pos(e.sum, 1e9)) } : {}), ...(Number.isInteger(e.st) && e.st >= 0 && e.st < 1440 ? { st: e.st, span: Math.round(pos(e.span, 6000)) } : {}),
    ...(okId(e.debt) ? { debt: e.debt } : {}), ...(okId(e.bill) && isDate(e.was) ? { bill: e.bill, was: e.was, cut: pos(e.cut, 1e9), wsum: pos(e.wsum, 1e9), fill: pos(e.fill, 1e9) } : {}), ...(e.next > 0 ? { next: Math.round(pos(e.next, 999999)) } : {}),
    ...(e.type === 'in' && e.tc > 0 ? { tc: pos(e.tc, 1e9) } : {}), ...(e.type === 'out' && e.wd > 0 ? { wd: pos(e.wd, 1e9) } : {}),
    ...(e.type === 'out' && ['fuel', 'fix'].includes(e.kind) ? { kind: e.kind, l: pos(e.l, 1000), full: e.full === true, car: okId(e.car) ? e.car : 'car1', nextM: Math.round(pos(e.nextM, 240)), odo: Math.round(pos(e.odo, 9999999)), cat: FIX.includes(e.cat) ? e.cat : 'Другое', place: String(e.place || '').slice(0, 80) } : {})
  }));
  if (d.role in ROLES && typeof d.role === 'string') o.role = d.role;
  if (Array.isArray(d.svcs)) o.svcs = d.svcs.filter(x => x && x.name).slice(0, 6).map(x => ({ name: String(x.name).slice(0, 24) }));
  const w = d.rot;
  if (w && isDate(w.start)) { if (isDate(w.end) && w.end >= w.start) o.rot = { start: w.start, end: w.end }; else if (w.on >= 1 && w.off >= 1) o.rot = { start: w.start, on: Math.round(pos(w.on, 365)), off: Math.round(pos(w.off, 365)) }; }
  if (d.cur2 && CURS.includes(d.cur2.c)) o.cur2 = { c: d.cur2.c, rate: pos(d.cur2.rate, 1e6), own: d.cur2.own === true };
  if (Array.isArray(d.swaps)) for (const x of d.swaps) if (x && okId(x.id) && isDate(x.date) && x.sum > 0) o.swaps.push({ id: x.id, date: x.date, sum: pos(x.sum, 1e9), at: Number(x.at) || 0, by: Number(x.by) || 0 });
  if (d.wpct >= 0 && d.wpct <= 50) o.wpct = +d.wpct;
  o.rates = goodRates(d.rates); o.fauto = Object.hasOwn(FUELS, d.fauto) ? d.fauto : '';
  for (const b of Array.isArray(d.bills) ? d.bills : []) if (b && okId(b.id) && isDate(b.due) && b.sum > 0 && !o.bills.some(x => x.id === b.id))
    o.bills.push({ id: b.id, name: String(b.name || '').slice(0, 40), sum: pos(b.sum, 1e9), per: BPER.some(x => x[0] === b.per) ? b.per : 'once', due: b.due, day: Math.min(31, Math.round(pos(b.day, 31))) || parse(b.due).getDate(), jar: okId(b.jar) ? b.jar : '', vary: b.vary === true, to: String(b.to || '').slice(0, 120), done: b.done === true });
  for (const x of Array.isArray(d.debts) ? d.debts : []) if (x && okId(x.id) && x.sum > 0 && !o.debts.some(y => y.id === x.id))
    o.debts.push({ id: x.id, who: String(x.who || '').slice(0, 40), dir: x.dir === 'they' ? 'they' : 'me', sum: pos(x.sum, 1e9), due: isDate(x.due) ? x.due : '', pays: (Array.isArray(x.pays) ? x.pays : []).filter(p => p && isDate(p.date) && p.sum > 0).map(p => ({ date: p.date, sum: pos(p.sum, 1e9) })) });
  o.car = typeof d.car === 'boolean' ? d.car : d.fuel ? true : null;
  o.odo = Math.round(pos(d.odo, 9999999)); o.saved = pos(d.saved, 1e14);
  // Раньше машина была одна и без карточки: её пробег и записи переходят в первую карточку
  const text = (v, n) => String(v || '').slice(0, n);
  if (Array.isArray(d.cars)) { for (const c of d.cars) if (c && okId(c.id) && !o.cars.some(x => x.id === c.id)) o.cars.push({
    id: c.id, name: text(c.name, 40), type: VTYPE.includes(c.type) ? c.type : 'car', own: c.own === 'rent' ? 'rent' : 'own', year: text(c.year, 4), plate: text(c.plate, 12), vin: text(c.vin, 20), note: text(c.note, 200), odo: Math.round(pos(c.odo, 9999999)), l: pos(c.l, 100),
    rem: (Array.isArray(c.rem) ? c.rem : []).filter(x => x && okId(x.id) && FIX.includes(x.cat) && (isDate(x.date) || !x.date && x.next > 0) && (x.next > 0 || x.nextM > 0)).map(x => ({ id: x.id, cat: x.cat, note: text(x.note, 60), next: Math.round(pos(x.next, 999999)), nextM: Math.round(pos(x.nextM, 240)), odo: Math.round(pos(x.odo, 9999999)), date: x.date || '' })) }); }
  else if (o.odo || o.items.some(e => e.kind)) o.cars.push({ id: 'car1', name: '', type: 'car', own: d.own === 'rent' || d.own === 'save' ? 'rent' : 'own', year: '', plate: '', vin: '', note: '', odo: o.odo, l: 0, rem: [] });
  o.carId = o.cars.some(c => c.id === d.carId) ? d.carId : o.cars.length ? o.cars[0].id : '';
  for (const k in d.cash || {}) {
    const c = d.cash[k]; if (!isDate(k) || !c || !NOTES[c.cur]) continue;
    const q = { cur: c.cur, n: {}, keep: {}, coins: pos(c.coins, 1e6), done: c.done === true, at: pos(c.at, 1e14), dep: pos(c.dep, 1e9), exp: Number.isFinite(c.exp) ? Math.max(-1e9, Math.min(1e9, c.exp)) : null, base: c.base && isDate(c.base.date) ? { sum: pos(c.base.sum, 1e9), at: pos(c.base.at, 1e14), date: c.base.date } : null };
    for (const v of NOTES[c.cur]) { q.n[v] = Math.round(pos(c.n && c.n[v], 9999)); q.keep[v] = Math.min(q.n[v], Math.round(pos(c.keep && c.keep[v], 9999))); }
    o.cash[k] = q;
  }
  const t = d.timer;
  if (t && t.start > 0 && t.start <= Date.now()) o.timer = { start: +t.start, off: Math.max(0, +t.off || 0), hold: +t.hold > 0 ? +t.hold : 0, odo: pos(t.odo, 9999999), own: pos(t.own, 9999999), pOdo: pos(t.pOdo, 9999999), cash: typeof t.cash === 'number' && t.cash >= 0 ? pos(t.cash, 1e9) : null };
  return o;
}
let seq = 0;
function newId() { return 'e' + Date.now().toString(36) + (seq++); }
let S, canSave = true;
function load() {
  const BAK = KEY + '.bak', get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, raw = get(KEY), bak = get(BAK);
  // Не прочиталось: откладываем записи в сторону, чтобы следующая версия их вернула, а не затёрла
  try { S = clean(JSON.parse(raw)); } catch (e) { S = blank(); try { if (raw && !bak) localStorage.setItem(BAK, raw); } catch (x) { /* память недоступна */ } }
  if (bak && !S.items.length && !S.jars.length) try { S = clean(JSON.parse(bak)); localStorage.setItem(KEY, bak); localStorage.removeItem(BAK); } catch (e) { /* пока не читается */ }
  for (const e of S.items) if (e.type === 'out' && e.from && e.date === today() && e.short === undefined) e.short = shortOf(e, e);
}
function save() {
  applyRates();
  try { localStorage.setItem(KEY, JSON.stringify(S)); canSave = true; }
  catch (e) { canSave = false; }
  render();
}

/* ---------- даты и числа ---------- */
function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
const today = () => iso(new Date());
const dow = d => (d.getDay() + 6) % 7;
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const num = v => { const r = Math.round(v * 100) / 100; return r.toLocaleString('ru-RU', { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 }).replace(/^-/, '−'); };
const money = v => num(v) + '\u00a0' + S.cur;
const whole = v => money(Math.round(v));
const short = v => v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + '\u043c' : v >= 1e4 ? (v / 1e3).toFixed(v < 1e5 ? 1 : 0).replace(/\.0$/, '').replace('.', ',') + '\u043a' : num(Math.round(v));
const dur = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? h + tr('\u00a0ч') + (r ? '\u00a0' + r + tr('\u00a0м') : '') : r + tr('\u00a0мин'); };
const toNum = s => Number(String(s).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'));
const nice = s => { const d = parse(s); return d.getDate() + ' ' + MONG[d.getMonth()] + ', ' + WDL[dow(d)]; };

/* ---------- подсчёт ---------- */
// Сколько из траты забрано у заработка за день. Из банки – только то, чего в ней не хватило.
// Заправку не вычитаем, если топливо уже откладывается по километрам
const kmUsed = d => { const a = iso(plus(parse(d), -14)); return Object.keys(S.km).some(k => k >= a && k <= d); };
const useOf = e => e.from === 'other' || e.kind === 'fuel' && S.fuel && kmUsed(e.date) ? 0 : e.parts ? Math.max(0, Math.round((e.sum - Object.values(e.parts).reduce((a, v) => a + v, 0)) * 100) / 100) : e.from ? e.short || 0 : e.sum;
// Сколько лежало в банке до этой траты
function availOf(j, date, old) {
  const all = S.items; S.items = all.filter(x => x.id !== (old && old.id) || !old);
  const has = Math.max(0, inJar(j, date) - spent(j, date) - (old && (old.from === j.id || (old.parts || {})[j.id]) && old.fill || 0)); S.items = all;
  return Math.round(has * 100) / 100;
}
function shortOf(e, old) {
  const j = e.from && S.jars.find(x => x.id === e.from);
  return j ? Math.round(Math.max(0, e.sum - availOf(j, e.date, old)) * 100) / 100 : 0;
}
function byDay() {
  const m = {};
  for (const e of S.items) {
    const d = m[e.date] || (m[e.date] = { inc: 0, out: 0, use: 0, save: 0, fee: 0, min: 0, n: 0 });
    if (e.wd) d.fee += e.sum; else if (e.type === 'out') { d.out += e.sum; d.use += useOf(e); } else if (e.type === 'save') d.save += e.sum; else { d.inc += e.sum; d.fee += e.fee || 0; d.min += e.min; d.n++; }
  }
  return m;
}
const none = { inc: 0, out: 0, use: 0, save: 0, fee: 0, min: 0, n: 0 };
// Доход в час считаем только по дням, где записано время
function sumUp(days, map) {
  const r = { inc: 0, out: 0, save: 0, fee: 0, min: 0, work: 0, timed: 0, best: null };
  for (const k of days) {
    const d = map[k]; if (!d) continue;
    r.inc += d.inc; r.out += d.out; r.save += d.save; r.fee += d.fee; r.min += d.min;
    if (d.min) r.timed += d.inc;
    if (d.n) r.work++;
    if (d.inc && (!r.best || d.inc > r.best.v)) r.best = { k, v: d.inc };
  }
  r.rate = r.min ? r.timed / r.min * 60 : 0;
  return r;
}
const elapsed = () => S.timer ? Math.max(0, (S.timer.hold || Date.now()) - S.timer.start - S.timer.off) : 0;

/* ---------- вахта ---------- */
const gap = (a, b) => Math.round((parse(b).setHours(12) - parse(a).setHours(12)) / 864e5);
// true – вахта, false – дома, null – график на этот день не задан
function isWork(k) {
  const r = S.rot; if (!r || k < r.start) return null;
  if (r.end) return k <= r.end ? true : null;
  return gap(r.start, k) % (r.on + r.off) < r.on;
}
function workDays(a, b) { let n = 0; for (let d = parse(a), i = 0; iso(d) <= b && i < 800; d = plus(d, 1), i++) if (isWork(iso(d)) !== false) n++; return n; }
const daysWord = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? tr('день') : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? tr('дня') : tr('дней')}`;
function rotText(k) {
  const w = isWork(k), r = S.rot; if (w === null) return '';
  if (r.end) return T`вахта, ${gap(r.start, k) + 1} из ${gap(r.start, r.end) + 1}`;
  const x = gap(r.start, k) % (r.on + r.off); return w ? T`вахта, ${x + 1} из ${r.on}` : T`межвахта, до вахты ${daysWord(r.on + r.off - x)}`;
}

/* ---------- ставка и цели ---------- */
// Сколько стоит час: ставка либо оклад, делённый на рабочие часы этого месяца
function hourRate() {
  const p = S.pay; if (!p || p.mode === 'mix' || !p.sum) return 0;
  if (p.mode === 'hour') return p.sum;
  const n = new Date(), len = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate();
  let days = 0;
  const m0 = iso(new Date(n.getFullYear(), n.getMonth(), 1)), rd = S.rot ? workDays(m0, iso(new Date(n.getFullYear(), n.getMonth(), len))) : 0;
  if (rd) days = rd; else if (p.week === '2') days = len / 2;
  else for (let i = 1; i <= len; i++) if (dow(new Date(n.getFullYear(), n.getMonth(), i)) < +p.week) days++;
  return p.sum / (days * p.hours);
}
const liveToday = () => S.timer && iso(new Date(S.timer.start)) === today();
const live = () => liveToday() ? elapsed() / 36e5 * hourRate() : 0;
const goalOf = (kind, per) => S.goals.find(g => !g.off && g.kind === kind && g.per === per);
const plan = per => (goalOf('earn', per) || { sum: 0 }).sum;
function bounds(per) {
  const n = new Date(), y = n.getFullYear(), m = n.getMonth();
  if (per === 'week') { const f = plus(n, -dow(n)); return [f, plus(f, 6)]; }
  if (per === 'month') return [new Date(y, m, 1), new Date(y, m + 1, 0)];
  if (per === 'year') return [new Date(y, 0, 1), new Date(y, 11, 31)];
  return [n, n];
}
function gotOf(g, map) {
  if (g.per === 'once') return g.have + S.items.reduce((a, e) => a + (e.type === 'save' && e.goal === g.id ? e.sum : 0), 0);
  const [a, b] = bounds(g.per).map(iso); let v = g.kind === 'earn' ? live() : 0;
  for (const k in map) if (k >= a && k <= b) v += g.kind === 'earn' ? map[k].inc : map[k].save;
  return v;
}
const goalName = g => g.per === 'once' ? g.name || tr('Накопить') : (g.kind === 'earn' ? tr('Заработать ') : tr('Отложить ')) + PN[g.per];
const daysTo = d => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12) - new Date(new Date().setHours(12, 0, 0, 0))) / 864e5) + 1;
function goalHint(g, got) {
  const left = g.sum - got;
  if (left <= 0) return left < 0 ? tr('Готово, сверху ') + whole(-left) : tr('Готово');
  let t = tr('Осталось ') + whole(left);
  const end = g.per === 'once' ? (g.due ? parse(g.due) : null) : bounds(g.per)[1], n = end ? daysTo(end) : 0;
  const wd = S.rot && end && n > 0 ? workDays(today(), iso(end)) : 0;
  if (S.rot && end && n > 0) t += wd ? T`, это ${whole(Math.ceil(left / wd))} за рабочий день` : tr(', до срока только отдых');
  else if (n > 1) t += T`, это ${whole(Math.ceil(left / n))} в день`;
  else if (g.per === 'once' && g.due && n < 1) t += tr(', срок прошёл');
  if (g.per === 'once') {
    const first = S.items.reduce((v, e) => e.type === 'save' && e.goal === g.id && (!v || e.date < v) ? e.date : v, ''), n = first ? Math.min(30, gap(first, today()) + 1) : 0, a = iso(plus(new Date(), -30)), s = S.items.reduce((v, e) => v + (e.type === 'save' && e.goal === g.id && e.date > a ? e.sum : 0), 0);
    if (s && n >= 7) { const f = plus(new Date(), Math.min(36500, Math.ceil(left / (s / n)))); t += T`. В твоём темпе накопишь ${f.getFullYear() === new Date().getFullYear() ? tr('к ') + f.getDate() + ' ' + MONG[f.getMonth()] : T`к ${f.getDate()} ${MONG[f.getMonth()]} ${f.getFullYear()}`}`; }
  }
  return t;
}
function goalCard(g, map, mini) {
  const got = gotOf(g, map), p = Math.min(100, got / g.sum * 100), nm = esc(goalName(g));
  if (mini) return T`<div class="goal m"><u style="width:${p}%"></u><button data-a="goal" data-id="${g.id}"><span>${nm}</span><strong>${num(Math.floor(got))} <small>из ${whole(g.sum)}</small></strong></button></div>`;
  return T`<div class="goal ${g.kind === 'save' ? 's' : ''} ${g.off ? 'off' : ''}"><u style="width:${p}%"></u><button data-a="goal" data-id="${g.id}"><span>${nm}</span><strong>${num(Math.floor(got))} <small>из ${whole(g.sum)}</small></strong><em>${g.off ? tr('На паузе') : goalHint(g, got)}</em></button>${g.kind === 'save' ? T`<button class="put" data-a="add" data-t="save" data-g="${g.per === 'once' ? g.id : ''}">Отложить</button>` : ''}</div>`;
}
const heroGoal = () => PERS.map(p => goalOf('earn', p[0])).find(Boolean);
function drawGoals() {
  const map = byDay(), ord = g => (g.kind === 'earn' ? 0 : 10) + ['day', 'week', 'month', 'year', 'once'].indexOf(g.per);
  const l = [...S.goals].sort((a, b) => ord(a) - ord(b));
  $('v-goals').innerHTML = T`<div class="pagehead"><h1>Цели</h1></div>` + (l.length ? l.map(g => goalCard(g, map)).join('') + tr('<button class="go" style="margin:16px 0 24px" data-a="newgoal" data-k="earn" data-p="month">Новая цель</button>')
    : T`<p class="sub">Сколько хочешь заработать или отложить? Выбери, с чего начать.</p>` + [['earn', 'day', tr('Заработать за день')], ['earn', 'month', tr('Заработать за месяц')], ['save', 'month', tr('Откладывать каждый месяц')], ['save', 'once', tr('Накопить на что-то')]].map(x => `<button class="alt wide" data-a="newgoal" data-k="${x[0]}" data-p="${x[1]}">${x[2]}</button>`).join(''));
}

/* ---------- машина ---------- */
const kmNum = v => num(Math.round(v)) + tr('\u00a0км');
function addKm(date, km) {
  const o = S.km[date] || { km: 0, cost: 0 }, n = Math.max(0, Math.min(5000, o.km + km));
  if (!n) delete S.km[date]; else S.km[date] = { km: n, cost: km > 0 ? o.cost + kmCost(n - o.km) : o.cost * n / o.km };
}
// Средний расход между заправками до полного бака
function usage(car) {
  let from = 0, acc = 0, L = 0, K = 0;
  for (const e of S.items.filter(x => x.kind === 'fuel' && x.car === car).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.at - b.at)) {
    if (!e.l) { from = 0; acc = 0; continue; }
    if (from) acc += e.l;
    if (e.full && e.odo) { if (from && e.odo > from) { L += acc; K += e.odo - from; } from = e.odo; acc = 0; }
  }
  return K >= 50 ? Math.round(L / K * 1000) / 10 : 0;
}
// Машина, на которой работаешь: её пробег и расход лежат в S.odo и S.fuel, у остальных – в карточке
let viewCar = '', hist = '';
const carOf = id => S.cars.find(c => c.id === id), carName = c => c.name || tr('Моя машина');
const odoOf = c => c.id === S.carId ? S.odo : c.odo, setOdo = (c, v) => { if (c.id === S.carId) S.odo = v; else c.odo = v; };
const litres = c => c.id === S.carId && S.fuel ? S.fuel.l : c.l;
function useCar(id) {
  const a = carOf(S.carId), b = carOf(id); if (!b || a === b) return;
  if (a) { a.odo = S.odo; if (S.fuel) a.l = S.fuel.l; }
  S.carId = id; S.odo = b.odo;
  if (S.fuel && b.l) S.fuel = { l: b.l, p: S.fuel.p }; else if (S.fuel) toast(tr('Проверь расход топлива: он пока от прошлой машины'));
}
// После заправки цена и расход в расчёте топлива обновляются сами
function learnFuel(id) {
  const c = carOf(id), l = usage(id), okl = l >= 1 && l <= 60; if (!c) return;
  if (okl) c.l = l;
  if (id !== S.carId) return;
  const last = S.items.filter(x => x.kind === 'fuel' && x.car === id && x.l && x.sum).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at)[0];
  const p = last ? Math.round(last.sum / last.l * 100) / 100 : 0;
  if (S.fuel) S.fuel = { l: okl ? l : S.fuel.l, p: p || S.fuel.p }; else if (okl && p && S.car) S.fuel = { l, p };
}
const partKey = e => e.cat === 'Другое' ? 'Другое ' + (e.note || '').toLowerCase() : e.cat, partName = e => e.cat === 'Другое' && e.note ? e.note : tr(e.cat);
const addMon = (date, n) => { const d = parse(date), l = new Date(d.getFullYear(), d.getMonth() + n + 1, 0); return iso(new Date(l.getFullYear(), l.getMonth(), Math.min(d.getDate(), l.getDate()))); };
// Последняя замена каждой детали: из ремонтов или из напоминания, вписанного вручную
function lastDone(c) {
  const by = {}, newer = (a, b) => a.date && b.date && a.date !== b.date ? a.date > b.date : (a.odo || 0) >= (b.odo || 0);
  for (const e of [...c.rem, ...S.items.filter(e => e.kind === 'fix' && e.car === c.id)]) { const k = partKey(e); if (!by[k] || newer(e, by[k])) by[k] = e; }
  return by;
}
function service(c) {
  return Object.values(lastDone(c)).filter(e => e.next && e.odo || e.nextM).map(e => {
    const left = e.next && e.odo ? e.odo + e.next - odoOf(c) : null, to = e.nextM && e.date ? addMon(e.date, e.nextM) : '', days = to ? gap(today(), to) : null;
    const part = Math.min(left === null ? 1 : left / e.next, days === null ? 1 : days / Math.max(1, gap(e.date, to)));
    return { e, car: c, name: partName(e), left, to, days, part, late: left !== null && left <= 0 || days !== null && days < 0, soon: left !== null && left <= Math.max(300, e.next * .1) || days !== null && days <= 14 };
  }).sort((a, b) => b.late - a.late || b.soon - a.soon || a.part - b.part);
}
const dateY = k => short3(k) + (k.slice(0, 4) === today().slice(0, 4) ? '' : ' ' + k.slice(0, 4));
const dueText = x => [x.left === null ? '' : x.left > 0 ? tr('через ') + kmNum(x.left) : tr('пора, просрочено на ') + kmNum(-x.left), !x.to ? '' : x.days < 0 ? T`срок был ${dateY(x.to)}` : T`до ${dateY(x.to)}`].filter(Boolean).join(', ');
const urgent = () => S.cars.map(c => service(c)[0]).filter(x => x && x.soon).sort((a, b) => b.late - a.late || a.part - b.part)[0];
const BACK = '<svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
const typeName = t => ({ car: tr('Машина'), moto: tr('Мотоцикл'), other: tr('Другое') })[t];
const carCost = (id, f) => S.items.reduce((a, e) => a + (e.kind && e.car === id && (!f || f(e)) ? e.sum : 0), 0);
function drawCar() { const c = carOf(viewCar); if (c) drawVeh(c); else drawGarage(); }
function drawGarage() {
  const cg = S.goals.find(g => ['Своя машина', UK['Своя машина']].includes(g.name) && g.per === 'once'), map = byDay(), m = today().slice(0, 7), y = m.slice(0, 4);
  let km = 0, inc = 0; for (const k in S.km) if (k.startsWith(m)) { km += S.km[k].km; if (map[k]) inc += map[k].inc; }
  const all = S.cars.reduce((a, c) => a + carCost(c.id, e => e.date.startsWith(y)), 0);
  $('v-car').innerHTML = T`<div class="back"><button class="ico" data-a="home" aria-label="Назад">${BACK}</button><h1>Мой автопарк</h1></div>
  ${S.cars.length || !S.guide.seen.includes('car') ? '' : T`<p class="sub">Добавь свою машину или мотоцикл. Здесь будут пробег, ремонты, траты и напоминания, когда менять масло и другое.</p>`}
  ${S.cars.map(c => { const s = service(c)[0], n = carCost(c.id); return T`<button class="veh" data-a="veh" data-id="${c.id}"><b>${esc(carName(c))}</b><span>${[odoOf(c) ? kmNum(odoOf(c)) : tr('Пробег не вписан'), esc(c.plate), c.own === 'rent' ? tr('аренда') : '', S.cars.length > 1 && S.car && c.id === S.carId ? tr('работаю на ней') : ''].filter(Boolean).join(', ')}</span><span>${n ? tr('Потрачено всего ') + money(n) : tr('Трат пока нет')}</span>${s ? `<em class="${s.soon ? 'hot2' : ''}">${esc(s.name)}: ${dueText(s)}</em>` : ''}</button>`; }).join('')}
  <button class="${S.cars.length ? 'alt wide' : 'go'}" style="margin-top:14px" data-a="addcar">${S.cars.length ? tr('Добавить ещё') : tr('Добавить машину или мотоцикл')}</button>
  ${all || km ? `<div class="nums">${[S.cars.length > 1 && all && [money(all), tr('на все машины в этом году')], km && [kmNum(km), tr('за работу в этом месяце')], km && inc && [money(Math.round(inc / km * 10) / 10), tr('доход с 1 км')]].filter(Boolean).map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>` : ''}
  ${cg ? T`<h3>Коплю на машину</h3>${goalCard(cg, map)}` : tr('<button class="text" data-a="cargoal">Коплю на новую машину</button>')}`;
}
function drawVeh(c) {
  const id = c.id, sv = service(c), u = usage(id), l = litres(c), y = today().slice(0, 4), fix = e => e.kind === 'fix', odo = odoOf(c);
  const log = S.items.filter(e => e.kind && e.car === id).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at), show = log.filter(e => !hist || e.kind === hist);
  const os = log.map(e => e.odo).filter(Boolean), way = os.length ? Math.max(odo, ...os) - Math.min(...os) : 0, cats = {};
  for (const e of log) if (fix(e)) cats[partName(e)] = (cats[partName(e)] || 0) + e.sum;
  const top = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 6), info = [[tr('Год'), c.year], [tr('Номер'), c.plate], ['VIN', c.vin], [tr('Заметка'), c.note]].filter(x => x[1]);
  const f = [[money(carCost(id, e => fix(e) && e.date.startsWith(y))), tr('ремонт в этом году')], [money(carCost(id, fix)), tr('ремонты за всё время')], [money(carCost(id, e => !fix(e) && e.date.startsWith(y))), tr('заправки в этом году')],
    [l ? num(l) + tr('\u00a0л') : '–', u ? tr('на 100 км по заправкам') : l ? tr('на 100 км, вписано вручную') : tr('на 100 км')], way >= 500 && [money(Math.round(carCost(id) / way * 100) / 100), tr('трат на 1 км, примерно')]].filter(Boolean);
  $('v-car').innerHTML = T`<div class="back"><button class="ico" data-a="tocar" aria-label="Назад">${BACK}</button><h1>${esc(carName(c))}</h1></div>
  <div class="odo"><span>${typeName(c.type)}, последний пробег</span><strong>${odo ? kmNum(odo) : '–'}</strong><button data-a="setodo">Обновить пробег</button></div>
  <div class="two"><button class="alt" data-a="refuel">Заправка</button><button class="alt" data-a="fix">Ремонт</button></div>
  ${c.own === 'rent' ? tr('<button class="alt wide" data-a="rent">Записать аренду машины</button>') : ''}${S.cars.length > 1 && S.car ? id === S.carId ? tr('<p class="lab">На этой машине считается пробег во время работы.</p>') : S.timer ? '' : tr('<button class="alt wide" data-a="usecar">Работать на этой машине</button>') : ''}
  <h3>Когда менять</h3>${sv.length ? `<ul class="rem">${sv.map(x => `<li><button data-a="rem" data-id="${x.e.id}"><b>${esc(x.name)}</b><span class="${x.soon ? 'hot2' : ''}">${dueText(x)}</span><span>${tr('В прошлый раз ')}${[x.e.date && dateY(x.e.date), x.e.odo && kmNum(x.e.odo)].filter(Boolean).join(', ')}</span><u style="width:${Math.min(100, Math.max(2, (1 - x.part) * 100))}%"></u></button></li>`).join('')}</ul>` : tr('<p class="empty">Впиши, когда в последний раз менялось масло, и приложение напомнит о следующей замене.</p>')}
  <button class="alt wide" data-a="addrem">Добавить напоминание</button>
  <h3>Траты</h3><div class="nums">${f.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
  ${top.length > 1 ? `<ul class="parts">${top.map(x => `<li><div><b>${esc(x[0])}</b><span>${money(x[1])}</span></div><u style="width:${x[1] / top[0][1] * 100}%"></u></li>`).join('')}</ul>` : ''}
  <h3>История</h3>${log.length ? `<div class="chips">${[['', tr('Всё')], ['fix', tr('Ремонт')], ['fuel', tr('Заправки')]].map(x => `<button data-a="hist" data-v="${x[0]}" aria-pressed="${hist === x[0]}">${x[1]}</button>`).join('')}</div>` : ''}
  ${show.length ? `<ul class="rows">${show.map(e => `<li><button data-a="edit" data-id="${e.id}"><div><b>${esc(e.kind === 'fuel' ? tr('Заправка') + (e.l ? ', ' + num(e.l) + tr(' л') : '') : tr(e.cat) + (e.note ? ': ' + e.note : ''))}</b><span>${dateY(e.date)}${e.odo ? ', ' + kmNum(e.odo) : ''}${e.place ? ', ' + esc(e.place) : ''}</span></div><strong>${money(e.sum)}</strong></button></li>`).join('')}</ul>` : tr('<p class="empty">Здесь появятся заправки и ремонты с датой и пробегом.</p>')}
  ${info.length ? T`<h3>Данные</h3><dl class="data">${info.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>` : ''}
  <button class="alt wide" style="margin-bottom:24px" data-a="editcar">Изменить данные</button>`;
}
// Карточка машины
let kc = null, nr = null;
function drawKd() {
  seg('k-type', VTYPE.map(x => [x, typeName(x)]), kc.type, 'ktype'); seg('k-own', [['own', tr('Своя')], ['rent', tr('Аренда')]], kc.own, 'kown');
}
function openVeh(c) {
  kc = c ? { ...c } : { type: 'car', own: 'own' };
  $('kt').textContent = c ? tr('Данные') : tr('Новая машина'); $('k-name').value = c ? carName(c) : '';
  const o = c ? odoOf(c) : S.cars.length ? 0 : S.odo, l = c ? litres(c) : S.cars.length || !S.fuel ? 0 : S.fuel.l;
  $('k-odo').value = o || ''; $('k-l').value = comma(l); for (const k of ['year', 'plate', 'vin', 'note']) $('k-' + k).value = kc[k] || '';
  $('k-del').hidden = !c; $('k-err').hidden = true; drawKd(); $('kd').showModal(); if (!c) $('k-name').focus();
}
$('kf').addEventListener('input', () => { $('k-err').hidden = true; });
$('kf').onsubmit = ev => {
  ev.preventDefault();
  const v = k => $('k-' + k).value.trim(), odo = toInt(v('odo')), l = toNum(v('l') || 0), yr = +v('year');
  if (!v('name')) return fail('k-err', tr('Впиши название, например Skoda.'));
  if (!(odo >= 0)) return fail('k-err', tr('Пробег должен быть числом.'));
  if (v('year') && !(yr >= 1900 && yr <= new Date().getFullYear() + 1)) return fail('k-err', tr('Проверь год.'));
  if (!(l >= 0 && l <= 100)) return fail('k-err', tr('Проверь расход топлива.'));
  const e = { name: v('name'), type: kc.type, own: kc.own, year: v('year'), plate: v('plate'), vin: v('vin').toUpperCase(), note: v('note'), l };
  let c = kc.id && carOf(kc.id);
  if (c) Object.assign(c, e); else { c = { id: newId(), odo: 0, rem: [], ...e }; S.cars.push(c); if (S.cars.length === 1) S.carId = c.id; }
  setOdo(c, odo); if (c.id === S.carId && S.fuel && l) S.fuel = { l, p: S.fuel.p };
  $('kd').close(); save(); location.hash = 'car/' + c.id;
};
// Напоминание, вписанное вручную
function drawNd() { const c = carOf(viewCar); seg('n-cats', fixFor(c, nr.cat).map(x => [x, tr(x)]), nr.cat, 'ncat'); $('n-notelab').textContent = nr.cat === 'Другое' ? tr('Что именно') : tr('Подробнее'); }
function openRem(r) {
  const c = carOf(viewCar); if (!c) return; nr = r ? { ...r } : { cat: 'Масло и фильтры' };
  $('n-note').value = nr.note || ''; $('n-km').value = nr.next || ''; $('n-mon').value = nr.nextM || ''; $('n-odo').value = nr.odo || ''; $('n-odo').placeholder = odoOf(c) || '0'; $('n-date').value = nr.date || ''; $('n-date').max = today();
  $('n-del').hidden = !r; $('n-err').hidden = true; drawNd(); $('nd').showModal();
}
$('nf').addEventListener('input', () => { $('n-err').hidden = true; });
$('nf').onsubmit = ev => {
  ev.preventDefault();
  const c = carOf(viewCar), next = toInt($('n-km').value), nextM = toInt($('n-mon').value), odo = toInt($('n-odo').value), date = $('n-date').value, note = $('n-note').value.trim(); if (!c) return;
  if (nr.cat === 'Другое' && !note) return fail('n-err', tr('Напиши, о чём напомнить.'));
  if (!(next >= 0 && nextM >= 0 && nextM <= 240)) return fail('n-err', tr('Интервал должен быть числом.'));
  if (!next && !nextM) return fail('n-err', tr('Впиши километры или месяцы.'));
  if (!(odo >= 0)) return fail('n-err', tr('Пробег должен быть числом.'));
  if (next && !odo) return fail('n-err', tr('Впиши, на каком пробеге меняли в прошлый раз.'));
  if (nextM && !date) return fail('n-err', tr('Впиши, когда меняли в прошлый раз.'));
  if (date && (!isDate(date) || date > today())) return fail('n-err', tr('Выбери дату не позже сегодняшней.'));
  const e = { id: nr.id || newId(), cat: nr.cat, note, next, nextM, odo, date }, was = lastDone(c)[partKey(e)];
  // Если есть более свежий ремонт, срок считается от него, поэтому меняем интервал в нём
  if (was && was.kind && (date ? was.date > date : was.odo > odo)) { was.next = was.odo ? next : 0; was.nextM = nextM; c.rem = c.rem.filter(x => x.id !== e.id); }
  else c.rem = [...c.rem.filter(x => x.id !== e.id && partKey(x) !== partKey(e)), e];
  if (odo > odoOf(c)) setOdo(c, odo);
  $('nd').close(); save();
};
const fixFor = (c, keep) => FIX.filter(x => x === keep || !(x === 'Цепь' && c && c.type === 'car') && !(x === 'Ремень ГРМ' && c && c.type === 'moto'));

/* ---------- банки ---------- */
const kmCost = km => S.fuel ? km * S.fuel.l / 100 * S.fuel.p : 0;
// Период банки, в который попадает день: после срока начинается новый, с нуля
function period(j, date) {
  if (!j.per) return null;
  if (j.per === 'date') return { from: '', to: j.due };
  const d = parse(date);
  if (j.per === 'week') { const to = plus(d, (j.day - dow(d) + 7) % 7); return { from: iso(plus(to, -6)), to: iso(to) }; }
  const at = m => new Date(d.getFullYear(), m, Math.min(j.day || 1, new Date(d.getFullYear(), m + 1, 0).getDate()));
  let m = d.getMonth(); if (iso(at(m)) < date) m++;
  return { from: iso(plus(at(m - 1), 1)), to: iso(at(m)) };
}
function ticked(j, date, skip) {
  const p = period(j, date); let v = 0;
  for (const k in S.split) if (k !== skip && (!p || (k >= p.from && (j.per === 'date' || k <= p.to)))) v += S.split[k][j.id] || 0;
  return v;
}
function inJar(j, date, skip) {
  const p = period(j, date), fresh = !p || j.per === 'date' || (j.haveAt >= p.from && j.haveAt <= p.to);
  const v = ticked(j, date, skip) + (fresh ? j.have : 0) - taken(j, date);
  return Math.max(skip ? -((S.split[skip] || {})[j.id] || 0) : 0, v);
}
// Взято из банки на другое: эти деньги надо собрать снова
function taken(j, date) { const p = period(j, date); return S.items.reduce((a, e) => a + (e.took && e.took[j.id] && (!p || (e.date >= p.from && (j.per === 'date' || e.date <= p.to))) ? e.took[j.id] : 0), 0); }
// Потрачено из банки. На «собрано» у банок с суммой это не влияет: оплаченная аренда не просит денег снова
function spent(j, date) { const p = period(j, date); return S.items.reduce((a, e) => a + (e.type === 'out' && (e.from === j.id || j.cap && e.pay && e.parts[j.id] && !e.took[j.id]) && !e.cut && (!p || (e.date >= p.from && (j.per === 'date' || e.date <= p.to))) ? e.from ? e.sum : e.parts[j.id] : 0), 0); }
const held = (j, date) => j.cap ? inJar(j, date) : Math.max(0, inJar(j, date) - spent(j, date));
const STEP = v => v >= 500 ? 10 : 1; // суммы ровные, чтобы удобно было переводить
// Обычный рабочий день за последние 4 недели: сколько остаётся после топлива и как часто человек работает
function typical(date, net) {
  const map = byDay(), a = iso(plus(parse(date), -28)); let sum = 0, n = 0, first = date;
  for (const k in map) if (k >= a && k < date && map[k].inc) { sum += Math.max(0, map[k].inc - map[k].fee - map[k].use - (S.fuel && S.km[k] ? S.km[k].cost : 0)); n++; if (k < first) first = k; }
  return n < 3 ? { day: net, freq: 5 / 7, few: true } : { day: sum / n, freq: Math.min(1, Math.max(.3, n / gap(first, date))) };
}
// По долям. Полная банка отдаёт свою часть другим
function byShare(act, left) {
  let full; const tot = () => act.reduce((a, r) => a + r.j.w, 0), room = r => r.room - r.add;
  while (act.length && (full = act.find(r => room(r) <= left * r.j.w / tot()))) { left -= room(full); full.add = full.room; act = act.filter(r => r !== full); }
  if (act.length) {
    const t = tot(), pool = left, st = STEP(pool);
    for (const r of act) { const x = Math.floor(pool * r.j.w / t / st) * st; r.add += x; left -= x; }
    for (const r of [...act].sort((a, b) => b.j.w - a.j.w)) { const x = Math.min(left, room(r)); r.add += x; left -= x; }
  }
  return left;
}
/* Порядок: 1) свой процент, 2) банки со сроком, 3) остальное по долям.
   Банка срочная, если до срока на неё надо больше половины обычного дня или осталось не больше двух дней.
   Тогда она первой берёт минимум, чтобы успеть; из остатка живут только банки «не останавливать»; всё прочее идёт в неё же. */
function share(rows, base, left, date, net) {
  const typ = typical(date, net), pctSum = rows.reduce((a, r) => a + (r.j.mode === 'pct' ? r.j.v : 0), 0);
  const day = typ.day * Math.max(0, 1 - pctSum / 100), info = { hot: [], short: 0, need: 0, few: !!typ.few, sum: 0, by: '', to: '' };
  const dl = rows.filter(r => r.dl && r.room > 0).sort((a, b) => a.to < b.to ? -1 : a.to > b.to ? 1 : 0);
  let cum = 0, last = -1;
  dl.forEach((r, i) => {
    r.left = Math.max(1, gap(date, r.to)); r.work = S.rot ? Math.max(1, workDays(date, iso(plus(parse(r.to), -1)))) : 1 + (r.left - 1) * typ.freq; cum += r.room;
    if (r.left <= 2 || (day && cum / r.work > day / 2)) last = i;
    if (day && cum - day * r.work > info.short) { info.short = cum - day * r.work; info.to = r.to; }
    const n = cum / r.work; if (n > info.need) { info.need = n; info.sum = cum; info.by = r.to; }
  });
  info.hot = dl.slice(0, last + 1);
  const give = (r, x) => { x = Math.max(0, Math.min(x, left, r.room - r.add)); r.add += x; left -= x; };
  const up = x => { const st = STEP(left); return Math.ceil(x / st) * st; }, hot = info.hot.length;
  for (const r of rows) if (r.j.mode === 'pct' && !r.dl) { if (hot && r.j.goal) { r.paused = true; continue; } r.want = Math.min(r.room, Math.floor(base * r.j.v / 100)); give(r, r.want); }
  const auto = rows.filter(r => r.j.mode === 'auto' && !r.dl);
  if (hot) {
    const pool = left, t = auto.reduce((a, r) => a + r.j.w, 0);
    for (const r of info.hot) give(r, up(r.room / r.work));
    for (const r of auto) if (r.j.keep) { const st = STEP(pool); give(r, Math.floor(pool * r.j.w / t / st) * st); }
    for (const r of info.hot) give(r, r.room);
    for (const r of [...auto, ...dl.slice(last + 1)]) if (!r.j.keep) r.paused = true;
    if (!left) return { left, info };
    rows.forEach(r => { r.paused = false; });
  }
  const k = day ? Math.min(2, Math.max(.5, net / day)) : 1;
  for (const r of dl.slice(last + 1)) give(r, up(r.room / r.work * k) - r.was);
  return { left: byShare(auto, left), info };
}
// Разложенный день запоминаем: новые правила его не меняют, а доработка делится отдельно
function alloc(date) {
  const dd = byDay()[date] || none, net0 = Math.max(0, Math.floor(dd.inc - dd.fee)), done = S.split[date] || {}, cost = S.fuel ? Math.ceil((S.km[date] || { cost: 0 }).cost) : 0;
  let f = S.full[date], inc = Math.max(0, Math.floor(dd.inc - dd.fee - dd.use));
  // Всё уже разложено: новая трата не отменяет переводы, только уменьшает то, что придёт потом
  if (f && inc < f.inc && net0 >= f.inc) inc = f.inc;
  if (f && (inc < f.inc || cost - (f.parts.fuel || 0) > inc - f.inc)) f = null;
  const was = f ? f.parts : {}, base = f ? inc - f.inc : net0;
  let left = f ? inc - Object.values(was).reduce((a, v) => a + v, 0) : inc;
  if (!f) for (const id in done) if (id === 'fuel' ? !S.fuel : !S.jars.some(j => j.id === id)) left -= done[id];
  left = Math.max(0, left);
  const rows = [];
  if (S.fuel) {
    const w = was.fuel || 0, add = Math.min(left, Math.max(0, cost - w)); left -= add;
    rows.push({ id: 'fuel', want: Math.max(cost, w), got: w + add, done: done.fuel || 0 });
  }
  const jr = S.jars.filter(j => !j.off || was[j.id] || done[j.id]).map(j => ({ id: j.id, j, add: 0, want: 0, was: was[j.id] || 0, done: done[j.id] || 0, dl: !!(j.per && j.cap && !j.soft), to: j.per ? period(j, date).to : '', room: j.off ? Math.max(0, (done[j.id] || 0) - (was[j.id] || 0)) : j.cap ? Math.max(0, Math.ceil(j.cap - inJar(j, date, date) - (was[j.id] || 0))) : Infinity }));
  const net = Math.max(0, inc - cost), res = share(jr, base, left, date, net); left = res.left;
  for (const r of jr) { r.got = r.was + r.add; r.want = Math.max(r.got, r.was + r.want); }
  // Часть уже переведена, а потом были траты: переведённое не трогаем, меньше достаётся остальным
  if (!f && dd.use) {
    let over = 0; for (const r of [...rows, ...jr]) if (r.done > r.got) { over += r.done - r.got; r.got = r.done; }
    const cut = Math.min(over, left); left -= cut; over -= cut;
    for (const r of [...jr].reverse()) { const x = Math.min(over, Math.max(0, r.got - r.done)); r.got -= x; over -= x; }
  }
  return { inc, rows: rows.concat(jr), left, use: Math.min(dd.use, net0), fee: dd.fee, gross: Math.floor(dd.inc), info: res.info };
}
function settle(date) {
  const a = alloc(date);
  if (a.inc && a.rows.every(r => r.done === r.got)) S.full[date] = { inc: a.inc, parts: { ...S.split[date] } };
}
const pctOf = j => { const o = S.jars.reduce((a, x) => a + (x.mode === 'auto' && !x.off && !(x.per && x.cap && !x.soft) && x.id !== j.id ? x.w : 0), 0); return Math.round(100 * j.w / (o + j.w)); };
const short3 = k => parse(k).getDate() + ' ' + MONG[parse(k).getMonth()];
const inDays = n => n <= 0 ? tr('сегодня') : n === 1 ? tr('завтра') : T`через ${n} ${n % 10 === 1 && n % 100 !== 11 ? tr('день') : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? tr('дня') : tr('дней')}`;
function mark(date, r, on) {
  const s = S.split[date] || (S.split[date] = {});
  if (on && r.got) s[r.id] = r.got; else delete s[r.id];
  if (!Object.keys(s).length) delete S.split[date];
  S.items = S.items.filter(e => !(e.jar === r.id && e.date === date));
  if (on && r.got && r.j && r.j.goal) S.items.push({ id: newId(), type: 'save', date, sum: r.got, min: 0, note: r.j.name, goal: r.j.goal === 'any' ? '' : r.j.goal, jar: r.id, at: Date.now() });
}
let jDate = '';
function pickDate() { const m = byDay(), t = today(), y = iso(plus(new Date(), -1)); jDate = !(m[t] || none).inc && (m[y] || none).inc ? y : t; }
const CHECK = '<svg class="i" viewBox="0 0 24 24"><path d="M5 12.5l5 5 9-11"/></svg>';
// Желаемая дата: сколько нужно за рабочий день и успевает ли банка в нынешнем темпе
function softNote(r, date) {
  const j = r.j, left = j.cap - inJar(j, date, date) - r.got; if (left <= 0) return '';
  const days = gap(date, j.due), freq = S.rot && S.rot.on ? S.rot.on / (S.rot.on + S.rot.off) : typical(date, 0).freq;
  const wd = days > 0 ? S.rot ? workDays(iso(plus(parse(date), 1)), j.due) : days * freq : 0;
  const from = iso(plus(parse(date), -28)); let sum = r.got, n = r.got ? 1 : 0;
  for (const k in S.split) if (k >= from && k < date) { sum += S.split[k][j.id] || 0; n++; }
  const pace = n ? sum / n : 0, need = wd ? tr('Нужно около ') + whole(Math.ceil(left / Math.max(1, wd))) + tr(' за рабочий день') : '';
  if (!pace) return need;
  if (wd && pace * wd >= left) return need + tr(', успеваешь');
  const f = plus(parse(date), Math.min(36500, Math.ceil(left / pace / freq))), y = f.getFullYear();
  return `${need ? need + '. ' : ''}<em>${tr('В твоём темпе соберёшь к ')}${f.getDate()} ${MONG[f.getMonth()]}${y === new Date().getFullYear() ? '' : ' ' + y}</em>`;
}
function hotNote(a) {
  const h = a.info.hot; if (!h.length) return '';
  const r = h[0], miss = Math.max(0, r.room - r.add), nm = esc(r.j.name);
  let t = `<b>${miss ? T`${nm}: ${r.add ? tr('после этого останется собрать') : tr('не хватает')} ${whole(miss)} до ${short3(r.to)}` : T`${nm}: сегодня закроешь полностью`}</b>`;
  if (a.rows.some(x => x.paused)) t += tr('<p>Накопления и остальное на паузе, деньги идут сюда.</p>');
  // Пока дней мало, темпа ещё нет: то, что останется после сегодня, делим поровну на дни до срока
  if (a.info.few && !S.rot) {
    let cum = 0; a.info.need = 0;
    for (const x of a.rows.filter(y => y.dl && y.room > 0).sort((y, z) => y.to < z.to ? -1 : y.to > z.to ? 1 : 0)) { cum += x.room - x.add; const n = cum / x.left; if (n > a.info.need) { a.info.need = n; a.info.sum = cum; a.info.by = x.to; } }
  }
  if (a.info.short >= 1 && a.info.need) t += (a.info.few ? '' : T`<p>На все платежи до ${short3(a.info.to)} в твоём темпе не хватит примерно ${whole(a.info.short)}.</p>`) + T`<p>До ${short3(a.info.by)} нужно собрать ${whole(a.info.sum)}: откладывай по ${whole(Math.ceil(a.info.need))} ${a.info.few && !S.rot ? tr('в день, без выходных') : tr('за рабочий день')}.</p>`;
  return `<div class="hot">${t}</div>`;
}
function drawJars() {
  if (!jDate) pickDate();
  const a = alloc(jDate), t = today(), todo = a.rows.reduce((s, r) => s + Math.max(0, r.got - r.done), 0), put = a.rows.reduce((s, r) => s + Math.min(r.got, r.done), 0);
  const any = S.jars.length || S.fuel;
  $('j-head').innerHTML = !any ? '' : T`<div class="nav">${arrow('jprev', 0, tr('Предыдущий день'))}<b>${jDate === t ? tr('Сегодня') : nice(jDate)}</b>${arrow('jnext', jDate >= t, tr('Следующий день'))}</div>
  <div class="jh"><span>${todo ? tr('Осталось разложить') : a.inc && put ? tr('Всё разложено') : tr('Разложить')}</span><strong>${money(todo || put)}</strong><span>Заработано за день ${money(a.gross)}${a.fee ? T`, комиссия ${whole(a.fee)}` : ''}${a.use ? T`, потрачено ${whole(a.use)}` : ''}</span><div class="meter"><u style="width:${todo + put ? put / (todo + put) * 100 : 0}%"></u></div></div>${hotNote(a)}`;
  $('j-fuel').hidden = !S.fuel;
  if (S.fuel) {
    const k = S.km[jDate];
    if (document.activeElement !== $('j-km')) $('j-km').value = k ? String(k.km).replace('.', ',') : '';
    $('j-liters').textContent = k ? T`${num(Math.round(k.km * S.fuel.l / 10) / 10)} л, ${whole(Math.ceil(k.cost))}` : tr('Для расчёта топлива');
  }
  const rank = r => !r.j ? 0 : a.info.hot.includes(r) ? 1 : r.paused ? 3 : 2;
  const row = r => {
    const j = r.j, ok = r.got > 0 && r.done === r.got, diff = r.got - r.done;
    const have = j ? inJar(j, jDate) : 0, full = j && j.cap && have - r.done + r.got >= j.cap;
    let sub = !j ? (S.km[jDate] ? tr('По километрам') : tr('Впиши километры выше')) : r.dl ? T`До ${short3(r.to)}, ${gap(jDate, r.to) < 0 ? tr('срок прошёл') : inDays(gap(jDate, r.to))}` : j.mode === 'pct' ? num(j.v) + tr('% от заработка') : T`Около ${pctOf(j)}% остатка`;
    if (j && j.soft) sub = T`Хочу к ${short3(j.due)}, ${gap(jDate, j.due) < 0 ? tr('срок прошёл') : inDays(gap(jDate, j.due))}<br>${sub}`;
    if (r.paused) sub = tr('На паузе, пока не соберётся срочное');
    if (j && j.cap) sub += full && !(r.got - r.done) ? T`<br>Собрано, ${whole(j.cap)}` : T`<br>Собрано ${whole(have)} из ${whole(j.cap)}`;
    const hv = j && !j.cap ? held(j, jDate) : 0, sp = j && j.cap ? spent(j, jDate) : 0;
    if (sp) sub += T`, потрачено ${whole(sp)}`;
    if (hv) sub += `<br>${j.per ? (j.per === 'week' ? tr('За неделю ') : tr('За месяц ')) : tr('В банке ')}${whole(hv)}`;
    if (j && j.soft && !r.paused) { const x = softNote(r, jDate); if (x) sub += '<br>' + x; }
    if (a.info.hot.includes(r) && !full) sub = T`<em>Срочно</em> ${sub}`;
    if (r.got < r.want) sub += T`<br>Не хватило ${money(r.want - r.got)}`;
    let small = j && j.cur && j.cur !== S.cur && j.rate ? `≈ ${num(Math.round(r.got / j.rate * 100) / 100)} ${j.cur}` : '';
    let big = money(r.got);
    if (r.done && diff) { big = (diff > 0 ? '+' : '−') + money(Math.abs(diff)); small = (diff > 0 ? tr('доложи, всего ') : tr('забери, всего ')) + money(r.got); }
    const nm = j ? esc(j.name) : tr('Топливо');
    return T`<div class="jr ${ok ? 'ok' : ''}"><button class="tick" data-a="tick" data-id="${r.id}" aria-pressed="${ok}" aria-label="${nm}: переведено" ${r.got || r.done ? '' : 'disabled'}><i>${CHECK}</i></button><button data-a="${j ? 'jar' : 'fuel'}" data-id="${r.id}"><div><b>${nm}</b><span>${sub}</span></div><strong>${big}${small ? `<small>${small}</small>` : ''}</strong></button></div>`;
  };
  $('j-list').innerHTML = (any ? T`${a.inc ? '' : tr('<p class="sub" style="padding:10px 0">Добавь доход за этот день, и суммы появятся сами.</p>')}${[...a.rows].sort((x, y) => rank(x) - rank(y)).map(row).join('')}${S.jars.filter(j => j.off && !a.rows.some(r => r.id === j.id)).map(j => T`<div class="jr off"><button data-a="jar" data-id="${j.id}"><div><b>${esc(j.name)}</b><span>Банка на паузе${held(j, jDate) ? tr(', внутри ') + whole(held(j, jDate)) : ''}</span></div></button></div>`).join('')}<div class="free"><span>Свободные деньги</span><strong>${money(a.left)}</strong></div>
  <button class="go" data-a="tickall" ${todo ? '' : 'hidden'}>Всё переведено</button>
  <p class="sub">Переводишь в банке сам, здесь отмечаешь галочкой.</p>`
  : T`<p class="sub">Выбери, на что делить деньги. Суммы приложение посчитает само от заработка за день.</p><div class="chips">${START.map(x => `<button data-a="pick" data-v="${x[0]}" aria-pressed="${picks.has(x[0])}">${x[0]}</button>`).join('')}</div><button class="go" style="margin-top:16px" data-a="begin">Делить автоматически</button>`)
  + `<div class="${any ? 'two' : ''}" style="margin-bottom:24px"><button class="alt ${any ? '' : 'wide'}" data-a="newjar">${any ? tr('Новая банка') : tr('Своя банка')}</button><button class="alt ${any ? '' : 'wide'}" data-a="fuel">${S.fuel ? tr('Расход топлива') : tr('Считать топливо')}</button></div>`;
}

/* ---------- обучение ---------- */
let slide = 0, helpAt = '';
const SLIDES = () => [
  { t: tr('Это «Смена»'), p: tr('Записываешь заработок и видишь, куда деть эти деньги. Всё хранится только в твоём телефоне.'), a: `<u style="height:38%"></u><strong>${num(2400)} ${S.cur}</strong>` },
  { t: tr('Записывай доход'), p: tr('После работы нажми «+ Доход» и впиши сумму. Можно включить таймер, тогда время тоже посчитается.'), a: T`<div><span>Доход</span><b>+${num(2400)}</b></div><div><span>Расход</span><b>−${num(600)}</b></div><div><span>Осталось</span><b>${num(1800)}</b></div>` },
  { t: tr('Дели деньги на банки'), p: tr('Банка – это на что ты копишь: аренда, долги, продукты. Приложение скажет, сколько положить в каждую сегодня. Деньги переводишь в своём банке.'), a: T`<div><span>Аренда</span><b>${num(800)}</b></div><div><span>Продукты</span><b>${num(600)}</b></div><div><span>Долги</span><b>${num(400)}</b></div>` },
  { t: tr('Поставь цель'), p: tr('Например, сколько хочешь зарабатывать за день. Чем ближе цель, тем больше красного на экране.'), a: T`<u style="height:80%"></u><strong>80%</strong><span>цели на день</span>` },
  { t: tr('Кем работаешь?'), p: tr('Подберу подходящие кнопки. Потом можно поменять в настройках.'), a: '' }
];
function drawIntro() {
  const l = SLIDES(), s = l[slide], last = slide === l.length - 1;
  $('in-dots').innerHTML = l.map((x, i) => `<i class="${i === slide ? 'on' : ''}"></i>`).join('');
  $('in-art').hidden = !s.a; $('in-art').innerHTML = s.a; $('in-t').textContent = s.t; $('in-p').textContent = s.p;
  $('in-x').innerHTML = last ? roleChips('inrole') : slide ? '' : LANGS.map(x => `<button data-a="inlang" data-v="${x[0]}" aria-pressed="${x[0] === lang}">${x[1]}</button>`).join('');
  $('in-go').hidden = last; $('in-go').textContent = tr('Дальше');
}
function openIntro(n) { slide = n; drawIntro(); if (!$('intro').open) $('intro').showModal(); }
$('intro').addEventListener('close', () => { if (!S.guide.intro) { S.guide.intro = true; save(); } });
function steps() {
  const l = [[!!S.pay, 'steprole', tr('Выбери, кем работаешь')]];
  if (S.car) l.push([S.cars.length > 0, 'addcar', tr('Добавь машину в автопарк')], [!!S.fuel, 'fuel', tr('Впиши расход топлива')]);
  if (S.pay && S.pay.mode !== 'mix') l.push([S.pay.sum > 0, 'settings', tr('Впиши, сколько тебе платят')]);
  if (S.role === 'rot') l.push([!!S.rot, 'rot', tr('Впиши график вахты')]);
  l.push([S.items.some(e => e.type === 'in'), 'stepin', tr('Добавь первый доход')], [S.jars.length > 0, 'tojars', tr('Создай банки')], [S.goals.length > 0, 'hero', tr('Поставь цель')]);
  return l;
}
function drawSteps() {
  const l = steps(), n = l.filter(x => x[0]).length, on = !S.guide.steps && n < l.length;
  $('steps').hidden = !on; if (!on) return false;
  $('steps').innerHTML = T`<div class="hd"><b>Первые шаги: ${n} из ${l.length}</b><button class="ico" data-a="stepsoff" aria-label="Скрыть первые шаги"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>${l.map(x => `<button class="st ${x[0] ? 'ok' : ''}" data-a="${x[1]}"><i>${CHECK}</i>${x[2]}</button>`).join('')}`;
  return true;
}
const HINT = () => ({
  calendar: tr('Каждый рабочий день закрашен: чем ярче, тем больше заработок. Нажми на день, чтобы посмотреть или добавить запись.'),
  jars: tr('Здесь доход за день делится на банки. Переведи деньги в своём банке и отметь галочкой. Нажми на название банки, чтобы её настроить.'),
  goals: tr('Цель бывает двух видов: сколько заработать и сколько отложить. Главная цель видна на экране «Сегодня».'),
  totals: tr('Сколько заработано за неделю, месяц или год и куда ушли деньги. Нажми на столбик, чтобы открыть этот день.'),
  pay: tr('Впиши аренду, связь или кредит, и приложение напомнит о сроке. Ниже можно вести долги: кому должен ты и кто должен тебе.'),
  car: tr('Добавь свои машины и мотоциклы. У каждой будет пробег, история ремонтов, траты и напоминания о замене.')
});
const hintEl = document.createElement('div'); hintEl.id = 'hint';
function drawHint() {
  const x = HINT()[tab]; if (!x || S.guide.seen.includes(tab)) { hintEl.remove(); return; }
  hintEl.innerHTML = T`<p>${x}</p><div><button data-a="hintok">Понятно</button><button data-a="help" data-v="${tab}">Подробнее</button></div>`;
  $('v-' + tab).firstElementChild.after(hintEl);
}
// Справка: [ключ, заголовок, текст, переход]
const HELP = () => [
  ['start', tr('С чего начать'), T`<ol><li>Выбери в настройках, кем работаешь.</li><li>После работы нажми «+ Доход» и впиши сумму.</li><li>Открой «Банки» и выбери, на что копить.</li><li>Поставь цель на день или месяц.</li></ol><p>Этого достаточно. Остальное включай, когда понадобится.</p>`],
  ...(S.car || S.role === 'taxi' ? [['park', tr('Такси: заработок и аренда машины'), T`<ul><li><b>Заработок</b> вписывай уже без комиссии приложения или парка, то есть сколько осталось тебе.</li><li><b>Комиссию за вывод</b> записывай, когда переводишь деньги с баланса: «Сегодня», кнопка «Вывод на карту».</li><li><b>За машину платишь раз в неделю или месяц.</b> Открой «Платежи и долги», добавь платёж «Аренда авто», сумму и дату. Выбери «Копить в новую банку», и деньги будут откладываться заранее.</li><li><b>Платишь за машину каждый день.</b> Нажми «− Расход» и выбери «Аренда авто».</li></ul>`, 'pay']] : []),
  ['income', tr('Доход, расход и таймер'), T`<ul><li><b>+ Доход</b>: впиши весь заработок за день, наличные и карту вместе.</li><li><b>− Расход</b>: еда, топливо, покупки.</li><li><b>Начать работу</b>: таймер считает время. В конце нажми «Закончить» и впиши сумму.</li><li>Есть ошибка? Нажми на запись, чтобы исправить или удалить.</li></ul>`],
  ['tips', tr('Чаевые'), T`<ol><li>В начале смены впиши, сколько налички с собой.</li><li>В конце впиши, сколько наличными по приложению и сколько налички на руках.</li><li>Лишнее запишется в чаевые само. Расходы наличными за смену учитываются.</li></ol><p>Заказ был за наличку, а оплатили на карту: «Сегодня», кнопка «Наличку скинули на карту».</p><p>Чаевые на карту добавь вручную: «Сегодня», кнопка «Чаевые».</p>`, 'tips'],
  ['jars', tr('Банки: как делятся деньги'), T`<p>Банка в приложении – это подсказка, сколько отложить. Сами деньги лежат в твоём банке, приложение их не переводит.</p><ol><li>Добавь доход за день.</li><li>Открой «Банки» и посмотри суммы.</li><li>Переведи их в своём банке.</li><li>Отметь банки галочкой или нажми «Всё переведено».</li></ol><p>«Больше», «Обычно» и «Меньше» решают, какую часть получит банка.</p>`, 'jars'],
  ['spend', tr('Расходы и банки'), T`<ul><li><b>Из заработка</b>: сумма сразу вычитается из того, что можно разложить сегодня.</li><li><b>Из банки</b>: сначала берутся деньги банки. Если их не хватает, остаток вычитается из заработка.</li><li><b>Другие деньги</b>: то, что было у тебя раньше. Раскладку это не меняет.</li><li><b>Из нескольких мест</b>: нажми каждое. Суммы подставятся сами, их можно поправить.</li><li><b>Берёшь из банки на другое</b>: приложение снова соберёт в неё эти деньги.</li></ul>`, 'jars'],
  ['dates', tr('Банка со сроком'), T`<ul><li><b>Обязательно к дате</b>: аренда или кредит. Берёт деньги первой. Если времени мало, остальные банки ждут.</li><li><b>Хочу к дате</b>: отпуск или машина. Копит понемногу и показывает, успеваешь ли ты.</li><li><b>Каждый месяц</b> или <b>каждую неделю</b>: после срока банка начинает с нуля.</li></ul><p>Если банка «на паузе», значит, сейчас важнее обязательный платёж. Потом она продолжит сама.</p>`, 'jars'],
  ['pay', tr('Платежи и долги'), T`<ul><li>Добавь платёж, сумму и дату. Приложение покажет его на главном экране за три дня до срока.</li><li>Выбери «Копить в новую банку», чтобы собрать деньги заранее.</li><li>Когда заплатишь, нажми «Оплатить», и срок перейдёт на следующий раз.</li><li>В долгах видно, сколько осталось вернуть тебе и сколько вернуть должны тебе.</li></ul>`, 'pay'],
  ['goals', tr('Цели'), T`<ul><li><b>Заработать</b>: сколько хочешь получить за день, неделю, месяц или год.</li><li><b>Отложить</b>: сколько хочешь накопить. «На мечту» – для одной большой покупки.</li></ul><p>Приложение покажет, сколько осталось и сколько это в день.</p>`, 'goals'],
  ['cash', tr('Наличка'), T`<ol><li>На экране «Сегодня» нажми на кнопку с наличкой и впиши, сколько у тебя каких купюр.</li><li>Выбери, что оставить на размен. Остальное – в терминал.</li></ol><p>К доходу это не прибавляется. Если в доходах отмечать наличные, приложение проверит, сходится ли касса.</p>`, 'today'],
  ['car', tr('Мой автопарк'), T`<ol><li>На экране «Сегодня» нажми «Мой автопарк» и добавь машину или мотоцикл. Можно несколько.</li><li>Нажми «Ремонт» и впиши, что меняли, сумму, пробег и дату. Всё останется в истории.</li><li>Там же укажи, через сколько километров или месяцев напомнить о замене.</li><li>Меняли раньше? Нажми «Добавить напоминание» и впиши, когда это было.</li></ol><p>Чтобы напоминания приходили вовремя, обновляй пробег. Если вписываешь его в начале и в конце работы, он обновляется сам. Напоминание видно на экране «Сегодня», уведомлений на телефон нет.</p>`, 'car'],
  ['extra', tr('Вахта, курс и цена топлива'), T`<ul><li><b>Вахта</b>: впиши график, и в дни отдыха план не будет подгонять.</li><li><b>Курс валюты</b> обновляется каждый день по данным Нацбанка. Можно вписать свой.</li><li><b>Цена топлива</b>: выбери вид топлива, и средняя цена по Украине будет обновляться сама.</li></ul>`, 'set'],
  ['install', tr('Как поставить на телефон'), T`<ul><li><b>iPhone</b>: открой ссылку в Safari, нажми «Поделиться», потом «На экран „Домой“».</li><li><b>Android</b>: открой в Chrome, в меню выбери «Установить» или «На главный экран».</li></ul><p>Дальше открывай с иконки. Работает и без интернета.</p>`],
  ['safe', tr('Где хранятся записи'), T`<p>Только в твоём телефоне. Никто другой их не видит, но и восстановить их за тебя никто не сможет.</p><p>Раз в неделю нажимай в настройках «Сохранить файл». На новом телефоне выбери «Открыть файл», и всё вернётся.</p>`, 'set']
];
function drawHelp() {
  const key = lang + !!S.car + (S.role === 'taxi'); if ($('v-help').dataset.l === key) return;
  $('v-help').dataset.l = key;
  const go = { set: tr('Открыть настройки'), today: tr('Открыть «Сегодня»') };
  $('v-help').innerHTML = T`<div class="back"><button class="ico" data-a="home" aria-label="Назад"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h1>Как пользоваться</h1></div>
  ${HELP().map(([k, h, x, to]) => `<details id="h-${k}"><summary>${h}<svg class="i" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></summary>${x}${to ? `<button class="alt wide" style="margin:0 0 16px" data-a="goto" data-v="${to}">${go[to] || tr('Показать')}</button>` : ''}</details>`).join('')}
  <button class="alt wide" style="margin:20px 0 24px" data-a="reintro">Показать знакомство ещё раз</button>`;
}

/* ---------- платежи и долги ---------- */
function nextDue(b, due) {
  const d = parse(due);
  if (b.per === 'week') return iso(plus(d, 7));
  const y = d.getFullYear() + (b.per === 'year' ? 1 : 0), m = d.getMonth() + (b.per === 'month' ? 1 : 0);
  return iso(new Date(y, m, Math.min(b.day, new Date(y, m + 1, 0).getDate())));
}
// Оплата двигает срок. Банка «к дате» у годового платежа начинает копить на следующий год
function payBill(e) {
  const b = S.bills.find(x => x.id === e.bill); if (!b) return;
  const j = S.jars.find(x => x.id === b.jar);
  // Разная сумма: в следующий раз ориентир по последней оплате
  if (b.vary && b.per !== 'once') { e.wsum = b.sum; if (j && j.cap === b.sum) j.cap = e.sum; b.sum = e.sum; }
  // Уже оплачено: до конца этого срока банка больше не просит денег
  const p = j && j.cap && period(j, today());
  if (p && p.to >= e.was && !(b.per === 'year' && j.per === 'date')) {
    if (j.per !== 'date' && !(j.haveAt >= p.from && j.haveAt <= p.to)) j.have = 0;
    e.fill = Math.max(0, j.cap - inJar(j, today())); j.have += e.fill; if (e.fill) j.haveAt = today();
  }
  if (b.per === 'once') { b.done = true; return; }
  b.due = nextDue(b, e.was);
  if (j && j.per === 'date' && b.per === 'year') { j.due = b.due; if (e.from === j.id || (e.parts || {})[j.id]) { e.cut = inJar(j, today()); j.have -= e.cut; } }
}
function unpayBill(e) {
  const b = S.bills.find(x => x.id === e.bill); if (!b) return;
  if (b.per === 'once') b.done = false; else if (b.due === nextDue(b, e.was)) b.due = e.was; else return;
  const j = S.jars.find(x => x.id === b.jar);
  if (e.wsum) { if (j && j.cap === b.sum) j.cap = e.wsum; b.sum = e.wsum; }
  if (j && e.fill) j.have -= e.fill;
  if (j && j.per === 'date' && b.per === 'year') { j.have += e.cut || 0; j.due = e.was; }
}
const paidOf = d => d.dir === 'me' ? S.items.reduce((a, e) => a + (e.type === 'out' && e.debt === d.id ? e.sum : 0), 0) : d.pays.reduce((a, p) => a + p.sum, 0);
const owed = d => Math.max(0, Math.round((d.sum - paidOf(d)) * 100) / 100);
const when = due => { const n = gap(today(), due); return n < 0 ? T`<em>просрочено, ${short3(due)}</em>` : n <= 3 ? `<em>${short3(due)}, ${inDays(n)}</em>` : `${short3(due)}, ${inDays(n)}`; };
const openBills = () => S.bills.filter(b => !b.done).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
// Самое близкое, что надо заплатить: для кнопки на главном экране
function nearest() {
  return [...openBills().map(b => ({ name: b.name, sum: b.sum, due: b.due })), ...S.debts.filter(d => d.dir === 'me' && d.due && owed(d)).map(d => ({ name: d.who, sum: owed(d), due: d.due }))].sort((a, b) => a.due < b.due ? -1 : 1)[0];
}
let tipCard = false;
function drawTips() {
  const t = today(), [wa, wb] = bounds('week').map(iso), m = t.slice(0, 7), map = byDay(), l = S.items.filter(isTip).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at);
  const wk = tipsOf(d => d >= wa && d <= wb), mo = tipsOf(d => d.startsWith(m)), days = Object.keys(map).filter(k => k.startsWith(m) && map[k].inc).length;
  $('v-tips').innerHTML = T`<div class="back"><button class="ico" data-a="home" aria-label="Назад">${BACK}</button><h1>Чаевые</h1></div>
  <div class="odo"><span>Сегодня</span><strong>${money(tipsOf(d => d === t))}</strong></div>
  <p class="lab">Как дали</p><div class="chips" id="t-how"></div>
  <p class="lab">Нажми на сумму, и она запишется</p><div class="chips">${[10, 20, 50, 100, 200].map(x => `<button data-a="tipadd" data-v="${x}">+${x}</button>`).join('')}</div>
  <form id="tf" novalidate autocomplete="off"><label for="t-sum">Другая сумма, ${S.cur}</label><input id="t-sum" inputmode="decimal" placeholder="0" maxlength="9"><p class="err" id="t-err" role="alert" hidden></p><button class="go" style="margin-top:12px">Добавить чаевые</button></form>
  <p class="sub" style="margin-top:14px">Наличные чаевые посчитаются сами в конце смены, если вписать наличку. Если добавишь их здесь раньше, второй раз они не посчитаются.</p>
  ${l.length ? T`<div class="nums"><div><b>${money(wk)}</b><span>за эту неделю</span></div><div><b>${money(mo)}</b><span>за этот месяц</span></div>${mo ? T`<div><b>${whole(mo / days)}</b><span>в среднем за рабочий день</span></div>` : ''}</div>
  <h3>Записи</h3><ul class="rows">${l.slice(0, 30).map(e => `<li><button class="in" data-a="edit" data-id="${e.id}"><div><b>${e.date === t ? tr('Сегодня') : nice(e.date)}</b><span>${e.cash ? tr('Наличными') : tr('На карту')}</span></div><strong>${money(e.sum)}</strong></button></li>`).join('')}</ul>` : ''}`;
  seg('t-how', [['', tr('Наличными')], ['1', tr('На карту')]], tipCard ? '1' : '', 'tiphow');
}
// Заказ был за наличку, а оплатили переводом: в конце смены эта сумма вычтется из наличных по приложению
const swapsFor = date => S.swaps.filter(x => !x.by && (x.date === date || !!S.timer && x.at >= S.timer.start));
function drawSwap() {
  const a = toNum($('x-sum').value || 0), b = $('x-got').value.trim() ? toNum($('x-got').value) : a, l = swapsFor(today());
  $('x-info').textContent = !(a > 0) || !(b >= 0) ? '' : b > a ? T`Чаевые на карту: ${money(b - a)}` : b < a ? T`Остальные ${money(a - b)} – наличными` : '';
  $('x-list').innerHTML = l.length ? T`<h3>Ждут конца смены</h3><ul class="rows">${l.map(x => T`<li><button type="button" class="in" data-a="swdel" data-id="${x.id}"><div><b>${money(x.sum)}</b><span>${x.date === today() ? tr('Сегодня') : nice(x.date)}</span></div><span>Удалить</span></button></li>`).join('')}</ul>` : '';
}
$('xf').addEventListener('input', () => { $('x-err').hidden = true; drawSwap(); });
$('xf').onsubmit = ev => {
  ev.preventDefault(); const a = r2(toNum($('x-sum').value || 0)), b = $('x-got').value.trim() ? r2(toNum($('x-got').value)) : a;
  if (!(a > 0 && a <= 1e9)) return fail('x-err', tr('Впиши, сколько стоил заказ.'));
  if (!(b > 0 && b <= 1e9)) return fail('x-err', tr('Впиши, сколько пришло на карту.'));
  const x = { id: newId(), date: today(), sum: Math.min(a, b), at: Date.now(), by: 0 }, tip = r2(b - a), e = tip > 0 ? { id: newId(), type: 'in', sum: tip, min: 0, date: today(), note: tr('Чаевые'), goal: '', cash: 0, at: Date.now() } : null;
  S.swaps.push(x); if (e) S.items.push(e);
  $('xd').close(); save(); toast(e ? T`Записано, чаевые ${money(tip)}` : tr('Записано, вычтется в конце смены'), () => { S.swaps = S.swaps.filter(y => y.id !== x.id); if (e) S.items = S.items.filter(y => y.id !== e.id); });
};
// Вывод с баланса приложения: в расчёт идёт только комиссия, сами деньги уже записаны как заработок
let wdId = '';
function wdFee() { const v = toNum($('w-sum').value || 0), p = toNum($('w-pct').value || 0); return v > 0 && v <= 1e9 && p >= 0 && p <= 50 ? Math.round(v * p) / 100 : NaN; }
function wdInfo() { const f = wdFee(); $('w-err').hidden = true; $('w-info').textContent = Number.isNaN(f) ? '' : T`Комиссия ${money(f)}, на карту придёт ${money(toNum($('w-sum').value) - f)}`; }
function openWd(e) {
  wdId = e ? e.id : ''; $('w-sum').value = e ? comma(e.wd) : ''; $('w-pct').value = e ? comma(Math.round(e.sum / e.wd * 1e4) / 100) : comma(S.wpct) || '0';
  $('w-date').value = e ? e.date : today(); $('w-date').max = today(); $('w-lab').textContent = tr('Сколько списывается с баланса, ') + S.cur; $('w-del').hidden = !e; wdInfo(); $('wd').showModal(); if (!e) $('w-sum').focus();
}
$('wf').addEventListener('input', wdInfo);
$('wf').onsubmit = ev => {
  ev.preventDefault(); const f = wdFee(), date = $('w-date').value, wd = Math.round(toNum($('w-sum').value || 0) * 100) / 100;
  if (Number.isNaN(f)) return fail('w-err', tr('Впиши сумму и процент, например 1000 и 2,1.'));
  if (!isDate(date) || date > today()) return fail('w-err', tr('Выбери дату не позже сегодняшней.'));
  if (!(f > 0)) return fail('w-err', tr('Комиссии нет, записывать нечего.'));
  const old = S.items.find(x => x.id === wdId), e = { sum: f, wd, date };
  S.wpct = toNum($('w-pct').value);
  if (old) Object.assign(old, e); else S.items.push({ id: newId(), type: 'out', min: 0, note: tr('Комиссия за вывод'), goal: '', from: '', cash: 0, at: Date.now(), ...e });
  $('wd').close(); save(); if (!old) toast(tr('Комиссия записана: ') + money(f));
};
function addTip(sum) {
  const e = { id: newId(), type: 'in', sum: Math.round(sum * 100) / 100, min: 0, date: today(), note: tr('Чаевые'), goal: '', cash: tipCard ? 0 : Math.round(sum * 100) / 100, at: Date.now() };
  S.items.push(e); save(); toast(tr('Чаевые записаны: ') + money(e.sum), () => { S.items = S.items.filter(x => x.id !== e.id); });
}
$('v-tips').addEventListener('submit', ev => {
  ev.preventDefault(); const v = toNum($('t-sum').value || 0);
  if (!(v >= .01 && v <= 1e6)) return fail('t-err', tr('Впиши сумму.'));
  addTip(v);
});
function drawPayPage() {
  const l = openBills(), end = iso(bounds('month')[1]), soonSum = l.reduce((a, b) => { let s = 0; for (let d = b.due, i = 0; d <= end && i < 60; i++) { s += b.sum; if (b.per === 'once') break; d = nextDue(b, d); } return a + s; }, 0);
  const row = b => { const j = S.jars.find(x => x.id === b.jar); return T`<div class="pr"><button data-a="bill" data-id="${b.id}"><b>${esc(b.name)}</b><span>${when(b.due)}${j ? T`<br>В банке «${esc(j.name)}» ${whole(held(j, today()))}` : ''}</span></button><strong>${b.vary ? '≈ ' : ''}${money(b.sum)}</strong><button class="ok" data-a="paybill" data-id="${b.id}">Оплатить</button></div>`; };
  const ds = [...S.debts].sort((a, b) => !owed(a) - !owed(b) || ((a.due || '9') < (b.due || '9') ? -1 : 1)), tot = dir => S.debts.reduce((a, d) => a + (d.dir === dir ? owed(d) : 0), 0);
  const drow = d => { const o = owed(d); return T`<div class="pr ${o ? '' : 'off'}"><button data-a="debt" data-id="${d.id}"><b>${esc(d.who)}</b><span>${d.dir === 'me' ? tr('Нужно вернуть') : tr('Должны тебе')}${o ? d.due ? ', ' + when(d.due) : '' : tr(', закрыт')}<br>Отдано ${money(paidOf(d))} из ${money(d.sum)}</span></button>${o ? `<strong>${money(o)}</strong><button class="ok" data-a="paydebt" data-id="${d.id}">${d.dir === 'me' ? tr('Отдать') : tr('Вернули')}</button>` : ''}</div>`; };
  $('v-pay').innerHTML = T`<div class="back"><button class="ico" data-a="home" aria-label="Назад"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h1>Платежи и долги</h1></div>
  <h3>Платежи</h3>${l.length ? T`<div class="odo"><span>До конца месяца заплатить</span><strong>${money(soonSum)}</strong></div>${l.map(row).join('')}` : tr('<p class="sub">Аренда, связь, кредит, страховка. Приложение напомнит о сроке и поможет собрать сумму заранее.</p>')}
  <button class="alt wide" data-a="newbill">Новый платёж</button>
  <h3 style="margin-top:28px">Долги</h3>${ds.length ? T`<div class="duo"><div><span>Нужно вернуть</span><b>${whole(tot('me'))}</b></div><div><span>Должны тебе</span><b>${whole(tot('they'))}</b></div></div>${ds.map(drow).join('')}` : tr('<p class="sub">Кто кому должен и сколько осталось.</p>')}
  <button class="alt wide" style="margin-bottom:24px" data-a="newdebt">Новый долг</button>`;
}
let bd = null, dd = null;
function drawBd() {
  seg('b-per', BPER, bd.per, 'bper'); seg('b-vary', [['', tr('Сумма одинаковая')], ['1', tr('Каждый раз разная')]], bd.vary ? '1' : '', 'bvary');
  $('b-lab').textContent = (bd.vary ? tr('Примерно сколько, ') : tr('Сумма, ')) + S.cur;
  seg('b-jar', [['', tr('Не из банки')], ['new', tr('Копить в новую банку')], ...S.jars.map(j => [j.id, esc(j.name)])], bd.jar, 'bjar');
  $('b-hint').textContent = bd.jar === 'new' ? tr('Появится банка с этой суммой и сроком. Деньги в неё пойдут с каждого заработка.') : '';
}
function openBill(b) {
  bd = { per: 'month', jar: '', ...b }; if (!S.jars.some(j => j.id === bd.jar)) bd.jar = '';
  $('bt').textContent = b.id ? tr('Платёж') : tr('Новый платёж'); $('b-to').value = b.to || '';
  $('b-name').value = b.name || ''; $('b-sum').value = comma(b.sum); $('b-due').value = b.due || '';
  $('b-names').hidden = !!b.id; seg('b-names', (S.car || S.role === 'taxi' ? [tr('Аренда авто'), ...BILLS] : BILLS).map(x => [x, x]), '', 'bname');
  $('b-del').hidden = !b.id; $('b-err').hidden = true; drawBd(); $('bd').showModal();
}
$('bf').addEventListener('input', () => { $('b-err').hidden = true; });
$('bf').onsubmit = ev => {
  ev.preventDefault();
  const name = $('b-name').value.trim(), sum = toNum($('b-sum').value || 0), due = $('b-due').value;
  if (!name) return fail('b-err', tr('Впиши, за что платёж.'));
  if (!(sum > 0 && sum <= 1e9)) return fail('b-err', tr('Впиши сумму.'));
  if (!isDate(due)) return fail('b-err', tr('Выбери дату ближайшего платежа.'));
  if (bd.jar === 'new' && due < today()) return fail('b-err', tr('Срок уже прошёл: выбери следующую дату или банку «Не из банки».'));
  const day = bd.id && bd.due === due ? bd.day : parse(due).getDate();
  if (bd.jar === 'new') {
    const per = bd.per === 'month' || bd.per === 'week' ? bd.per : 'date', j = { id: newId(), name, mode: 'auto', v: 0, w: 2, have: 0, haveAt: '', cap: sum, per, day: per === 'month' ? day : per === 'week' ? dow(parse(due)) : 0, due: per === 'date' ? due : '', off: false, keep: false, cur: '', rate: 0, goal: '' };
    S.jars.push(j); bd.jar = j.id;
  }
  const b = { id: bd.id || newId(), name, sum: Math.round(sum * 100) / 100, per: bd.per, due, day, jar: bd.jar, vary: !!bd.vary, to: $('b-to').value.trim(), done: false }, i = S.bills.findIndex(x => x.id === b.id);
  if (i < 0) S.bills.push(b); else S.bills[i] = b;
  $('bd').close(); save();
};
function drawDd() {
  seg('d-dir', [['me', tr('Мне вернуть')], ['they', tr('Вернут мне')]], dd.dir, 'ddir');
  $('d-wholab').textContent = dd.dir === 'me' ? tr('Кому') : tr('Кто'); $('d-lab').textContent = tr('Весь долг, ') + S.cur;
  const l = !dd.id ? [] : dd.dir === 'me' ? S.items.filter(e => e.debt === dd.id).map(e => ({ date: e.date, sum: e.sum })) : dd.pays;
  $('d-pays').innerHTML = l.length ? T`<p class="lab">Уже отдано</p>${l.map((p, i) => `<div class="pr"><span style="flex:1">${short3(p.date)}</span><strong>${money(p.sum)}</strong>${dd.dir === 'they' ? T`<button type="button" class="ok" data-a="unpay" data-i="${i}">Убрать</button>` : ''}</div>`).join('')}` : '';
  $('d-dir').hidden = l.length > 0;
}
function openDebt(d) {
  dd = { dir: 'me', pays: [], ...d }; dd.pays = [...dd.pays];
  $('dt').textContent = d.id ? tr('Долг') : tr('Новый долг'); $('d-who').value = d.who || ''; $('d-sum').value = comma(d.sum); $('d-due').value = d.due || '';
  $('d-del').hidden = !d.id; $('d-err').hidden = true; drawDd(); $('dd').showModal();
}
$('df').addEventListener('input', () => { $('d-err').hidden = true; });
$('df').onsubmit = ev => {
  ev.preventDefault();
  const who = $('d-who').value.trim(), sum = toNum($('d-sum').value || 0);
  if (!who) return fail('d-err', tr('Впиши имя.'));
  if (!(sum > 0 && sum <= 1e9)) return fail('d-err', tr('Впиши сумму.'));
  const d = { id: dd.id || newId(), who, dir: dd.dir, sum: Math.round(sum * 100) / 100, due: $('d-due').value, pays: dd.pays }, i = S.debts.findIndex(x => x.id === d.id);
  if (i < 0) S.debts.push(d); else S.debts[i] = d;
  $('dd').close(); save();
};

/* ---------- когда выгоднее ---------- */
// Чистый доход за 90 дней. Доход смены делим поровну между её часами
function bestTimes() {
  if (S.pay && S.pay.mode !== 'mix') return '';
  const from = iso(plus(new Date(), -89)), map = byDay(), wd = WD.map(() => ({ s: 0, n: 0, ts: 0, m: 0 })), hb = [0, 1, 2, 3, 4, 5].map(() => ({ s: 0, m: 0, n: 0 }));
  let work = 0, timed = 0, sh = 0;
  for (const k in map) { const d = map[k]; if (k < from || !d.inc) continue; const w = wd[dow(parse(k))]; w.s += d.inc - d.fee; w.n++; work++; if (d.min) { w.ts += d.inc - d.fee; w.m += d.min; timed++; } }
  for (const e of S.items) {
    if (e.type !== 'in' || e.date < from || !(e.st >= 0) || !e.min || !e.sum) continue;
    const span = Math.max(e.min, e.span || 0), n = Math.ceil(span / 10), seen = new Set(); sh++;
    for (let i = 0; i < n; i++) { const b = Math.floor((e.st + i * 10) % 1440 / 240); hb[b].s += (e.sum - (e.fee || 0)) / n; hb[b].m += e.min / n; seen.add(b); }
    for (const b of seen) hb[b].n++;
  }
  const hourly = timed === work, bar = (l, suf) => { const m = Math.max(...l.map(x => x[1]), 1); return `<ul class="parts">${l.map(x => `<li><div><b>${x[0]}</b><span>${whole(x[1])} ${suf}</span></div><u style="width:${Math.max(0, x[1]) / m * 100}%"></u></li>`).join('')}</ul>`; };
  let t = tr('<h3>Когда выгоднее</h3>');
  const days = wd.map((w, i) => [WDL[i][0].toUpperCase() + WDL[i].slice(1), hourly ? w.s / w.m * 60 : w.s / w.n, w.n]).filter(x => x[2] >= 2).sort((a, b) => b[1] - a[1]);
  const hrs = hb.map((h, i) => [`${i * 4}:00–${i * 4 + 4}:00`, h.s / h.m * 60, h.n]).filter(x => x[2] >= 2).sort((a, b) => b[1] - a[1]);
  if (work >= 10 && days.length > 1) t += T`<p class="lab">По дням недели</p>${bar(days, hourly ? tr('в час') : tr('за день'))}`; else t += T`<p class="sub">Лучшие дни появятся, когда наберётся 10 рабочих дней. Сейчас ${work}.</p>`;
  if (sh >= 7 && hrs.length > 1) t += T`<p class="lab">По времени</p>${bar(hrs, tr('в час'))}`; else t += T`<p class="sub">Для лучших часов нужно 7 смен с временем начала. Сейчас ${sh}.</p>`;
  return t + (work >= 10 || sh >= 7 ? tr('<p class="sub">Чистыми за последние 90 дней. Доход смены делится поровну между её часами.</p>') : '');
}

/* ---------- экраны ---------- */
let tab = 'today', calY, calM, per = 'month', shift = 0, openDay = null;
function rowsHtml(date) {
  const l = S.items.filter(e => e.date === date).sort((a, b) => b.at - a.at);
  return l.length ? '<ul class="rows">' + l.map(e => {
    const g = e.goal && S.goals.find(x => x.id === e.goal);
    const cn = e.kind && S.cars.length > 1 && carOf(e.car) ? ', ' + carName(carOf(e.car)) : '', name = e.kind === 'fuel' ? tr('Заправка') + cn : e.kind === 'fix' ? tr(e.cat) + (e.note ? ': ' + e.note : '') + cn : e.note || (e.type === 'save' ? tr('Отложено') + (g ? ': ' + goalName(g) : '') : e.type === 'out' ? tr('Расход') : e.min ? tr('Работа') : tr('Доход'));
    return `<li><button class="${e.type}" data-a="edit" data-id="${e.id}"><div><b>${esc(name)}</b>${e.min || e.km || e.svc || e.wd ? `<span>${[e.wd && tr('вывод ') + money(e.wd), e.min && dur(e.min), e.km && kmNum(e.km), e.svc && esc(e.svc)].filter(Boolean).join(', ')}</span>` : ''}</div><strong>${e.type === 'out' ? '−' : ''}${money(e.sum)}</strong></button></li>`;
  }).join('') + '</ul>' : '';
}
function drawToday() {
  const map = byDay(), k = today(), d = { ...(map[k] || none) }, now = new Date(), hr = hourRate();
  d.inc += S.timer && hr ? Math.floor(live()) : 0;
  const running = liveToday() ? elapsed() / 6e4 : 0;
  const min = d.min + running, rate = min >= 5 ? d.inc / min * 60 : hr;
  const rt = rotText(k), home = isWork(k) === false;
  $('date').textContent = now.getDate() + ' ' + MONG[now.getMonth()] + ', ' + (rt || WDL[dow(now)]);
  $('sum2').hidden = !(S.cur2 && S.cur2.rate && S.cur2.c !== S.cur && d.inc); if (!$('sum2').hidden) $('sum2').textContent = '≈ ' + num(Math.round(d.inc / S.cur2.rate * 100) / 100) + ' ' + S.cur2.c;
  const s = num(d.inc);
  $('sum').innerHTML = s + `<small>${S.cur}</small>`;
  $('sum').className = s.length > 8 ? 'xl' : s.length > 5 ? 'l' : '';
  const g = heroGoal(), got = !g ? 0 : g.per === 'day' ? d.inc : gotOf(g, map), p = g ? Math.min(1, got / g.sum) : 0;
  $('fill').style.transform = `translateY(${94 - p * 94}%)`;
  let a, b = '';
  if (home && !d.inc && (!g || g.per === 'day')) { a = tr('Межвахта'); b = tr('Отдыхай, план на день подождёт'); }
  else if (!g) { a = tr('Поставить цель'); b = tr('И этот экран будет заполняться'); }
  else if (got >= g.sum) { a = T`Цель ${PN[g.per]} взята`; b = got > g.sum ? tr('Сверху ещё ') + whole(got - g.sum) : tr('Ровно ') + money(g.sum); }
  else if (g.per !== 'day') { a = T`${PN[g.per][0].toUpperCase() + PN[g.per].slice(1)}: ${whole(got)} из ${money(g.sum)}`; b = goalHint(g, got); }
  else {
    const left = g.sum - got;
    a = T`Осталось ${money(left)} из ${money(g.sum)}`;
    const past = []; for (let i = 1; i <= 30; i++) past.push(iso(plus(now, -i)));
    const r = rate || sumUp(past, map).rate;
    if (r) b = T`В твоём темпе это ≈ ${dur(left / r * 60)}`;
  }
  $('goal').innerHTML = a + (b ? `<span>${b}</span>` : '');
  $('mini').innerHTML = S.goals.filter(x => x !== g && !x.off).slice(0, 2).map(x => goalCard(x, map, 1)).join('');
  $('facts').innerHTML = [[dur(min), tr('в работе')], [rate ? whole(rate) : '–', tr('в час')], [money(d.inc - d.fee - d.out), tr('за вычетом расходов')]]
    .map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
}
function drawList() {
  $('list').innerHTML = rowsHtml(today()) || tr('<p class="empty">Сегодня записей ещё нет. Нажми «Начать работу» или добавь доход вручную.</p>');
  const r = hourRate(), u = r && !S.timer && !S.items.some(e => e.type === 'in' && !isTip(e) && e.date === today());
  $('usual').hidden = !u; if (u) $('usual').textContent = T`Записать обычный день: ${whole(r * S.pay.hours)}`;
  { const on = drawSteps(); $('who').hidden = !!S.pay || on; } $('whocar').hidden = !S.pay || S.car !== null;
  { const x = tipsOf(d => d === today()); $('tipsbtn').hidden = !['taxi', 'courier'].includes(S.role) && !S.car && !S.items.some(isTip); $('tipsbtn').textContent = x ? T`Чаевые ${money(x)}` : tr('Чаевые'); $('wdbtn').hidden = $('tipsbtn').hidden; $('tw').hidden = $('tipsbtn').hidden; const w = r2(swapsFor(today()).reduce((a, e) => a + e.sum, 0)); $('swbtn').hidden = !byCash(); $('swbtn').textContent = w ? T`Наличку скинули на карту: ${money(w)}` : tr('Наличку скинули на карту'); }
  $('podo').hidden = !(S.car && S.timer && S.timer.hold && !S.timer.pOdo);
  { const s0 = urgent(); $('carbtn').textContent = !s0 ? tr('Мой автопарк') : (S.cars.length > 1 ? carName(s0.car) + ': ' : '') + (s0.late ? tr('пора менять, ') + s0.name.toLowerCase() : s0.name + ' ' + (s0.left !== null && s0.left <= Math.max(300, s0.e.next * .1) ? tr('через ') + kmNum(s0.left) : inDays(s0.days))); }
  if (!S.pay) $('w-roles').innerHTML = roleChips('who');
  drawCash();
  { const b = nearest(), n = b ? gap(today(), b.due) : 99; $('paybtn').textContent = n <= 3 ? `${b.name}: ${money(b.sum)}, ${n < 0 ? tr('просрочено') : inDays(n)}` : tr('Платежи и долги'); }
  const al = alloc(today()), todo = al.rows.reduce((s, x) => s + Math.max(0, x.got - x.done), 0);
  $('tojars').hidden = !todo; $('tojars').textContent = T`Разложить по банкам ${money(todo)}`;
  $('start').hidden = !!S.timer; $('run').hidden = !S.timer;
  if (S.timer) {
    const h = !!S.timer.hold;
    $('run').className = h ? 'paused' : '';
    $('pause').setAttribute('aria-label', h ? tr('Продолжить') : tr('Пауза'));
    $('pause').innerHTML = `<svg class="i" viewBox="0 0 24 24"><path d="${h ? 'M7 4.5v15l12-7.5z' : 'M8 5v14M16 5v14'}" ${h ? 'fill="currentColor"' : 'stroke-width="4"'}/></svg>`;
  }
  tick();
}
function tick() {
  if (!S.timer) return;
  const s = Math.floor(elapsed() / 1000), p = n => String(n).padStart(2, '0');
  if (tab === 'today' && hourRate() && !S.timer.hold) drawToday();
  $('clock').textContent = Math.floor(s / 3600) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
}
const arrow = (a, dis, lab) => `<button class="ico" data-a="${a}" ${dis ? 'disabled' : ''} aria-label="${lab}"><svg class="i" viewBox="0 0 24 24"><path d="${a.endsWith('prev') ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;
function drawCal() {
  const map = byDay(), t = today(), n = new Date();
  const first = new Date(calY, calM, 1), len = new Date(calY, calM + 1, 0).getDate(), days = [];
  for (let i = 1; i <= len; i++) days.push(iso(new Date(calY, calM, i)));
  const r = sumUp(days, map), base = plan('day') || (r.work ? r.inc / r.work : 0);
  const cells = days.map((k, i) => {
    const v = (map[k] || none).inc, q = base ? v / base : 0;
    const h = !v ? '' : q < .5 ? 'h1' : q < 1 ? 'h2' : q < 1.3 ? 'h3' : 'h4';
    return `<button class="day ${h} ${k === t ? 'now' : ''} ${isWork(k) ? 'rot' : ''}" data-a="day" data-d="${k}" ${k > t ? 'disabled' : ''} aria-label="${nice(k)}${v ? ', ' + money(v) : ''}">${i + 1}${v ? `<b>${short(v)}</b>` : ''}</button>`;
  }).join('');
  const w = plan('day') ? tr('цели') : tr('среднего дня');
  $('v-calendar').innerHTML = T`<div class="nav">${arrow('cprev', 0, tr('Предыдущий месяц'))}<h1>${MON[calM]} ${calY}</h1>${arrow('cmore', calY === n.getFullYear() && calM === n.getMonth(), tr('Следующий месяц'))}</div>
  <div class="grid">${WD.map(x => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(dow(first))}${cells}</div>
  <div class="key"><span style="--c:rgba(212,58,16,.18)">до половины ${w}</span><span style="--c:rgba(212,58,16,.38)">меньше ${w}</span><span style="--c:#c2340d">${plan('day') ? tr('цель взята') : tr('выше среднего')}</span><span style="--c:#8f1f04">больше на 30%</span>${S.rot ? tr('<span style="--c:var(--link)">черта снизу – вахта</span>') : ''}</div>
  <div class="nums"><div><b>${money(r.inc)}</b><span>за месяц</span></div><div><b>${r.work}</b><span>рабочих дней</span></div>${r.save ? T`<div><b>${money(r.save)}</b><span>отложено</span></div>` : ''}</div>`;
}
function drawTotals() {
  const map = byDay(), n = new Date(), t = today();
  let days = [], title, bars, from;
  if (per === 'week') {
    from = plus(n, -dow(n) + shift * 7);
    for (let i = 0; i < 7; i++) days.push(iso(plus(from, i)));
    const to = plus(from, 6);
    title = from.getMonth() === to.getMonth() ? `${from.getDate()}–${to.getDate()} ${MONG[to.getMonth()]}` : `${from.getDate()} ${MONG[from.getMonth()].slice(0, 3)} – ${to.getDate()} ${MONG[to.getMonth()].slice(0, 3)}`;
    bars = days.map((k, i) => ({ v: (map[k] || none).inc, l: WD[i], k }));
  } else if (per === 'month') {
    from = new Date(n.getFullYear(), n.getMonth() + shift, 1);
    const len = new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate();
    for (let i = 0; i < len; i++) days.push(iso(plus(from, i)));
    title = MON[from.getMonth()] + ' ' + from.getFullYear();
    bars = days.map((k, i) => ({ v: (map[k] || none).inc, l: i % 5 === 0 && i < 30 ? i + 1 : '', k }));
  } else {
    const y = n.getFullYear() + shift; title = String(y);
    bars = MON.map((m, i) => ({ v: 0, l: m[0], m: i }));
    for (const k in map) if (k.startsWith(y + '-')) { days.push(k); bars[+k.slice(5, 7) - 1].v += map[k].inc; }
  }
  const r = sumUp(days, map), line = plan(per === 'year' ? 'month' : 'day');
  const max = Math.max(line || 0, ...bars.map(b => b.v), 1);
  const s = money(r.inc);
  let extra = '';
  if (plan(per)) {
    const left = plan(per) - r.inc, nm = PN[per].slice(3);
    extra = `<div class="meter"><u style="width:${Math.min(100, r.inc / plan(per) * 100)}%"></u></div><p class="sub">${left > 0 ? T`До цели на ${nm} осталось ${money(left)}` : T`Цель на ${nm} взята${left < 0 ? tr(', сверху ') + money(-left) : ''}`}</p>`;
  }
  const f = [[whole(r.work ? r.inc / r.work : 0), tr('в среднем за рабочий день')], [r.rate ? whole(r.rate) : '–', tr('в час')], [dur(r.min), tr('в работе')], [r.work, tr('рабочих дней')]];
  const inPer = k => per === 'year' ? k.startsWith(title + '-') : k >= days[0] && k <= days[days.length - 1];
  if (S.rot && r.inc) {
    const a = per === 'year' ? title + '-01-01' : days[0], b0 = per === 'year' ? title + '-12-31' : days[days.length - 1], b = b0 < t ? b0 : t, a1 = a < S.rot.start ? S.rot.start : a;
    const end = S.rot.end && S.rot.end < b ? S.rot.end : b, w = a1 <= end ? workDays(a1, end) : 0, all = a1 <= b ? gap(a1, b) + 1 : 0;
    let sum = 0; for (const k in map) if (k >= a1 && k <= b) sum += map[k].inc;
    if (w) f.push([whole(sum / w), tr('за день вахты')], [whole(sum / all), tr('за любой день, вместе с отдыхом')]);
  }
  const group = (type, key) => { const g = {}; for (const e of S.items) if (e.type === type && inPer(e.date)) { const n = key(e); if (n) g[n] = (g[n] || 0) + e.sum; } return Object.entries(g).sort((x, y) => y[1] - x[1]); };
  const bars2 = (h, l) => l.length ? `<h3>${h}</h3><ul class="parts">${l.map(x => `<li><div><b>${esc(x[0])}</b><span>${money(x[1])}</span></div><u style="width:${x[1] / l[0][1] * 100}%"></u></li>`).join('')}</ul>` : '';
  const sv = group('in', e => e.svc || (S.svcs.length ? tr('Без сервиса') : '')), ex = group('out', e => e.wd ? '' : e.kind === 'fix' ? tr('Ремонт') : e.kind === 'fuel' ? tr('Топливо') : e.note || tr('Без названия'));
  const more = bars2(tr('Откуда деньги'), sv.some(x => x[0] !== tr('Без сервиса')) ? sv : []) + bars2(tr('На что ушло'), ex.length > 7 ? [...ex.slice(0, 6), [tr('Остальное'), ex.slice(6).reduce((x, y) => x + y[1], 0)]].sort((x, y) => y[1] - x[1]) : ex);
  if (r.save) f.push([money(r.save), tr('отложено')]);
  { const x = tipsOf(inPer); if (x) f.push([money(x), tr('чаевые')]); }
  const fk = Object.keys(S.km).filter(k => k >= days[0] && k <= days[days.length - 1] || per === 'year' && k.startsWith(title + '-'));
  if (fk.length) { const km = fk.reduce((s, k) => s + S.km[k].km, 0); if (km && !fk.some(k => S.km[k].cost)) f.push([kmNum(km), tr('за работу')]); else if (km) f.push([whole(fk.reduce((s, k) => s + S.km[k].cost, 0)), T`топливо на ${num(Math.round(km))} км`]); }
  if (r.best) f.push([money(r.best.v), tr('лучший день, ') + parse(r.best.k).getDate() + ' ' + MONG[parse(r.best.k).getMonth()]]);
  if (per === 'month' && !shift && r.work >= 3) f.push(['≈ ' + whole(r.inc / n.getDate() * days.length), tr('будет к концу месяца в этом темпе')]);
  $('v-totals').innerHTML = `<div class="seg">${[['week', tr('Неделя')], ['month', tr('Месяц')], ['year', tr('Год')]].map(x => `<button data-a="per" data-p="${x[0]}" aria-pressed="${per === x[0]}">${x[1]}</button>`).join('')}</div>
  <div class="nav">${arrow('tprev', 0, tr('Раньше'))}<h1>${title}</h1>${arrow('tnext', shift >= 0, tr('Позже'))}</div>
  <p class="total ${s.length > 8 ? 'l' : ''}">${s}</p>
  <p class="sub">${r.out || r.fee ? T`Чистыми ${money(r.inc - r.fee - r.out)}: ${[r.fee && tr('комиссия ') + money(r.fee), r.out && tr('расходы ') + money(r.out)].filter(Boolean).join(', ')}` : tr('Расходов нет')}${S.cur2 && S.cur2.rate && S.cur2.c !== S.cur && r.inc ? `<br>≈ ${num(Math.round(r.inc / S.cur2.rate))} ${S.cur2.c}` : ''}</p>${extra}
  <div class="bars">${line ? `<hr style="bottom:${line / max * 100}%">` : ''}${bars.map(b => `<button class="${b.v ? '' : 'z'}" ${b.k ? `data-a="day" data-d="${b.k}"` : `data-a="month" data-m="${b.m}"`} ${b.k > t ? 'disabled' : ''} aria-label="${b.k ? nice(b.k) : MON[b.m]}, ${money(b.v)}"><u style="height:${b.v / max * 100}%"></u></button>`).join('')}</div>
  <div class="axis">${bars.map(b => `<span>${b.l}</span>`).join('')}</div>${line ? T`<p class="sub">Пунктир – цель на ${per === 'year' ? tr('месяц') : tr('день')}</p>` : ''}
  <div class="nums">${f.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>${more}${S.items.some(e => e.type === 'in') ? bestTimes() : ''}`;
}
function drawDay() {
  const d = byDay()[openDay] || none;
  $('dayin').innerHTML = T`<div class="head"><h2>${nice(openDay)}</h2><button class="ico" data-a="close" aria-label="Закрыть"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <div class="facts" style="padding-top:8px"><div><b>${money(d.inc)}</b><span>заработано</span></div><div><b>${money(d.out)}</b><span>расходы</span></div><div><b>${dur(d.min)}</b><span>в работе</span></div></div>
  ${rowsHtml(openDay) || tr('<p class="empty">За этот день записей нет.</p>')}
  ${S.cash[openDay] ? T`<p class="empty">Наличка ${cashMoney(S.cash[openDay], 'n')}, в терминал ${num(cashSum(S.cash[openDay], 'out') + S.cash[openDay].dep)} ${S.cash[openDay].cur}${cashDiff(S.cash[openDay])}</p>` : ''}
  <div class="three"><button class="alt" data-a="add" data-t="in" data-d="${openDay}">+ Доход</button><button class="alt" data-a="add" data-t="out" data-d="${openDay}">− Расход</button><button class="alt" data-a="add" data-t="save" data-d="${openDay}">Отложить</button></div>`;
}
/* Отдельный сайт или просмотр внутри Claude: установка и «Поделиться» есть только на сайте */
$('s-ver').textContent = tr('Версия ') + VER;
const site = window.top === window && /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname);
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
function drawTip() {
  let t = '';
  if (!canSave && !site) t = tr('Это просмотр: записи здесь не сохранятся.');
  else if (!canSave) t = tr('Этот браузер не даёт сохранять записи. Выключи приватный режим, иначе они пропадут.');
  else if (site && !installed && S.tip) t = /iPhone|iPad/.test(navigator.userAgent) ? tr('Поставь на телефон: в Safari нажми «Поделиться», потом «На экран „Домой“».') : tr('Поставь как приложение: в меню браузера выбери «Установить» или «На главный экран».');
  tipKind = t ? 'app' : '';
  if (!t && site && S.items.length >= 10 && Date.now() - S.saved > 14 * 864e5) { t = tr('Давно не было копии. Настройки → «Сохранить файл», чтобы записи не пропали.'); tipKind = 'copy'; }
  $('tip').hidden = !t; $('tiptext').textContent = t;
}
let lastDay = '', tipKind = '';
function render() {
  lastDay = today();
  for (const x of ['today', 'car', 'pay', 'tips', 'help', 'calendar', 'jars', 'goals', 'totals']) $('v-' + x).hidden = x !== tab;
  document.querySelectorAll('#tabs a').forEach(a => a.hash === '#' + (['car', 'pay', 'tips', 'help'].includes(tab) ? 'today' : tab) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (tab === 'today') { drawToday(); drawList(); drawTip(); }
  if (tab === 'calendar') drawCal();
  if (tab === 'car') drawCar();
  if (tab === 'pay') drawPayPage();
  if (tab === 'tips') drawTips();
  if (tab === 'help') drawHelp();
  if (tab === 'jars') drawJars();
  if (tab === 'goals') drawGoals();
  if (tab === 'totals') drawTotals();
  drawHint();
  if ($('day').open) drawDay();
}
function route() {
  const [h, sub] = location.hash.slice(1).split('/'); if (viewCar !== (sub || '')) hist = ''; viewCar = h === 'car' && sub ? sub : '';
  tab = ['car', 'pay', 'tips', 'help', 'calendar', 'jars', 'goals', 'totals'].includes(h) ? h : 'today';
  if (tab !== 'jars') jDate = '';
  render(); scrollTo(0, 0);
  if (tab === 'help') { document.querySelectorAll('#v-help details').forEach(x => { x.open = x.id === 'h-' + helpAt; }); if (helpAt) $('h-' + helpAt).scrollIntoView({ block: 'center' }); }
}

/* ---------- запись ---------- */
let ed = null; // {id} правка, {finish} конец смены, {type} новая
let auto = false; // сумма считается сама по часам, пока её не правили руками
function autoSum() { const r = hourRate(); if (auto && r) { const v = Math.round((Number($('e-h').value || 0) + Number($('e-m').value || 0) / 60) * r); $('e-sum').value = v || ''; } }
function chips() {
  if (ed.type === 'save') {
    const l = S.goals.filter(g => g.per === 'once');
    $('e-cats').innerHTML = l.length ? [{ id: '', name: tr('Просто отложить') }, ...l].map(g => `<button type="button" data-a="into" data-g="${g.id}" aria-pressed="${(ed.goal || '') === g.id}">${esc(g.name || tr('Накопить'))}</button>`).join('') : '';
  } else if (ed.type === 'back' || ed.bill || ed.debt) $('e-cats').innerHTML = '';
  else $('e-cats').innerHTML = (ed.type === 'out' && (S.car || S.cars.length || ['taxi', 'courier'].includes(S.role)) ? T`<button type="button" data-a="gas">Заправка</button>` : '') + ((ROLES[S.role] || {})[ed.type] || CATS[ed.type]).map(c => `<button type="button" data-a="cat" data-c="${c}" aria-pressed="${$('e-note').value === c}">${c}</button>`).join('');
}
function openEntry(o) {
  ed = o;
  const out = o.type === 'out', sv = o.type === 'save', bk = o.type === 'back';
  auto = !o.id && !out && !sv && !bk && !o.sum;
  $('et').textContent = o.finish ? tr('Работа закончена') : o.id ? tr('Запись') : bk ? tr('Вернули долг') : out ? tr('Расход') : sv ? tr('Отложить') : tr('Доход');
  $('e-lab').textContent = (bk ? tr('Сколько вернули, ') : sv ? tr('Сколько отложено, ') : out ? tr('Сколько потрачено, ') : tr('Сколько заработано, ')) + S.cur;
  $('e-sum').value = o.sum ? String(o.sum).replace('.', ',') : '';
  $('e-h').value = o.min ? Math.floor(o.min / 60) || '' : ''; $('e-m').value = o.min ? o.min % 60 || '' : '';
  $('e-note').value = o.note || ''; $('e-date').value = o.date || today(); $('e-date').max = today();
  $('e-time').hidden = out || sv || bk; $('e-note').hidden = $('e-note').previousElementSibling.hidden = bk;
  { const st = o.finish ? new Date(S.timer.start) : null, m = st ? st.getHours() * 60 + st.getMinutes() : o.st; $('e-st').value = m >= 0 ? String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') : ''; }
  { const b = !o.id && o.bill && S.bills.find(x => x.id === o.bill), to = b ? b.to : ''; $('e-tobox').hidden = !to; $('e-to').textContent = to; $('e-tolink').hidden = !/^https:\/\/\S+$/.test(to); if (!$('e-tolink').hidden) $('e-tolink').href = to; $('e-sum').placeholder = b && b.vary ? tr('Было ') + num(b.sum) : '0'; }
  $('e-p0').value = o.finish && S.timer.cash !== null ? comma(S.timer.cash) || '0' : ''; $('e-p1').value = '';
  $('e-cash').value = o.type === 'in' ? comma(r2((o.cash || 0) + (o.tc || 0))) : ''; $('e-tc').value = o.type !== 'in' ? '' : comma(o.id ? o.tc : r2(swapsFor(o.date || today()).reduce((a, x) => a + x.sum, 0))); if (out) ed.paid = o.cash ? '1' : '';
  chips(); autoSum();
  drawPick();
  $('e-odobox').hidden = !(o.finish && S.car); $('e-odo').value = o.finish && S.timer.pOdo ? S.timer.pOdo : ''; $('e-odo').placeholder = S.odo || ''; odoInfo();
  $('e-del').hidden = !o.id; $('e-drop').hidden = !o.finish; $('e-err').hidden = true;
  if (!$('entry').open) $('entry').showModal();
  if (!o.id) $('e-sum').focus();
}
/* Какими деньгами: один источник или несколько. o – открытая запись (ed или cr), p – приставка полей */
const jarOf = id => S.jars.find(j => j.id === id), r2 = v => Math.round(v * 100) / 100;
function srcInit(o) {
  const sum = Object.values(o.parts || {}).reduce((a, v) => a + v, 0);
  o.pick = o.parts ? [...Object.keys(o.parts).filter(id => id === 'other' || jarOf(id)), ...(o.sum - sum > .004 ? [''] : [])] : [o.from && (o.from === 'other' || jarOf(o.from)) ? o.from : ''];
  if (!o.pick.length) o.pick = [''];
  o.amt = { ...o.parts }; o.why = o.parts ? (o.pay ? 'pay' : 'take') : o.id && o.from ? 'pay' : '';
}
const srcBill = o => o.bill ? S.bills.find(b => b.id === o.bill) : null;
const srcCap = o => o.pick.some(id => jarOf(id) && jarOf(id).cap);
const srcWhy = o => o.bill || o.debt ? 'pay' : o.why || (o.kind || o.pick.length > 1 ? 'take' : 'pay');
const srcMany = o => o.pick.length > 1 || (srcCap(o) && srcWhy(o) === 'take');
function srcSplit(p, o) {
  const sum = Math.max(0, toNum($(p + '-sum').value || 0)) || 0, date = isDate($(p + '-date').value) ? $(p + '-date').value : today(), old = S.items.find(x => x.id === o.id), parts = {}, has = {};
  let left = sum;
  for (const id of [...o.pick.filter(jarOf), ...o.pick.filter(x => x === 'other')]) {
    const j = jarOf(id); if (j) has[id] = availOf(j, date, old);
    parts[id] = id in o.amt ? o.amt[id] : j ? Math.min(has[id], Math.max(0, left)) : o.pick.includes('') ? 0 : Math.max(0, left);
    parts[id] = r2(parts[id]); left = r2(left - parts[id]);
  }
  return { sum, parts, has, left };
}
function drawSrc(p, o, a) {
  $(p + '-from').innerHTML = [['', tr('Из заработка')], ['other', tr('Другие деньги')], ...S.jars.map(j => [j.id, esc(j.name)])].map(x => `<button type="button" data-a="${a}" data-v="${x[0]}" aria-pressed="${o.pick.includes(x[0])}">${x[1]}</button>`).join('');
  const why = srcCap(o) && !o.bill && !o.debt; $(p + '-why').hidden = !why;
  if (why) $(p + '-why').innerHTML = [['take', tr('На другое, соберу снова')], ['pay', tr('На то, на что копишь')]].map(x => `<button type="button" data-a="${a}why" data-v="${x[0]}" aria-pressed="${srcWhy(o) === x[0]}">${x[1]}</button>`).join('');
  $(p + '-whylab').hidden = !why;
  const many = srcMany(o), box = $(p + '-parts'); box.hidden = !many; if (!many) { box.innerHTML = ''; return; }
  const v = srcSplit(p, o);
  box.innerHTML = Object.keys(v.parts).map((id, i) => T`<label for="${p}-part${i}">${id === 'other' ? tr('Другие деньги') : esc(jarOf(id).name) + T`, лежит ${money(v.has[id])}`}</label><input id="${p}-part${i}" data-part="${id}" inputmode="decimal" placeholder="0" maxlength="10">`).join('') + `<p class="lab" id="${p}-rest"></p>`;
  box.oninput = ev => { const id = ev.target.dataset.part; if (ev.target.value.trim()) o.amt[id] = toNum(ev.target.value); else delete o.amt[id]; srcFill(p, o, ev.target); };
  srcFill(p, o);
}
function srcFill(p, o, skip) {
  if (!srcMany(o)) return; const v = srcSplit(p, o);
  for (const x of $(p + '-parts').querySelectorAll('input')) if (x !== skip && x !== document.activeElement) x.value = v.parts[x.dataset.part] ? comma(v.parts[x.dataset.part]) : '';
  $(p + '-rest').textContent = !v.sum || Number.isNaN(v.left) ? '' : v.left < 0 ? T`Вышло больше суммы на ${money(-v.left)}` : v.left ? T`Остальное из заработка: ${money(v.left)}` : tr('Сумма сходится');
}
function srcTap(p, o, id, a) {
  if (o.pick.length === 1 && o.pick[0] === '' && id) o.pick = [id];
  else if (o.pick.includes(id)) { o.pick = o.pick.filter(x => x !== id); delete o.amt[id]; if (!o.pick.length) o.pick = ['']; }
  else o.pick = [...o.pick, id];
  drawSrc(p, o, a);
}
// Поля записи. Строка – текст ошибки
function srcOut(p, o) {
  if (!S.jars.length) return { from: '', parts: undefined, took: undefined, pay: undefined };
  if (!srcMany(o)) return { from: o.pick[0], parts: undefined, took: undefined, pay: undefined };
  const v = srcSplit(p, o), why = srcWhy(o), b = srcBill(o), parts = {}, took = {};
  if (Object.values(v.parts).some(x => !(x >= 0 && x <= 1e9))) return tr('Проверь суммы по банкам.');
  if (v.left < 0) return T`По источникам вышло больше суммы на ${money(-v.left)}.`;
  for (const id in v.parts) {
    if (!v.parts[id]) continue; parts[id] = v.parts[id]; const j = jarOf(id); if (!j) continue;
    const t = j.cap && why === 'pay' && (!b || b.jar === id) ? 0 : Math.min(parts[id], v.has[id]); if (t) took[id] = t;
  }
  return { from: '', parts, took, pay: why === 'pay' || undefined };
}
for (const [p, get] of [['e', () => ed], ['c', () => cr]]) for (const f of ['-sum', '-date']) $(p + f).addEventListener('input', () => { const o = get(); if (o && o.pick && (p === 'c' || o.type === 'out')) f === '-date' ? drawSrc(p, o, p + 'from') : srcFill(p, o); });
const isTip = e => e.type === 'in' && ['Чаевые', UK['Чаевые']].includes(e.note);
const tipsOf = f => S.items.reduce((a, e) => a + (isTip(e) && f(e.date) ? e.sum : 0), 0);
// Сколько наличных чаевых: было + получено по приложению + другие приходы − траты, остальное лишнее
const tcNow = () => { const v = $('e-tcbox').hidden || !(toNum($('e-cash').value || 0) > 0) ? 0 : toNum($('e-tc').value || 0); return v >= 0 ? r2(v) : NaN; };
function purse() {
  const a = $('e-p0').value.trim(), b = $('e-p1').value.trim(), c = $('e-cash').value.trim();
  if ($('e-purse').hidden || !b) return null;
  const v0 = toNum(a || 0), v1 = toNum(b), vc = toNum(c || 0) - tcNow(), date = $('e-date').value, from = ed.finish ? S.timer.start : 0;
  if (vc < 0) return { bad: tr('На карту скинули больше, чем вся наличка по приложению. Проверь суммы.') };
  if (![v0, v1, vc].every(x => x >= 0 && x <= 1e9)) return { bad: tr('Проверь суммы налички.') };
  if (!a) return { bad: tr('Впиши, сколько налички было в начале. Если не было, впиши 0.') };
  if (!c) return { bad: tr('Впиши, сколько получено наличными по приложению. Если ничего, впиши 0.') };
  const l = S.items.filter(e => e.cash && (from ? e.at >= from : e.date === date)), sum = t => l.reduce((x, e) => x + (e.type === t ? e.cash : 0), 0), inn = sum('in'), out = sum('out');
  return { v0, v1, vc, inn, out, tips: Math.round((v1 - v0 - vc - inn + out) * 100) / 100 };
}
function feeInfo() {
  const inn = ed.type === 'in', l = [], p = inn ? purse() : null, old = ed.id && S.items.find(e => e.id === ed.id);
  if (p && p.bad) l.push(p.bad);
  else if (p) {
    const how = `${num(p.v1)} − ${num(p.v0)} − ${num(p.vc)}${p.inn ? T` − ${num(p.inn)} записано раньше` : ''}${p.out ? T` + ${num(p.out)} потрачено наличными` : ''}`;
    l.push(p.tips > 0 ? T`<b>Чаевые ${money(p.tips)}</b> запишутся сами: ${how}` : p.tips < 0 ? T`Не хватает ${money(-p.tips)}: ${how}. Проверь суммы. Может, часть налички потрачена или внесена в терминал. Чаевые не запишутся.` : tr('Наличка сошлась, чаевых нет.'));
  } else if (inn && !ed.id && !['Чаевые', UK['Чаевые']].includes($('e-note').value.trim())) { const t = tipsOf(d => d === $('e-date').value); if (t) l.push(T`Чаевые ${money(t)} уже записаны отдельно, сюда их не вписывай.`); }
  if (inn && old && old.fee && ed.svc && !ed.nofee) l.push(T`Из этой записи вычтена комиссия ${money(old.fee)}. <button type="button" class="text" style="margin:0;text-align:left" data-a="nofee">Не вычитать</button>`);
  $('e-fee').hidden = !l.length; $('e-fee').innerHTML = l.join('<br>');
}
function drawPick() {
  const inn = ed.type === 'in';
  $('e-svc').hidden = !inn || !S.svcs.length;
  $('e-svc').innerHTML = inn ? S.svcs.map((x, i) => `<button type="button" data-a="svc" data-v="${i}" aria-pressed="${ed.svc === x.name}">${esc(x.name)}</button>`).join('') : '';
  $('e-cashbox').hidden = !(inn || ed.type === 'out') || !useCash(); $('e-cash').hidden = !inn; $('e-paid').hidden = inn;
  $('e-tcbox').hidden = !inn || !byCash() || !!ed.id && isTip(ed); $('e-tclab').textContent = tr('Из них скинули на карту, ') + S.cur;
  $('e-purse').hidden = !inn || !!ed.id || !['taxi', 'courier'].includes(S.role);
  $('e-cashlab').textContent = !inn ? tr('Чем платишь') : (['taxi', 'courier'].includes(S.role) ? tr('Наличными по приложению, ') : tr('Из них наличными, ')) + S.cur; seg('e-paid', PAID, ed.paid || '', 'epaid');
  $('e-frombox').hidden = ed.type !== 'out' || !S.jars.length; if (ed.type === 'out') { if (!ed.pick) srcInit(ed); drawSrc('e', ed, 'efrom'); }
  feeInfo();
}
// Про наличные спрашиваем только тех, кто с ними работает
const useCash = () => ['taxi', 'courier'].includes(S.role) || Object.keys(S.cash).length > 0 || S.items.some(e => e.cash);
const toInt = s => Math.round(toNum(s || 0));
function shiftKm() { const t = S.timer, v = toInt($('e-odo').value); return t && t.odo && v ? v - t.odo - t.own : null; }
function odoInfo() {
  if (!S.timer) return;
  const k = shiftKm();
  $('e-odoinfo').textContent = !S.timer.odo ? tr('Начальный пробег не записан, километры за день можно вписать в «Банках».') : k === null ? T`В начале было ${kmNum(S.timer.odo)}${S.timer.own ? tr(', личных ') + kmNum(S.timer.own) : ''}` : k < 0 ? tr('Это меньше, чем было в начале.') : T`За работу ${kmNum(k)}${S.fuel ? T`, топливо ≈ ${whole(kmCost(k))}` : ''}`;
}
$('e-odo').oninput = odoInfo;
const fail = (id, t) => { $(id).textContent = t; $(id).hidden = false; };
$('ef').onsubmit = ev => {
  ev.preventDefault();
  const raw = $('e-sum').value.trim(), sum = raw ? toNum(raw) : 0, out = ed.type !== 'in';
  const h = Number($('e-h').value || 0), m = Number($('e-m').value || 0), min = out ? 0 : Math.round(h * 60 + m), date = $('e-date').value;
  if (!(sum >= 0 && sum <= 1e9)) return fail('e-err', tr('Сумма должна быть числом, например 1250.'));
  if (!(min >= 0 && min <= 6000)) return fail('e-err', tr('Проверь часы и минуты.'));
  if (!sum && !min) return fail('e-err', out ? tr('Впиши сумму.') : tr('Впиши сумму или время.'));
  if (!isDate(date) || date > today()) return fail('e-err', tr('Выбери дату не позже сегодняшней.'));
  const odo = ed.finish && S.car ? toInt($('e-odo').value) : 0, km = ed.finish && S.car ? shiftKm() : null;
  if (!(odo >= 0) || (km !== null && !(km >= 0 && km <= 5000))) return fail('e-err', T`Проверь пробег: в начале было ${kmNum(S.timer.odo)}.`);
  if (ed.type === 'back') {
    const d = S.debts.find(x => x.id === ed.debt), p = { date, sum: Math.round(sum * 100) / 100 }; if (!d) return;
    if (p.sum > owed(d)) return fail('e-err', T`Осталось вернуть только ${money(owed(d))}.`);
    d.pays.push(p); $('entry').close(); save(); return toast(tr('Записано'), () => { d.pays = d.pays.filter(x => x !== p); });
  }
  const cash = !useCash() ? ed.cash || 0 : ed.type === 'in' ? toNum($('e-cash').value || 0) - tcNow() : ed.type === 'out' && ed.paid ? sum : 0;
  if (ed.type === 'in' && !(cash >= 0) && tcNow()) return fail('e-err', tr('На карту скинули больше, чем вся наличка по приложению. Проверь суммы.'));
  // Доход вписывают без комиссии, поэтому наличных у таксиста может быть и больше
  if (!(cash >= 0 && cash <= (ed.type === 'in' && ['taxi', 'courier'].includes(S.role) ? 1e9 : sum))) return fail('e-err', tr('Наличными не может быть больше всей суммы.'));
  const pr = ed.type === 'in' ? purse() : null; if (pr && pr.bad) return fail('e-err', pr.bad);
  const old = S.items.find(e => e.id === ed.id), src = ed.type === 'out' ? srcOut('e', ed) : null; if (typeof src === 'string') return fail('e-err', src);
  if (ed.debt && ed.type === 'out') { const d = S.debts.find(x => x.id === ed.debt), max = d ? owed(d) + (old ? old.sum : 0) : 1e9; if (sum > max + .001) return fail('e-err', T`Осталось вернуть только ${money(max)}.`); }
  if (old && old.km && old.date !== date) { addKm(old.date, -old.km); addKm(date, old.km); }
  const e = { sum: Math.round(sum * 100) / 100, min, date, note: $('e-note').value.trim(), goal: ed.type === 'save' ? ed.goal || '' : '', from: ed.type === 'out' ? ed.from || '' : '', cash: Math.round(cash * 100) / 100 };
  if (ed.type === 'in') {
    const [sh, sm] = $('e-st').value.split(':').map(Number), st = sh * 60 + sm;
    e.st = st >= 0 ? st : undefined; e.span = 0;
    if (ed.finish) { const b = new Date(S.timer.start); if (st === b.getHours() * 60 + b.getMinutes()) e.span = Math.min(6000, Math.round((Date.now() - S.timer.start) / 6e4)); } else if (old && old.st === st) e.span = old.span || 0;
  }
  if (!old && ed.debt) e.debt = ed.debt;
  if (!old && ed.bill) { e.bill = ed.bill; e.was = S.bills.find(x => x.id === ed.bill).due; }
  if (ed.type === 'in') e.tc = tcNow() || undefined;
  if (ed.type === 'in') { e.svc = ed.svc || ''; e.fee = old && !ed.nofee && ed.svc && old.fee && old.sum ? Math.round(old.fee / old.sum * e.sum * 100) / 100 : 0; }
  if (ed.type === 'out') { Object.assign(e, src); e.short = shortOf(e, old); }
  if (old) Object.assign(old, e); else S.items.push({ id: newId(), type: ed.type, at: Date.now(), ...e, ...(km ? { km } : {}) });
  if (!old && ed.type === 'in' && !$('e-tcbox').hidden && toNum($('e-cash').value || 0) > 0) { const at = S.items[S.items.length - 1].at; for (const x of swapsFor(date)) x.by = at; }
  if (pr && pr.tips > 0) S.items.push({ id: newId(), type: 'in', sum: pr.tips, min: 0, date, note: tr('Чаевые'), goal: '', cash: pr.tips, at: Date.now() + 1 });
  if (!old && e.bill) payBill(S.items[S.items.length - 1]);
  if (km) addKm(date, km);
  if (odo) S.odo = odo;
  if (ed.finish) S.timer = null;
  $('entry').close(); save();
  if (pr && pr.tips > 0) toast(tr('Чаевые записаны: ') + money(pr.tips));
};
$('e-note').oninput = chips;
$('e-sum').oninput = () => { auto = false; };
$('e-h').oninput = $('e-m').oninput = autoSum;
$('ef').addEventListener('input', () => { $('e-err').hidden = true; feeInfo(); });

/* ---------- роль, сервисы, вахта, вторая валюта ---------- */
const roleChips = a => Object.entries(ROLES).map(([k, r]) => `<button data-a="${a}" data-v="${k}" aria-pressed="${S.role === k}">${r.n}</button>`).join('');
const drawRole = () => { $('s-role').innerHTML = roleChips('role'); };
function setRole(r) { S.role = r; if (!S.svcs.length && ROLES[r].svc) S.svcs = ROLES[r].svc.map(name => ({ name })); }
function drawCur2() {
  const c = S.cur2, on = c && c.c !== S.cur, a = on ? autoRate(c.c) : 0;
  seg('s-cur2', [['', tr('Нет')], ...CURS.filter(x => x !== S.cur).map(x => [x, x])], c ? c.c : '', 'cur2');
  $('s-r2auto').hidden = !a; if (a) seg('s-r2auto', [['', tr('Курс сам')], ['1', tr('Свой курс')]], c.own ? '1' : '', 'r2own');
  $('s-r2box').hidden = !on || !!a && !c.own; if (c) $('s-r2lab').textContent = T`Сколько ${S.cur} стоит 1 ${c.c}`;
  $('s-r2info').hidden = !a; $('s-r2info').textContent = a ? rateText(c.c, a) : '';
}
$('s-r2').oninput = () => { const v = toNum($('s-r2').value || 0); if (S.cur2 && v >= 0 && v <= 1e6) { S.cur2.rate = v; save(); } };
let rk = '';
function drawRot() {
  seg('r-kind', [['', tr('Нет вахты')], ['cyc', tr('По кругу')], ['once', tr('Один раз')]], rk, 'rkind');
  $('r-body').hidden = !rk; $('r-cyc').hidden = rk !== 'cyc'; $('r-once').hidden = rk !== 'once';
  $('r-pre').innerHTML = ['14/14', '21/7', '28/28', '30/15'].map(x => `<button type="button" data-a="rpre" data-v="${x}">${x}</button>`).join('');
}
function openRot() {
  const r = S.rot; rk = r ? r.end ? 'once' : 'cyc' : S.role === 'rot' ? 'cyc' : '';
  $('r-start').value = r ? r.start : today(); $('r-on').value = r && r.on || ''; $('r-offd').value = r && r.off || '';
  $('r-end').value = r && r.end || ''; $('r-days').value = r && r.end ? gap(r.start, r.end) + 1 : ''; $('r-err').hidden = true; drawRot(); $('rd').showModal();
}
$('r-days').oninput = $('r-start').oninput = () => { const n = toInt($('r-days').value); if (n >= 1 && isDate($('r-start').value)) $('r-end').value = iso(plus(parse($('r-start').value), n - 1)); };
$('r-end').oninput = () => { if (isDate($('r-end').value) && isDate($('r-start').value)) { const n = gap($('r-start').value, $('r-end').value) + 1; $('r-days').value = n > 0 ? n : ''; } };
$('rf').onsubmit = ev => {
  ev.preventDefault(); const start = $('r-start').value, on = toInt($('r-on').value), off = toInt($('r-offd').value), end = $('r-end').value;
  if (rk && !isDate(start)) return fail('r-err', tr('Выбери первый день вахты.'));
  if (rk === 'cyc' && !(on >= 1 && on <= 365 && off >= 1 && off <= 365)) return fail('r-err', tr('Впиши, сколько дней на вахте и дома.'));
  if (rk === 'once' && !(isDate(end) && end >= start)) return fail('r-err', tr('Впиши число дней или последний день.'));
  S.rot = !rk ? null : rk === 'cyc' ? { start, on, off } : { start, end }; $('rd').close(); save();
};

/* ---------- одометр ---------- */
let odMode = '', odSure = 0;
const byCash = () => ['taxi', 'courier'].includes(S.role);
const startCash = () => { const x = $('o-cash').value.trim(), v = toNum(x || 0); return odMode !== 'start' || !byCash() || !x ? null : v >= 0 && v <= 1e9 ? v : NaN; };
const begin = (odo, cash = null) => { S.timer = { start: Date.now(), off: 0, hold: 0, odo, own: 0, pOdo: 0, cash }; save(); };
const resume = () => { const t = S.timer; t.off += Date.now() - t.hold; t.hold = 0; t.pOdo = 0; save(); };
function drawOdo() {
  const start = odMode === 'start'; $('o-carbox').hidden = !start || S.cars.length < 2;
  if (start) seg('o-cars', S.cars.map(c => [c.id, esc(carName(c))]), S.carId, 'ocar');
  const o = odMode === 'set' ? 0 : S.odo; $('o-last').innerHTML = o ? T`<button type="button" data-a="olast">Как в прошлый раз: ${kmNum(o)}</button>` : '';
}
function openOdo(m) {
  odMode = m; odSure = 0;
  $('ot').textContent = m === 'set' ? tr('Обновить пробег') : m === 'start' ? tr('Начало работы') : m === 'pause' ? tr('Пробег на паузе') : tr('Снова за работу');
  $('o-go').textContent = m === 'start' ? tr('Начать') : m === 'pause' || m === 'set' ? tr('Записать') : tr('Продолжить');
  $('o-skip').hidden = m === 'pause' || m === 'set'; $('o-skip').textContent = m === 'start' ? tr('Начать без пробега') : tr('Личных поездок не было');
  $('o-odobox').hidden = m === 'start' && !S.car; if (m === 'start' && !S.car) $('o-skip').hidden = true;
  $('o-cashbox').hidden = m !== 'start' || !byCash(); $('o-cash').value = ''; $('o-cashlab').textContent = tr('Сколько налички с собой, ') + S.cur;
  drawOdo();
  $('o-v').value = ''; $('o-err').hidden = true; $('od').showModal(); $(m === 'start' && !S.car ? 'o-cash' : 'o-v').focus();
}
$('o-cash').oninput = $('o-v').oninput = () => { odSure = 0; $('o-err').hidden = true; };
$('of').onsubmit = ev => {
  ev.preventDefault();
  const v = toInt($('o-v').value), t = S.timer, cash = startCash();
  if (Number.isNaN(cash)) return fail('o-err', tr('Проверь сумму налички.'));
  if (odMode === 'start' && !S.car) { $('od').close(); return begin(0, cash); }
  if (!(v > 0)) return fail('o-err', tr('Впиши пробег цифрами, например 125400.'));
  if (odMode === 'set') {
    const c = carOf(viewCar); if (!c) return;
    if (v < odoOf(c) && !odSure) { odSure = 1; return fail('o-err', T`Меньше прошлого, ${kmNum(odoOf(c))}. Если всё верно, нажми ещё раз.`); }
    setOdo(c, v); $('od').close(); return save();
  }
  if (odMode !== 'start' && t.odo && v < (odMode === 'resume' ? t.pOdo : t.odo + t.own)) return fail('o-err', T`Не может быть меньше ${kmNum(odMode === 'resume' ? t.pOdo : t.odo + t.own)}.`);
  if (odMode === 'start' && v < S.odo && !odSure) { odSure = 1; return fail('o-err', T`Меньше прошлого, ${kmNum(S.odo)}. Если всё верно, нажми ещё раз.`); }
  S.odo = v; $('od').close();
  if (odMode === 'start') begin(v, cash); else if (odMode === 'pause') { t.pOdo = v; save(); } else { t.own += v - t.pOdo; resume(); }
};

/* ---------- заправка и ремонт ---------- */
let cr = null;
function drawCr() {
  $('c-carbox').hidden = !S.cars.length || S.cars.length < 2 && !!carOf(cr.car); seg('c-cars', S.cars.map(c => [c.id, esc(carName(c))]), cr.car, 'ccar'); { const c = carOf(cr.car); $('c-odo').placeholder = c && odoOf(c) || ''; }
  seg('c-cats', fixFor(carOf(cr.car), cr.cat).map(x => [x, tr(x)]), cr.cat, 'ccat'); seg('c-full', [['1', tr('До полного')], ['', tr('Не полный')]], cr.full ? '1' : '', 'cfull');
}
function fillNext() { const c = carOf(cr.car), e = c && lastDone(c)[partKey({ cat: cr.cat, note: $('c-part').value.trim() })]; $('c-next').value = e && e.next || ''; $('c-nextm').value = e && e.nextM || ''; }
function openCar(e) {
  if (!S.cars.length && !e.quick) return openVeh();
  cr = { ...e }; if (!e.id || !e.car) cr.car = carOf(viewCar) ? viewCar : S.carId; const f = e.kind === 'fuel';
  $('ct').textContent = f ? tr('Заправка') : tr('Ремонт'); $('c-fix').hidden = f; $('c-placebox').hidden = f; $('c-fuel').hidden = !f;
  $('c-sumlab').textContent = tr('Сумма, ') + S.cur; document.querySelectorAll('.c').forEach(x => { x.textContent = S.cur; });
  $('c-part').value = f ? '' : e.note || ''; $('c-sum').value = comma(e.sum); $('c-l').value = comma(e.l);
  $('c-p').value = e.l && e.sum ? comma(Math.round(e.sum / e.l * 100) / 100) : (!e.id || e.quick) && S.fuel ? comma(S.fuel.p) : ''; if (f && e.sum && !e.l) $('c-sum').oninput();
  $('c-odo').value = e.odo || ''; $('c-place').value = e.place || '';
  $('c-nextbox').hidden = f; if (e.id) { $('c-next').value = e.next || ''; $('c-nextm').value = e.nextM || ''; } else fillNext(); $('c-paidbox').hidden = !useCash(); cr.paid = e.cash ? '1' : ''; seg('c-paid', PAID, cr.paid, 'cpaid'); $('c-frombox').hidden = !S.jars.length;
  $('c-date').value = e.date || today(); srcInit(cr); drawSrc('c', cr, 'cfrom'); $('c-date').max = today(); $('c-del').hidden = !e.id; $('c-err').hidden = true;
  if (e.id) ed = { id: e.id };
  drawCr(); $('cd').showModal(); if (!e.id && f) $('c-sum').focus();
}
{ const g = id => toNum($(id).value || 0), r2 = v => comma(Math.round(v * 100) / 100);
  $('c-sum').oninput = $('c-p').oninput = () => { if (cr.kind === 'fuel' && g('c-sum') > 0 && g('c-p') > 0) $('c-l').value = r2(g('c-sum') / g('c-p')); };
  $('c-l').oninput = () => { if (g('c-sum') > 0 && g('c-l') > 0) $('c-p').value = r2(g('c-sum') / g('c-l')); }; }
$('cf').addEventListener('input', () => { $('c-err').hidden = true; });
$('cf').onsubmit = ev => {
  ev.preventDefault();
  const f = cr.kind === 'fuel', sum = toNum($('c-sum').value || 0), l = f ? toNum($('c-l').value || 0) : 0, odo = toInt($('c-odo').value), date = $('c-date').value;
  if (!(sum > 0 && sum <= 1e9)) return fail('c-err', tr('Впиши сумму.'));
  if (!(l >= 0 && l <= 1000)) return fail('c-err', tr('Проверь литры.'));
  const next = f ? 0 : toInt($('c-next').value);
  if (!(next >= 0)) return fail('c-err', tr('Интервал должен быть числом.'));
  const nextM = f ? 0 : toInt($('c-nextm').value);
  if (!(nextM >= 0 && nextM <= 240)) return fail('c-err', tr('Интервал должен быть числом.'));
  if (next && !odo) return fail('c-err', tr('Для напоминания нужен пробег.'));
  if (!(odo >= 0)) return fail('c-err', tr('Пробег должен быть числом.'));
  if (!isDate(date) || date > today()) return fail('c-err', tr('Выбери дату не позже сегодняшней.'));
  const src = srcOut('c', cr); if (typeof src === 'string') return fail('c-err', src);
  // Заправку можно записать и без машины в автопарке: она появится сама
  if (f && !S.cars.length) { const c = { id: newId(), odo: 0, rem: [], type: 'car', own: 'own', name: tr('Моя машина') }; S.cars.push(c); S.carId = c.id; }
  if (!carOf(cr.car)) cr.car = S.carId;
  const old = S.items.find(e => e.id === cr.id), oldCar = old && old.car, veh = carOf(cr.car), e = { type: 'out', kind: cr.kind, sum: Math.round(sum * 100) / 100, min: 0, date, l, full: f && !!cr.full, odo, cat: cr.cat || 'Другое', note: f ? tr('Топливо') : $('c-part').value.trim(), place: f ? '' : $('c-place').value.trim(), next, nextM, car: cr.car || '', ...src, cash: cr.paid ? Math.round(sum * 100) / 100 : 0 };
  e.short = shortOf(e, old);
  if (old) Object.assign(old, e); else S.items.push({ id: newId(), at: Date.now(), ...e });
  if (veh && odo > odoOf(veh)) setOdo(veh, odo);
  if (f) { learnFuel(cr.car); if (oldCar && oldCar !== cr.car) learnFuel(oldCar); }
  $('cd').close(); save();
};

/* ---------- наличка ---------- */
let cs = null;
const cashSum = (c, k) => NOTES[c.cur].reduce((a, v) => a + v * (k === 'out' ? c.n[v] - c.keep[v] : c[k][v]), 0) + (k === 'out' ? 0 : c.coins);
const cashMoney = (c, k) => num(cashSum(c, k)) + '\u00a0' + c.cur;
function drawCash() {
  const c = S.cash[today()]; $('cashbox').hidden = !c; $('cashbtn').textContent = tr('Наличка');
  if (!c) return;
  const out = cashSum(c, 'out'), l = NOTES[c.cur].filter(v => c.n[v] > c.keep[v]).reverse().map(v => `${num(v)} × ${c.n[v] - c.keep[v]}`).join(', ');
  $('cashbox').innerHTML = !out || c.done ? T`<button data-a="cash"><b>На размен ${cashMoney(c, 'keep')}</b><span>${out ? T`В терминал внесено ${cashMoney(c, 'out')}` : tr('В терминал вносить нечего')}${cashDiff(c)}</span></button>`
    : T`<button data-a="cash"><b>В терминал ${cashMoney(c, 'out')}</b><span>${l}<br>На размен ${cashMoney(c, 'keep')}${cashDiff(c)}</span></button><button class="ok" data-a="cashdone">Внесено</button>`;
}
// Прошлый размен повторяем, а в первый раз оставляем мелкие купюры
function suggest() {
  const prev = Object.keys(S.cash).filter(k => k < today() && S.cash[k].cur === cs.cur).sort().pop(), nn = NOTES[cs.cur], p = prev && cashSum(S.cash[prev], 'keep') ? S.cash[prev].keep : null;
  nn.forEach((v, i) => { cs.keep[v] = Math.min(cs.n[v], p ? p[v] : i < nn.length / 2 ? cs.n[v] : 0); });
}
// С чего считать: размен прошлого раза. Дальше плюс наличные доходы, минус траты наличными
function cashBase() {
  const t = today(), c = S.cash[t], ok = c && c.cur === S.cur;
  if (ok && c.done) return { sum: cashSum(c, 'keep'), at: c.at, date: t };
  if (ok) return c.base;
  const k = Object.keys(S.cash).filter(x => x < t && S.cash[x].cur === S.cur).sort().pop();
  return k ? { sum: cashSum(S.cash[k], 'keep'), at: S.cash[k].at, date: k } : null;
}
function cashFlow(b) {
  const l = S.items.filter(e => e.cash && (e.date > b.date || (e.date === b.date && b.at && e.at > b.at))), s = t => l.reduce((a, e) => a + (e.type === t ? e.cash : 0), 0);
  return { in: s('in'), out: s('out'), n: l.length, exp: Math.round((b.sum + s('in') - s('out')) * 100) / 100 };
}
const diffText = d => Math.abs(d) < .01 ? tr('касса сходится') : d < 0 ? tr('не хватает ') + money(-d) : tr('лишних ') + money(d);
const cashDiff = c => c.exp === null || c.exp === undefined ? '' : `, ${diffText(cashSum(c, 'n') - c.exp)}`;
function openCash() {
  const c = S.cash[today()], same = c && c.cur === S.cur, base = cashBase(), dep = same ? c.dep + (c.done ? cashSum(c, 'out') : 0) : 0;
  cs = { step: 1, cur: S.cur, n: {}, keep: {}, coins: same ? c.coins : 0, old: same, base, dep, flow: base ? cashFlow(base) : null };
  for (const v of NOTES[S.cur]) { cs.n[v] = same ? c.done ? c.keep[v] : c.n[v] : 0; cs.keep[v] = same ? c.keep[v] : 0; }
  drawCs(); $('cash').showModal();
}
const prevKeep = () => { const k = Object.keys(S.cash).filter(x => x < today() && S.cash[x].cur === cs.cur).sort().pop(); return k ? cashMoney(S.cash[k], 'keep') : ''; };
function drawCs() {
  const sv = cs.flow && cs.flow.n, one = cs.step === 1, head = t => T`<div class="head"><h2 id="ht">${t}</h2><button class="ico" data-a="close" aria-label="Закрыть"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
  const row = v => T`<div class="cr"><b>${num(v)}</b><button data-a="step" data-v="${v}" data-d="-1" aria-label="Меньше купюр по ${v}">−</button><input id="q-${v}" data-v="${v}" inputmode="numeric" maxlength="4" placeholder="0" aria-label="${one ? tr('Купюр') : tr('Оставить купюр')} по ${v}"><button data-a="step" data-v="${v}" data-d="1" aria-label="Больше купюр по ${v}">+</button><span id="r-${v}"></span></div>`;
  $('cash-in').innerHTML = one ? head(tr('Наличка на руках')) + T`<div class="duo" ${sv ? '' : 'style="grid-template-columns:1fr"'}><div><span>Всего</span><b id="h-a"></b></div>${sv ? T`<div><span>Должно быть</span><b>${money(cs.flow.exp)}</b></div>` : ''}</div>${sv ? T`<p id="h-d" style="font-weight:600"></p><p class="lab" style="margin-top:4px">Размен ${money(cs.base.sum)}, пришло ${money(cs.flow.in)}, потрачено ${money(cs.flow.out)}</p>` : tr('<p class="lab" style="margin-top:0">Чтобы сверять кассу, отмечай в доходах и расходах, сколько было наличными.</p>')}${NOTES[cs.cur].map(row).join('')}<label for="q-coins">Мелочь, ${cs.cur}</label><input id="q-coins" inputmode="decimal" maxlength="7" placeholder="0">${!sv && prevKeep() ? T`<p class="lab">В прошлый раз на размен осталось ${prevKeep()}</p>` : ''}<p class="err" id="h-err" role="alert" hidden></p><button class="go" data-a="cnext">Сохранить</button>`
    : head(tr('Что оставить на размен')) + T`<div class="duo"><div><span>На размен</span><b id="h-a"></b></div><div><span>В терминал</span><b id="h-b"></b></div></div>${NOTES[cs.cur].filter(v => cs.n[v]).map(row).join('')}${cs.coins ? T`<p class="lab">Мелочь ${num(cs.coins)} ${cs.cur} остаётся на размен.</p>` : ''}<div class="chips"><button data-a="smallkeep">Предложить размен</button><button data-a="allout">Всё в терминал</button></div><button class="go" data-a="csave">Готово</button><button class="text" data-a="cback">Назад к подсчёту</button>`;
  for (const v of NOTES[cs.cur]) if ($('q-' + v)) $('q-' + v).value = (one ? cs.n : cs.keep)[v] || '';
  if (one) $('q-coins').value = comma(cs.coins);
  numCs(); $('cash').scrollTop = 0;
}
function numCs() {
  const one = cs.step === 1;
  for (const v of NOTES[cs.cur]) { const r = $('r-' + v); if (!r) continue; if (one) r.textContent = cs.n[v] ? num(v * cs.n[v]) : ''; else r.innerHTML = T`${cs.n[v] - cs.keep[v]}<small>в терминал</small>`; }
  $('h-a').textContent = cashMoney(cs, one ? 'n' : 'keep'); if ($('h-d')) { const s = diffText(cashSum(cs, 'n') - cs.flow.exp); $('h-d').textContent = cashSum(cs, 'n') ? s[0].toUpperCase() + s.slice(1) : tr('Впиши купюры, и разница посчитается'); }
  if (!one) $('h-b').textContent = cashMoney(cs, 'out');
}
function setCs(v, q, input) {
  const one = cs.step === 1, x = Math.max(0, Math.min(one ? 9999 : cs.n[v], Math.round(q) || 0));
  (one ? cs.n : cs.keep)[v] = x; if (!input || x !== q) $('q-' + v).value = x || ''; numCs();
}
const stepCash = b => { const v = b.dataset.v; setCs(v, (cs.step === 1 ? cs.n : cs.keep)[v] + +b.dataset.d); };
$('cash-in').addEventListener('input', ev => {
  const t = ev.target; if (cs.step === 1) $('h-err').hidden = true;
  if (t.id === 'q-coins') { const v = toNum(t.value || 0); cs.coins = v >= 0 && v <= 1e6 ? Math.round(v * 100) / 100 : 0; numCs(); } else setCs(t.dataset.v, Number(t.value.replace(/\D/g, '')), true);
});
function cashNext() {
  if (!cashSum(cs, 'n')) return fail('h-err', tr('Впиши, сколько каких купюр.'));
  if (cs.old) for (const v in cs.keep) cs.keep[v] = Math.min(cs.keep[v], cs.n[v]); else suggest();
  cs.old = true; cs.step = 2; drawCs();
}

/* ---------- цель ---------- */
let gd = null;
const seg = (id, list, v, a) => { $(id).innerHTML = list.map(x => `<button type="button" data-a="${a}" data-v="${x[0]}" aria-pressed="${x[0] === v}">${x[1]}</button>`).join(''); };
function drawGd() {
  seg('g-kind', [['earn', tr('Заработать')], ['save', tr('Отложить')]], gd.kind, 'gkind');
  seg('g-per', gd.kind === 'save' ? [...PERS, ['once', tr('На мечту')]] : PERS, gd.per, 'gper');
  seg('g-off', [['', tr('Работает')], ['1', tr('На паузе')]], gd.off ? '1' : '', 'goff');
  $('g-once').hidden = gd.per !== 'once';
  $('g-lab').textContent = (gd.per === 'once' ? tr('Сколько нужно всего, ') : tr('Сколько, ')) + S.cur;
}
function openGoal(g) {
  gd = { ...g }; $('gt').textContent = g.id ? tr('Цель') : tr('Новая цель');
  const c = v => v ? String(v).replace('.', ',') : '';
  $('g-sum').value = c(g.sum); $('g-name').value = g.name || ''; $('g-have').value = c(g.have); $('g-due').value = g.due || '';
  $('g-del').hidden = !g.id; $('g-err').hidden = true; drawGd(); $('gd').showModal();
  if (!g.id) $('g-sum').focus();
}
$('gf').addEventListener('input', () => { $('g-err').hidden = true; });
$('gf').onsubmit = ev => {
  ev.preventDefault();
  const sum = toNum($('g-sum').value || 0), have = toNum($('g-have').value || 0), once = gd.per === 'once';
  if (!(sum > 0 && sum <= 1e9)) return fail('g-err', tr('Впиши сумму цели, например 5000.'));
  if (once && !(have >= 0 && have <= 1e9)) return fail('g-err', tr('Проверь, сколько уже есть.'));
  const g = { id: gd.id || newId(), kind: gd.kind, per: gd.per, sum, name: once ? $('g-name').value.trim() : '', have: once ? have : 0, due: once ? $('g-due').value : '', off: !!gd.off };
  // На один период одна цель каждого вида: новая заменяет старую
  const i = S.goals.findIndex(x => x.id === g.id);
  if (i < 0) S.goals.push(g); else S.goals[i] = g;
  S.goals = S.goals.filter(x => x === g || once || x.kind !== g.kind || x.per !== g.per);
  $('gd').close(); save();
};

/* ---------- настройка банки ---------- */
let jd = null;
const comma = v => v ? String(v).replace('.', ',') : '';
function drawJd() {
  const dl = jd.per && !jd.soft && toNum($('j-cap').value || 0) > 0;
  seg('j-per', [['', tr('Без срока')], ['week', tr('Каждую неделю')], ['month', tr('Каждый месяц')], ['date', tr('Обязательно к дате')], ['want', tr('Хочу к дате')]], jd.soft ? 'want' : jd.per, 'jper');
  seg('j-wd', WD.map((x, i) => [String(i), x]), String(jd.day), 'jwd');
  $('j-wdbox').hidden = jd.per !== 'week'; $('j-mdbox').hidden = jd.per !== 'month'; $('j-dbox').hidden = jd.per !== 'date';
  $('j-share').hidden = !!dl; $('j-keepbox').hidden = !!dl || jd.mode === 'pct';
  $('j-caplab').textContent = jd.per ? tr('Сколько нужно, ') + S.cur : tr('Хватит, когда будет');
  $('j-cap').placeholder = jd.per ? tr('Сколько выйдет') : tr('Без предела');
  $('j-perhint').textContent = !jd.per ? tr('Для долга впиши справа всю сумму: когда соберётся, банка остановится.') : jd.soft ? tr('Копит понемногу из того, что останется после обязательных, и покажет, успеваешь ли ты. Чтобы шло быстрее, выбери «Больше».') : jd.per === 'date' ? tr('К этому дню банка должна быть полной. Если времени мало, остальные подождут.') : tr('После этого дня банка начнёт с нуля. Чем ближе срок, тем больше денег идёт сюда, а накопления ждут.');
  seg('j-off', [['', tr('Работает')], ['1', tr('На паузе')]], jd.off ? '1' : '', 'joff');
  seg('j-keep', [['', tr('Подождёт')], ['1', tr('Не останавливать')]], jd.keep ? '1' : '', 'jkeep');
  seg('j-mode', [['1', tr('Меньше')], ['2', tr('Обычно')], ['3', tr('Больше')], ['pct', tr('Свой %')]], jd.mode === 'pct' ? 'pct' : String(jd.w), 'jmode');
  seg('j-cur', [...new Set([S.cur, '$', '€'])].map(c => [c, c]), jd.cur || S.cur, 'jcur');
  seg('j-goal', [['', tr('Нет')], ['any', tr('Да')], ...S.goals.filter(g => g.per === 'once').map(g => [g.id, tr('На: ') + esc(g.name || tr('Накопить'))])], jd.goal, 'jgoal');
  $('j-v').hidden = jd.mode !== 'pct'; { const f = jd.cur && jd.cur !== S.cur, a = f ? autoRate(jd.cur) : 0; $('j-ratebox').hidden = !f; $('j-rauto').hidden = $('j-rinfo').hidden = !a; $('j-ratein').hidden = !!a && !jd.own; if (a) { seg('j-rauto', [['', tr('Курс сам')], ['1', tr('Свой курс')]], jd.own ? '1' : '', 'jrown'); $('j-rinfo').textContent = rateText(jd.cur, a); if (!jd.own) $('j-rate').value = comma(a); } }
  $('j-ratelab').textContent = T`Сколько ${S.cur} стоит 1 ${jd.cur}`;
  $('j-hint').textContent = jd.mode === 'pct' ? tr('Процент от всего заработка за день, например комиссия.') : T`Около ${pctOf(jd)}% того, что останется после топлива и банок со сроком.`;
  document.querySelectorAll('.c').forEach(x => { x.textContent = S.cur; });
}
function openJar(j) {
  jd = { mode: 'auto', w: 2, per: '', day: 0, due: '', keep: false, cur: '', goal: '', ...j }; if (jd.goal && jd.goal !== 'any' && !S.goals.some(g => g.id === jd.goal)) jd.goal = 'any';
  $('jt').textContent = j.id ? tr('Банка') : tr('Новая банка');
  $('j-name').value = j.name || ''; $('j-v').value = comma(j.v); $('j-rate').value = comma(j.rate); jd.had = j.id ? comma(Math.round(held(j, today()) * 100) / 100) : ''; $('j-have').value = jd.had; $('j-md').value = jd.per === 'month' && jd.day ? jd.day : ''; $('j-due').value = jd.due; $('j-due').min = today(); $('j-cap').value = comma(j.cap);
  $('j-names').hidden = !!j.id; $('j-names').innerHTML = START.map(x => x[0]).map(n => `<button type="button" data-a="jname" data-v="${n}">${n}</button>`).join('');
  $('j-del').hidden = !j.id; $('j-up').hidden = !j.id || S.jars[0].id === j.id; $('j-err').hidden = true;
  drawJd(); $('jd').showModal();
}
$('jf').addEventListener('input', () => { $('j-err').hidden = true; });
$('j-cap').oninput = drawJd;
$('jf').onsubmit = ev => {
  ev.preventDefault();
  const n = id => toNum($(id).value || 0), name = $('j-name').value.trim(), v = n('j-v'), have = n('j-have'), cap = n('j-cap'), foreign = jd.cur && jd.cur !== S.cur, rate = foreign ? n('j-rate') : 0;
  if (!name) return fail('j-err', tr('Впиши название банки.'));
  const md = Number($('j-md').value), due = $('j-due').value;
  if (jd.per === 'month' && !(Number.isInteger(md) && md >= 1 && md <= 31)) return fail('j-err', tr('Впиши число месяца от 1 до 31.'));
  if (jd.per === 'date' && !isDate(due)) return fail('j-err', tr('Выбери дату.'));
  if (jd.per === 'date' && !(cap > 0)) return fail('j-err', tr('Впиши, сколько нужно собрать.'));
  const dl = jd.per && cap > 0 && !jd.soft;
  if (!dl && jd.mode === 'pct' && !(v > 0 && v <= 100)) return fail('j-err', tr('Процент должен быть от 1 до 100.'));
  if (!(have >= 0 && cap >= 0 && have <= 1e9 && cap <= 1e9)) return fail('j-err', tr('Проверь суммы внизу.'));
  if (foreign && !(rate > 0 && rate <= 1e6)) return fail('j-err', tr('Впиши курс, например 42,5.'));
  const j = { id: jd.id || newId(), name, mode: dl ? 'auto' : jd.mode, v: !dl && jd.mode === 'pct' ? v : 0, w: jd.w, have: jd.have || 0, haveAt: jd.haveAt || '',
    per: jd.per, day: jd.per === 'month' ? md : jd.per === 'week' ? jd.day : 0, due: jd.per === 'date' ? due : '', keep: jd.keep, soft: jd.per === 'date' && !!jd.soft, off: !!jd.off, cap, cur: foreign ? jd.cur : '', rate, own: foreign && !!jd.own, goal: jd.goal };
  // В поле всё, что лежит в банке; отмеченные переводы уже посчитаны отдельно
  if ($('j-have').value !== jd.had) { j.have = have - ticked(j, today()) + taken(j, today()) + (j.cap ? 0 : spent(j, today())); j.haveAt = today(); }
  const i = S.jars.findIndex(x => x.id === j.id); if (i < 0) S.jars.push(j); else S.jars[i] = j;
  $('jd').close(); save();
};
let fa = '';
function drawFa() {
  const l = Object.keys(FUELS).filter(k => autoFuel(k)), p = autoFuel(fa); if (!p) fa = '';
  $('f-autobox').hidden = !l.length; seg('f-auto', [['', tr('Своя цена')], ...l.map(k => [k, fuelName(k)])], fa, 'fauto');
  $('f-pbox').hidden = !!p; if (p) $('f-p').value = comma(p);
  $('f-info').hidden = !p; $('f-info').innerHTML = p ? T`${num(p)} ₴ за литр, средняя по Украине${S.rates.fuelDate ? ', ' + short3(S.rates.fuelDate) : ''}. На твоей заправке может отличаться. Источник: <a href="https://www.minfin.com.ua" target="_blank" rel="noopener noreferrer" style="color:var(--link)">minfin.com.ua</a>` : '';
}
$('ff').addEventListener('input', () => { $('f-err').hidden = true; });
$('ff').onsubmit = ev => {
  ev.preventDefault();
  const l = toNum($('f-l').value || 0), p = toNum($('f-p').value || 0);
  if (!(l > 0 && l <= 100 && p > 0 && p <= 1e6)) return fail('f-err', tr('Впиши расход и цену, например 8 и 60.'));
  S.fuel = { l, p }; S.fauto = fa; S.car = true;
  for (const k of new Set([today(), jDate])) if (S.km[k]) S.km[k].cost = kmCost(S.km[k].km); // прошлые дни остаются по старой цене
  $('fd').close(); save();
};
$('j-km').oninput = () => {
  const v = toNum($('j-km').value || 0); if (!(v >= 0 && v <= 5000)) return;
  if (v) S.km[jDate] = { km: v, cost: kmCost(v) }; else delete S.km[jDate];
  save();
};
const moveDay = n => { $('j-km').blur(); jDate = iso(plus(parse(jDate), n)); render(); };

/* ---------- всплывашка с отменой ---------- */
let undo = null, tt;
function toast(text, back) {
  undo = back || null; clearTimeout(tt);
  $('toast').textContent = text;
  if (back) { const b = document.createElement('button'); b.textContent = tr('Вернуть'); b.dataset.a = 'undo'; $('toast').append(b); }
  $('toast').hidden = false; tt = setTimeout(() => { $('toast').hidden = true; }, back ? 6000 : 3000);
}
async function copy(text, ok) {
  try { await navigator.clipboard.writeText(text); toast(ok); }
  catch (e) { toast(tr('Не получилось скопировать')); }
}
const drawCur = () => { $('s-cur').innerHTML = CURS.map(c => `<button data-a="cur" data-c="${c}" aria-pressed="${c === S.cur}">${c}</button>`).join(''); };
function drawPay() {
  const p = S.pay || { mode: 'mix' }, r = hourRate();
  seg('s-mode', MODES, p.mode, 'mode'); seg('s-week', WEEKS, p.week, 'week');
  $('s-pay').hidden = p.mode === 'mix'; $('s-gr').hidden = p.mode !== 'month';
  $('s-plab').textContent = (p.mode === 'hour' ? tr('За час, ') : tr('За месяц, ')) + S.cur;
  $('s-info').textContent = r ? T`Час работы стоит ${whole(r)}. Доход считается сам по времени, поэтому саму зарплату записывать не нужно.` : tr('Впиши сумму, и доход будет считаться сам, пока ты работаешь.');
}
const setMode = m => { S.pay = { sum: 0, hours: 8, week: '5', ...S.pay, mode: m }; if (S.pay.was !== m) S.pay.sum = 0; S.pay.was = m; $('s-rate').value = S.pay.sum || ''; save(); drawPay(); };
let wipeAsk = 0;

/* ---------- нажатия ---------- */
const act = {
  start() { if (S.car || byCash()) openOdo('start'); else begin(0); },
  podo() { openOdo('pause'); },
  olast() { $('o-v').value = S.odo; $('o-err').hidden = true; },
  oskip() { const c = startCash(); if (Number.isNaN(c)) return fail('o-err', tr('Проверь сумму налички.')); $('od').close(); if (odMode === 'start') begin(0, c); else { S.timer.pOdo = 0; resume(); } },
  pause() {
    const t = S.timer; if (!t) return;
    if (t.hold && t.pOdo) openOdo('resume'); else if (t.hold) resume(); else { t.hold = Date.now(); save(); }
  },
  finish() { openEntry({ finish: true, type: 'in', min: Math.round(elapsed() / 6e4), date: iso(new Date(S.timer.start)) }); },
  drop() { const t = S.timer; S.timer = null; $('entry').close(); save(); toast(tr('Таймер сброшен'), () => { S.timer = t; }); },
  add(b) { openEntry({ type: b.dataset.t, date: b.dataset.d, goal: b.dataset.g }); },
  into(b) { ed.goal = b.dataset.g; chips(); },
  usual() {
    const e = { id: newId(), type: 'in', date: today(), sum: Math.round(hourRate() * S.pay.hours), min: Math.round(S.pay.hours * 60), note: tr('Рабочий день'), goal: '', at: Date.now() };
    S.items.push(e); save(); toast(tr('День записан'), () => { S.items = S.items.filter(x => x.id !== e.id); });
  },
  hero() { openGoal(heroGoal() || { kind: 'earn', per: 'day' }); },
  goal(b) { const g = S.goals.find(x => x.id === b.dataset.id); if (g) openGoal(g); },
  newgoal(b) { openGoal({ kind: b.dataset.k, per: b.dataset.p }); },
  gkind(b) { gd.kind = b.dataset.v; if (gd.kind === 'earn' && gd.per === 'once') gd.per = 'month'; drawGd(); },
  goff(b) { gd.off = !!b.dataset.v; drawGd(); },
  gper(b) { gd.per = b.dataset.v; drawGd(); },
  gdel() { const g = S.goals.find(x => x.id === gd.id); S.goals = S.goals.filter(x => x !== g); $('gd').close(); save(); toast(tr('Цель удалена'), () => S.goals.push(g)); },
  who(b) {
    const r = b.dataset.v; setRole(r); if (S.car === null && ['taxi', 'office', 'rot'].includes(r)) S.car = r === 'taxi';
    setMode(r === 'office' ? 'month' : 'mix');
    if (r === 'office') act.settings(); else if (r === 'rot') openRot(); else if (r === 'taxi' && !S.fuel) act.fuel();
  },
  mode(b) { setMode(b.dataset.v); },
  week(b) { S.pay.week = b.dataset.v; save(); drawPay(); },
  async refresh() {
    if (!navigator.onLine) return toast(tr('Нет интернета, попробуй позже'));
    try { for (const g of await navigator.serviceWorker.getRegistrations()) await g.unregister(); for (const k of await caches.keys()) await caches.delete(k); } catch (e) { /* обновим обычной загрузкой */ }
    location.replace(location.pathname + '?v=' + Date.now());
  },
  edit(b) { const e = S.items.find(x => x.id === b.dataset.id); if (!e) return; if (e.wd) return openWd(e);
    if (e.jar) { if ($('day').open) $('day').close(); jDate = e.date; if (tab === 'jars') render(); else location.hash = 'jars'; }
    else if (e.kind) openCar(e); else openEntry({ ...e }); },
  innext() { slide++; drawIntro(); }, inlang(b) { pickLang(b.dataset.v); drawIntro(); },
  inrole(b) {
    const r = b.dataset.v; setRole(r); if (S.car === null && ['taxi', 'office', 'rot'].includes(r)) S.car = r === 'taxi';
    if (!S.pay) setMode(r === 'office' ? 'month' : 'mix');
    $('intro').close(); save();
  },
  steprole() { openIntro(SLIDES().length - 1); }, stepin() { openEntry({ type: 'in' }); }, stepsoff() { S.guide.steps = true; save(); toast(tr('Подсказка скрыта. Справка – под знаком вопроса'), () => { S.guide.steps = false; }); },
  hintok() { S.guide.seen.push(tab); save(); },
  help(b) { helpAt = b.dataset.v || ''; if ($('set').open) $('set').close(); if (tab === 'help') route(); else location.hash = 'help'; },
  goto(b) { if (b.dataset.v === 'set') act.settings(); else location.hash = b.dataset.v; },
  reintro() { S.guide.steps = false; S.guide.seen = []; save(); openIntro(0); },
  topay() { location.hash = 'pay'; }, totips() { location.hash = 'tips'; }, wd() { openWd(); },
  swap() { $('x-sum').value = $('x-got').value = ''; $('x-err').hidden = true; for (const [a, b] of [['x-lab', tr('Сколько стоил заказ, ')], ['x-lab2', tr('Сколько пришло на карту, ')]]) $(a).textContent = b + S.cur; drawSwap(); $('xd').showModal(); $('x-sum').focus(); },
  swdel(b) { S.swaps = S.swaps.filter(x => x.id !== b.dataset.id); save(); drawSwap(); },
  wdel() { const e = S.items.find(x => x.id === wdId); S.items = S.items.filter(x => x !== e); $('wd').close(); save(); toast(tr('Запись удалена'), () => { S.items.push(e); }); }, tipadd(b) { addTip(+b.dataset.v); }, tiphow(b) { tipCard = !!b.dataset.v; const v = $('t-sum').value; drawTips(); $('t-sum').value = v; }, newbill() { openBill({}); }, newdebt() { openDebt({}); },
  bill(b) { openBill(S.bills.find(x => x.id === b.dataset.id)); }, debt(b) { openDebt(S.debts.find(x => x.id === b.dataset.id)); },
  bper(b) { bd.per = b.dataset.v; drawBd(); }, bjar(b) { bd.jar = b.dataset.v; drawBd(); }, bvary(b) { bd.vary = !!b.dataset.v; drawBd(); }, bname(b) { $('b-name').value = b.dataset.v; if ([tr('Коммуналка'), tr('Свет'), tr('Газ'), tr('Вода')].includes(b.dataset.v)) bd.vary = true; drawBd(); },
  copyto() { copy($('e-to').textContent, tr('Скопировано')); },
  ddir(b) { dd.dir = b.dataset.v; drawDd(); }, unpay(b) { dd.pays.splice(+b.dataset.i, 1); drawDd(); },
  paybill(b) { const x = S.bills.find(y => y.id === b.dataset.id); openEntry({ type: 'out', sum: x.vary ? 0 : x.sum, note: x.name, from: x.jar, bill: x.id }); },
  paydebt(b) { const x = S.debts.find(y => y.id === b.dataset.id); openEntry({ type: x.dir === 'me' ? 'out' : 'back', sum: owed(x), note: x.dir === 'me' ? tr('Долг: ') + x.who : '', debt: x.id }); },
  bdel() { const i = S.bills.findIndex(x => x.id === bd.id), [b] = S.bills.splice(i, 1); $('bd').close(); save(); toast(tr('Платёж удалён'), () => S.bills.splice(i, 0, b)); },
  ddel() { const i = S.debts.findIndex(x => x.id === dd.id), [d] = S.debts.splice(i, 1); $('dd').close(); save(); toast(tr('Долг удалён'), () => S.debts.splice(i, 0, d)); },
  epaid(b) { ed.paid = b.dataset.v; drawPick(); }, cpaid(b) { cr.paid = b.dataset.v; seg('c-paid', PAID, cr.paid, 'cpaid'); },
  tocar() { location.hash = 'car'; }, veh(b) { location.hash = 'car/' + b.dataset.id; }, addcar() { openVeh(); }, editcar() { openVeh(carOf(viewCar)); },
  ktype(b) { kc.type = b.dataset.v; drawKd(); }, kown(b) { kc.own = b.dataset.v; drawKd(); }, setodo() { openOdo('set'); }, hist(b) { hist = b.dataset.v; render(); },
  kdel() {
    const i = S.cars.findIndex(x => x.id === kc.id), was = S.carId, odo = S.odo, fuel = S.fuel, c = S.cars[i]; c.odo = odoOf(c); c.l = litres(c);
    if (S.timer && was === c.id) return fail('k-err', tr('Сначала закончи работу на этой машине.'));
    S.cars.splice(i, 1); if (was === c.id) { const n = S.cars[0]; S.carId = n ? n.id : ''; S.odo = n ? n.odo : 0; if (n && n.l && S.fuel) S.fuel = { l: n.l, p: S.fuel.p }; }
    $('kd').close(); save(); location.hash = 'car'; toast(tr('Удалено. Траты остались в расходах'), () => { S.cars.splice(i, 0, c); S.carId = was; S.odo = odo; S.fuel = fuel; });
  },
  usecar() { useCar(viewCar); save(); }, ocar(b) { useCar(b.dataset.v); save(); odSure = 0; drawOdo(); }, ccar(b) { cr.car = b.dataset.v; if (!cr.id) fillNext(); drawCr(); },
  addrem() { openRem(); }, ncat(b) { nr.cat = b.dataset.v; drawNd(); },
  rem(b) { const r = carOf(viewCar).rem.find(x => x.id === b.dataset.id); if (r) openRem(r); else openCar(S.items.find(x => x.id === b.dataset.id)); },
  ndel() { const c = carOf(viewCar), r = c.rem.find(x => x.id === nr.id); c.rem = c.rem.filter(x => x !== r); $('nd').close(); save(); toast(tr('Напоминание удалено'), () => c.rem.push(r)); }, home() { location.hash = 'today'; },
  refuel() { openCar({ kind: 'fuel', full: true }); }, fix() { openCar({ kind: 'fix', cat: 'Масло и фильтры' }); },
  ccat(b) { cr.cat = b.dataset.v; if (!cr.id) fillNext(); drawCr(); },
  cfrom(b) { srcTap('c', cr, b.dataset.v, 'cfrom'); }, efrom(b) { srcTap('e', ed, b.dataset.v, 'efrom'); },
  cfromwhy(b) { cr.why = b.dataset.v; drawSrc('c', cr, 'cfrom'); }, efromwhy(b) { ed.why = b.dataset.v; drawSrc('e', ed, 'efrom'); },
  gas() { const v = toNum($('e-sum').value || 0), o = { kind: 'fuel', full: true, quick: true, id: ed.id, date: $('e-date').value, sum: v > 0 ? v : 0, cash: ed.paid ? 1 : 0, from: ed.pick.length === 1 ? ed.pick[0] : '' }; const s = ed; $('entry').close(); openCar(o); cr.pick = s.pick; cr.amt = s.amt; cr.why = s.why; drawSrc('c', cr, 'cfrom'); },
  svc(b) { const n = S.svcs[+b.dataset.v].name; ed.svc = ed.svc === n ? '' : n; drawPick(); },
  rent() { openEntry({ type: 'out', note: tr('Аренда авто') }); }, cargoal() { openGoal({ kind: 'save', per: 'once', name: tr('Своя машина') }); },
  lang(b) { pickLang(b.dataset.v); $('set').close(); act.settings(); },
  role(b) { setRole(b.dataset.v); save(); drawRole(); },
  rot() { openRot(); },
  rkind(b) { rk = b.dataset.v; drawRot(); }, rpre(b) { const [x, y] = b.dataset.v.split('/'); $('r-on').value = x; $('r-offd').value = y; },
  cur2(b) { const c = b.dataset.v; S.cur2 = c ? { c, rate: S.cur2 && S.cur2.c === c ? S.cur2.rate : 0 } : null; save(); $('s-r2').value = S.cur2 ? comma(S.cur2.rate) : ''; drawCur2(); }, r2own(b) { S.cur2.own = !!b.dataset.v; save(); $('s-r2').value = comma(S.cur2.rate); drawCur2(); }, jrown(b) { jd.own = !!b.dataset.v; drawJd(); }, fauto(b) { fa = b.dataset.v; drawFa(); }, nofee() { ed.nofee = true; feeInfo(); }, cfull(b) { cr.full = !!b.dataset.v; drawCr(); },
  iscar(b) { S.car = !!b.dataset.v; save(); seg('s-car', [['1', tr('Да')], ['', tr('Нет')]], S.car ? '1' : '', 'iscar'); if (S.car && !S.fuel && !$('set').open) act.fuel(); },
  cash() { openCash(); }, step(b) { stepCash(b); }, cnext() { cashNext(); }, cback() { cs.step = 1; drawCs(); },
  allout() { for (const v in cs.keep) cs.keep[v] = 0; drawCs(); }, smallkeep() { suggest(); drawCs(); },
  csave() { S.cash[today()] = { cur: cs.cur, n: cs.n, keep: cs.keep, coins: cs.coins, done: false, at: Date.now(), dep: cs.dep, base: cs.base, exp: cs.flow && cs.flow.n ? cs.flow.exp : null }; $('cash').close(); save(); },
  cashdone() { S.cash[today()].done = true; save(); toast(tr('Внесено в терминал'), () => { S.cash[today()].done = false; }); },
  tojars() { jDate = today(); location.hash = 'jars'; },
  newjar() { openJar({}); },
  jar(b) { const j = S.jars.find(x => x.id === b.dataset.id); if (j) openJar(j); },
  jname(b) { $('j-name').value = b.dataset.v; jd.w = START.find(x => x[0] === b.dataset.v)[1]; jd.keep = b.dataset.v === tr('Продукты'); if (b.dataset.v === tr('Аренда')) { jd.per = 'month'; jd.soft = false; } if (b.dataset.v === tr('Доллары')) { jd.cur = '$'; jd.goal = jd.goal || 'any'; } drawJd(); },
  jmode(b) { if (b.dataset.v === 'pct') jd.mode = 'pct'; else { jd.mode = 'auto'; jd.w = +b.dataset.v; } drawJd(); },
  jper(b) { jd.soft = b.dataset.v === 'want'; jd.per = jd.soft ? 'date' : b.dataset.v; if (jd.per === 'week' && jd.day > 6) jd.day = 6; drawJd(); }, jwd(b) { jd.day = +b.dataset.v; drawJd(); }, joff(b) { jd.off = !!b.dataset.v; drawJd(); }, jkeep(b) { jd.keep = !!b.dataset.v; drawJd(); },
  pick(b) { const v = b.dataset.v; if (!picks.delete(v)) picks.add(v); drawJars(); },
  begin() { for (const [name, w] of START) if (picks.has(name) && name !== tr('Аренда')) S.jars.push({ id: newId(), name, mode: 'auto', v: 0, w, have: 0, haveAt: '', cap: 0, per: '', day: 0, due: '', keep: name === tr('Продукты'), cur: '', rate: 0, goal: name === tr('Доллары') || name === tr('Запас') ? 'any' : '' }); save(); if (picks.has(tr('Аренда'))) openJar({ name: tr('Аренда'), per: 'month' }); }, jcur(b) { jd.cur = b.dataset.v; drawJd(); }, jgoal(b) { jd.goal = b.dataset.v; drawJd(); },
  jup() { const i = S.jars.findIndex(x => x.id === jd.id); if (i > 0) [S.jars[i - 1], S.jars[i]] = [S.jars[i], S.jars[i - 1]]; $('jd').close(); save(); },
  jdel() { const i = S.jars.findIndex(x => x.id === jd.id), [j] = S.jars.splice(i, 1); $('jd').close(); save(); toast(tr('Банка удалена'), () => S.jars.splice(i, 0, j)); },
  fuel() { $('f-l').value = S.fuel ? comma(S.fuel.l) : ''; $('f-p').value = S.fuel ? comma(S.fuel.p) : ''; fa = S.fauto; drawFa(); $('f-off').hidden = !S.fuel; $('f-err').hidden = true; document.querySelectorAll('.c').forEach(x => { x.textContent = S.cur; }); $('fd').showModal(); },
  fueloff() { const f = S.fuel; S.fuel = null; $('fd').close(); save(); toast(tr('Топливо не считаем'), () => { S.fuel = f; }); },
  tick(b) { const r = alloc(jDate).rows.find(x => x.id === b.dataset.id); if (r) { const on = !(r.got && r.done === r.got); mark(jDate, r, on); if (on) settle(jDate); else delete S.full[jDate]; save(); } },
  tickall() { for (const r of alloc(jDate).rows) mark(jDate, r, true); settle(jDate); save(); },
  jprev() { moveDay(-1); }, jnext() { moveDay(1); },
  del() {
    const i = S.items.findIndex(e => e.id === ed.id); if (i < 0) return;
    const [e] = S.items.splice(i, 1);
    const sw = e.type === 'in' ? S.swaps.filter(x => x.by && x.by === e.at) : []; for (const x of sw) x.by = 0;
    if (e.km) addKm(e.date, -e.km); if (e.bill) unpayBill(e); if (e.kind === 'fuel') learnFuel(e.car);
    for (const d of ['entry', 'cd']) if ($(d).open) $(d).close(); if ($('day').open) $('day').close();
    save(); toast(tr('Запись удалена'), () => { S.items.push(e); for (const x of sw) x.by = e.at; if (e.km) addKm(e.date, e.km); if (e.bill) payBill(e); if (e.kind === 'fuel') learnFuel(e.car); });
  },
  undo() { const f = undo; undo = null; $('toast').hidden = true; if (f) { f(); save(); } },
  plus(b) { const m = Number($('e-h').value || 0) * 60 + Number($('e-m').value || 0) + +b.dataset.m; $('e-h').value = Math.floor(m / 60) || ''; $('e-m').value = m % 60 || ''; autoSum(); },
  cat(b) { $('e-note').value = $('e-note').value === b.dataset.c ? '' : b.dataset.c; chips(); },
  close(b) { b.closest('dialog').close(); },
  day(b) { openDay = b.dataset.d; drawDay(); $('day').showModal(); },
  month(b) { const n = new Date(); const s = (n.getFullYear() + shift - n.getFullYear()) * 12 + +b.dataset.m - n.getMonth(); if (s <= 0) { per = 'month'; shift = s; render(); } },
  cprev() { calM--; fixCal(); }, cmore() { calM++; fixCal(); },
  tprev() { shift--; render(); }, tnext() { shift++; render(); },
  per(b) { per = b.dataset.p; shift = 0; render(); },
  settings() {
    seg('s-lang', LANGS, lang, 'lang');
    $('s-rate').value = S.pay && S.pay.sum || ''; $('s-hours').value = S.pay ? S.pay.hours : 8; if (S.pay) S.pay.was = S.pay.mode; drawCur(); drawPay(); drawRole(); drawCur2(); $('s-r2').value = S.cur2 ? comma(S.cur2.rate) : ''; seg('s-car', [['1', tr('Да')], ['', tr('Нет')]], S.car === null ? null : S.car ? '1' : '', 'iscar');
    $('s-imp').hidden = true; $('s-text').value = ''; $('s-err').hidden = true; $('s-share').hidden = !site;
    wipeAsk = 0; $('s-wipe').textContent = tr('Удалить все данные');
    $('set').showModal();
  },
  cur(b) { S.cur = b.dataset.c; drawCur(); drawCur2(); drawPay(); save(); },
  saveset() { $('set').close(); },
  hidetip() { if (tipKind === 'copy') S.saved = Date.now(); else S.tip = false; save(); if (!canSave) $('tip').hidden = true; },
  async share() {
    const url = location.origin + location.pathname;
    if (navigator.share) { try { await navigator.share({ title: tr('Смена'), text: tr('Простой учёт дохода и целей'), url }); } catch (e) { /* отменили */ } }
    else { $('set').close(); copy(url, tr('Ссылка скопирована')); }
  },
  async savefile() {
    const f = new File([dump()], `smena-${today()}.json`, { type: 'application/json' });
    if (/claude/.test(location.hostname)) return toast(tr('В просмотре файл не сохранить'));
    let sent = false;
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); sent = true; } catch (e) { if (e.name === 'AbortError') return; } }
    if (!sent) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
    S.saved = Date.now(); $('set').close(); save(); toast(tr('Копия готова'));
  },
  openfile() { $('s-file').value = ''; $('s-file').click(); },
  copy() { const t = dump(); $('set').close(); copy(t, tr('Копия в буфере. Вставь её в заметки')); },
  restore() { $('s-imp').hidden = false; $('s-text').focus(); },
  import() { if (!restore($('s-text').value)) fail('s-err', tr('Это не похоже на копию. Скопируй её текст целиком.')); },
  wipe() {
    if (!wipeAsk) { wipeAsk = 1; $('s-wipe').textContent = tr('Точно удалить всё? Нажми ещё раз'); return; }
    const old = S; S = blank(); S.guide = old.guide; $('set').close(); save(); toast(tr('Всё удалено'), () => { S = old; });
  }
};
// Постоянные тексты страницы запоминаем один раз и меняем на месте
const fixedText = [];
function readPage() {
  const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) { if (!['SCRIPT', 'STYLE'].includes(n.parentNode.nodeName) && /[А-Яа-яЁё]/.test(n.data)) fixedText.push([n, '', n.data]); }
    else for (const a of ['placeholder', 'aria-label', 'content']) if (/[А-Яа-яЁё]/.test(n.getAttribute(a) || '')) fixedText.push([n, a, n.getAttribute(a)]);
  }
}
function setLang(l) {
  lang = l; document.documentElement.lang = l; words();
  for (const [n, a, x] of fixedText) if (a) n.setAttribute(a, tr(x)); else n.data = tr(x);
}
function pickLang(l) { try { localStorage.setItem(KEY + '.lang', l); } catch (e) { /* только до закрытия */ } setLang(l); save(); }
function dump() { const { timer, tip, saved, ...d } = S; return JSON.stringify({ smena: 1, ...d }); }
$('s-file').onchange = async () => { const f = $('s-file').files[0]; if (f && !restore(await f.text())) toast(tr('Это не файл копии «Смены»')); };
// Готовый план добавляется к записям, ничего не заменяя. Банка с тем же названием остаётся твоей,
// а банки из прежнего плана, перечисленные в upd, обновляются
function addPlan(p, upd) {
  const old = JSON.stringify(S), same = {}, name = x => x.trim().toLowerCase(); let n = 0;
  for (const j of p.jars) {
    const mine = S.jars.find(x => x.id === j.id || name(x.name) === name(j.name));
    if (mine && mine.id === j.id && upd.includes(j.id)) { Object.assign(mine, j, { have: mine.have, haveAt: mine.haveAt }); n++; }
    else if (mine) same[j.id] = mine.id; else { S.jars.push(j); n++; }
  }
  for (const b of p.bills) if (!S.bills.some(x => x.id === b.id || name(x.name) === name(b.name))) { S.bills.push({ ...b, jar: same[b.jar] || b.jar }); n++; }
  for (const d of p.debts) if (!S.debts.some(x => x.id === d.id || x.dir === d.dir && name(x.who) === name(d.who))) { S.debts.push(d); n++; }
  $('set').close(); save(); toast(n ? tr('Добавлено и обновлено: ') + n : tr('Всё из плана уже есть'), n ? () => { S = clean(JSON.parse(old)); } : null);
  return true;
}
function restore(text) {
  let d; try { d = JSON.parse(text); } catch (e) { return false; }
  if (!d || d.smena !== 1 || !Array.isArray(d.items)) return false;
  if (d.plan === true) return addPlan(clean(d), Array.isArray(d.upd) ? d.upd : []);
  const old = S, timer = S.timer; S = clean(d); S.timer = timer; S.tip = old.tip; S.saved = Date.now();
    $('set').close(); save(); toast(tr('Восстановлено записей: ') + S.items.length, () => { S = old; });
  return true;
}
function fixCal() { const d = new Date(calY, calM, 1); calY = d.getFullYear(); calM = d.getMonth(); render(); }
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-a]');
  if (b) act[b.dataset.a](b);
  else if (ev.target.tagName === 'DIALOG') ev.target.close();
});
for (const [id, k, max] of [['s-rate', 'sum', 1e9], ['s-hours', 'hours', 24]]) $(id).oninput = () => {
  const v = toNum($(id).value || 0); if (S.pay && v >= 0 && v <= max && (k !== 'hours' || v > 0)) { S.pay[k] = v; save(); drawPay(); }
};
addEventListener('hashchange', route);
addEventListener('storage', e => { if (e.key === KEY) { load(); render(); } });
let beat = 0;
setInterval(() => {
  tick();
  if (lastDay !== today() || (tab === 'today' && S.timer && ++beat % 30 === 0)) render();
}, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); loadRates(); } });

/* ---------- запуск ---------- */
if (/^https:\/\/send\.monobank\.ua\//.test(THANKS)) { $('s-pay-link').href = THANKS; $('s-thx').hidden = false; }
readPage();
load();
// Новому человеку берём язык телефона, остальным оставляем выбранный
{ let l = '', seen = null; try { l = localStorage.getItem(KEY + '.lang'); seen = localStorage.getItem(KEY); } catch (e) { /* памяти нет */ }
  const known = LANGS.some(x => x[0] === l), first = known ? l : !seen && /^uk/i.test(navigator.language) ? 'uk' : 'ru';
  // Запоминаем сразу, иначе после первой записи язык сбросится
  if (!known) try { localStorage.setItem(KEY + '.lang', first); } catch (e) { /* памяти нет */ }
  setLang(first); }
try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); } catch (e) { canSave = false; }
{ const n = new Date(); calY = n.getFullYear(); calM = n.getMonth(); }
route();
loadRates();
if (!S.guide.intro) openIntro(0);
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) {
  const F = ['e-sum', 'e-h', 'e-m', 'e-note', 'e-date'];
  hot.snapshot(() => ({ ed: $('entry').open ? ed : null, f: F.map(i => $(i).value) }));
  if (hot.ready) hot.ready(d => { if (d && d.ed) { openEntry(d.ed.id && !S.items.some(e => e.id === d.ed.id) ? { ...d.ed, id: undefined } : d.ed); F.forEach((i, n) => { $(i).value = d.f[n]; }); } });
}
if (site && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker; let had = !!sw.controller, fresh = false;
  // Новая версия включается сама, но не посреди записи
  const swap = () => { if (fresh && !document.querySelector('dialog[open]')) { fresh = false; location.reload(); } };
  sw.addEventListener('controllerchange', () => { if (had) { fresh = true; swap(); } had = true; });
  document.addEventListener('close', () => setTimeout(swap, 300), true);
  sw.register('sw.js', { updateViaCache: 'none' }).then(g => { if (!g) return; const look = () => { if (!document.hidden) { swap(); g.update().catch(() => {}); } }; document.addEventListener('visibilitychange', look); addEventListener('pageshow', look); }).catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
}

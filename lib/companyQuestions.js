// Question engine for company mock tests.
//
// Quant, reasoning, programming-logic and part of the technical section are
// produced by generators that pick fresh numbers every time and compute the
// answer in code, so a new paper is genuinely new and the key is always
// right. Verbal and conceptual CS questions come from the original banks in
// data/questionBank.js and rotate so a student does not see repeats until
// the bank runs out. When Groq is configured, a share of each technical
// section is also written fresh by AI for the specific company and level.

const { VERBAL_BANK, TECH_BANK, LOGIC_BANK } = require('../data/questionBank');
const crypto = require('crypto');
const { isAiEnabled, askAiForJson } = require('./ai');

// Stable id for generated / AI questions, so a student's past papers can be
// checked and the same question is never served to them twice.
const qid = (prefix, q, code) => prefix + crypto.createHash('sha1').update(String(q) + '|' + String(code || '')).digest('hex').slice(0, 16);

/* ----------------------------- helpers ----------------------------- */
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
function shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const fmt = (n) => (Number.isInteger(n) ? n.toLocaleString('en-IN') : String(Math.round(n * 100) / 100));

// Builds 4 unique options around a correct value. `near` supplies plausible
// wrong answers (common mistakes); numeric jitter fills any gaps.
function numOptions(correct, near = [], unit = '') {
  const seen = new Set([String(correct)]);
  const wrong = [];
  for (let n of near) { if (n == null || !isFinite(n)) continue; if (Number.isInteger(correct) && typeof n === 'number') n = Math.round(n); if (n === correct) continue; const k = String(n); if (!seen.has(k) && n >= 0) { seen.add(k); wrong.push(n); } if (wrong.length === 3) break; }
  let step = Math.max(1, Math.round(Math.abs(correct) * 0.1));
  let tries = 0;
  while (wrong.length < 3 && tries < 50) {
    tries++;
    const cand = correct + (Math.random() < 0.5 ? -1 : 1) * step * rnd(1, 4);
    const k = String(cand);
    if (cand >= 0 && !seen.has(k)) { seen.add(k); wrong.push(cand); }
  }
  const all = shuffle([correct, ...wrong]);
  return { options: all.map((v) => (typeof v === 'number' ? fmt(v) + unit : v)), answer: all.indexOf(correct) };
}
function textOptions(correct, wrongs) {
  const uniq = [...new Set(wrongs.filter((w) => w !== correct))].slice(0, 3);
  const all = shuffle([correct, ...uniq]);
  return { options: all, answer: all.indexOf(correct) };
}
const Q = (section, topic, q, opt, explanation, extra = {}) => ({ section, topic, q, options: opt.options, answer: opt.answer, explanation, ...extra });

/* ----------------------------- quant ----------------------------- */
const QUANT = [
  function percentOf(L) {
    const p = pick(L < 3 ? [10, 20, 25, 50, 75] : [12, 15, 35, 45, 65, 85]);
    const base = rnd(2, 10 + L * 6) * 20;
    const ans = (p * base) / 100;
    return Q('quant', 'Percentages', `What is ${p}% of ${fmt(base)}?`, numOptions(ans, [ans + base / 10, ans - base / 20, (100 - p) * base / 100]), `${p}% of ${fmt(base)} = ${p} × ${fmt(base)} ÷ 100 = ${fmt(ans)}.`);
  },
  function successiveChange(L) {
    const a = pick([10, 20, 25, 30, 40]), b = pick([10, 20, 25, 50]);
    const net = a - b - (a * b) / 100;
    const word = net >= 0 ? 'increase' : 'decrease';
    const val = Math.abs(net);
    if (net === 0) return QUANT[0](L);
    return Q('quant', 'Percentages', `The price of an item is increased by ${a}% and then decreased by ${b}%. What is the net percentage change?`,
      textOptions(`${fmt(val)}% ${word}`, [`${fmt(Math.abs(a - b))}% ${a - b >= 0 ? 'increase' : 'decrease'}`, `${fmt(val)}% ${word === 'increase' ? 'decrease' : 'increase'}`, `${fmt(Math.abs(a - b) + 2)}% ${word}`, 'No change']),
      `Net change = a − b − ab/100 = ${a} − ${b} − ${a}×${b}/100 = ${fmt(net)}%, so a ${fmt(val)}% ${word}.`);
  },
  function profitSP(L) {
    const cp = rnd(4, 20 + L * 10) * 50, p = pick([10, 12, 15, 20, 25, 30]);
    const sp = cp + (cp * p) / 100;
    return Q('quant', 'Profit and loss', `An article bought for ₹${fmt(cp)} is sold at a profit of ${p}%. What is the selling price?`, numOptions(sp, [cp + p * 10, cp - (cp * p) / 100, (cp * (100 + p)) / 90], ''), `SP = CP × (100 + profit%) / 100 = ${fmt(cp)} × ${100 + p}/100 = ₹${fmt(sp)}.`, { unit: '₹' });
  },
  function lossCP(L) {
    const cp = rnd(4, 20 + L * 8) * 100, l = pick([5, 10, 15, 20, 25]);
    const sp = cp - (cp * l) / 100;
    return Q('quant', 'Profit and loss', `A shopkeeper sells a phone for ₹${fmt(sp)} at a loss of ${l}%. What was the cost price?`, numOptions(cp, [sp + (sp * l) / 100, sp - (sp * l) / 100, cp + 100]), `CP = SP × 100 / (100 − loss%) = ${fmt(sp)} × 100 / ${100 - l} = ₹${fmt(cp)}.`);
  },
  function simpleInterest(L) {
    const P = rnd(5, 20 + L * 10) * 1000, R = pick([4, 5, 6, 8, 10, 12]), T = rnd(2, 3 + L);
    const si = (P * R * T) / 100;
    return Q('quant', 'Interest', `Find the simple interest on ₹${fmt(P)} at ${R}% per annum for ${T} years.`, numOptions(si, [(P * R) / 100, si + (P * R) / 100, P + si]), `SI = P × R × T / 100 = ${fmt(P)} × ${R} × ${T} / 100 = ₹${fmt(si)}.`);
  },
  function compoundInterest(L) {
    const R = pick([5, 10, 20]);
    const mult = { 5: 400, 10: 100, 20: 25 }[R];
    const P = rnd(10, 40 + L * 20) * mult;
    const ci = P * ((1 + R / 100) ** 2 - 1);
    const si = (P * R * 2) / 100;
    return Q('quant', 'Interest', `What is the compound interest on ₹${fmt(P)} for 2 years at ${R}% per annum, compounded annually?`, numOptions(Math.round(ci), [si, Math.round(ci + (P * R) / 100), Math.round(P * (1 + R / 100) ** 2)]), `Amount = P(1 + R/100)² = ${fmt(P)} × ${(1 + R / 100) ** 2}. CI = Amount − P = ₹${fmt(Math.round(ci))}. (Simple interest would be ₹${fmt(si)}.)`);
  },
  function timeWork(L) {
    if (L >= 3 && Math.random() < 0.5) {
      const [a, b, c, t] = pick([[10, 15, 30, 5], [12, 24, 8, 4], [20, 30, 60, 10], [6, 12, 12, 3], [15, 20, 60, 6]]);
      return Q('quant', 'Time and work', `A, B and C can finish a job alone in ${a}, ${b} and ${c} days. Working together, how many days will they take?`, numOptions(t, [Math.round((a + b + c) / 3), t + 2, t * 2]), `Together they do 1/${a} + 1/${b} + 1/${c} = 1/${t} of the job per day, so ${t} days.`);
    }
    const [a, b, t] = pick([[10, 15, 6], [12, 24, 8], [20, 30, 12], [6, 12, 4], [15, 30, 10], [18, 36, 12], [24, 40, 15], [21, 42, 14], [10, 40, 8], [36, 45, 20]]);
    return Q('quant', 'Time and work', `A can complete a task in ${a} days and B in ${b} days. In how many days can they complete it working together?`, numOptions(t, [Math.round((a + b) / 2), b - a, t + 3]), `Combined rate = 1/${a} + 1/${b} = 1/${t}, so together they take ${t} days.`);
  },
  function trains(L) {
    const kmph = pick([36, 54, 72, 90, 108]), ms = (kmph * 5) / 18;
    if (L >= 3) {
      const t = rnd(15, 40), total = ms * t, plat = rnd(Math.round(total * 0.3), Math.round(total * 0.6));
      const train = total - plat;
      return Q('quant', 'Speed and distance', `A train ${fmt(train)} m long runs at ${kmph} km/h. How many seconds does it take to cross a ${fmt(plat)} m platform?`, numOptions(t, [Math.round(train / ms), Math.round(plat / ms), t + 5]), `Distance = train + platform = ${fmt(total)} m. Speed = ${kmph} × 5/18 = ${ms} m/s. Time = ${fmt(total)} / ${ms} = ${t} s.`);
    }
    const t = rnd(6, 20), len = ms * t;
    return Q('quant', 'Speed and distance', `A train running at ${kmph} km/h crosses a pole in ${t} seconds. What is the length of the train?`, numOptions(len, [kmph * t, Math.round(len / 2), len + ms * 2], ''), `Speed = ${kmph} × 5/18 = ${ms} m/s. Length = speed × time = ${ms} × ${t} = ${fmt(len)} m.`, { unit: 'm' });
  },
  function averages(L) {
    const n = rnd(5, 8 + L), A = rnd(20, 60), B = A + rnd(1, 4);
    const x = (n + 1) * B - n * A;
    return Q('quant', 'Averages', `The average of ${n} numbers is ${A}. When one more number is added, the average becomes ${B}. What is the new number?`, numOptions(x, [B, x - n, B * 2]), `New total = ${n + 1} × ${B} = ${(n + 1) * B}. Old total = ${n} × ${A} = ${n * A}. New number = ${x}.`);
  },
  function ratioShare(L) {
    const [a, b, c] = pick([[2, 3, 5], [1, 2, 3], [3, 4, 5], [2, 5, 7], [4, 5, 6], [3, 5, 8]]);
    const unit = rnd(10, 40 + L * 20) * 10, total = unit * (a + b + c);
    const ans = unit * c;
    return Q('quant', 'Ratio and proportion', `₹${fmt(total)} is divided among P, Q and R in the ratio ${a}:${b}:${c}. What is R's share?`, numOptions(ans, [unit * b, unit * a, Math.round(total / 3)]), `One part = ${fmt(total)} / ${a + b + c} = ${fmt(unit)}. R gets ${c} parts = ₹${fmt(ans)}.`);
  },
  function hcfLcm(L) {
    const h = rnd(3, 12 + L * 2);
    let m = rnd(2, 9), n = rnd(2, 11);
    while (gcd(m, n) !== 1 || m === n) { m = rnd(2, 9); n = rnd(2, 11); }
    const x = h * m, y = h * n, l = h * m * n;
    return Q('quant', 'HCF and LCM', `The HCF of two numbers is ${h} and their LCM is ${l}. If one number is ${x}, what is the other?`, numOptions(y, [l / h, x + h, h * (n + 1)]), `HCF × LCM = product of the numbers, so the other number = ${h} × ${l} / ${x} = ${y}.`);
  },
  function ages(L) {
    const [a, b] = pick([[3, 4], [2, 3], [4, 5], [5, 7], [3, 5]]);
    const x = rnd(3, 8), A = a * x, B = b * x, t = rnd(3, 10);
    const g = gcd(A + t, B + t);
    return Q('quant', 'Ages', `The present ages of A and B are in the ratio ${a}:${b}. After ${t} years their ages will be in the ratio ${(A + t) / g}:${(B + t) / g}. What is A's present age?`, numOptions(A, [B, A + t, x * (a + 1)]), `Let ages be ${a}x and ${b}x. (${a}x + ${t}) / (${b}x + ${t}) = ${(A + t) / g}/${(B + t) / g} gives x = ${x}, so A is ${A} years old.`);
  },
  function boats(L) {
    const boat = rnd(8, 15 + L * 2), stream = rnd(2, 6);
    return Q('quant', 'Boats and streams', `A boat goes ${boat + stream} km/h downstream and ${boat - stream} km/h upstream. What is the speed of the stream?`, numOptions(stream, [boat, (boat + stream) / 2 | 0, stream * 2]), `Stream speed = (downstream − upstream) / 2 = (${boat + stream} − ${boat - stream}) / 2 = ${stream} km/h.`, { unit: 'km/h' });
  },
  function pipes(L) {
    const [a, b, t] = pick([[4, 6, 12], [3, 4, 12], [6, 9, 18], [5, 10, 10], [8, 12, 24], [10, 15, 30], [12, 20, 30]]);
    return Q('quant', 'Pipes and cisterns', `Pipe A fills a tank in ${a} hours and pipe B empties it in ${b} hours. If both are opened together on an empty tank, how long will it take to fill?`, numOptions(t, [b - a, Math.round((a * b) / (a + b)), t + a]), `Net rate = 1/${a} − 1/${b} = 1/${t} per hour, so ${t} hours.`);
  },
  function dice(L) {
    const s = rnd(3, 11);
    let c = 0; for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + j === s) c++;
    const g = gcd(c, 36), ans = `${c / g}/${36 / g}`;
    const wrong = [[c + 1, 36], [c, 18], [Math.max(1, c - 1), 36], [1, 6]].map(([p, q]) => { const k = gcd(p, q); return `${p / k}/${q / k}`; });
    return Q('quant', 'Probability', `Two fair dice are rolled. What is the probability that the sum is ${s}?`, textOptions(ans, wrong), `There are 36 equally likely outcomes and ${c} of them sum to ${s}, so P = ${c}/36${g > 1 ? ' = ' + ans : ''}.`);
  },
];

/* ----------------------------- logical ----------------------------- */
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const shiftWord = (w, k) => w.split('').map((ch) => LETTERS[(LETTERS.indexOf(ch) + k + 26) % 26]).join('');
const LOGICAL = [
  function numberSeries(L) {
    const kind = pick(L < 3 ? ['ap', 'gp', 'sq'] : ['sqk', 'diff', 'alt', 'gp', 'cube']);
    let seq = [], rule = '';
    if (kind === 'ap') { const a = rnd(2, 30), d = rnd(3, 13); seq = [0, 1, 2, 3, 4, 5].map((i) => a + i * d); rule = `each term adds ${d}`; }
    if (kind === 'gp') { const a = rnd(2, 6), r = pick([2, 3]); seq = [0, 1, 2, 3, 4, 5].map((i) => a * r ** i); rule = `each term is multiplied by ${r}`; }
    if (kind === 'sq') { const s = rnd(2, 8); seq = [0, 1, 2, 3, 4, 5].map((i) => (s + i) ** 2); rule = `squares of ${s}, ${s + 1}, ${s + 2}…`; }
    if (kind === 'sqk') { const s = rnd(2, 7), k = pick([-1, 1, 2]); seq = [0, 1, 2, 3, 4, 5].map((i) => (s + i) ** 2 + k); rule = `n² ${k > 0 ? '+' : '−'} ${Math.abs(k)} for n = ${s}, ${s + 1}…`; }
    if (kind === 'cube') { const s = rnd(1, 5); seq = [0, 1, 2, 3, 4, 5].map((i) => (s + i) ** 3); rule = `cubes of ${s}, ${s + 1}…`; }
    if (kind === 'diff') { let v = rnd(2, 20), d = rnd(1, 4); seq = [v]; for (let i = 0; i < 5; i++) { v += d; seq.push(v); d += 2; } rule = 'differences increase by 2 each time'; }
    if (kind === 'alt') { let v = rnd(3, 10); const a = rnd(2, 4), b = rnd(1, 5); seq = [v]; for (let i = 0; i < 5; i++) { v = i % 2 === 0 ? v * a : v + b; seq.push(v); } rule = `alternately × ${a} and + ${b}`; }
    const ans = seq[5];
    return Q('logical', 'Number series', `Find the next number: ${seq.slice(0, 5).join(', ')}, ?`, numOptions(ans, [seq[4] + (seq[4] - seq[3]), ans + 1, ans - 2]), `Pattern: ${rule}. Next term = ${ans}.`);
  },
  function letterSeries(L) {
    const start = rnd(0, 6), k = rnd(2, 3 + L);
    const seq = [0, 1, 2, 3, 4].map((i) => LETTERS[(start + i * k) % 26]);
    const ans = seq[4];
    return Q('logical', 'Letter series', `What comes next: ${seq.slice(0, 4).join(', ')}, ?`, textOptions(ans, [LETTERS[(start + 4 * k + 1) % 26], LETTERS[(start + 4 * k - 1 + 26) % 26], LETTERS[(start + 4 * k + 2) % 26]]), `Each letter moves ${k} places forward. ${seq[3]} + ${k} = ${ans}.`);
  },
  function codingDecoding(L) {
    const words = ['CAT', 'DOG', 'SUN', 'BOOK', 'MILK', 'TREE', 'COLD', 'FISH', 'LAMP', 'ROAD', 'GOLD', 'RAIN', 'WIND', 'PLAN', 'CODE'];
    const [w1, w2] = shuffle(words).slice(0, 2);
    const k = pick(L < 3 ? [1, 2, 3] : [-2, -1, 2, 3, 4]);
    const ans = shiftWord(w2, k);
    return Q('logical', 'Coding-decoding', `In a certain code, ${w1} is written as ${shiftWord(w1, k)}. How is ${w2} written in that code?`, textOptions(ans, [shiftWord(w2, k + 1), shiftWord(w2, -k), shiftWord(w2, k).split('').reverse().join('')]), `Each letter is shifted ${Math.abs(k)} place${Math.abs(k) > 1 ? 's' : ''} ${k > 0 ? 'forward' : 'back'}, so ${w2} → ${ans}.`);
  },
  function directions(L) {
    const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20]]);
    const extra = L >= 3 ? rnd(2, 6) : 0;
    const q = extra
      ? `Ravi walks ${a + extra} km north, turns right and walks ${b} km, then turns right again and walks ${extra} km. How far is he from his starting point?`
      : `Ravi walks ${a} km north, then turns right and walks ${b} km. How far is he from his starting point?`;
    return Q('logical', 'Direction sense', q, numOptions(c, [a + b, b, a + b - c + 1]), `He ends ${a} km north and ${b} km east of the start. Distance = √(${a}² + ${b}²) = ${c} km.`, { unit: ' km' });
  },
  function clockAngle(L) {
    const h = rnd(1, 12), m = pick([0, 10, 20, 30, 40, 50, 15, 45, 24, 36]);
    let ang = Math.abs(30 * (h % 12) - 5.5 * m); if (ang > 180) ang = 360 - ang;
    const naive = Math.abs(30 * (h % 12) - 6 * m) % 360;
    return Q('logical', 'Clocks', `What is the smaller angle between the hour and minute hands at ${h}:${String(m).padStart(2, '0')}?`, numOptions(ang, [Math.min(naive, 360 - naive), 360 - ang, ang + 15], '°'), `Angle = |30H − 5.5M| = |30×${h % 12} − 5.5×${m}| = ${fmt(ang)}°.`);
  },
  function calendar(L) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const y = rnd(1995, 2030), mo = rnd(0, 11), d = rnd(1, 28);
    const dt = new Date(Date.UTC(y, mo, d));
    const ans = days[dt.getUTCDay()];
    return Q('logical', 'Calendars', `What day of the week was ${d} ${months[mo]} ${y}?`, textOptions(ans, [days[(dt.getUTCDay() + 1) % 7], days[(dt.getUTCDay() + 6) % 7], days[(dt.getUTCDay() + 2) % 7]]), `Counting odd days from a known reference date gives ${ans}.`);
  },
  function oddOneOut(L) {
    const primes = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
    const fakes = [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93];
    const odd = pick(fakes);
    const opts = shuffle([...shuffle(primes).slice(0, 3), odd]);
    return Q('logical', 'Odd one out', `Which number is the odd one out? ${opts.join(', ')}`, { options: opts.map(String), answer: opts.indexOf(odd) }, `All the others are prime. ${odd} is not prime.`);
  },
  function analogy(L) {
    const cube = L >= 3 && Math.random() < 0.5;
    const a = rnd(2, 9); let b = rnd(3, 12); while (b === a) b = rnd(3, 12);
    const f = (n) => (cube ? n ** 3 : n ** 2);
    const ans = f(b);
    return Q('logical', 'Analogy', `${a} : ${f(a)} :: ${b} : ?`, numOptions(ans, [cube ? b ** 2 : b ** 3, ans + b, ans - 1]), `The second number is the ${cube ? 'cube' : 'square'} of the first, so ${b} → ${ans}.`);
  },
  function ranking(L) {
    const top = rnd(5, 25), bottom = rnd(5, 25), n = top + bottom - 1;
    return Q('logical', 'Ranking', `In a row of students, Meena is ${top}th from the left and ${bottom}th from the right. How many students are in the row?`, numOptions(n, [top + bottom, n - 1, n + 2]), `Total = left rank + right rank − 1 = ${top} + ${bottom} − 1 = ${n}.`);
  },
];

/* ----------------------------- pseudocode ----------------------------- */
const PSEUDO = [
  function loopSum(L) {
    const n = rnd(5, 8 + L * 3), step = pick([1, 2, 3]), sq = L >= 3 && Math.random() < 0.5;
    let s = 0; for (let i = 1; i <= n; i += step) s += sq ? i * i : i;
    const code = `int sum = 0\nfor (int i = 1; i <= ${n}; i += ${step}) {\n    sum = sum + ${sq ? 'i * i' : 'i'}\n}\nprint(sum)`;
    let off = 0; for (let i = 1; i < n; i += step) off += sq ? i * i : i;
    return Q('pseudocode', 'Loops', 'What is printed by this code?', numOptions(s, [off, s + n, (n * (n + 1)) / 2]), `The loop adds ${sq ? 'i²' : 'i'} for i = 1, ${1 + step}, … up to ${n}, giving ${s}.`, { code });
  },
  function reverseNumber(L) {
    const n = rnd(L < 3 ? 100 : 1000, L < 3 ? 999 : 99999);
    const digitSum = Math.random() < 0.5;
    let x = n, r = 0; while (x > 0) { r = digitSum ? r + (x % 10) : r * 10 + (x % 10); x = Math.floor(x / 10); }
    const code = digitSum
      ? `int n = ${n}, r = 0\nwhile (n > 0) {\n    r = r + n % 10\n    n = n / 10\n}\nprint(r)`
      : `int n = ${n}, r = 0\nwhile (n > 0) {\n    r = r * 10 + n % 10\n    n = n / 10\n}\nprint(r)`;
    return Q('pseudocode', 'Loops', 'What is printed? (/ is integer division)', numOptions(r, digitSum ? [r + 1, r - 2, String(n).length] : [n, Number(String(r).slice(0, -1)) || r + 9, r + 1]), digitSum ? `The loop adds each digit of ${n}: ${String(n).split('').join(' + ')} = ${r}.` : `The loop builds the digits of ${n} in reverse order: ${r}.`, { code });
  },
  function nestedCount(L) {
    const a = rnd(3, 5 + L), b = rnd(a, a + 3);
    let c = 0; for (let i = 1; i <= a; i++) for (let j = i; j <= b; j++) c++;
    const code = `int count = 0\nfor (int i = 1; i <= ${a}; i++) {\n    for (int j = i; j <= ${b}; j++) {\n        count = count + 1\n    }\n}\nprint(count)`;
    return Q('pseudocode', 'Nested loops', 'What is the value of count printed?', numOptions(c, [a * b, c - a, c + b]), `For each i the inner loop runs (${b} − i + 1) times. Adding these for i = 1…${a} gives ${c}.`, { code });
  },
  function bitwise(L) {
    const a = rnd(5, 31 + L * 10), b = rnd(3, 31), op = pick(L < 3 ? ['&', '|'] : ['&', '|', '^', '<<']);
    const k = rnd(1, 3);
    const ans = op === '&' ? a & b : op === '|' ? a | b : op === '^' ? a ^ b : a << k;
    const expr = op === '<<' ? `a << ${k}` : `a ${op} b`;
    const code = `int a = ${a}, b = ${b}\nprint(${expr})`;
    return Q('pseudocode', 'Bitwise operators', 'What is printed?', numOptions(ans, [a & b, a | b, a ^ b, a + b].filter((v) => v !== ans)), `${a} = ${a.toString(2)}₂ and ${b} = ${b.toString(2)}₂. ${expr} = ${ans}.`, { code });
  },
  function recursion(L) {
    if (Math.random() < 0.5) {
      const n = rnd(4, 6 + L);
      const f = (k) => (k <= 1 ? 1 : k + f(k - 1));
      const ans = f(n);
      const code = `int f(int n) {\n    if (n <= 1) return 1\n    return n + f(n - 1)\n}\nprint(f(${n}))`;
      return Q('pseudocode', 'Recursion', 'What is printed?', numOptions(ans, [ans - 1, n * (n - 1), ans + n]), `f(${n}) = ${n} + ${n - 1} + … + 2 + 1 = ${ans}.`, { code });
    }
    const n = rnd(5, 7 + L), a0 = rnd(0, 2), a1 = rnd(1, 3);
    const seq = [a0, a1]; for (let i = 2; i <= n; i++) seq.push(seq[i - 1] + seq[i - 2]);
    const code = `int g(int n) {\n    if (n == 0) return ${a0}\n    if (n == 1) return ${a1}\n    return g(n - 1) + g(n - 2)\n}\nprint(g(${n}))`;
    return Q('pseudocode', 'Recursion', 'What is printed?', numOptions(seq[n], [seq[n - 1], seq[n] + 1, seq[n - 1] + seq[n]]), `Values: ${seq.join(', ')}. g(${n}) = ${seq[n]}.`, { code });
  },
  function arrayOps(L) {
    const arr = Array.from({ length: rnd(5, 7) }, () => rnd(1, 30 + L * 10));
    const kind = pick(['diff', 'evens', 'sumodd']);
    let ans, body, exp;
    if (kind === 'diff') { ans = Math.max(...arr) - Math.min(...arr); body = `int mx = a[0], mn = a[0]\nfor (int i = 1; i < ${arr.length}; i++) {\n    if (a[i] > mx) mx = a[i]\n    if (a[i] < mn) mn = a[i]\n}\nprint(mx - mn)`; exp = `Largest ${Math.max(...arr)} − smallest ${Math.min(...arr)} = ${ans}.`; }
    if (kind === 'evens') { ans = arr.filter((x) => x % 2 === 0).length; body = `int c = 0\nfor (int i = 0; i < ${arr.length}; i++) {\n    if (a[i] % 2 == 0) c = c + 1\n}\nprint(c)`; exp = `Even values: ${arr.filter((x) => x % 2 === 0).join(', ') || 'none'}, so ${ans}.`; }
    if (kind === 'sumodd') { ans = arr.filter((_, i) => i % 2 === 1).reduce((s, x) => s + x, 0); body = `int s = 0\nfor (int i = 1; i < ${arr.length}; i += 2) {\n    s = s + a[i]\n}\nprint(s)`; exp = `It adds the elements at odd indexes (1, 3, 5…): ${ans}.`; }
    const code = `int a[] = {${arr.join(', ')}}\n${body}`;
    return Q('pseudocode', 'Arrays', 'What is printed? (arrays are 0-indexed)', numOptions(ans, [ans + 1, ans - 1, arr.length]), exp, { code });
  },
  function divMod(L) {
    const a = rnd(20, 99 + L * 50), b = rnd(3, 9);
    const ans = Math.floor(a / b) + (a % b);
    const code = `int a = ${a}, b = ${b}\nint x = a / b\nint y = a % b\nprint(x + y)`;
    return Q('pseudocode', 'Operators', 'What is printed? (/ is integer division)', numOptions(ans, [Math.floor(a / b), a % b, Math.round(a / b) + 1]), `${a} / ${b} = ${Math.floor(a / b)} and ${a} % ${b} = ${a % b}, so ${ans}.`, { code });
  },
  function gcdLoop(L) {
    const g = rnd(2, 12), a = g * rnd(3, 9), b = g * rnd(2, 7);
    const ans = gcd(a, b);
    const code = `int a = ${a}, b = ${b}\nwhile (b != 0) {\n    int t = b\n    b = a % b\n    a = t\n}\nprint(a)`;
    return Q('pseudocode', 'Loops', 'What is printed?', numOptions(ans, [g === ans ? ans * 2 : g, Math.min(a, b), (a * b) / ans]), `This is Euclid's algorithm, which returns GCD(${a}, ${b}) = ${ans}.`, { code });
  },
];

/* ---------------------- technical (computed) ---------------------- */
const TECH_GEN = [
  function binarySearch(L) {
    const n = pick([50, 100, 500, 1000, 4000, 10000, 100000]);
    const ans = Math.floor(Math.log2(n)) + 1;
    return Q('technical', 'Searching', `What is the maximum number of comparisons binary search needs on a sorted array of ${fmt(n)} elements?`, numOptions(ans, [Math.ceil(n / 2), ans - 1, ans + 2]), `Binary search halves the range each step: ⌊log₂ ${fmt(n)}⌋ + 1 = ${ans}.`);
  },
  function completeGraph(L) {
    const n = rnd(5, 20);
    const ans = (n * (n - 1)) / 2;
    return Q('technical', 'Graphs', `How many edges does a complete undirected graph with ${n} vertices have?`, numOptions(ans, [n * (n - 1), n - 1, n * n]), `Each pair of vertices has one edge: n(n − 1)/2 = ${ans}.`);
  },
  function binaryTree(L) {
    const h = rnd(2, 6);
    const ans = 2 ** (h + 1) - 1;
    return Q('technical', 'Trees', `What is the maximum number of nodes in a binary tree of height ${h} (a single root has height 0)?`, numOptions(ans, [2 ** h, 2 ** h - 1, 2 ** (h + 1)]), `A full binary tree of height h has 2^(h+1) − 1 = ${ans} nodes.`);
  },
  function stackOps(L) {
    const vals = shuffle([3, 5, 7, 9, 11, 2, 8]).slice(0, 5);
    const ops = []; const st = [];
    vals.forEach((v, i) => { ops.push(`push(${v})`); st.push(v); if (i === 1 || i === 3) { ops.push('pop()'); st.pop(); } });
    const ans = st[st.length - 1];
    return Q('technical', 'Stacks', `Starting with an empty stack, the operations ${ops.join(', ')} are performed. What is on top of the stack?`, numOptions(ans, vals.filter((v) => v !== ans)), `Tracing the operations leaves [${st.join(', ')}] with ${ans} on top.`);
  },
  function hashing(L) {
    const m = pick([7, 10, 11, 13]), keys = Array.from({ length: 4 }, () => rnd(10, 99));
    const k = pick(keys);
    const ans = k % m;
    return Q('technical', 'Hashing', `Using the hash function h(k) = k mod ${m}, which slot does key ${k} go to (no collisions so far)?`, numOptions(ans, [(ans + 1) % m, Math.floor(k / m), m - ans]), `${k} mod ${m} = ${ans}.`);
  },
];

/* ------------------ more technical generators (computed) ------------------ */
function bstInsert(root, v) { if (!root) return { v, l: null, r: null }; if (v < root.v) root.l = bstInsert(root.l, v); else root.r = bstInsert(root.r, v); return root; }
const trav = { inorder: (n, o) => { if (n) { trav.inorder(n.l, o); o.push(n.v); trav.inorder(n.r, o); } return o; }, preorder: (n, o) => { if (n) { o.push(n.v); trav.preorder(n.l, o); trav.preorder(n.r, o); } return o; }, postorder: (n, o) => { if (n) { trav.postorder(n.l, o); trav.postorder(n.r, o); o.push(n.v); } return o; } };

TECH_GEN.push(
  function baseConversion(L) {
    const n = rnd(L < 3 ? 10 : 100, L < 3 ? 99 : 999);
    const kind = pick(['bin', 'hex', 'oct', 'fromBin']);
    if (kind === 'fromBin') {
      const b = n.toString(2);
      return Q('technical', 'Number systems', `What is the decimal value of the binary number ${b}?`, numOptions(n, [n + 1, n - 2, parseInt(b.split('').reverse().join(''), 2)]), `Add the powers of 2 where the bits are 1: ${b}₂ = ${n}.`);
    }
    const base = { bin: 2, hex: 16, oct: 8 }[kind], name = { bin: 'binary', hex: 'hexadecimal', oct: 'octal' }[kind];
    const ans = n.toString(base).toUpperCase();
    return Q('technical', 'Number systems', `What is ${n} (decimal) in ${name}?`, textOptions(ans, [(n + 1).toString(base).toUpperCase(), (n - 1).toString(base).toUpperCase(), ans.split('').reverse().join(''), (n * 2).toString(base).toUpperCase()]), `Divide ${n} repeatedly by ${base} and read the remainders upward: ${ans}.`);
  },
  function bstTraversal(L) {
    const vals = shuffle(Array.from({ length: 20 }, (_, i) => (i + 1) * 5)).slice(0, L < 3 ? 6 : 7);
    let root = null; vals.forEach((v) => { root = bstInsert(root, v); });
    const kind = pick(['preorder', 'postorder']);
    const ans = trav[kind](root, []).join(', ');
    const other = kind === 'preorder' ? 'postorder' : 'preorder';
    return Q('technical', 'Trees', `The keys ${vals.join(', ')} are inserted in that order into an empty binary search tree. What is its ${kind} traversal?`, textOptions(ans, [trav.inorder(root, []).join(', '), trav[other](root, []).join(', '), vals.join(', '), [...trav[kind](root, [])].reverse().join(', '), trav.inorder(root, []).reverse().join(', ')]), `Build the BST by inserting each key, then visit nodes in ${kind} order: ${ans}.`);
  },
  function bubblePass(L) {
    const arr = shuffle(Array.from({ length: 30 }, (_, i) => i + 2)).slice(0, 6);
    const k = rnd(1, 2);
    const a = [...arr];
    for (let p = 0; p < k; p++) for (let i = 0; i < a.length - 1 - p; i++) if (a[i] > a[i + 1]) [a[i], a[i + 1]] = [a[i + 1], a[i]];
    const one = [...arr]; for (let i = 0; i < one.length - 1; i++) if (one[i] > one[i + 1]) [one[i], one[i + 1]] = [one[i + 1], one[i]];
    const wrong = [[...arr].sort((x, y) => x - y).join(', '), (k === 2 ? one : [...arr].reverse()).join(', '), [...a].reverse().join(', ')];
    return Q('technical', 'Sorting', `After ${k} pass${k > 1 ? 'es' : ''} of bubble sort (ascending) on [${arr.join(', ')}], what does the array look like?`, textOptions(a.join(', '), wrong), `Each pass swaps adjacent out-of-order pairs, pushing the largest remaining value to the end. After ${k} pass${k > 1 ? 'es' : ''}: ${a.join(', ')}.`);
  },
  function fifoPageFaults(L) {
    const frames = pick([3, 4]);
    const refs = Array.from({ length: L < 3 ? 9 : 12 }, () => rnd(1, 6));
    const mem = []; let faults = 0;
    for (const r of refs) { if (!mem.includes(r)) { faults++; if (mem.length === frames) mem.shift(); mem.push(r); } }
    let lru = []; let lf = 0;
    for (const r of refs) { if (lru.includes(r)) { lru = lru.filter((x) => x !== r); } else { lf++; if (lru.length === frames) lru.shift(); } lru.push(r); }
    return Q('technical', 'Operating systems', `With ${frames} empty frames and FIFO page replacement, how many page faults occur for the reference string ${refs.join(' ')}?`, numOptions(faults, [lf, faults + 1, new Set(refs).size]), `Simulate FIFO: a fault loads the page and, when frames are full, evicts the oldest page. Total faults = ${faults}.`);
  },
  function fcfsWaiting(L) {
    const n = 3 + (L >= 3 ? 1 : 0);
    const bursts = Array.from({ length: n }, () => rnd(2, 12));
    let t = 0; const waits = bursts.map((b) => { const w = t; t += b; return w; });
    const avg = waits.reduce((s, x) => s + x, 0) / n;
    const sorted = [...bursts].sort((a, b) => a - b); let t2 = 0; const sw = sorted.map((b) => { const w = t2; t2 += b; return w; });
    const sjf = sw.reduce((s, x) => s + x, 0) / n;
    const r = (x) => Math.round(x * 100) / 100;
    return Q('technical', 'Operating systems', `Processes P1…P${n} arrive at time 0 with burst times ${bursts.join(', ')} ms. What is the average waiting time under FCFS?`, textOptions(`${r(avg)} ms`, [`${r(sjf)} ms`, `${r(avg + bursts[0] / n)} ms`, `${r(t / n)} ms`].filter((x) => x !== `${r(avg)} ms`)), `Waiting times are ${waits.join(', ')} ms; average = ${r(avg)} ms.`);
  },
  function sqlCount(L) {
    const depts = ['HR', 'IT', 'Sales', 'Ops'];
    const rows = Array.from({ length: 7 }, (_, i) => ({ id: i + 1, dept: pick(depts), salary: rnd(3, 12) * 5000 }));
    const d = pick(depts), lim = rnd(4, 9) * 5000;
    const ans = rows.filter((r) => r.dept === d && r.salary > lim).length;
    const table = rows.map((r) => `${r.id}  ${r.dept.padEnd(5)} ${r.salary}`).join('\n');
    return Q('technical', 'DBMS / SQL', `Given the table emp(id, dept, salary) below, what does this query return?\nSELECT COUNT(*) FROM emp WHERE dept = '${d}' AND salary > ${lim};`, numOptions(ans, [rows.filter((r) => r.dept === d).length, rows.filter((r) => r.salary > lim).length, ans + 1]), `Rows with dept = '${d}' and salary above ${lim}: ${ans}.`, { code: 'id dept  salary\n' + table });
  },
  function complexity(L) {
    const forms = [
      ['for (i = 0; i < n; i++)\n    for (j = 0; j < n; j++)\n        x++', 'O(n²)'],
      ['for (i = 1; i < n; i = i * 2)\n    x++', 'O(log n)'],
      ['for (i = 0; i < n; i++)\n    for (j = 1; j < n; j = j * 2)\n        x++', 'O(n log n)'],
      ['for (i = 0; i < n; i++)\n    x++\nfor (j = 0; j < n; j++)\n    x++', 'O(n)'],
      ['for (i = 0; i < n; i++)\n    for (j = 0; j < i; j++)\n        for (k = 0; k < 10; k++)\n            x++', 'O(n²)'],
      ['i = n\nwhile (i > 0)\n    i = i / 3', 'O(log n)'],
      ['for (i = 0; i < n; i++)\n    for (j = 0; j < n; j++)\n        for (k = 0; k < n; k++)\n            x++', 'O(n³)'],
      ['for (i = 0; i * i < n; i++)\n    x++', 'O(√n)'],
    ];
    const [code, ans] = pick(forms);
    const v = String.fromCharCode(97 + rnd(0, 3));
    const renamed = code.replace(/\bx\b/g, v === 'x' ? 'count' : v + 'Count');
    return Q('technical', 'Complexity', 'What is the time complexity of this code?', textOptions(ans, ['O(n)', 'O(n²)', 'O(log n)', 'O(n log n)', 'O(n³)', 'O(1)', 'O(√n)']), `Count how many times the innermost statement runs as n grows: ${ans}.`, { code: renamed });
  },
  function subnetHosts(L) {
    const p = rnd(20, 29);
    const ans = 2 ** (32 - p) - 2;
    return Q('technical', 'Computer networks', `How many usable host addresses are there in a /${p} IPv4 subnet?`, numOptions(ans, [2 ** (32 - p), ans - 2, 2 ** (31 - p)]), `2^(32 − ${p}) − 2 = ${ans} (network and broadcast addresses are not usable).`);
  },
);

/* ----------------------------- verbal generators ----------------------------- */
const SYN = [['abundant','plentiful'],['candid','frank'],['diligent','hard-working'],['eminent','distinguished'],['frugal','thrifty'],['gregarious','sociable'],['hostile','unfriendly'],['immense','huge'],['jubilant','joyful'],['lucid','clear'],['meticulous','careful'],['novice','beginner'],['obsolete','outdated'],['prudent','wise'],['reluctant','unwilling'],['scarce','rare'],['tranquil','calm'],['vivid','bright'],['zeal','enthusiasm'],['amiable','friendly'],['brevity','shortness'],['concise','brief'],['debris','rubble'],['elated','delighted'],['feasible','possible'],['genuine','authentic'],['hamper','obstruct'],['imminent','about to happen'],['lethargic','sluggish'],['mitigate','lessen'],['negligent','careless'],['ominous','threatening'],['placid','peaceful'],['rectify','correct'],['sagacious','shrewd'],['tedious','boring'],['ubiquitous','everywhere'],['vindicate','clear of blame'],['wary','cautious'],['adept','skilled'],['benevolent','kind'],['cordial','warm'],['deter','discourage'],['enigma','mystery'],['fatigue','tiredness'],['gullible','easily fooled'],['inevitable','unavoidable'],['lament','mourn'],['mundane','ordinary'],['opulent','luxurious']];
const ANT = [['ancient','modern'],['benign','harmful'],['cautious','reckless'],['decline','accept'],['expand','contract'],['flexible','rigid'],['generous','stingy'],['humble','arrogant'],['inferior','superior'],['lenient','strict'],['maximum','minimum'],['novice','expert'],['optimist','pessimist'],['permanent','temporary'],['reveal','conceal'],['scarcity','abundance'],['transparent','opaque'],['verbose','concise'],['victory','defeat'],['wholesome','unhealthy'],['artificial','natural'],['brave','cowardly'],['complex','simple'],['diminish','increase'],['external','internal'],['fragile','sturdy'],['gloomy','cheerful'],['hostile','friendly'],['import','export'],['justice','injustice'],['lavish','meagre'],['mature','childish'],['narrow','broad'],['obey','defy'],['praise','criticise'],['rapid','slow'],['shallow','deep'],['timid','bold'],['vacant','occupied'],['wisdom','folly']];
const SPELL = [['accommodate','accomodate','acommodate','accommadate'],['necessary','neccessary','necesary','neccesary'],['occurrence','occurence','ocurrence','occurrance'],['separate','seperate','separete','seperete'],['definitely','definately','definitly','defenitely'],['embarrass','embarass','embaras','emmbarrass'],['maintenance','maintainance','maintenence','maintanance'],['committee','commitee','comittee','committe'],['privilege','priviledge','privelege','privilage'],['conscientious','consciencious','conscientous','consientious'],['guarantee','gaurantee','guarentee','garantee'],['independent','independant','indepandent','independint'],['millennium','millenium','milennium','millenniam'],['receive','recieve','receeve','reccieve'],['recommend','reccomend','recomend','reccommend'],['questionnaire','questionaire','questionnair','qustionnaire'],['entrepreneur','entrepeneur','entreprenuer','enterpreneur'],['acknowledgement','acknowlegement','acknowledgment','aknowledgement'],['bureaucracy','beaurocracy','bureacracy','burocracy'],['perseverance','perseverence','persevereance','perserverance'],['occasionally','occassionally','ocasionally','occasionaly'],['convenience','convinience','convenince','conveniance'],['parliament','parliment','parlament','parlaiment'],['rhythm','rythm','rhythem','rhytm'],['tomorrow','tommorow','tomorow','tommorrow'],['pronunciation','pronounciation','pronunciasion','pronunsiation'],['harass','harrass','haras','harras'],['vacuum','vaccum','vacum','vaccuum']];
const ONEWORD = [['A person who cannot be corrected','Incorrigible',['Invincible','Infallible','Indelible']],['One who knows everything','Omniscient',['Omnipotent','Omnipresent','Optimist']],['A speech made without preparation','Extempore',['Monologue','Soliloquy','Eulogy']],['Fear of heights','Acrophobia',['Claustrophobia','Hydrophobia','Xenophobia']],['A person who loves books','Bibliophile',['Philatelist','Lexicographer','Bibliographer']],['That which cannot be read','Illegible',['Ineligible','Inaudible','Invisible']],['A government by the people','Democracy',['Autocracy','Bureaucracy','Monarchy']],['One who walks in sleep','Somnambulist',['Insomniac','Pedestrian','Hypnotist']],['A place where birds are kept','Aviary',['Apiary','Aquarium','Arsenal']],['Killing of one\'s own brother','Fratricide',['Patricide','Regicide','Homicide']],['A person who is new to a profession','Novice',['Veteran','Amateur','Expert']],['Something that cannot be avoided','Inevitable',['Invincible','Indispensable','Irrevocable']],['One who does not believe in God','Atheist',['Theist','Agnostic','Pagan']],['A list of items to be discussed at a meeting','Agenda',['Minutes','Memorandum','Manifesto']],['Study of ancient things','Archaeology',['Anthropology','Astrology','Etymology']],['A person who eats too much','Glutton',['Gourmet','Epicure','Cannibal']],['Animals that eat plants','Herbivores',['Carnivores','Omnivores','Insectivores']],['A word that means the opposite of another','Antonym',['Synonym','Homonym','Acronym']],['Handwriting that is difficult to read','Scrawl',['Calligraphy','Manuscript','Autograph']],['A period of ten years','Decade',['Century','Millennium','Score']],['One who hates mankind','Misanthrope',['Philanthropist','Misogynist','Pessimist']],['Something that can be easily broken','Fragile',['Flexible','Feeble','Fertile']],['A person who pays rent for property','Tenant',['Landlord','Lessor','Proprietor']],['The art of beautiful handwriting','Calligraphy',['Cartography','Stenography','Typography']],['A cure for all diseases','Panacea',['Placebo','Antidote','Vaccine']],['One who collects stamps','Philatelist',['Numismatist','Botanist','Archivist']],['A building where dead bodies are kept','Mortuary',['Cemetery','Sanatorium','Infirmary']],['Words written on a tombstone','Epitaph',['Epilogue','Epigram','Epithet']]];

const VERBAL_GEN = [
  function synonym(L) {
    const [w, ans] = pick(SYN);
    const wrong = shuffle(SYN.filter((x) => x[0] !== w)).slice(0, 3).map((x) => x[1]);
    return Q('verbal', 'Synonyms', `Choose the word closest in meaning to "${w.toUpperCase()}".`, textOptions(ans, wrong), `"${w}" means ${ans}.`);
  },
  function antonym(L) {
    const [w, ans] = pick(ANT);
    const near = SYN.find((x) => x[0] === w);
    const wrong = shuffle(ANT.filter((x) => x[0] !== w)).slice(0, 3).map((x) => x[1]);
    if (near) wrong[0] = near[1];
    return Q('verbal', 'Antonyms', `Choose the word most nearly OPPOSITE in meaning to "${w.toUpperCase()}".`, textOptions(ans, wrong), `The opposite of "${w}" is "${ans}".`);
  },
  function spelling(L) {
    const [ok, ...bad] = pick(SPELL);
    return Q('verbal', 'Spelling', 'Which word is spelt correctly?', textOptions(ok, bad), `The correct spelling is "${ok}".`);
  },
  function oneWord(L) {
    const [phrase, ans, wrong] = pick(ONEWORD);
    return Q('verbal', 'One-word substitution', `Choose the one word for: "${phrase}".`, textOptions(ans, wrong), `"${ans}" means ${phrase.charAt(0).toLowerCase() + phrase.slice(1)}.`);
  },
];

/* ----------------------------- AI writer ----------------------------- */
const AI_BRIEF = {
  technical: { what: 'technical MCQs', spread: 'Spread them across data structures, algorithms, DBMS/SQL, operating systems, OOP and computer networks.', topic: 'CS fundamentals' },
  verbal: { what: 'English verbal-ability MCQs', spread: 'Mix synonyms, antonyms, error spotting, sentence completion, para jumbles and one-word substitution. Use Indian English workplace contexts.', topic: 'Verbal ability' },
};

async function aiSection(section, company, level, count, seen) {
  const brief = AI_BRIEF[section];
  if (!brief || !isAiEnabled() || count <= 0) return [];
  const difficulty = ['easy', 'easy to medium', 'medium', 'medium to hard', 'hard'][level - 1];
  try {
    const data = await Promise.race([
      askAiForJson({
        system: 'You write original multiple-choice questions for campus placement mock tests in India. Each question has exactly one correct answer among four options and is unambiguous. Never copy questions from real company papers. Respond with JSON only.',
        prompt: `Write ${count + 2} ${difficulty} ${brief.what} in the style of a ${company} online assessment. ${brief.spread}
Every question must be different from typical textbook examples; vary names, numbers and wording.
Respond in this exact shape:
{ "questions": [ { "q": "...", "options": ["...","...","...","..."], "answer": 0, "explanation": "one sentence", "topic": "short topic name" } ] }
"answer" is the 0-based index of the correct option.`,
        maxTokens: 2200,
      }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('AI timeout')), 15000)),
    ]);
    return (Array.isArray(data.questions) ? data.questions : [])
      .filter((x) => x && typeof x.q === 'string' && Array.isArray(x.options) && x.options.length === 4 && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < 4 && new Set(x.options).size === 4)
      .map((x) => ({ id: qid('a', x.q), section, topic: String(x.topic || brief.topic), q: x.q, options: x.options.map(String), answer: x.answer, explanation: String(x.explanation || ''), source: 'ai' }))
      .filter((x) => !seen.has(x.id))
      .slice(0, count);
  } catch (e) {
    console.error(`[company-tests] AI ${section} questions skipped:`, e.message);
    return [];
  }
}

/* --------------------------- paper builder --------------------------- */
const DIFF_FOR_LEVEL = { 1: [1], 2: [1, 2], 3: [2], 4: [2, 3], 5: [3] };

// Picks bank items the student has not seen yet (for this company), at
// the right difficulty, falling back to seen items only when unseen ones
// run out.
function fromBank(bank, n, level, seen) {
  const want = DIFF_FOR_LEVEL[level] || [1, 2, 3];
  const tiers = [
    bank.filter((x) => !seen.has(x.id) && want.includes(x.diff)),
    bank.filter((x) => !seen.has(x.id) && !want.includes(x.diff)),
    bank.filter((x) => seen.has(x.id)),
  ];
  const out = [];
  for (const t of tiers) { for (const x of shuffle(t)) { if (out.length >= n) break; out.push(x); } }
  return out.slice(0, n).map((x) => {
    const order = shuffle([0, 1, 2, 3]);
    return { id: x.id, section: x.section, topic: x.topic, q: x.q, code: x.code, options: order.map((i) => x.options[i]), answer: order.indexOf(x.answer), explanation: x.explanation };
  });
}

// Draws from the generators until it has n valid questions the student has
// never been given before. Only if that proves impossible after many draws
// (which would take a very large number of papers) does it accept a repeat.
function fromGenerators(gens, n, level, seen = new Set()) {
  const out = [];
  const ids = new Set();
  const order = shuffle(gens);
  const accept = (item, allowSeen) => {
    if (!item || item.options.length !== 4 || new Set(item.options).size !== 4 || item.answer < 0) return false;
    const id = qid('g', item.q, item.code);
    if (ids.has(id) || (!allowSeen && seen.has(id))) return false;
    ids.add(id); out.push({ ...item, id }); return true;
  };
  for (let i = 0; out.length < n && i < n * 40; i++) {
    try { accept(order[i % order.length](level), false); } catch (e) { /* skip a bad draw */ }
  }
  for (let i = 0; out.length < n && i < n * 10; i++) {
    try { accept(order[i % order.length](level), true); } catch (e) { /* skip a bad draw */ }
  }
  return out;
}

async function buildPaper({ company, level, sections, seen }) {
  const paper = [];
  for (const s of sections) {
    let items = [];
    if (s.key === 'quant') items = fromGenerators(QUANT, s.count, level, seen);
    if (s.key === 'pseudocode') items = fromGenerators(PSEUDO, s.count, level, seen);
    if (s.key === 'logical') {
      const unseenBank = LOGIC_BANK.filter((x) => !seen.has(x.id)).length;
      const nBank = Math.min(Math.floor(s.count / 3), unseenBank);
      items = [...fromGenerators(LOGICAL, s.count - nBank, level, seen), ...fromBank(LOGIC_BANK, nBank, level, seen)];
    }
    if (s.key === 'verbal') {
      // Half written fresh by AI when it is on; the rest from unseen bank items.
      const ai = await aiSection('verbal', company, level, Math.ceil(s.count / 2), seen);
      const rest = s.count - ai.length;
      const unseenBank = VERBAL_BANK.filter((x) => !seen.has(x.id)).length;
      const nBank = Math.min(Math.ceil(rest / 2), unseenBank);
      items = [...ai, ...fromBank(VERBAL_BANK, nBank, level, seen), ...fromGenerators(VERBAL_GEN, rest - nBank, level, seen)];
    }
    if (s.key === 'technical') {
      const nAi = Math.floor(s.count * 0.4);
      const nGen = Math.max(1, Math.floor(s.count * 0.2));
      const ai = await aiSection('technical', company, level, nAi, seen);
      // Concept questions from the bank only while unseen ones remain; the
      // computed generators (traversals, page faults, SQL, complexity…) fill
      // the rest with brand-new questions.
      const unseenBank = TECH_BANK.filter((x) => !seen.has(x.id)).length;
      const nBank = Math.min(s.count - ai.length - nGen, unseenBank);
      const bank = fromBank(TECH_BANK, nBank, level, seen);
      const gen = fromGenerators(TECH_GEN, s.count - ai.length - bank.length, level, seen);
      items = [...ai, ...gen, ...bank];
    }
    shuffle(items).slice(0, s.count).forEach((it) => paper.push({ ...it, section: s.key, sectionLabel: s.label }));
  }
  return paper;
}

module.exports = { buildPaper, _internals: { QUANT, LOGICAL, PSEUDO, TECH_GEN, VERBAL_GEN, numOptions } };

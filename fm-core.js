// YM2151（OPM）風 FM 音源のコア。AudioWorklet と、その代わりの ScriptProcessor の両方で使う。
// 仕組みは実機と同じ：1音に4オペレーター（M1 C1 M2 C2）、8通りのアルゴリズム、M1 の自己フィードバック、
// 4段エンベロープ（AR D1R D1L D2R RR）、LFO のビブラート、チャンネルごとの左右振り分け、C2 のノイズ切り替え。
// 倍率は実機の MUL（0.5, 1〜15）× DT2（1, 1.41, 1.57, 1.73）の組み合わせだけを使う。音色と効果音はこのゲームのオリジナル。
const SIN = new Float32Array(1024);
for (let i = 0; i < 1024; i++) SIN[i] = Math.sin((i + .5) / 1024 * 2 * Math.PI);
const AMP = new Float32Array(4097);
for (let i = 0; i <= 4096; i++) AMP[i] = i >= 4096 ? 0 : Math.pow(2, -(i * 0.09375) / 6.0206);
const FB = [0, 1/32, 1/16, 1/8, 1/4, 1/2, 1, 2];
// 各オペレーターがどこから変調を受けるか、どれが出力されるか（計算順 M1→C1→M2→C2）
const ALG = [
  {in:[[], [0], [1], [2]], out:[3]},
  {in:[[], [], [0, 1], [2]], out:[3]},
  {in:[[], [], [1], [0, 2]], out:[3]},
  {in:[[], [0], [], [1, 2]], out:[3]},
  {in:[[], [0], [], [2]], out:[1, 3]},
  {in:[[], [0], [0], [0]], out:[1, 2, 3]},
  {in:[[], [0], [], []], out:[1, 2, 3]},
  {in:[[], [], [], []], out:[0, 1, 2, 3]},
];
// 音色：[mul, dt(セント), tl(0-127), ar(0-31), d1r, d1l(0-15), d2r, rr(0-15)]
const OFF = [1, 0, 127, 31, 0, 15, 0, 15];
const PATCH = {
  // 白いノイズ（実機の C2 ノイズ）。主役にはせず、アタックの「サッ」にだけ使う
  noise: {alg:7, fb:0, noise:true, ops:[OFF, OFF, OFF, [1, 0, 0, 31, 0, 0, 0, 9]]},
  // 自己フィードバックを最大にした M1 の濁った音。FM らしいザラついた噴射音
  fbn:   {alg:7, fb:7, ops:[[1, 0, 0, 31, 0, 0, 0, 8], OFF, OFF, OFF]},
  // FM のキック：変調が一瞬で消えて、太いサインの「ドッ」が残る
  kick:  {alg:4, fb:5, ops:[[1, 0, 10, 31, 18, 15, 0, 10], [1, 0, 0, 31, 8, 4, 4, 9], [2, 0, 24, 31, 16, 15, 0, 10], [.5, 8, 8, 31, 8, 4, 4, 9]]},
  // 鉄の「ガィーン」：整数倍でない倍率で金属的な響き
  clang: {alg:4, fb:3, ops:[[3.46, 0, 10, 31, 12, 10, 5, 7], [1, 0, 0, 31, 8, 4, 5, 7], [7.07, 0, 16, 31, 14, 12, 5, 7], [1.41, 0, 6, 31, 9, 5, 5, 7]]},
  // レンガの「コッ」：木や石を叩いたような短い音
  wood:  {alg:4, fb:4, ops:[[2.82, 0, 14, 31, 20, 15, 0, 10], [1, 0, 0, 31, 15, 15, 0, 10], [4.71, 0, 20, 31, 22, 15, 0, 10], [1.41, 0, 8, 31, 17, 15, 0, 10]]},
  // ガラスの「キィン」：FM のベル
  bell:  {alg:4, fb:2, ops:[[3.46, 0, 14, 31, 12, 12, 4, 7], [1, 0, 2, 31, 9, 8, 5, 7], [7.07, 0, 20, 31, 13, 12, 4, 7], [2.82, 0, 8, 31, 10, 9, 5, 7]]},
  // 起爆の電子音：明るいクラビ系
  beep:  {alg:4, fb:4, ops:[[1, 0, 18, 31, 0, 0, 0, 15], [1, 0, 0, 31, 0, 0, 0, 13], [3, 0, 28, 31, 8, 15, 0, 15], [2, 3, 12, 31, 0, 0, 0, 13]]},
  // 爆破のうなり：強い自己フィードバックで低い音を濁らせる
  roar:  {alg:4, fb:7, ops:[[1, 0, 6, 31, 6, 4, 4, 8], [.5, 0, 0, 31, 8, 3, 5, 8], [1.41, 0, 8, 31, 7, 4, 4, 8], [1, 0, 4, 31, 9, 4, 5, 8]]},
  // 爆破用の重いキック：変調で「バッ」と割れてから、長く太い低音が残る
  subkick: {alg:4, fb:6, ops:[[1, 0, 6, 31, 14, 15, 0, 9], [1, 0, 0, 31, 5, 2, 3, 6], [1.41, 0, 14, 31, 12, 15, 0, 9], [.5, 6, 2, 31, 5, 2, 3, 6]]},
  // 爆破の余韻：低く長いうなり
  growl: {alg:4, fb:7, ops:[[.5, 0, 8, 31, 4, 3, 3, 6], [.5, 0, 0, 20, 4, 2, 3, 6], [1, 0, 12, 31, 5, 4, 3, 6], [.5, -5, 2, 20, 4, 2, 3, 6]]},
  // BGM 用：FM エレピ（高い倍率の変調で「チーン」とした金属的なアタック）
  epiano: {alg:4, fb:2, ops:[[1, 0, 24, 31, 10, 8, 3, 8], [1, 0, 0, 31, 8, 5, 3, 7], [14, 0, 30, 31, 16, 15, 0, 9], [1, 4, 6, 31, 8, 6, 3, 7]]},
  // BGM 用：スネア（FM の胴鳴り＋ノイズ）とハイハット
  snare: {alg:4, fb:4, noise:true, ops:[[1, 0, 20, 31, 20, 15, 0, 12], [1, 0, 4, 31, 16, 15, 0, 11], OFF, [1, 0, 4, 31, 15, 15, 0, 11]]},
  hat:   {alg:7, fb:0, noise:true, ops:[OFF, OFF, OFF, [1, 0, 10, 31, 24, 15, 0, 14]]},
  // 金管：変調側のアタックを遅くして「パァー」と明るくなる。ビブラートつき
  brass: {alg:4, fb:5, lfo:{hz:5.6, pm:14}, ops:[[1, 0, 18, 13, 6, 3, 2, 8], [1, 0, 0, 20, 4, 2, 1, 8], [1, 6, 22, 13, 6, 3, 2, 8], [1, -6, 3, 20, 4, 2, 1, 8]]},
  // ベース：ゴロッとした FM スラップベース。高い倍率の変調を一瞬だけ当てて「ベチッ」と鳴らす
  bass:  {alg:4, fb:6, ops:[[1, 0, 16, 31, 10, 6, 3, 9], [.5, 0, 0, 31, 7, 3, 3, 9], [7, 0, 20, 31, 24, 15, 0, 12], [.5, 3, 6, 31, 7, 3, 3, 9]]},
};
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const lerpExp = (a, b, k) => a * Math.pow(b / a, Math.max(0, Math.min(1, k)));
// 音符の並び [[開始tick, ノート], ...] を台本に変える
const seq = (notes, off, end, bend) => t => {
  if (t > end) return {end:true};
  let cur = notes[0], on = false;
  for (const n of notes){ if (t >= n[0]) cur = n; if (t === n[0]) on = true; }
  return {f:N(cur[1]) * (bend ? bend(t) : 1), on:on && t > 0, off:t === off};
};
// 効果音：層ごとに音色、左右（-1〜1、'r' は毎回ランダム）、1/60秒ごとの台本。台本は {f, n, v, on, off, end} を返す
const SFX = {
  whoosh: [
    {p:'fbn', v:.5, s:t => t > 26 ? {end:true} : t === 16 ? {off:true} : {f:lerpExp(1400, 220, t / 16), v:Math.min(1, (t + 1) / 6)}},
    {p:'noise', v:.18, s:t => t > 12 ? {end:true} : {n:lerpExp(6000, 900, t / 10), off:t === 8}},
  ],
  hit: [
    {p:'kick', v:1, s:(t, x) => t > 34 ? {end:true} : {f:lerpExp(170 * x.pitch, 38, t / 10), off:t === 12}},
    {p:'clang', v:.5, pan:.3, s:(t, x) => t > 60 ? {end:true} : {f:98 * x.pitch, off:t === 20}},
    {p:'fbn', v:.45, s:t => t > 14 ? {end:true} : {f:lerpExp(900, 160, t / 6), off:t === 4}},
  ],
  brick: [{p:'wood', v:.55, pan:'r', s:(t, x) => t > 14 ? {end:true} : {f:300 * x.pitch, off:t === 2}}],
  // ねらいの操作：つかんだ「カチ」と、投げずに離した「コ」
  tick: [{p:'wood', v:.32, s:(t, x) => t > 7 ? {end:true} : {f:620 * x.pitch, off:t === 1}}],
  brick3: [
    {p:'kick', v:.7, s:(t, x) => t > 20 ? {end:true} : {f:lerpExp(130 * x.pitch, 45, t / 6), off:t === 5}},
    {p:'wood', v:.4, pan:'r', s:(t, x) => t > 12 ? {end:true} : {f:180 * x.pitch, off:t === 2}},
    {p:'fbn', v:.3, s:t => t > 10 ? {end:true} : {f:420, off:t === 3}},
  ],
  glass: [
    {p:'bell', v:.42, pan:'r', s:(t, x) => {
      const hits = [0, 4, 9, 15], k = hits.indexOf(t), mul = [1, 1.335, .89, 1.5];
      return t > 46 ? {end:true} : k >= 0 ? {f:1900 * x.pitch * mul[k], on:k > 0} : {off:t === 26};
    }},
    {p:'noise', v:.16, s:t => t > 6 ? {end:true} : {n:9000, off:t === 2}},
  ],
  beep: [{p:'beep', v:.4, s:t => t > 14 ? {end:true} : {f:1175, off:t === 6}}],
  // 爆破：低いキックで「ドッ」、濁ったうなりで「ゴォ」、少し遅れて地響き
  boom: [
    {p:'subkick', v:1, s:(t, x) => t > 80 ? {end:true} : {f:lerpExp(95 * x.pitch, 30, t / 20), off:t === 26}},
    {p:'roar', v:.9, pan:'r', s:(t, x) => t > 100 ? {end:true} : {f:lerpExp(55 * x.pitch, 20, t / 50), off:t === 40}},
    {p:'growl', v:.8, s:(t, x) => t > 120 ? {end:true} : t < 7 ? {f:40 * x.pitch, v:0} : {f:lerpExp(40 * x.pitch, 24, (t - 7) / 60), on:t === 7, off:t === 50}},
    {p:'noise', v:.12, s:t => t > 12 ? {end:true} : {n:lerpExp(2500, 200, t / 8), off:t === 4}},
  ],
  // 明るい上昇ファンファーレ（オリジナル）
  clear: [
    {p:'brass', v:.5, pan:-.35, s:seq([[0, 67], [6, 72], [12, 76], [18, 79], [30, 84]], 70, 110)},
    {p:'brass', v:.34, pan:.35, s:seq([[0, 64], [6, 67], [12, 72], [18, 76], [30, 79]], 70, 110)},
    {p:'bass', v:.55, s:seq([[0, 48], [18, 43], [30, 48]], 70, 110)},
  ],
  // しょんぼり下降（オリジナル）
  fail: [
    {p:'brass', v:.5, pan:-.3, s:seq([[0, 72], [10, 71], [20, 70], [30, 69]], 72, 110, t => t < 34 ? 1 : lerpExp(1, .92, (t - 34) / 36))},
    {p:'brass', v:.32, pan:.3, s:seq([[0, 67], [10, 66], [20, 65], [30, 64]], 72, 110, t => t < 34 ? 1 : lerpExp(1, .92, (t - 34) / 36))},
    {p:'bass', v:.5, s:seq([[0, 48], [30, 41]], 72, 110)},
  ],
};

// ---------- BGM：ねらっている間に流す、ナムコ基板風のオリジナル曲（Dマイナー、8小節ループ） ----------
// 1小節 = 16分音符16個。音名+オクターブ、'-' は伸ばす、'.' は休み
const SONG = {
  lead:[
    'd5 - - - a4 - d5 - f5 - - e5 d5 - c5 -',
    'd5 - - - - - - - . . a4 - c5 - d5 -',
    'f5 - - - e5 - d5 - c5 - - - a#4 - c5 -',
    'e5 - - - - - g5 - e5 - c5 - . . . .',
    'd5 - - - a4 - d5 - f5 - - e5 d5 - c5 -',
    'c6 - - - a5 - f5 - c6 - - a#5 a5 - g5 -',
    'a#5 - - - a5 - g5 - f5 - - - g5 - a5 -',
    'a5 - - - - - - - c#5 - e5 - a5 - c#6 -',
  ],
  // 小節ごとのコード（根音の音名番号 C=0、m=マイナー / M=メジャー）
  chords:[[2, 'm'], [2, 'm'], [10, 'M'], [0, 'M'], [2, 'm'], [5, 'M'], [7, 'm'], [9, 'M']],
};
function compileSong(S){
  const PC = {c:0, 'c#':1, d:2, 'd#':3, e:4, f:5, 'f#':6, g:7, 'g#':8, a:9, 'a#':10, b:11};
  const out = {len:S.chords.length * 16, lead:[], bass:[], arp:[], kick:[], snare:[], hat:[]};
  for (const bar of S.lead) for (const tk of bar.trim().split(/\s+/)) out.lead.push(tk === '-' ? -1 : tk === '.' ? -2 : 12 * (+tk.slice(-1) + 1) + PC[tk.slice(0, -1)]);
  // ベース：根音とオクターブ上を跳ねるスラップ、アルペジオ：8分でコードの音を上下
  const BP = 'R.O.R.OR.O.RO.O.', AP = [0, 1, 2, 3, 2, 1, 2, 1];
  S.chords.forEach(([pc, q], b) => {
    const r = 36 + pc, th = q === 'm' ? 3 : 4, tones = [0, th, 7, 12], ab = 60 + pc > 66 ? 48 + pc : 60 + pc, last = b === S.chords.length - 1;
    for (let i = 0; i < 16; i++){
      out.bass.push(BP[i] === 'R' ? r : BP[i] === 'O' ? r + 12 : -1);
      out.arp.push(i % 2 ? -1 : ab + tones[AP[i / 2]]);
      const sn = i === 4 || i === 12 || (last && i >= 13);
      out.kick.push(i === 0 || i === 6 || i === 8 || (b % 4 === 3 && i === 14));
      out.snare.push(sn); out.hat.push(i % 2 === 0 && !sn);
    }
  });
  return out;
}

class Op { constructor(){ this.ph = 0; this.lv = 1023; this.st = 4; this.o1 = 0; this.o2 = 0; this.out = 0; } }
class Voice {
  constructor(){ this.ops = [new Op(), new Op(), new Op(), new Op()]; this.patch = null; this.f = 440; this.fc = 440; this.n = 1000; this.att = 0; this.base = 1; this.script = null; this.t = 0; this.x = null; this.age = 0; this.busy = false; this.lfsr = 1; this.nacc = 0; this.nval = 1; this.gl = .7; this.gr = .7; this.lph = 0; }
}

class FMCore {
  constructor(sr){
    this.sr = sr; this.v = Array.from({length:8}, () => new Voice());
    this.tickLen = sr / 60; this.tickAcc = 0; this.pitch = 1; this.lp = 0; this.lpl = 0; this.lpr = 0; this.vol = 1;
    this.rumble = 0; this.rumbleCur = 0;
    // BGM 用にもう6音（メロディ、ベース、アルペジオ、キック、スネア、ハイハット）
    this.bv = Array.from({length:6}, () => new Voice()); this.all = [...this.v, ...this.bv];
    this.song = compileSong(SONG); this.bgm = null; this.bgmG = 0; this.bgmOn = 1;
    // 基板の出力段：左右の広がりを狭め、帯域を絞り（約40Hz〜6.5kHz）、YM3012 風の浮動小数点 DAC で粗くする
    this.width = .3; this.lpa = 1 - Math.exp(-2 * Math.PI * 6500 / sr); this.hpa = 1 - Math.exp(-2 * Math.PI * 40 / sr);
    this.f1 = [0, 0]; this.f2 = [0, 0]; this.hp = [0, 0];
    this.glide = 1 - Math.exp(-1 / (.004 * sr)); // 音程は 4ms でなめらかに追従させる（段々に動かさない）
    this.dec = new Float32Array(32); this.atk = new Float32Array(32);
    for (let r = 1; r < 32; r++){ this.dec[r] = 1023 / (50 * Math.pow(2, -r * .5) * sr); this.atk[r] = r >= 31 ? 1 : Math.min(1, 5 / (10 * Math.pow(2, -r * .5) * sr)); }
  }
  setAtt(v, vol){ v.att = vol <= .001 ? 4095 : Math.max(0, Math.round(-20 * Math.log10(vol) / .09375)); }
  setPan(v, p){ const a = (Math.max(-1, Math.min(1, p)) + 1) * Math.PI / 4; v.gl = Math.cos(a); v.gr = Math.sin(a); }
  keyOn(v){ for (const o of v.ops) o.st = 0; }
  keyOff(v){ for (const o of v.ops) if (o.st < 3) o.st = 3; }
  alloc(){
    let best = null;
    for (let i = 0; i < 7; i++){ const v = this.v[i]; if (!v.busy) return v; if (!best || v.age > best.age) best = v; }
    return best; // 一番古い音を止めて使う（チャンネル8はゴゴゴ用）
  }
  message(m){
    if (m.type === 'sfx'){
      const layers = SFX[m.name]; if (!layers) return;
      for (const L of layers){
        const v = this.alloc();
        v.patch = PATCH[L.p]; v.script = L.s; v.t = 0; v.x = {pitch:(m.pitch || 1)}; v.base = L.v * (m.vol == null ? 1 : m.vol); v.age = 0; v.busy = true;
        this.setPan(v, L.pan === 'r' ? Math.random() * 1.2 - .6 : (L.pan || 0));
        for (const o of v.ops){ o.lv = 1023; o.ph = 0; o.o1 = o.o2 = 0; }
        this.runScript(v); v.fc = v.f; this.keyOn(v);
      }
    } else if (m.type === 'rumble') this.rumble = Math.max(0, Math.min(1, m.level));
    else if (m.type === 'world'){ this.pitch = m.pitch || 1; this.lp = m.lp || 0; }
    else if (m.type === 'vol') this.vol = m.vol;
    else if (m.type === 'bgm'){ this.bgm = {pos:0, step:m.step || 6, sub:(m.step || 6) - 1, tr:m.tr || 0, stop:false}; this.bgmG = this.bgmOn; }
    else if (m.type === 'bgmStop'){ if (this.bgm) this.bgm.stop = true; }
    else if (m.type === 'bgmOn') this.bgmOn = m.on ? 1 : 0;
  }
  runScript(v){
    const r = v.script(v.t, v.x) || {};
    if (r.end){ this.keyOff(v); v.busy = false; v.script = null; return; }
    if (r.f) v.f = r.f;
    if (r.n) v.n = r.n;
    this.setAtt(v, v.base * (r.v == null ? 1 : r.v));
    if (r.on) this.keyOn(v);
    if (r.off) this.keyOff(v);
    v.t++;
  }
  drum(v, patch, base, pan, script){
    v.patch = PATCH[patch]; v.script = script; v.t = 0; v.x = {pitch:1}; v.base = base; v.busy = true; this.setPan(v, pan);
    for (const o of v.ops){ o.lv = 1023; o.ph = 0; o.o1 = o.o2 = 0; }
    this.runScript(v); v.fc = v.f; this.keyOn(v);
  }
  note(v, patch, val, vol, pan){
    if (val === -1) return;
    if (val === -2){ this.keyOff(v); return; }
    v.patch = PATCH[patch]; this.setPan(v, pan); v.f = v.fc = N(val + this.bgm.tr); this.setAtt(v, vol); this.keyOn(v);
  }
  bgmStep(){
    const S = this.song, p = this.bgm.pos, b = this.bv;
    this.note(b[0], 'brass', S.lead[p], .55, -.2);
    this.note(b[1], 'bass', S.bass[p], .85, 0);
    this.note(b[2], 'epiano', S.arp[p], .32, .4);
    if (S.kick[p]) this.drum(b[3], 'kick', .8, 0, t => t > 16 ? {end:true} : {f:lerpExp(150, 45, t / 5), off:t === 4});
    if (S.snare[p]) this.drum(b[4], 'snare', .5, .1, t => t > 10 ? {end:true} : {f:190, n:7000, off:t === 2});
    if (S.hat[p]) this.drum(b[5], 'hat', .2, -.3, t => t > 4 ? {end:true} : {n:12000, off:t === 1});
  }
  tick(){
    for (const v of this.v){ v.age++; if (v.script) this.runScript(v); }
    const B = this.bgm;
    if (B){
      this.bgmG += ((B.stop ? 0 : this.bgmOn) - this.bgmG) * (B.stop ? .2 : .3);
      if (B.stop && this.bgmG < .01){ for (const v of this.bv){ this.keyOff(v); v.script = null; v.busy = false; } this.bgm = null; }
      else if (++B.sub >= B.step){ B.sub = 0; this.bgmStep(); B.pos = (B.pos + 1) % this.song.len; }
    }
    for (const v of this.bv) if (v.script) this.runScript(v);
    // チャンネル8：崩れているあいだのゴゴゴ（強いフィードバックで濁らせた低いうなり）
    this.rumbleCur += (this.rumble - this.rumbleCur) * .15;
    const rv = this.v[7];
    if (this.rumbleCur > .02){
      if (!rv.busy){ rv.patch = PATCH.roar; rv.busy = true; rv.script = null; this.setPan(rv, 0); rv.fc = rv.f = 40; this.keyOn(rv); }
      rv.f = 34 + this.rumbleCur * 40; this.setAtt(rv, Math.min(.7, this.rumbleCur * 1.1));
    } else if (rv.busy){ this.keyOff(rv); rv.busy = false; }
  }
  env(o, P){
    switch (o.st){
      case 0: o.lv -= (o.lv + 16) * this.atk[P[3]]; if (o.lv <= 0){ o.lv = 0; o.st = 1; } break;
      case 1: o.lv += this.dec[P[4]]; if (o.lv >= P[5] * 64){ o.lv = P[5] * 64; o.st = 2; } break;
      case 2: o.lv += this.dec[P[6]]; break;
      case 3: o.lv += this.dec[P[7] * 2 + 1]; break;
    }
    if (o.lv > 1023){ o.lv = 1023; if (o.st === 3) o.st = 4; }
  }
  board(x, c){
    // 浮動小数点 DAC：仮数 10bit・指数 3bit。大きい音ほど段差が粗くなる
    let v = Math.round(Math.max(-1, Math.min(1, x)) * 32767), sh = 0;
    while (sh < 6 && (Math.abs(v) >> sh) >= 512) sh++;
    v = (v >> sh) << sh; x = v / 32767;
    // アンプ段の帯域制限：2段のローパスと、ごく低いハイパス
    this.f1[c] += (x - this.f1[c]) * this.lpa; this.f2[c] += (this.f1[c] - this.f2[c]) * this.lpa;
    this.hp[c] += (this.f2[c] - this.hp[c]) * this.hpa;
    return this.f2[c] - this.hp[c];
  }
  // outR を省くとモノラル
  process(outL, outR){
    const sr = this.sr;
    for (let i = 0; i < outL.length; i++){
      if (++this.tickAcc >= this.tickLen){ this.tickAcc -= this.tickLen; this.tick(); }
      let L = 0, R = 0, BL = 0, BR = 0;
      for (let k = 0; k < 14; k++){
        const v = this.all[k], pt = v.patch; if (!pt) continue;
        const A = ALG[pt.alg], ops = v.ops;
        v.fc += (v.f - v.fc) * this.glide;
        let f = v.fc * this.pitch;
        if (pt.lfo){ v.lph += pt.lfo.hz / sr; v.lph -= Math.floor(v.lph); f *= Math.pow(2, pt.lfo.pm * Math.sin(v.lph * 2 * Math.PI) / 1200); }
        let any = false;
        for (let j = 0; j < 4; j++){
          const o = ops[j], P = pt.ops[j];
          if (o.st === 4){ o.out = 0; continue; }
          any = true;
          this.env(o, P);
          let mod = 0;
          if (j === 0) mod = (o.o1 + o.o2) * .5 * FB[pt.fb];
          else for (const s of A.in[j]) mod += ops[s].out;
          const att = (o.lv + P[2] * 8 + v.att) | 0;
          let s;
          if (j === 3 && pt.noise){
            v.nacc += v.n * this.pitch / sr;
            while (v.nacc >= 1){ v.nacc -= 1; const b = (v.lfsr ^ (v.lfsr >> 3)) & 1; v.lfsr = (v.lfsr >> 1) | (b << 16); v.nval = (v.lfsr & 1) ? 1 : -1; }
            s = v.nval;
          } else s = SIN[Math.floor((o.ph + mod) * 1024) & 1023];
          // 実機と同じく 14bit 程度の精度
          const y = att >= 4096 ? 0 : Math.round(s * AMP[att] * 8192) / 8192;
          o.o2 = o.o1; o.o1 = y; o.out = y;
          o.ph += f * P[0] * Math.pow(2, P[1] / 1200) / sr; o.ph -= Math.floor(o.ph);
        }
        if (!any){ if (!v.busy) v.patch = null; continue; }
        let m = 0; for (const j of A.out) m += ops[j].out;
        if (k < 8){ L += m * v.gl; R += m * v.gr; } else { BL += m * v.gl; BR += m * v.gr; }
      }
      // BGM は効果音より控えめに
      L += BL * this.bgmG * .5; R += BR * this.bgmG * .5;
      L *= .2 * this.vol; R *= .2 * this.vol;
      // 左右を寄せて、ひとかたまりで鳴らす
      const mid = (L + R) * .5, side = (L - R) * .5 * this.width; L = mid + side; R = mid - side;
      L = this.board(L, 0); R = this.board(R, 1);
      // 月面などでは低域だけ通す
      if (this.lp > 0){ this.lpl += (L - this.lpl) * (1 - this.lp); this.lpr += (R - this.lpr) * (1 - this.lp); L = this.lpl; R = this.lpr; }
      outL[i] = L; if (outR) outR[i] = R;
    }
  }
}

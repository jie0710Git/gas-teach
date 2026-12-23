/* 示範模式：在瀏覽器裡模擬萬用調查表的 Code.gs，資料只存在這台電腦的瀏覽器，不會送到任何地方 */
(function () {
  var KEY = 'gas-demo-general-v1';
  var CHOICE = { radio: 1, checkbox: 1, select: 1 };
  var Q = [
    { id: 'q1', label: '處室／年級', type: 'select', options: ['教務處', '學務處', '總務處', '輔導室', '一年級', '二年級', '三年級', '四年級', '五年級', '六年級'], required: true, hint: '', qty: false },
    { id: 'q2', label: '飲料', type: 'radio', options: ['珍珠奶茶=55', '四季春青茶=35', '冬瓜檸檬=45', '鮮奶綠=60'], required: true, hint: '選項後面的數字是價格', qty: false },
    { id: 'q3', label: '甜度', type: 'radio', options: ['正常', '少糖', '半糖', '微糖', '無糖'], required: true, hint: '', qty: false },
    { id: 'q4', label: '冰塊', type: 'radio', options: ['正常冰', '少冰', '微冰', '去冰', '熱'], required: true, hint: '', qty: false },
    { id: 'q5', label: '加料', type: 'checkbox', options: ['珍珠=10', '椰果=10', '布丁=15'], required: false, hint: '可複選', qty: false },
    { id: 'q6', label: '杯數', type: 'number', options: [], required: true, hint: '金額會乘上杯數', qty: true },
    { id: 'q7', label: '備註', type: 'textarea', options: [], required: false, hint: '', qty: false }
  ];
  function sample(t, n, dep, d, s, i, add, c, note, amt) {
    return { '填報時間': t, '填寫人': n, '處室／年級': dep, '飲料': d, '甜度': s, '冰塊': i, '加料': add, '杯數': String(c), '備註': note, '金額': String(amt) };
  }
  var DEF = {
    settings: { title: '週五下午茶・飲料訂購', desc: '這週五下午茶，每人一杯。請在截止前填寫，用同一個名字再送一次會覆蓋前一筆。（示範模式：資料只存在你的瀏覽器）',
      deadline: '', open: true, nameLabel: '姓名', allowEdit: true, showSummary: true, questions: Q,
      color: '#1F7A4A', bg: 'gray', font: 'sans', header: 'block', radius: 'round', icon: '🧋', submitText: '送出', thanks: '已收到，謝謝！',
      scene: 'bubble', critters: [{ icon: '🧋', name: '珍奶', lines: ['週五下午茶，記得在截止前填喔！', '甜度和冰塊都要選喔～', '用同一個名字再送一次，會更新你的填答。'] }, { icon: '🐱', name: '小貓', lines: ['喵～我要半糖少冰！', '填完可以看看下面的統計喔。'] }] },
    headers: ['填報時間', '填寫人', '處室／年級', '飲料', '甜度', '冰塊', '加料', '杯數', '備註', '金額'],
    rows: [
      sample('2026/12/1 08:12', '陳雅婷', '教務處', '珍珠奶茶', '半糖', '少冰', '', 1, '', 55),
      sample('2026/12/1 09:40', '黃建志', '三年級', '四季春青茶', '無糖', '去冰', '椰果', 2, '一杯幫林老師點', 90),
      sample('2026/12/1 10:05', '林美君', '學務處', '珍珠奶茶', '半糖', '少冰', '', 1, '', 55),
      sample('2026/12/1 12:30', '張志豪', '總務處', '鮮奶綠', '微糖', '正常冰', '布丁', 1, '', 75)
    ],
    pw: 'demo'
  };
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY)); if (v && v.settings) return v; } catch (e) {} return JSON.parse(JSON.stringify(DEF)); }
  function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
  var mem = load();
  ['bg', 'font', 'header', 'radius', 'icon', 'submitText', 'thanks', 'color', 'scene', 'critters'].forEach(function (k) { if (mem.settings[k] === undefined) mem.settings[k] = DEF.settings[k]; });
  function get() { return mem; }
  function put(db) { mem = db; save(db); }

  function parseOpt(o) { var m = String(o).match(/^(.*?)\s*[=＝]\s*\$?\s*(\d+(?:\.\d+)?)\s*元?$/); return m && m[1] ? { name: m[1].trim(), price: +m[2] } : { name: String(o).trim(), price: null }; }
  function hasPrice(s) { return s.questions.some(function (q) { return CHOICE[q.type] && q.options.some(function (o) { return parseOpt(o).price != null; }); }); }
  function columns(s) { return ['填報時間', '填寫人'].concat(s.questions.map(function (q) { return q.label; })).concat(hasPrice(s) ? ['金額'] : []); }
  function ensure(db) { columns(db.settings).forEach(function (c) { if (db.headers.indexOf(c) < 0) db.headers.push(c); }); }
  function status(s) {
    if (!s.open) return { open: false, reason: '目前暫停填寫' };
    if (s.deadline && new Date() > new Date(s.deadline)) return { open: false, reason: '已超過填寫截止時間' };
    return { open: true, reason: '' };
  }
  function stamp() { var d = new Date(); return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
  function withRow(db) { return db.rows.map(function (r, i) { var o = { _row: i + 2 }; db.headers.forEach(function (h) { o[h] = r[h] == null ? '' : String(r[h]); }); return o; }); }
  function summary(db) {
    var s = db.settings;
    return { total: db.rows.length, q: s.questions.filter(function (q) { return CHOICE[q.type]; }).map(function (q) {
      var c = {}; q.options.forEach(function (o) { c[parseOpt(o).name] = 0; });
      db.rows.forEach(function (r) { String(r[q.label] || '').split('、').forEach(function (v) { if (v in c) c[v]++; }); });
      return { label: q.label, counts: c };
    }) };
  }
  function adminData(db) { return { settings: db.settings, status: status(db.settings), headers: db.headers.slice(), rows: withRow(db), frontUrl: new URL('demo-general.html', location.href).href, sheetUrl: 'https://sheets.new' }; }
  function auth(t) { if (t !== 'demo-token') throw new Error('登入已逾時，請重新登入'); }
  function clean(qs) {
    if (!Array.isArray(qs) || !qs.length) throw new Error('至少要有一題');
    var seen = {};
    return qs.map(function (q, i) {
      var label = String(q.label || '').trim();
      if (!label) throw new Error('第 ' + (i + 1) + ' 題沒有題目文字');
      if (label === '填報時間' || label === '填寫人' || label === '金額') throw new Error('題目不能取名為「' + label + '」');
      if (seen[label]) throw new Error('有兩題同名：' + label); seen[label] = 1;
      var type = ['text', 'textarea', 'radio', 'checkbox', 'select', 'number', 'date'].indexOf(q.type) >= 0 ? q.type : 'text';
      var options = (q.options || []).map(function (o) { return String(o).trim(); }).filter(String);
      if (CHOICE[type] && !options.length) throw new Error('「' + label + '」至少要有一個選項');
      return { id: q.id || 'q' + Date.now() + i, label: label, type: type, options: CHOICE[type] ? options : [], required: !!q.required, hint: String(q.hint || '').trim(), qty: type === 'number' && !!q.qty };
    });
  }

  var API = {
    getPublicConfig: function () {
      var db = get(), s = db.settings, st = status(s);
      return { title: s.title, desc: s.desc, deadline: s.deadline, nameLabel: s.nameLabel, allowEdit: s.allowEdit,
        style: { color: s.color, bg: s.bg, font: s.font, header: s.header, radius: s.radius, icon: s.icon, submitText: s.submitText, thanks: s.thanks, scene: s.scene, critters: s.critters },
        questions: s.questions.map(function (q) { return { label: q.label, type: q.type, required: q.required, hint: q.hint, qty: q.qty, options: q.options.map(parseOpt) }; }),
        priced: hasPrice(s), summary: s.showSummary ? summary(db) : null, open: st.open, reason: st.reason, adminUrl: 'demo-general-admin.html' };
    },
    submitForm: function (d) {
      var db = get(), s = db.settings, st = status(s);
      if (!st.open) throw new Error(st.reason);
      var name = String(d && d.name || '').trim(); if (!name) throw new Error('請填寫' + s.nameLabel);
      var ans = d.answers || {}, out = {}, amount = 0, qty = 1;
      s.questions.forEach(function (q) {
        var v = ans[q.label];
        if (CHOICE[q.type]) {
          var opts = q.options.map(parseOpt), names = opts.map(function (o) { return o.name; });
          var pick = (q.type === 'checkbox' ? (v || []) : (v ? [v] : [])).filter(function (x) { return names.indexOf(x) >= 0; });
          if (q.required && !pick.length) throw new Error('請選擇：' + q.label);
          pick.forEach(function (x) { var o = opts[names.indexOf(x)]; if (o.price != null) amount += o.price; });
          out[q.label] = pick.join('、');
        } else if (q.type === 'number') {
          v = String(v == null ? '' : v).trim();
          if (v === '') { if (q.required) throw new Error('請填寫：' + q.label); out[q.label] = ''; return; }
          if (!(+v >= 0)) throw new Error(q.label + ' 請填 0 以上的數字');
          out[q.label] = String(+v); if (q.qty) qty *= +v;
        } else { v = String(v == null ? '' : v).trim(); if (q.required && !v) throw new Error('請填寫：' + q.label); out[q.label] = v; }
      });
      var priced = hasPrice(s); amount = Math.round(amount * qty * 100) / 100;
      ensure(db);
      var before = db.rows.length;
      if (s.allowEdit) db.rows = db.rows.filter(function (r) { return r['填寫人'] !== name; });
      var row = { '填報時間': stamp(), '填寫人': name }; Object.keys(out).forEach(function (k) { row[k] = out[k]; });
      if (priced) row['金額'] = String(amount);
      db.rows.push(row); put(db);
      return { updated: db.rows.length <= before, amount: priced ? amount : null };
    },
    adminLogin: function (pw) { if (pw !== get().pw) throw new Error('密碼錯誤（示範密碼是 demo）'); return 'demo-token'; },
    getAdminData: function (t) { auth(t); return adminData(get()); },
    saveSettings: function (t, patch) {
      auth(t); var db = get(), s = JSON.parse(JSON.stringify(db.settings));
      if (patch.password) { if (String(patch.password).length < 6) throw new Error('新密碼至少 6 個字'); db.pw = patch.password; }
      ['title', 'desc', 'deadline', 'open', 'nameLabel', 'allowEdit', 'showSummary', 'questions', 'color', 'bg', 'font', 'header', 'radius', 'icon', 'submitText', 'thanks', 'scene', 'critters'].forEach(function (k) { if (patch[k] !== undefined) s[k] = patch[k]; });
      s.title = String(s.title || '').trim() || '未命名調查'; s.nameLabel = String(s.nameLabel || '').trim() || '姓名';
      s.questions = clean(s.questions);
      s.icon = Array.from(String(s.icon || '').trim()).slice(0, 4).join(''); s.submitText = String(s.submitText || '').trim() || '送出'; s.thanks = String(s.thanks || '').trim() || '已收到，謝謝！';
      if (['none', 'firefly', 'star', 'bubble', 'petal', 'leaf', 'snow'].indexOf(s.scene) < 0) s.scene = 'none';
      s.critters = (Array.isArray(s.critters) ? s.critters : []).map(function (c) { return { icon: Array.from(String(c.icon || '').trim()).slice(0, 4).join(''), name: String(c.name || '').trim().slice(0, 10), lines: (c.lines || []).map(function (l) { return String(l).trim().slice(0, 60); }).filter(String).slice(0, 10) }; }).filter(function (c) { return c.icon; }).slice(0, 6);
      db.settings = s; ensure(db); put(db); return adminData(db);
    },
    deleteRow: function (t, row, name) {
      auth(t); var db = get(), r = db.rows[row - 2];
      if (!r || r['填寫人'] !== name) throw new Error('資料已變動，請重新整理後再刪除');
      db.rows.splice(row - 2, 1); put(db); return adminData(db);
    },
    newRound: function (t) { auth(t); var db = get(); db.rows = []; db.headers = columns(db.settings); put(db); return adminData(db); }
  };

  function Runner(ok, fail) { this._ok = ok; this._fail = fail; }
  Runner.prototype.withSuccessHandler = function (f) { return new Runner(f, this._fail); };
  Runner.prototype.withFailureHandler = function (f) { return new Runner(this._ok, f); };
  Object.keys(API).forEach(function (name) {
    Runner.prototype[name] = function () {
      var args = JSON.parse(JSON.stringify([].slice.call(arguments))), self = this;
      setTimeout(function () {
        try { var r = API[name].apply(null, args); self._ok && self._ok(JSON.parse(JSON.stringify(r))); }
        catch (e) { self._fail && self._fail(e); }
      }, 300);
    };
  });
  window.google = { script: { run: new Runner() } };
  window.resetDemo = function () { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); };
})();

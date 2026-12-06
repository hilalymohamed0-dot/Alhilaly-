(function () {
  var body = document.body, CLS = body.dataset.cls, TITLE = body.dataset.title, PRE = String(body.dataset.pre || '').replace(/[^a-z]/gi, '').toLowerCase();
  var KEY = 'hilali_' + CLS, db = null;
  var COURSES = CLS === 'courses';
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!db || !db.students) db = { students: [], att: {} };
  var IS9 = TITLE.indexOf('التاسع') >= 0;
  var IS_BAK = CLS === 'bakaloria' || TITLE.indexOf('بكالوريا') >= 0;
  var DEF = IS9
    ? { 'رياضيات': 300, 'فيزياء وكيمياء': 200, 'علوم': 300, 'عربي': 600, 'انكليزي': 400, 'فرنسي': 400, 'اجتماعيات': 300, 'ديانة': 200 }
    : IS_BAK
      ? { 'رياضيات': 600, 'فيزياء': 400, 'علوم': 300, 'عربي': 400, 'انكليزي': 300, 'فرنسي': 300, 'ديانة': 200, 'كيمياء': 200 }
      : {};
  var DEFKEYS = Object.keys(DEF);
  if (!db.marks) db.marks = [];
  if (!db.subjects) db.subjects = DEFKEYS.slice();
  else if (!db.subjects.length && DEFKEYS.length && !db.marks.length) db.subjects = DEFKEYS.slice();
  if (!db.maxes) db.maxes = {};
  if (!db.ann) db.ann = [];
  if (!db.hw) db.hw = [];
  if (!db.sch) db.sch = [];
  if (!db.col) db.col = {};
  if (!db.log) db.log = [];
  if (!db.schTs) db.schTs = 0;
  db.subjects.forEach(function (s) { if (db.maxes[s] === undefined && DEF[s] !== undefined) db.maxes[s] = DEF[s]; });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} pushSync(); schedulePortal(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function today() { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function digits(s) { return String(s || '').replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/\D/g, ''); }
  function num(s) {
    s = String(s || '').replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/[٫,،]/g, '.').trim();
    var n = parseFloat(s); return isNaN(n) ? null : n;
  }

  var css = document.createElement('style');
  css.textContent =
    'nav{overflow-x:auto;-webkit-overflow-scrolling:touch}nav button{flex:1 0 auto;white-space:nowrap;padding-left:12px;padding-right:12px}' +
    '.subnav{display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding:8px 12px 2px}.subnav .chip{flex:0 0 auto;white-space:nowrap}' +
    '.mtable{overflow-x:auto}' +
    '.mtable table{width:100%;border-collapse:collapse;font-size:13px}' +
    '.mtable th,.mtable td{border:1px solid rgba(128,128,128,.5);padding:6px 4px;text-align:center}' +
    '.mtable td.nm{text-align:right;white-space:nowrap}' +
    '.mtable td.ls{text-align:right;line-height:1.7}' +
    '@media screen{.printhead{display:none}}' +
    '@media print{' +
    'header.brand,nav,.subnav,.btn,.noprint,button{display:none!important}' +
    'body{background:#fff!important}' +
    '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.printhead{display:flex;align-items:center;gap:14px;border-bottom:3px solid #c9a227;padding-bottom:12px;margin-bottom:16px}' +
    '.printhead img{width:80px;height:80px;object-fit:contain}' +
    '.printhead h2{margin:0 0 4px;font-size:24px}' +
    '.printhead div{font-size:14px;line-height:1.7}' +
    '.card{break-inside:avoid;box-shadow:none!important;border:1px solid #ddd}' +
    '.mtable{overflow:visible}' +
    '.mtable,.mtable *{color:#000!important}' +
    '.mtable th{background:#f3ead0!important}' +
    '.mtable .low{color:#c0392b!important}' +
    '}';
  document.head.appendChild(css);

  var logoData = '';
  try {
    fetch('icon-192.png').then(function (r) { return r.blob(); }).then(function (b) {
      var fr = new FileReader();
      fr.onload = function () { logoData = fr.result; };
      fr.readAsDataURL(b);
    }).catch(function () {});
  } catch (e) {}

  var tab = COURSES ? 'cr' : 'st', date = today(), month = today().slice(0, 7), sel = '', app = document.getElementById('app');
  var subj = '', exTitle = '', exMax = '100', exMaxFor = '', exDate = today(), draft = {}, mkmode = 'in', stuAll = false, stuOpen = false, bulkOpen = false, noteKind = 'gen', noteDraft = '', impOpen = false, impDraft = '', feeFilter = 'all', feeOpen = '', annKind = 'exam', annTitle = '', annD1 = '', annD2 = '', annText = '', certKind = 'top', certText = '';
  var wkEnd = today(), wkExtra = '', frExtra = '', mpBusy = false;
  var hwKind = 'hw', hwSubj = '', hwTitle = '', hwDate = '';
  var scDay = -1, scSubj = '', scA = '', scB = '';
  var smUrl = '', smSubj = '', smTitle = '', smFile = null, smBusy = '', smMsg = '', smList = null, smLoading = false;

  function normName(x) { return String(x || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function parseImport(text) {
    var out = [];
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }).replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim();
      if (!line) return;
      line = line.replace(/^\d{1,3}\s*[.\-)]\s+/, '');
      var phone = '', m = line.match(/\+?\d[\d\s\-]{5,}\d/g);
      if (m) { var last = m[m.length - 1]; phone = digits(last); line = line.replace(last, ' '); }
      var name = line.replace(/[,;،؛\t|]+/g, ' ').replace(/^[\s\-:]+|[\s\-:]+$/g, '').replace(/\s+/g, ' ').trim();
      if (name) out.push({ name: name, phone: phone });
    });
    return out;
  }
  function importCard() {
    if (!impOpen) return '<div class="card"><button class="btn" data-a="impopen">استيراد قائمة طلاب دفعة واحدة</button></div>';
    return '<div class="card"><div class="name">استيراد قائمة طلاب</div>' +
      '<div class="sub">ألصق القائمة، كل طالب في سطر: الاسم ثم رقم ولي الأمر (مع رمز الدولة). الرقم اختياري.<br>مثال: أحمد محمد 963944123456</div>' +
      '<textarea id="imp" placeholder="أحمد محمد 963944123456&#10;سارة علي 963955987654" style="width:100%;box-sizing:border-box;min-height:140px;margin-top:8px;padding:10px;border-radius:10px;border:1px solid rgba(128,128,128,.5);background:inherit;color:inherit;font:inherit">' + esc(impDraft) + '</textarea>' +
      '<div class="row" style="margin-top:8px"><button class="btn" data-a="impgo">استيراد</button><button class="btn x" data-a="impopen">إلغاء</button></div></div>';
  }

  function studentsView() {
    var h = '<div class="card"><input id="nm" placeholder="اسم الطالب">' +
      '<input id="ph" type="tel" inputmode="tel" placeholder="رقم ولي الأمر (مع رمز الدولة)" style="margin-top:8px">' +
      '<button class="btn" data-a="add" style="margin-top:8px">إضافة</button></div>';
    h += importCard();
    if (!db.students.length) return h + '<div class="empty">لا يوجد طلاب بعد</div>' + backupCard();
    return h + db.students.map(function (s, i) {
      var p = s.phone ? '<div class="sub" dir="ltr">' + esc(s.phone) + '</div>' : '<div class="sub">لا يوجد رقم ولي أمر</div>';
      return '<div class="card row"><div class="name">' + (i + 1) + '. ' + esc(s.name) + p + '</div>' +
        '<button class="btn" data-a="ph" data-id="' + s.id + '">الرقم</button> ' +
        (isAdmin ? '<button class="btn x" data-a="del" data-id="' + s.id + '">حذف</button>' : '') + '</div>';
    }).join('') + backupCard();
  }

  function lastBackup() { try { return localStorage.getItem('hilalimeta_lastbackup') || ''; } catch (e) { return ''; } }

  function backupBanner() {
    var last = lastBackup(), days = last ? Math.floor((new Date(today()) - new Date(last)) / 86400000) : 999;
    if (last && days < 7) return '';
    var msg = last ? 'مضى ' + days + ' يوم على آخر نسخة احتياطية (' + esc(last) + ').' : 'لم تحفظ أي نسخة احتياطية على هذا الجوال بعد.';
    return '<div class="card noprint" style="border:1px solid #c0392b;background:#fdeeed"><div class="name" style="color:#c0392b">⚠️ حان وقت النسخة الاحتياطية</div>' +
      '<div class="sub" style="margin-top:4px;line-height:1.8">' + msg + ' احفظ نسخة الآن وأرسلها لنفسك على واتساب أو Drive حتى لا يضيع شغلك.</div>' +
      '<button class="btn" data-a="backup" style="margin-top:8px;width:100%">حفظ نسخة احتياطية الآن</button></div>';
  }

  function backupCard() {
    var last = lastBackup(), msg, warn = false;
    if (!last) { msg = 'لم تحفظ نسخة احتياطية بعد'; warn = true; }
    else {
      var days = Math.floor((new Date(today()) - new Date(last)) / 86400000);
      msg = 'آخر نسخة احتياطية: ' + last + (days > 0 ? ' (قبل ' + days + ' يوم)' : ' (اليوم)');
      if (days >= 7) warn = true;
    }
    return '<div class="card"><div class="name">النسخة الاحتياطية</div>' +
      '<div class="sub"' + (warn ? ' style="color:#c0392b"' : '') + '>' + msg + '</div>' +
      '<div class="sub">تشمل كل الصفوف: الطلاب والحضور والعلامات.</div>' +
      '<button class="btn" data-a="backup" style="margin-top:8px">حفظ نسخة احتياطية</button> ' +
      (isAdmin ? '<button class="btn" data-a="restore" style="margin-top:8px">استرجاع من ملف</button>' : '') +
      '<input type="file" id="rf" style="display:none"></div>' + accountCard();
  }

  function attView() {
    var r = db.att[date] || {}, c = { p: 0, l: 0, a: 0 };
    db.students.forEach(function (s) { if (r[s.id]) c[r[s.id]]++; });
    var h = '<div class="card"><input type="date" id="dt" value="' + date + '"></div>' +
      '<div class="sum"><div><b>' + c.p + '</b>حاضر</div><div><b>' + c.l + '</b>متأخر</div><div><b>' + c.a + '</b>غائب</div></div>';
    if (!db.students.length) return h + '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    var ym = date.slice(0, 7), am = monthAbsMap(ym);
    var fl = db.students.filter(function (s) { return (am[s.id] || 0) >= ABS_LIMIT; });
    if (fl.length) {
      h += '<div class="card alert noprint"><div class="name">⚠️ غياب متكرر هذا الشهر</div><div class="sub">طلاب غابوا ' + ABS_LIMIT + ' مرات أو أكثر خلال ' + ym + '</div>' +
        fl.map(function (s) {
          return '<div class="row brow"><div class="name">' + esc(s.name) + '<div class="sub">غاب ' + am[s.id] + ' مرات</div></div>' +
            (s.phone ? '<button class="btn" data-a="wawarn" data-id="' + s.id + '">تنبيه ولي الأمر</button>' : '<span class="sub warn">لا يوجد رقم</span>') + '</div>';
        }).join('') + '</div>';
    }
    var bl = bulkList();
    if (bl.length) {
      var sent = getSent(), done = bl.filter(function (s) { return sent[s.id] === r[s.id]; }).length, nx = bulkNext();
      h += '<div class="card noprint"><div class="row"><div class="name">رسائل أولياء الأمور<div class="sub">' + bl.length + ' غائب أو متأخر' + (done ? ' · أُرسل ' + done : '') + '</div></div>' +
        '<button class="btn" data-a="bulkopen">' + (bulkOpen ? 'إخفاء' : 'عرض') + '</button></div>';
      if (bulkOpen) {
        h += (nx ? '<button class="btn" data-a="wanext" style="width:100%;margin-top:10px">إرسال للتالي: ' + esc(nx.name) + '</button>'
                 : '<div class="sub" style="margin-top:10px;text-align:center">' + (done ? 'تم إرسال كل الرسائل ✓' : 'لا توجد أرقام لأولياء الأمور') + '</div>') +
          '<div class="plist" style="margin-top:8px">' + bl.map(function (s) {
            var isSent = sent[s.id] === r[s.id];
            return '<div class="row brow"><div class="name">' + esc(s.name) + '<div class="sub">' + (r[s.id] === 'a' ? 'غائب' : 'متأخر') + '</div></div>' +
              (s.phone ? '<button class="btn' + (isSent ? ' sent' : '') + '" data-a="wasend" data-id="' + s.id + '">' + (isSent ? 'تم ✓' : 'إرسال') + '</button>'
                       : '<span class="sub warn">لا يوجد رقم</span>') + '</div>';
          }).join('') + '</div>';
      }
      h += '</div>';
    }
    return h + db.students.map(function (s) {
      function b(v, t) { return '<button class="' + v + (r[s.id] === v ? ' on' : '') + '" data-a="set" data-id="' + s.id + '" data-v="' + v + '">' + t + '</button>'; }
      var wa = (r[s.id] === 'a' || r[s.id] === 'l')
        ? '<button class="btn" data-a="wa" data-id="' + s.id + '" style="margin-top:8px">إرسال واتساب لولي الأمر</button>' : '';
      return '<div class="card"><div class="row"><div class="name">' + esc(s.name) + ((am[s.id] || 0) >= ABS_LIMIT ? ' <span class="dp no">غاب ' + am[s.id] + '</span>' : '') + '</div><div class="st">' + b('p', 'حاضر') + b('l', 'متأخر') + b('a', 'غائب') + '</div></div>' + wa + '</div>';
    }).join('');
  }

  function monthDays(all) {
    return Object.keys(db.att).filter(function (d) {
      return (all || d.slice(0, 7) === month) && Object.keys(db.att[d]).length;
    }).sort();
  }

  function printHead(title, noMonth, label) {
    var per = noMonth ? '' : (label || 'الشهر: ' + month) + ' · ';
    return '<div class="printhead"><img src="icon-192.png" alt=""><div><h2>معهد الهلالي</h2>' +
      '<div>' + esc(TITLE) + ' — ' + esc(title) + '</div>' +
      '<div>' + per + 'تاريخ الإصدار: ' + today() + '</div></div></div>';
  }

  function repView() {
    var days = monthDays(false);
    var h = '<div class="card noprint"><input type="month" id="mo" value="' + month + '">' +
      '<button class="btn" data-a="pdf" style="margin-top:8px">حفظ التقرير PDF</button></div>' +
      '<div class="sum"><div><b>' + days.length + '</b>أيام الشهر</div><div><b>' + db.students.length + '</b>عدد الطلاب</div></div>';
    if (!db.students.length || !days.length) return h + '<div class="empty">لا توجد بيانات حضور في هذا الشهر</div>';
    return h + db.students.map(function (s) {
      var p = 0, l = 0, a = 0;
      days.forEach(function (d) { var v = db.att[d][s.id]; if (v === 'p') p++; else if (v === 'l') l++; else if (v === 'a') a++; });
      var t = p + l + a, pc = t ? Math.round((p + l) / t * 100) : 0;
      var warn = a >= 3 ? ' style="color:#c0392b"' : '';
      return '<div class="card"><div class="row"><div class="name"' + warn + '>' + esc(s.name) + '</div><b>' + pc + '%</b></div>' +
        '<div class="sub">حاضر ' + p + ' · متأخر ' + l + ' · غائب ' + a + '</div><div class="bar"><i style="width:' + pc + '%"></i></div></div>';
    }).join('');
  }

  function curStudent() {
    var st = db.students.filter(function (s) { return s.id === sel; })[0];
    if (!st && db.students.length) { st = db.students[0]; sel = st.id; }
    return st;
  }

  function stuStats(s, all) {
    var o = { p: 0, l: 0, a: 0, pd: [], ad: [], ld: [] };
    monthDays(all).forEach(function (d) {
      var v = db.att[d][s.id];
      if (v === 'p') { o.p++; o.pd.push(d); }
      else if (v === 'l') { o.l++; o.ld.push(d); }
      else if (v === 'a') { o.a++; o.ad.push(d); }
    });
    o.t = o.p + o.l + o.a;
    o.pc = o.t ? Math.round((o.p + o.l) / o.t * 100) : 0;
    return o;
  }

  function subjAvg(sid, sj) {
    var tot = 0, n = 0;
    db.marks.forEach(function (m) {
      if (m.subj === sj && m.scores[sid] !== undefined) { tot += m.scores[sid] / m.max * 100; n++; }
    });
    return n ? Math.round(tot / n) : null;
  }

  var ABS_LIMIT = 3;
  function genAvg(sid) {
    var t = 0, n = 0;
    db.subjects.forEach(function (sj) { var av = subjAvg(sid, sj); if (av !== null) { t += av; n++; } });
    return n ? Math.round(t / n) : null;
  }
  function rankIn(vals, v) { var r = 1; vals.forEach(function (x) { if (x > v) r++; }); return r; }
  function genRank(sid) {
    var mine = genAvg(sid); if (mine === null) return null;
    var all = db.students.map(function (s) { return genAvg(s.id); }).filter(function (x) { return x !== null; });
    return { r: rankIn(all, mine), n: all.length };
  }
  function subjRank(sid, sj) {
    var mine = subjAvg(sid, sj); if (mine === null) return null;
    var all = db.students.map(function (s) { return subjAvg(s.id, sj); }).filter(function (x) { return x !== null; });
    return { r: rankIn(all, mine), n: all.length };
  }
  function rk(o) { return o ? o.r + '/' + o.n : ''; }
  function monthAbsMap(ym) {
    var m = {};
    Object.keys(db.att).forEach(function (d) {
      if (d.slice(0, 7) !== ym) return;
      var r = db.att[d] || {};
      Object.keys(r).forEach(function (id) { if (r[id] === 'a') m[id] = (m[id] || 0) + 1; });
    });
    return m;
  }

  function stuMarks(s) {
    var rows = '', tot = 0, n = 0;
    db.subjects.forEach(function (sj) {
      var ex = db.marks.filter(function (m) { return m.subj === sj && m.scores[s.id] !== undefined; })
        .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      if (!ex.length) return;
      var av = subjAvg(s.id, sj);
      tot += av; n++;
      var list = ex.map(function (m) {
        return esc(m.title) + ' (' + m.date + '): ' + m.scores[s.id] + ' / ' + m.max;
      }).join('<br>');
      rows += '<tr><td class="nm">' + esc(sj) + '</td><td class="ls">' + list + '</td>' +
        '<td><b' + (av < 50 ? ' class="low" style="color:#c0392b"' : '') + '>' + av + '%</b></td><td>' + rk(subjRank(s.id, sj)) + '</td></tr>';
    });
    if (!n) return '<div class="card"><div class="name">العلامات</div><div class="sub">لا توجد علامات مسجلة لهذا الطالب</div></div>';
    var g = Math.round(tot / n);
    return '<div class="mtable card"><div class="name" style="margin-bottom:8px">العلامات</div><table><thead><tr><th>المادة</th><th>الامتحانات</th><th>المتوسط</th><th>الترتيب</th></tr></thead><tbody>' +
      rows + '<tr><td class="nm"><b>المعدل العام</b></td><td></td><td><b' + (g < 50 ? ' class="low" style="color:#c0392b"' : '') + '>' + g + '%</b></td><td><b>' + rk(genRank(s.id)) + '</b></td></tr>' +
      '</tbody></table><button class="btn noprint" data-a="wmk" style="margin-top:10px;width:100%">إرسال العلامات لولي الأمر</button></div>';
  }

  var NK = { good: { t: 'إيجابية', i: '⭐', c: '#1a8a5a' }, warn: { t: 'تنبيه', i: '⚠️', c: '#c0392b' }, gen: { t: 'عامة', i: '📝', c: '#1a6f6f' } };
  function noteHtml(x) { return esc(x).replace(/\n/g, '<br>'); }
  function stuNotes(s, all) {
    return (s.notes || []).filter(function (n) { return all || String(n.d).slice(0, 7) === month; })
      .sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : nid(b) - nid(a); });
  }
  function notesCard(s) {
    var list = stuNotes(s, stuAll);
    var kinds = '<div class="chips noprint">' + Object.keys(NK).map(function (k) {
      return '<button class="chip' + (noteKind === k ? ' on' : '') + '" data-a="notekind" data-v="' + k + '">' + NK[k].i + ' ' + NK[k].t + '</button>';
    }).join('') + '</div>';
    var form = '<div class="noprint" style="margin-top:8px">' + kinds +
      '<textarea id="nt" placeholder="اكتب الملاحظة هنا..." style="width:100%;box-sizing:border-box;min-height:84px;margin-top:8px;padding:10px;border-radius:10px;border:1px solid rgba(128,128,128,.5);background:inherit;color:inherit;font:inherit">' + esc(noteDraft) + '</textarea>' +
      '<button class="btn" data-a="addnote" style="margin-top:8px;width:100%">إضافة الملاحظة</button></div>';
    var items = list.length ? list.map(function (n) {
      var k = NK[n.k] || NK.gen;
      return '<div class="row" style="margin-top:10px;align-items:flex-start"><div style="min-width:0"><div class="sub" style="color:' + k.c + '">' + k.i + ' ' + k.t + ' · <span dir="ltr">' + esc(n.d) + '</span></div><div style="margin-top:2px;line-height:1.7">' + noteHtml(n.x) + '</div></div>' +
        '<button class="btn x noprint" data-a="delnote" data-id="' + n.id + '">حذف</button></div>';
    }).join('') : '<div class="sub" style="margin-top:6px">لا توجد ملاحظات' + (stuAll ? '' : ' في هذا الشهر') + '</div>';
    return '<div class="card"><div class="name">ملاحظات الإدارة</div>' + items + form + '</div>';
  }

  // ===== الأقساط والدفعات (بالليرة السورية) =====
  function money(n) { return Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' ل.س'; }
  function moneyH(n) { return '<span dir="ltr">' + money(n) + '</span>'; }
  function feePaid(s) { return (s.pay || []).reduce(function (t, p) { return t + (p.a || 0); }, 0); }
  function feeLeft(s) { return Math.max(0, (s.fee || 0) - feePaid(s)); }
  function feePays(s) {
    return (s.pay || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : nid(a) - nid(b); });
  }
  function frMsg(s) {
    var m = 'السلام عليكم ورحمة الله،\nنذكّركم بأن المتبقي من رسوم الطالب ' + s.name + ' في معهد الهلالي هو ' + money(feeLeft(s)) +
      ' (المدفوع ' + money(feePaid(s)) + ' من أصل ' + money(s.fee || 0) + ').\n';
    if (frExtra.trim()) m += frExtra.trim() + '\n';
    return m + 'مع خالص التحية، إدارة معهد الهلالي.';
  }
  function frKey() { return 'hl_fr_' + CLS + '_' + today(); }
  function frSent() { try { return JSON.parse(localStorage.getItem(frKey()) || '{}'); } catch (e) { return {}; } }
  function frMark(id) { var o = frSent(); o[id] = 1; try { localStorage.setItem(frKey(), JSON.stringify(o)); } catch (e) {} }
  function frDue() { return db.students.filter(function (s) { return (s.fee || 0) > 0 && feeLeft(s) > 0; }); }
  function frElig() { return frDue().filter(function (s) { return s.phone; }); }
  function frNext() { var sent = frSent(); return frElig().filter(function (s) { return !sent[s.id]; })[0]; }
  function frCard() {
    var due = frDue();
    if (!due.length) return '';
    var el = frElig(), sent = frSent(), done = el.filter(function (s) { return sent[s.id]; }).length, nx = frNext(), np = due.filter(function (s) { return !s.phone; });
    var tot = due.reduce(function (t, s) { return t + feeLeft(s); }, 0);
    var ta = 'width:100%;box-sizing:border-box;margin-top:8px;padding:10px;border-radius:10px;border:1px solid rgba(128,128,128,.5);background:inherit;color:inherit;font:inherit';
    var h = '<div class="card noprint"><div class="name">تذكير جماعي بالأقساط 💰</div>' +
      '<div class="sub" style="margin-top:6px">' + due.length + ' طالب عليهم متبقٍ · مجموع المتبقي: ' + moneyH(tot) + '</div>' +
      '<textarea id="frx" placeholder="رسالة إضافية (اختياري)، مثال: نرجو التسديد قبل نهاية الشهر." style="' + ta + ';min-height:60px">' + esc(frExtra) + '</textarea>';
    if (!el.length) return h + '<div class="sub" style="margin-top:8px;color:#c0392b">لا يوجد رقم ولي أمر للطلاب المتبقي عليهم.</div></div>';
    h += '<div class="sub" style="margin-top:8px;line-height:1.8">' + noteHtml(frMsg(nx || el[0])) + '</div>' +
      '<div class="sub" style="margin-top:8px">تم الإرسال لـ ' + done + ' من ' + el.length + ' ولي أمر اليوم</div>' +
      '<div class="bar"><i style="width:' + Math.round(done * 100 / el.length) + '%"></i></div><div style="margin-top:8px">' +
      (nx ? '<button class="btn" data-a="frnext" style="width:100%">إرسال إلى: ' + esc(nx.name) + ' (' + money(feeLeft(nx)) + ')</button>' : '<div class="sub" style="color:#1a8a5a">✓ تم الإرسال للجميع</div>') +
      (done ? '<button class="btn x" data-a="frreset" style="margin-top:8px">إعادة الإرسال من البداية</button>' : '') + '</div>';
    if (np.length) h += '<div class="sub" style="margin-top:8px;color:#c0392b">بلا رقم ولي أمر (' + np.length + '): ' + np.map(function (s) { return esc(s.name); }).join('، ') + '</div>';
    return h + '</div>';
  }
  function feesView() {
    if (!db.students.length) return '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    var tf = 0, tp = 0, nd = 0;
    db.students.forEach(function (s) { tf += (s.fee || 0); tp += feePaid(s); if (feeLeft(s) > 0) nd++; });
    var h = '<div class="card"><div class="name">ملخص الرسوم · ' + esc(TITLE) + '</div>' +
      '<div class="row" style="margin-top:6px"><span>المبلغ الكلي</span><b>' + moneyH(tf) + '</b></div>' +
      '<div class="row"><span>المدفوع</span><b style="color:#1a8a5a">' + moneyH(tp) + '</b></div>' +
      '<div class="row"><span>المتبقي</span><b style="color:#c0392b">' + moneyH(Math.max(0, tf - tp)) + '</b></div>' +
      '<div class="sub" style="margin-top:6px">عدد الطلاب الذين عليهم متبقٍ: ' + nd + '</div></div>';
    h += frCard();
    h += '<div class="chips noprint"><button class="chip' + (feeFilter === 'all' ? ' on' : '') + '" data-a="feefilter" data-v="all">كل الطلاب</button>' +
      '<button class="chip' + (feeFilter === 'due' ? ' on' : '') + '" data-a="feefilter" data-v="due">عليهم متبقٍ</button></div>';
    var list = db.students.filter(function (s) { return feeFilter === 'all' || feeLeft(s) > 0; });
    if (!list.length) return h + '<div class="empty">لا يوجد طلاب عليهم متبقٍ</div>';
    list.forEach(function (s) {
      var f = s.fee || 0, p = feePaid(s), l = feeLeft(s), pc = f ? Math.min(100, Math.round(p * 100 / f)) : 0;
      var pays = feePays(s);
      h += '<div class="card"><div class="name">' + esc(s.name) + '</div>';
      if (!f) {
        h += '<div class="sub">لم يُحدَّد المبلغ الكلي بعد</div>';
      } else {
        h += '<div class="sub">الكلي: ' + moneyH(f) + ' · المدفوع: ' + moneyH(p) + '</div>' +
          '<div class="row"><div class="name" style="color:' + (l > 0 ? '#c0392b' : '#1a8a5a') + '">' + (l > 0 ? 'المتبقي: ' : 'مسدَّد بالكامل ✓') + (l > 0 ? moneyH(l) : '') + '</div><b>' + pc + '%</b></div>' +
          '<div class="bar"><i style="width:' + pc + '%"></i></div>';
      }
      h += '<div style="margin-top:8px">' +
        '<button class="btn" data-a="setfee" data-id="' + s.id + '">' + (f ? 'تعديل المبلغ الكلي' : 'تحديد المبلغ الكلي') + '</button> ' +
        (f ? '<button class="btn" data-a="addpay" data-id="' + s.id + '">+ إضافة دفعة</button> ' : '') +
        (pays.length ? '<button class="btn" data-a="feeopen" data-id="' + s.id + '">' + (feeOpen === s.id ? 'إخفاء السجل' : 'السجل (' + pays.length + ')') + '</button> ' : '') +
        (l > 0 && f ? '<button class="btn" data-a="warem" data-id="' + s.id + '">تذكير ولي الأمر</button>' : '') + '</div>';
      if (feeOpen === s.id) {
        h += pays.map(function (x) {
          return '<div class="row" style="margin-top:10px;align-items:flex-start"><div style="min-width:0"><div><b>' + moneyH(x.a) + '</b></div>' +
            '<div class="sub"><span dir="ltr">' + esc(x.d) + '</span></div></div><div>' +
            '<button class="btn" data-a="rcpt" data-id="' + s.id + '" data-pid="' + x.id + '">إيصال PDF</button> ' +
            '<button class="btn x" data-a="delpay" data-id="' + s.id + '" data-pid="' + x.id + '">حذف</button></div></div>';
        }).join('');
      }
      h += '</div>';
    });
    return h;
  }
  function receiptHTML(s, p) {
    var pays = feePays(s), cum = 0;
    for (var i = 0; i < pays.length; i++) { cum += pays[i].a || 0; if (pays[i].id === p.id) break; }
    var left = Math.max(0, (s.fee || 0) - cum);
    function line(k, v, c) {
      return '<tr><td style="border:1px solid #bbb;padding:10px;background:#f3ead0;font-size:15px;width:40%">' + k + '</td>' +
        '<td style="border:1px solid #bbb;padding:10px;font-size:16px;font-weight:bold;color:' + (c || '#1a1a1a') + '"><span style="direction:ltr;display:inline-block">' + v + '</span></td></tr>';
    }
    return '<div style="width:794px;box-sizing:border-box;padding:30px;background:#fff;color:#1a1a1a;direction:rtl;text-align:right;font-family:Tahoma,Arial,sans-serif">' +
      '<div style="display:flex;align-items:center;gap:16px;border-bottom:4px solid #c9a227;padding-bottom:14px">' +
      (logoData ? '<img src="' + logoData + '" style="width:84px;height:84px;object-fit:contain" alt=""/>' : '') +
      '<div><div style="font-size:28px;font-weight:bold;color:#1a6f6f">معهد الهلالي</div>' +
      '<div style="font-size:15px;margin-top:4px">' + esc(TITLE) + ' — إيصال استلام دفعة</div>' +
      '<div style="font-size:13px;color:#666;margin-top:2px">تاريخ الإصدار: ' + today() + '</div></div></div>' +
      '<div style="margin-top:18px;font-size:22px;font-weight:bold">الطالب: ' + esc(s.name) + '</div>' +
      '<table style="width:100%;border-collapse:collapse;margin-top:16px">' +
      line('تاريخ الدفعة', esc(p.d)) +
      line('المبلغ المستلَم', money(p.a), '#1a8a5a') +
      line('المبلغ الكلي للرسوم', money(s.fee || 0)) +
      line('مجموع المدفوع حتى هذه الدفعة', money(cum)) +
      line('المتبقي', left > 0 ? money(left) : 'لا يوجد (مسدَّد بالكامل)', left > 0 ? '#c0392b' : '#1a8a5a') +
      '</table>' +
      '<div style="margin-top:36px;font-size:14px">توقيع الإدارة: ____________________</div>' +
      '<div style="margin-top:26px;border-top:1px solid #ddd;padding-top:10px;font-size:12px;color:#777;text-align:center">إدارة معهد الهلالي</div></div>';
  }
  function makeHtmlPDF(html) {
    return htmlToCanvas(html).then(function (cv) {
      var cw = cv.width, ch = cv.height, pageH = Math.round(cw * 841.89 / 595.28), pages = [];
      for (var y = 0; y < ch; y += pageH) {
        var sh = Math.min(pageH, ch - y);
        var c2 = document.createElement('canvas'); c2.width = cw; c2.height = sh;
        var x2 = c2.getContext('2d'); x2.fillStyle = '#fff'; x2.fillRect(0, 0, cw, sh);
        x2.drawImage(cv, 0, y, cw, sh, 0, 0, cw, sh);
        pages.push({ d: b64ToU8(c2.toDataURL('image/jpeg', 0.92).split(',')[1]), w: cw, h: sh });
      }
      return buildPDF(pages);
    });
  }
  function sendReceipt(btn, sid, pid) {
    var s = db.students.filter(function (x) { return x.id === sid; })[0];
    var p = s && (s.pay || []).filter(function (x) { return x.id === pid; })[0];
    if (!s || !p) return;
    var old = btn.textContent;
    btn.textContent = 'جارٍ التجهيز...'; btn.disabled = true;
    function done() { btn.textContent = old; btn.disabled = false; }
    makeHtmlPDF(receiptHTML(s, p)).then(function (blob) {
      var fname = 'إيصال ' + s.name.replace(/[\\\/:*?"<>|]/g, ' ') + ' ' + p.d + '.pdf';
      var file = null;
      try { file = new File([blob], fname, { type: 'application/pdf' }); } catch (e) {}
      var text = 'السلام عليكم ورحمة الله،\nإيصال استلام دفعة بقيمة ' + money(p.a) + ' للطالب ' + s.name + ' في معهد الهلالي.';
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: fname, text: text }).catch(function (e) {
          if (!e || e.name !== 'AbortError') throw e;
        });
      }
      downloadBlob(blob, fname);
      alert('تم حفظ الإيصال في جوالك (التنزيلات). أرفقه في واتساب مع ولي الأمر.');
      if (s.phone) window.open('https://wa.me/' + s.phone + '?text=' + encodeURIComponent(text), '_blank');
    }).then(done, function () { done(); alert('تعذّر إنشاء الإيصال. حاول مرة أخرى.'); });
  }
  function sendFeeRemind(id) {
    var s = db.students.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    if (!s.phone) { alert('لا يوجد رقم لولي أمر هذا الطالب. أضفه من تبويب الطلاب.'); return; }
    var msg = 'السلام عليكم ورحمة الله،\nنذكّركم بأن المتبقي من رسوم الطالب ' + s.name + ' في معهد الهلالي هو ' + money(feeLeft(s)) +
      ' (المدفوع ' + money(feePaid(s)) + ' من أصل ' + money(s.fee || 0) + ').\nمع خالص التحية، إدارة معهد الهلالي.';
    window.open('https://wa.me/' + s.phone + '?text=' + encodeURIComponent(msg), '_blank');
  }

  // ===== الإعلان الجماعي لأولياء الأمور =====
  var ANK = { exam: { t: 'امتحان', i: '📝' }, hol: { t: 'عطلة', i: '🏖️' }, alert: { t: 'تنبيه هام', i: '⚠️' } };
  function arDate(d) {
    if (!d) return '';
    try { return new Date(d + 'T12:00:00').toLocaleDateString('ar-SY-u-nu-latn', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }); }
    catch (e) { return d; }
  }
  function annGen() {
    var t = (annTitle || '').trim(), d1 = arDate(annD1), d2 = arDate(annD2), m = '';
    if (annKind === 'exam') {
      m = 'نود إعلامكم بموعد امتحان' + (t ? ' ' + t : '') + (d1 ? ' وذلك يوم ' + d1 : '') + '. نرجو التأكد من حضور الطالب في الوقت المحدد وجاهزيته للامتحان.';
    } else if (annKind === 'hol') {
      m = 'نعلمكم بأن المعهد سيكون في عطلة' + (t ? ' (' + t + ')' : '') + (d1 ? (d2 ? ' من ' + d1 + ' إلى ' + d2 : ' يوم ' + d1) : '') + '، ويعود الدوام بإذن الله بعد ذلك.';
    } else {
      m = 'تنبيه هام: ' + (t || '') + (d1 ? ' (بتاريخ ' + d1 + ')' : '') + '\nنرجو الاطلاع والتقيد بما ورد.';
    }
    annText = m;
  }
  function annMsg(s) {
    return 'السلام عليكم ورحمة الله،\nولي أمر الطالب ' + s.name + '،\n' + annText.trim() + '\nمع خالص التحية، إدارة معهد الهلالي.';
  }
  function annKey() {
    var h = 0, x = annText.trim();
    for (var i = 0; i < x.length; i++) { h = (h * 31 + x.charCodeAt(i)) | 0; }
    return 'hl_ann_' + CLS + '_' + h;
  }
  function annSent() { try { return JSON.parse(localStorage.getItem(annKey()) || '{}'); } catch (e) { return {}; } }
  function annMark(id) { var o = annSent(); o[id] = 1; try { localStorage.setItem(annKey(), JSON.stringify(o)); } catch (e) {} }
  function annNext() { var sent = annSent(); return db.students.filter(function (s) { return s.phone && !sent[s.id]; })[0]; }
  function captureAnn() {
    var a = document.getElementById('at1'); if (a) annTitle = a.value;
    a = document.getElementById('ad1'); if (a) annD1 = a.value;
    a = document.getElementById('ad2'); if (a) annD2 = a.value;
    a = document.getElementById('ax'); if (a) annText = a.value;
  }
  function annView() {
    if (!db.students.length) return '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    var kinds = '<div class="chips noprint">' + Object.keys(ANK).map(function (k) {
      return '<button class="chip' + (annKind === k ? ' on' : '') + '" data-a="annkind" data-v="' + k + '">' + ANK[k].i + ' ' + ANK[k].t + '</button>';
    }).join('') + '</div>';
    var tph = annKind === 'exam' ? 'المادة (مثال: الرياضيات)' : annKind === 'hol' ? 'سبب العطلة (اختياري)' : 'نص التنبيه';
    var ta = 'width:100%;box-sizing:border-box;margin-top:8px;padding:10px;border-radius:10px;border:1px solid rgba(128,128,128,.5);background:inherit;color:inherit;font:inherit';
    var h = '<div class="card"><div class="name">إعلان لأولياء أمور ' + esc(TITLE) + '</div>' + kinds +
      '<input id="at1" placeholder="' + tph + '" value="' + esc(annTitle) + '" style="margin-top:8px">' +
      '<div class="sub" style="margin-top:8px">' + (annKind === 'hol' ? 'من تاريخ' : 'التاريخ') + '</div><input type="date" id="ad1" value="' + esc(annD1) + '">' +
      (annKind === 'hol' ? '<div class="sub" style="margin-top:8px">إلى تاريخ (اختياري)</div><input type="date" id="ad2" value="' + esc(annD2) + '">' : '') +
      '<button class="btn" data-a="anngen" style="margin-top:8px;width:100%">تعبئة الرسالة تلقائياً</button>' +
      '<textarea id="ax" placeholder="نص الإعلان... (يمكنك تعديله بحرية)" style="' + ta + ';min-height:130px">' + esc(annText) + '</textarea></div>';
    if (!annText.trim()) return h + annPubList();
    var wp = db.students.filter(function (s) { return s.phone; }), np = db.students.filter(function (s) { return !s.phone; });
    var sent = annSent(), done = wp.filter(function (s) { return sent[s.id]; }).length, nx = annNext();
    h += '<div class="card"><div class="name">تطبيق الطلاب 🔔</div><div class="sub" style="margin-top:6px">انشر هذا الإعلان كإشعار يظهر عند الطلاب في تطبيقهم.</div><button class="btn" data-a="annpub" style="margin-top:8px;width:100%">نشر الإعلان في تطبيق الطلاب</button></div>';
    h += '<div class="card"><div class="name">معاينة الرسالة</div><div class="sub" style="margin-top:6px;line-height:1.8">' + noteHtml(annMsg(db.students[0])) + '</div></div>';
    h += '<div class="card"><div class="name">الإرسال</div><div class="sub">تم الإرسال لـ ' + done + ' من ' + wp.length + ' ولي أمر</div>' +
      '<div class="bar"><i style="width:' + (wp.length ? Math.round(done * 100 / wp.length) : 0) + '%"></i></div>' +
      '<div style="margin-top:8px">' +
      (nx ? '<button class="btn" data-a="annnext" style="width:100%">إرسال إلى: ' + esc(nx.name) + '</button>' : '<div class="sub" style="color:#1a8a5a">✓ تم الإرسال للجميع</div>') +
      (done ? '<button class="btn x" data-a="annreset" style="margin-top:8px">إعادة الإرسال من البداية</button>' : '') + '</div>' +
      (np.length ? '<div class="sub" style="margin-top:8px;color:#c0392b">بلا رقم ولي أمر (' + np.length + '): ' + np.map(function (s) { return esc(s.name); }).join('، ') + '</div>' : '') + '</div>';
    return h + annPubList();
  }

  function annPubList() {
    var h = '';
    if ((db.ann || []).length) {
      h += '<div class="card"><div class="name">الإعلانات المنشورة في تطبيق الطلاب</div>' + db.ann.slice().reverse().slice(0, 10).map(function (n) {
        var kk = ANK[n.k] || ANK.alert;
        return '<div class="row" style="margin-top:8px;gap:8px"><div class="sub" style="line-height:1.7;flex:1">' + kk.i + ' ' + esc(n.t.length > 90 ? n.t.slice(0, 90) + '...' : n.t) + '<br><span dir="ltr">' + esc(n.d || '') + '</span></div><button class="btn x" data-a="anndel" data-id="' + esc(n.id) + '" style="width:auto;margin:0;padding:6px 10px">حذف</button></div>';
      }).join('') + '</div>';
    }
    return h;
  }

  // ===== التقرير الأسبوعي لأولياء الأمور =====
  function wkAdd(d, n) {
    var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n);
    return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2);
  }
  function wkStart() { return wkAdd(wkEnd, -6); }
  function wkFmt(d) { return parseInt(d.slice(8), 10) + '/' + parseInt(d.slice(5, 7), 10); }
  function wkStats(s) {
    var o = { p: 0, l: 0, a: 0, ad: [], ld: [], mk: [] }, st = wkStart();
    Object.keys(db.att).sort().forEach(function (d) {
      if (d < st || d > wkEnd) return;
      var v = (db.att[d] || {})[s.id];
      if (v === 'p') o.p++;
      else if (v === 'l') { o.l++; o.ld.push(d); }
      else if (v === 'a') { o.a++; o.ad.push(d); }
    });
    o.t = o.p + o.l + o.a;
    db.marks.forEach(function (m) {
      if (m.date && m.date >= st && m.date <= wkEnd && m.scores[s.id] !== undefined) o.mk.push(m.subj + ' (' + m.title + '): ' + m.scores[s.id] + '/' + m.max);
    });
    return o;
  }
  function wkMsg(s) {
    var o = wkStats(s);
    var m = 'السلام عليكم ورحمة الله،\nولي أمر الطالب ' + s.name + '،\nملخص الأسبوع من ' + wkFmt(wkStart()) + ' إلى ' + wkFmt(wkEnd) + ':\n';
    m += '✅ أيام الحضور: ' + o.p + '\n';
    m += '⏰ أيام التأخر: ' + o.l + (o.l ? ' (' + o.ld.map(wkFmt).join('، ') + ')' : '') + '\n';
    m += '❌ أيام الغياب: ' + o.a + (o.a ? ' (' + o.ad.map(wkFmt).join('، ') + ')' : '') + '\n';
    if (o.t && !o.a && !o.l) m += 'ما شاء الله، انتظام كامل هذا الأسبوع 🌟\n';
    if (o.mk.length) m += '📝 العلامات:\n' + o.mk.join('\n') + '\n';
    if (wkExtra.trim()) m += wkExtra.trim() + '\n';
    return m + 'مع خالص التحية، إدارة معهد الهلالي.';
  }
  function wkKey() { return 'hl_wk_' + CLS + '_' + wkEnd; }
  function wkSent() { try { return JSON.parse(localStorage.getItem(wkKey()) || '{}'); } catch (e) { return {}; } }
  function wkMark(id) { var o = wkSent(); o[id] = 1; try { localStorage.setItem(wkKey(), JSON.stringify(o)); } catch (e) {} }
  function wkElig() { return db.students.filter(function (s) { return s.phone && wkStats(s).t > 0; }); }
  function wkNext() { var sent = wkSent(); return wkElig().filter(function (s) { return !sent[s.id]; })[0]; }
  function captureWk() {
    var a = document.getElementById('frx'); if (a) frExtra = a.value;
    a = document.getElementById('wkd'); if (a && a.value) wkEnd = a.value;
    a = document.getElementById('wkx'); if (a) wkExtra = a.value;
  }
  function wkView() {
    if (!db.students.length) return '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    var ta = 'width:100%;box-sizing:border-box;margin-top:8px;padding:10px;border-radius:10px;border:1px solid rgba(128,128,128,.5);background:inherit;color:inherit;font:inherit';
    var h = '<div class="card"><div class="name">التقرير الأسبوعي لأولياء أمور ' + esc(TITLE) + '</div>' +
      '<div class="sub" style="margin-top:6px">آخر يوم في الأسبوع (يُحسب 7 أيام قبله):</div>' +
      '<input type="date" id="wkd" value="' + esc(wkEnd) + '" style="margin-top:6px">' +
      '<div class="sub" style="margin-top:6px">الفترة: <b dir="ltr">' + wkFmt(wkStart()) + ' ← ' + wkFmt(wkEnd) + '</b></div>' +
      '<textarea id="wkx" placeholder="رسالة إضافية لكل الأهالي (اختياري)" style="' + ta + ';min-height:70px">' + esc(wkExtra) + '</textarea></div>';
    var rows = db.students.map(function (s) {
      var o = wkStats(s);
      return '<div class="row" style="margin-top:6px;gap:8px"><div class="name" style="flex:1">' + esc(s.name) + '</div>' +
        (o.t ? '<div class="sub" dir="ltr">✅ ' + o.p + ' · ⏰ ' + o.l + ' · ❌ ' + o.a + '</div>' : '<div class="sub">لا يوجد حضور مسجل</div>') + '</div>';
    }).join('');
    h += '<div class="card"><div class="name">ملخص الأسبوع</div>' + rows + '</div>';
    var el = wkElig(), sent = wkSent(), done = el.filter(function (s) { return sent[s.id]; }).length, nx = wkNext();
    if (!el.length) return h + '<div class="card"><div class="sub" style="color:#b8860b">لا يوجد طلاب بحضور مسجل ورقم ولي أمر في هذه الفترة.</div></div>';
    h += '<div class="card"><div class="name">معاينة الرسالة</div><div class="sub" style="margin-top:6px;line-height:1.8">' + noteHtml(wkMsg(nx || el[0])) + '</div></div>';
    h += '<div class="card"><div class="name">الإرسال</div><div class="sub">تم الإرسال لـ ' + done + ' من ' + el.length + ' ولي أمر</div>' +
      '<div class="bar"><i style="width:' + Math.round(done * 100 / el.length) + '%"></i></div><div style="margin-top:8px">' +
      (nx ? '<button class="btn" data-a="wknext" style="width:100%">إرسال إلى: ' + esc(nx.name) + '</button>' : '<div class="sub" style="color:#1a8a5a">✓ تم الإرسال للجميع</div>') +
      (done ? '<button class="btn x" data-a="wkreset" style="margin-top:8px">إعادة الإرسال من البداية</button>' : '') + '</div>';
    var np = db.students.filter(function (s) { return !s.phone; });
    if (np.length) h += '<div class="sub" style="margin-top:8px;color:#c0392b">بلا رقم ولي أمر (' + np.length + '): ' + np.map(function (s) { return esc(s.name); }).join('، ') + '</div>';
    return h + '</div>';
  }

  // ===== الإرسال الشهري الجماعي (PDF) =====
  function mpKey() { return 'hl_mp_' + CLS + '_' + month; }
  function mpSent() { try { return JSON.parse(localStorage.getItem(mpKey()) || '{}'); } catch (e) { return {}; } }
  function mpMark(id) { var o = mpSent(); o[id] = 1; try { localStorage.setItem(mpKey(), JSON.stringify(o)); } catch (e) {} }
  function mpHas(s) {
    var o = stuStats(s, false);
    return o.t > 0 || stuNotes(s, false).length > 0 || db.marks.some(function (m) { return m.scores[s.id] !== undefined; });
  }
  function mpElig() { return db.students.filter(function (s) { return s.phone && mpHas(s); }); }
  function mpNext() { var sent = mpSent(); return mpElig().filter(function (s) { return !sent[s.id]; })[0]; }
  function mpView() {
    if (!db.students.length) return '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    var h = '<div class="card"><div class="name">التقرير الشهري PDF لأولياء أمور ' + esc(TITLE) + '</div>' +
      '<div class="sub" style="margin-top:6px">اختر الشهر:</div><input type="month" id="mo" value="' + month + '" style="margin-top:6px">' +
      '<div class="sub" style="margin-top:8px;line-height:1.8">لكل طالب ملف PDF فيه الحضور والعلامات وملاحظات الإدارة بشعار المعهد.</div></div>';
    var el = mpElig(), sent = mpSent(), done = el.filter(function (s) { return sent[s.id]; }).length, nx = mpNext();
    if (!el.length) return h + '<div class="card"><div class="sub" style="color:#b8860b">لا يوجد طلاب لديهم بيانات ورقم ولي أمر.</div></div>';
    h += '<div class="card"><div class="name">الإرسال</div><div class="sub">تم الإرسال لـ ' + done + ' من ' + el.length + ' ولي أمر</div>' +
      '<div class="bar"><i style="width:' + Math.round(done * 100 / el.length) + '%"></i></div><div style="margin-top:8px">';
    if (nx) {
      h += '<div class="sub" style="line-height:1.8">الدور على: <b>' + esc(nx.name) + '</b><br>رقم ولي الأمر: <b dir="ltr">' + esc(nx.phone) + '</b></div>' +
        '<button class="btn" data-a="mpnext" style="width:100%;margin-top:8px"' + (mpBusy ? ' disabled' : '') + '>تجهيز وإرسال تقرير: ' + esc(nx.name) + '</button>' +
        '<div class="sub" style="margin-top:8px;line-height:1.8">بعد التجهيز تظهر قائمة المشاركة، اختر واتساب ثم محادثة ولي الأمر (ابحث بالرقم أعلاه).</div>';
    } else h += '<div class="sub" style="color:#1a8a5a">✓ تم الإرسال للجميع</div>';
    h += (done ? '<button class="btn x" data-a="mpreset" style="margin-top:8px">إعادة الإرسال من البداية</button>' : '') + '</div>';
    var rest = el.filter(function (s) { return sent[s.id]; });
    if (rest.length) h += '<div class="sub" style="margin-top:8px">تم: ' + rest.map(function (s) { return esc(s.name); }).join('، ') + '</div>';
    var np = db.students.filter(function (s) { return !s.phone; });
    if (np.length) h += '<div class="sub" style="margin-top:8px;color:#c0392b">بلا رقم ولي أمر (' + np.length + '): ' + np.map(function (s) { return esc(s.name); }).join('، ') + '</div>';
    return h + '</div>';
  }
  function mpSend(btn) {
    if (mpBusy) return;
    var st = mpNext();
    if (!st) { alert('تم الإرسال للجميع.'); return; }
    var old = btn.textContent;
    btn.textContent = 'جارٍ تجهيز الملف...'; btn.disabled = true; mpBusy = true;
    function done() { mpBusy = false; btn.textContent = old; btn.disabled = false; render(); }
    var keepAll = stuAll; stuAll = false;
    var pr = makeReportPDF(st);
    stuAll = keepAll;
    pr.then(function (blob) {
      var fname = 'تقرير ' + st.name.replace(/[\\\/:*?"<>|]/g, ' ') + ' ' + month + '.pdf';
      var file = null;
      try { file = new File([blob], fname, { type: 'application/pdf' }); } catch (e) {}
      var text = 'السلام عليكم ورحمة الله،\nتقرير الطالب ' + st.name + ' من معهد الهلالي (شهر ' + month + ').';
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: fname, text: text }).then(function () { mpMark(st.id); }, function (e) {
          if (!e || e.name !== 'AbortError') throw e;
        });
      }
      downloadBlob(blob, fname);
      alert('تم حفظ الملف في جوالك (التنزيلات). أرفقه الآن في واتساب مع ولي الأمر.');
      window.open('https://wa.me/' + st.phone + '?text=' + encodeURIComponent(text), '_blank');
      mpMark(st.id);
    }).then(done, function () { done(); alert('تعذّر إنشاء الملف. حاول مرة أخرى.'); });
  }

  // ===== شهادات التقدير =====
  var CK = { top: { t: 'تفوق دراسي', i: '🏆' }, reg: { t: 'انتظام بالحضور', i: '📅' }, good: { t: 'سلوك مميز', i: '🌟' }, thanks: { t: 'شكر وتقدير', i: '🎖️' } };
  function certAuto(s) {
    if (certKind === 'top') { var g = genAvg(s.id); return 'وذلك لتفوقه الدراسي' + (g !== null ? ' وحصوله على معدل عام قدره ' + g + '%' : '') + '، متمنين له دوام النجاح والتوفيق.'; }
    if (certKind === 'reg') { var o = stuStats(s, false); return 'وذلك لانتظامه في الحضور' + (o.t ? ' بنسبة ' + o.pc + '% خلال شهر ' + month : '') + '، متمنين له دوام النجاح والتوفيق.'; }
    if (certKind === 'good') return 'وذلك لحسن سلوكه وأخلاقه الحميدة وتعامله الراقي مع زملائه ومعلميه، متمنين له دوام النجاح والتوفيق.';
    return 'وذلك لجهوده المبذولة وإسهامه الطيب في المعهد، متمنين له دوام النجاح والتوفيق.';
  }
  function certHTML(s, text) {
    var gold = '#c9a227', teal = '#1a6f6f';
    return '<div style="width:794px;height:1122px;box-sizing:border-box;padding:26px;background:#fbf6e6;direction:rtl;text-align:center;font-family:Tahoma,Arial,sans-serif;color:#1a1a1a">' +
      '<div style="height:100%;box-sizing:border-box;border:7px solid ' + teal + ';padding:10px">' +
      '<div style="height:100%;box-sizing:border-box;border:2px solid ' + gold + ';padding:40px 44px">' +
      (logoData ? '<img src="' + logoData + '" style="width:130px;height:130px;object-fit:contain" alt=""/>' : '') +
      '<div style="font-size:30px;font-weight:bold;color:' + teal + ';margin-top:8px">معهد الهلالي</div>' +
      '<div style="font-size:15px;color:#777;margin-top:4px">' + esc(TITLE) + '</div>' +
      '<div style="margin:36px auto 0;width:260px;border-top:3px solid ' + gold + '"></div>' +
      '<div style="font-size:64px;font-weight:bold;color:' + gold + ';margin-top:26px">شهادة تقدير</div>' +
      '<div style="font-size:22px;margin-top:50px;color:#444">يتشرف معهد الهلالي بمنح الطالب</div>' +
      '<div style="font-size:46px;font-weight:bold;color:' + teal + ';margin:26px 0;padding-bottom:12px;border-bottom:2px dotted ' + gold + '">' + esc(s.name) + '</div>' +
      '<div style="font-size:24px;line-height:2.1;margin-top:30px;color:#222;padding:0 10px">' + noteHtml(text) + '</div>' +
      '<div style="display:flex;justify-content:space-between;margin-top:120px;font-size:18px;padding:0 20px">' +
      '<div>التاريخ:<br><b style="direction:ltr;display:inline-block;margin-top:6px">' + today() + '</b></div>' +
      '<div>إدارة المعهد<br><span style="display:inline-block;margin-top:14px">____________________</span></div></div>' +
      '</div></div></div>';
  }
  function certCard(s) {
    var auto = certAuto(s);
    var kinds = '<div class="chips noprint">' + Object.keys(CK).map(function (k) {
      return '<button class="chip' + (certKind === k ? ' on' : '') + '" data-a="certkind" data-v="' + k + '">' + CK[k].i + ' ' + CK[k].t + '</button>';
    }).join('') + '</div>';
    return '<div class="card noprint"><div class="name">شهادة تقدير</div>' + kinds +
      '<textarea id="cr" style="width:100%;box-sizing:border-box;min-height:100px;margin-top:8px;padding:10px;border-radius:10px;border:1px solid rgba(128,128,128,.5);background:inherit;color:inherit;font:inherit">' + esc(certText || auto) + '</textarea>' +
      '<button class="btn" data-a="certpdf" style="margin-top:8px;width:100%">إنشاء الشهادة PDF وإرسالها</button></div>';
  }
  function sendCert(btn) {
    var s = curStudent(); if (!s) return;
    var text = (certText || certAuto(s)).trim();
    var old = btn.textContent;
    btn.textContent = 'جارٍ التجهيز...'; btn.disabled = true;
    function done() { btn.textContent = old; btn.disabled = false; }
    makeHtmlPDF(certHTML(s, text)).then(function (blob) {
      var fname = 'شهادة تقدير ' + s.name.replace(/[\\\/:*?"<>|]/g, ' ') + '.pdf';
      var file = null;
      try { file = new File([blob], fname, { type: 'application/pdf' }); } catch (e) {}
      var msg = 'السلام عليكم ورحمة الله،\nيسرنا إهداءكم شهادة تقدير للطالب ' + s.name + ' من معهد الهلالي.';
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: fname, text: msg }).catch(function (e) {
          if (!e || e.name !== 'AbortError') throw e;
        });
      }
      downloadBlob(blob, fname);
      alert('تم حفظ الشهادة في جوالك (التنزيلات). أرفقها في واتساب مع ولي الأمر.');
      if (s.phone) window.open('https://wa.me/' + s.phone + '?text=' + encodeURIComponent(msg), '_blank');
    }).then(done, function () { done(); alert('تعذّر إنشاء الشهادة. حاول مرة أخرى.'); });
  }

  function stuView() {
    if (!db.students.length) return '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    var s = curStudent();
    var picker = '<button class="pickbtn" data-a="stuopen"><b>' + esc(s.name) + '</b><span>' + (stuOpen ? '▴' : '▾') + '</span></button>' +
      (stuOpen ? '<div class="pickpanel"><input id="sq" placeholder="ابحث عن اسم الطالب" autocomplete="off"><div class="plist">' +
        db.students.map(function (x) {
          return '<button class="pitem' + (x.id === s.id ? ' on' : '') + '" data-a="pickstu" data-id="' + x.id + '">' + esc(x.name) + '</button>';
        }).join('') + '</div></div>' : '');
    var h = '<div class="card noprint">' + picker +
      (stuAll ? '' : '<input type="month" id="mo" value="' + month + '" style="margin-top:8px">') +
      '<button class="btn" data-a="stuall" style="margin-top:8px">' + (stuAll ? 'عرض شهر محدد' : 'عرض كل المدة') + '</button> ' +
      '<button class="btn" data-a="pdf" style="margin-top:8px">حفظ التقرير PDF</button> ' +
      '<button class="btn" data-a="sendpdf" style="margin-top:8px">إرسال التقرير الكامل PDF لولي الأمر</button></div>';
    var o = stuStats(s, stuAll);
    if (!o.t) {
      h += '<div class="empty">لا توجد بيانات حضور لهذا الطالب' + (stuAll ? '' : ' في هذا الشهر') + '</div>';
    } else {
      h += '<div class="sum"><div><b>' + o.p + '</b>حاضر</div><div><b>' + o.l + '</b>متأخر</div><div><b>' + o.a + '</b>غائب</div></div>';
      h += '<div class="card"><div class="row"><div class="name">نسبة الحضور</div><b>' + o.pc + '%</b></div><div class="bar"><i style="width:' + o.pc + '%"></i></div></div>';
      h += '<div class="card"><div class="name">أيام الحضور</div><div class="sub">' + (o.pd.length ? o.pd.join('، ') : 'لا يوجد') + '</div></div>';
      h += '<div class="card"><div class="name">أيام الغياب</div><div class="sub">' + (o.ad.length ? o.ad.join('، ') : 'لا يوجد') + '</div></div>';
      h += '<div class="card"><div class="name">أيام التأخر</div><div class="sub">' + (o.ld.length ? o.ld.join('، ') : 'لا يوجد') + '</div>' +
        (stuAll ? '' : '<button class="btn" data-a="wr" style="margin-top:8px">إرسال التقرير لولي الأمر</button>') + '</div>';
    }
    h += stuMarks(s);
    h += notesCard(s);
    h += certCard(s);
    return h;
  }

  function addSubCard(msg) {
    return '<div class="card"><div class="name">إضافة مادة</div><div class="sub">' + msg + '</div>' +
      '<input id="nsub" placeholder="اسم المادة" style="margin-top:8px">' +
      '<input id="nsubm" type="text" inputmode="decimal" placeholder="علامتها العظمى (مثل 300)" style="margin-top:8px">' +
      '<button class="btn" data-a="addsub" style="margin-top:8px">إضافة مادة</button></div>';
  }

  function marksTop() {
    function mb(k, t) { return '<button class="btn" data-a="mkmode" data-v="' + k + '" style="' + (mkmode === k ? 'outline:2px solid #3dbab5' : 'opacity:.7') + '">' + t + '</button>'; }
    return '<div class="card noprint"><div class="row">' + mb('in', 'إدخال العلامات') + mb('rep', 'تقرير العلامات') + '</div></div>';
  }

  function marksRepView() {
    var h = marksTop();
    if (!db.subjects.length) return h + '<div class="empty">لا توجد مواد بعد</div>';
    if (!db.students.length) return h + '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    if (!db.marks.length) return h + '<div class="empty">لا توجد علامات مسجلة بعد</div>';
    h += '<div class="card noprint"><button class="btn" data-a="pdf">حفظ تقرير العلامات PDF</button></div>';
    var t = '<div class="mtable card"><table><thead><tr><th>الطالب</th>' + db.subjects.map(function (sj) {
      return '<th>' + esc(sj) + (db.maxes[sj] ? '<br>(' + db.maxes[sj] + ')' : '') + '</th>';
    }).join('') + '<th>المعدل العام</th></tr></thead><tbody>';
    db.students.forEach(function (s) {
      var tot = 0, n = 0;
      var cells = db.subjects.map(function (sj) {
        var v = subjAvg(s.id, sj);
        if (v === null) return '<td>—</td>';
        tot += v; n++;
        return '<td' + (v < 50 ? ' class="low" style="color:#c0392b"' : '') + '>' + v + '%</td>';
      }).join('');
      var g = n ? Math.round(tot / n) : null;
      t += '<tr><td class="nm">' + esc(s.name) + '</td>' + cells +
        '<td><b' + (g !== null && g < 50 ? ' class="low" style="color:#c0392b"' : '') + '>' + (g === null ? '—' : g + '%') + '</b></td></tr>';
    });
    t += '</tbody></table><div class="sub" style="margin-top:8px">النسبة المئوية لمتوسط علامات كل مادة من علامتها العظمى (الرقم بين القوسين). عدد الامتحانات المسجلة: ' + db.marks.length + '</div></div>';
    return h + t;
  }

  function marksView() {
    if (mkmode === 'rep') return marksRepView();
    if (!db.subjects.length) return marksTop() + addSubCard('لا توجد مواد بعد. أضف أول مادة:');
    if (db.subjects.indexOf(subj) < 0) subj = db.subjects[0];
    if (exMaxFor !== subj) { exMax = String(db.maxes[subj] || 100); exMaxFor = subj; }
    if (!db.students.length) return marksTop() + '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    var chips = '<div class="chips">' + db.subjects.map(function (x) {
      return '<button class="chip' + (x === subj ? ' on' : '') + '" data-a="pick" data-v="' + esc(x) + '">' + ico(x) + esc(x) + (db.maxes[x] ? '<small>' + db.maxes[x] + '</small>' : '') + '</button>';
    }).join('') + '</div>';
    var h = marksTop() + '<div class="card">' + chips +
      '<input id="exn" placeholder="اسم الامتحان (مثل: مذاكرة أولى)" value="' + esc(exTitle) + '" style="margin-top:8px">' +
      '<input id="exm" type="text" inputmode="decimal" placeholder="العلامة العظمى" value="' + esc(exMax) + '" style="margin-top:8px">' +
      '<input id="exd" type="date" value="' + exDate + '" style="margin-top:8px"></div>';
    h += db.students.map(function (s) {
      var v = draft[s.id] !== undefined ? esc(draft[s.id]) : '';
      return '<div class="card row"><div class="name">' + esc(s.name) + '</div>' +
        '<input class="sc" data-id="' + s.id + '" type="text" inputmode="decimal" placeholder="العلامة" value="' + v + '" style="width:110px"></div>';
    }).join('');
    h += '<button class="btn" data-a="savemk" style="width:100%;margin-bottom:12px">حفظ العلامات</button>';

    var ex = db.marks.filter(function (m) { return m.subj === subj; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    if (ex.length) {
      h += '<div class="card"><div class="name">امتحانات ' + esc(subj) + '</div>' + ex.map(function (m) {
        var vals = Object.keys(m.scores).map(function (k) { return m.scores[k] / m.max * 100; });
        var avg = vals.length ? Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) : 0;
        return '<div class="row" style="margin-top:8px"><div class="sub">' + esc(m.title) + ' · ' + m.date + ' · من ' + m.max + ' · المتوسط ' + avg + '%</div>' +
          (isAdmin ? '<button class="btn x" data-a="delmk" data-id="' + m.id + '">حذف</button>' : '') + '</div>';
      }).join('') + '</div>';
      h += db.students.map(function (s) {
        var tot = 0, n = 0;
        ex.forEach(function (m) { if (m.scores[s.id] !== undefined) { tot += m.scores[s.id] / m.max * 100; n++; } });
        var pc = n ? Math.round(tot / n) : 0;
        return '<div class="card"><div class="row"><div class="name">' + esc(s.name) + '</div><b>' + (n ? pc + '%' : '—') + '</b></div>' +
          '<div class="sub">عدد الامتحانات: ' + n + '</div><div class="bar"><i style="width:' + pc + '%"></i></div></div>';
      }).join('');
    }
    h += '<div class="card"><button class="btn" data-a="setmax">تعديل العلامة العظمى لمادة ' + esc(subj) + '</button> ' +
      (isAdmin ? '<button class="btn x" data-a="delsub">حذف المادة</button>' : '') + '</div>';
    h += addSubCard('أضف مادة جديدة:');
    return h;
  }

  function captureDraft() {
    var t = document.getElementById('exn'); if (t) exTitle = t.value;
    var m = document.getElementById('exm'); if (m) exMax = m.value;
    var d = document.getElementById('exd'); if (d && d.value) exDate = d.value;
    var inputs = app.querySelectorAll('.sc');
    for (var i = 0; i < inputs.length; i++) draft[inputs[i].dataset.id] = inputs[i].value;
  }

  function saveMarks() {
    captureDraft();
    var title = exTitle.trim(), max = num(exMax);
    if (!title) { alert('اكتب اسم الامتحان.'); return; }
    if (!max || max <= 0) { alert('اكتب العلامة العظمى بشكل صحيح.'); return; }
    var scores = {}, count = 0, bad = '';
    db.students.forEach(function (s) {
      var raw = draft[s.id];
      if (raw === undefined || String(raw).trim() === '') return;
      var v = num(raw);
      if (v === null || v < 0 || v > max) { bad = s.name; return; }
      scores[s.id] = v; count++;
    });
    if (bad) { alert('علامة غير صحيحة للطالب: ' + bad); return; }
    if (!count) { alert('لم تُدخل أي علامة.'); return; }
    db.marks.push({ id: 'm' + Date.now(), subj: subj, title: title, max: max, date: exDate, scores: scores });
    logAdd('حفظ علامات ' + subj + ' - ' + title + ' (' + count + ' طالب)');
    save();
    exTitle = ''; draft = {};
  }

  // ===== بوابة الطلاب (حسابات الطلاب ونشر بياناتهم) =====
  var ptBusy = false, ptTimer = 0;
  function hashStr(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); }
  function portalData(s) {
    var at = [], p = 0, l = 0, a = 0;
    Object.keys(db.att).sort().forEach(function (d) {
      var v = (db.att[d] || {})[s.id];
      if (v === 'p' || v === 'l' || v === 'a') { at.push([d, v]); if (v === 'p') p++; else if (v === 'l') l++; else a++; }
    });
    var t = p + l + a, mk = [], nts = [];
    var sc = (db.sch || []).map(function (x) { return [x.d, x.s, x.a, x.b]; }), co = {};
    sc.forEach(function (x) { co[x[1]] = subjColor(x[1]); });
    if (sc.length) nts.push({ w: db.schTs || 0, k: 'sc:' + (db.schTs || 0), i: '🗓️', x: 'تم تحديث جدول الحصص الأسبوعي', d: '' });
    at.slice(-40).forEach(function (x) {
      if (x[1] === 'a') nts.push({ w: Date.parse(x[0] + 'T12:00:00') || 0, k: 'at:' + x[0] + ':a', i: '🔴', x: 'تم تسجيل غياب بتاريخ ' + x[0], d: x[0] });
      else if (x[1] === 'l') nts.push({ w: Date.parse(x[0] + 'T12:00:00') || 0, k: 'at:' + x[0] + ':l', i: '🟡', x: 'تم تسجيل تأخر بتاريخ ' + x[0], d: x[0] });
    });
    db.marks.forEach(function (m) {
      if (m.scores[s.id] === undefined) return;
      nts.push({ w: parseInt(String(m.id).replace(/\D/g, ''), 10) || Date.parse((m.date || '') + 'T12:00:00') || 0, k: 'mk:' + m.id, i: '📝', x: 'علامة جديدة في ' + m.subj + ' (' + m.title + '): ' + m.scores[s.id] + ' / ' + m.max, d: m.date || '' });
    });
    feePays(s).forEach(function (x) {
      nts.push({ w: Date.parse(x.d + 'T12:00:00') || 0, k: 'fe:' + x.d + ':' + x.a, i: '💰', x: 'تم تسجيل دفعة بمبلغ ' + money(x.a), d: x.d });
    });
    (db.ann || []).forEach(function (n) {
      var kk = ANK[n.k] || ANK.alert;
      nts.push({ w: n.ts || 0, k: 'an:' + n.id, i: kk.i, x: kk.t + ': ' + n.t, d: n.d || '' });
    });
    var hwo = (db.hw || []).filter(function (x) { return hwDays(x.d) >= 0; }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }).slice(0, 20);
    hwo.forEach(function (x) {
      nts.push({ w: x.ts || 0, k: 'hw:' + x.id, i: x.k === 'ex' ? '📝' : '📚', x: (x.k === 'ex' ? 'امتحان ' : 'واجب ') + x.s + ': ' + x.t + ' (' + x.d + ')', d: x.d });
    });
    nts.sort(function (x, y) { return y.w - x.w; });
    nts = nts.slice(0, 30).map(function (n) { return { k: n.k, i: n.i, x: n.x, d: n.d }; });
    db.subjects.forEach(function (sj) {
      var ex = db.marks.filter(function (m) { return m.subj === sj && m.scores[s.id] !== undefined; })
        .sort(function (x, y) { return x.date < y.date ? -1 : 1; });
      if (!ex.length) return;
      mk.push({ s: sj, e: ex.map(function (m) { return { t: m.title, d: m.date, v: m.scores[s.id], m: m.max }; }), av: subjAvg(s.id, sj), rk: rk(subjRank(s.id, sj)) });
    });
    var out = {
      v: 1, cid: CLS, name: s.name, cls: TITLE, upd: today(), at: at, p: p, l: l, a: a, pc: t ? Math.round((p + l) / t * 100) : 0,
      nt: nts, hw: hwo.map(function (x) { return { k: x.k, s: x.s, t: x.t, d: x.d }; }), mk: mk, g: { av: genAvg(s.id), rk: rk(genRank(s.id)) },
      fee: { t: s.fee || 0, paid: feePaid(s), left: feeLeft(s), pays: feePays(s).map(function (x) { return { d: x.d, a: x.a }; }) }
    };
    if (sc.length) { out.sc = sc; out.co = co; }
    return out;
  }
  function publishPortal(force) {
    if (!fs || !FX || !ready) return Promise.resolve(-1);
    var key = 'hilaliportal_' + CLS, last = {};
    try { last = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { last = {}; }
    var ops = [], cur = {};
    db.students.forEach(function (s) {
      if (!s.code || !s.acc) return;
      var j = JSON.stringify(portalData(s)), h = hashStr(j);
      cur[s.code] = h;
      if (force || last[s.code] !== h) ops.push({ c: s.code, j: j });
    });
    if (!ops.length) return Promise.resolve(0);
    var chunks = [];
    for (var i = 0; i < ops.length; i += 400) chunks.push(ops.slice(i, i + 400));
    return Promise.all(chunks.map(function (ch) {
      var b = FX.writeBatch(fs);
      ch.forEach(function (o) { b.set(FX.doc(fs, 'portal', o.c), { j: o.j, u: Date.now() }); });
      return b.commit();
    })).then(function () {
      try { localStorage.setItem(key, JSON.stringify(cur)); } catch (e) {}
      return ops.length;
    });
  }
  function schedulePortal() {
    if (authState !== 'in' || !ready) return;
    clearTimeout(ptTimer);
    ptTimer = setTimeout(function () { publishPortal(false).catch(function (e) { console.log('portal', e); }); }, 6000);
  }
  function ptPublishBtn() {
    publishPortal(true).then(function (n) {
      alert(n < 0 ? 'الاتصال بالسحابة غير جاهز بعد، حاول بعد قليل.' : 'تم نشر بيانات ' + n + ' طالب.');
    }, function (e) { alert('تعذّر النشر: ' + ((e && e.code) || e)); });
  }
  function mkUser(email, pw) {
    var app2;
    try { app2 = FB.app.getApp('hilali2'); } catch (e) { app2 = FB.app.initializeApp(FB.cfg, 'hilali2'); }
    var a2 = FB.auth.getAuth(app2);
    return FB.auth.createUserWithEmailAndPassword(a2, email, pw).then(function () { return FB.auth.signOut(a2); });
  }
  function ptCreate() {
    if (ptBusy) return;
    if (!FB || !ready) { alert('الاتصال غير جاهز بعد، حاول بعد قليل.'); return; }
    var todo = db.students.filter(function (s) { return !s.acc; });
    if (!todo.length) return;
    if (!confirm('سيتم إنشاء حسابات لـ ' + todo.length + ' طالب. هل فعّلت Enable create في Firebase؟ متابعة؟')) return;
    ptBusy = true;
    var pre = PRE || (IS9 ? 't' : IS_BAK ? 'b' : 'x'), mx = 0, i = 0, ok = 0, errs = [], stop = '';
    db.students.forEach(function (s) { if (s.code) { var mm = /(\d+)$/.exec(String(s.code)); var n = mm ? parseInt(mm[1], 10) : 0; if (n > mx) mx = n; } });
    function fin() {
      ptBusy = false; render();
      publishPortal(true).then(function () {}, function () {}).then(function () {
        alert('تم إنشاء ' + ok + ' حساب.' + (stop ? '\n' + stop : '') + (errs.length ? '\nفشل ' + errs.length + ' حساب (' + errs[0] + ').' : ''));
      });
    }
    function next() {
      if (i >= todo.length || stop) return fin();
      var s = todo[i++];
      if (!s.code) {
        mx++; s.code = pre + mx;
        var u = new Uint32Array(1); crypto.getRandomValues(u);
        s.pw = String(100000 + (u[0] % 900000));
        save();
      }
      mkUser(s.code + '@alhilali.app', s.pw).then(function () { s.acc = 1; ok++; save(); next(); }, function (e) {
        var c = (e && e.code) || '';
        if (c === 'auth/email-already-in-use') { s.acc = 1; ok++; save(); next(); }
        else if (c === 'auth/admin-restricted-operation' || c === 'auth/operation-not-allowed') {
          stop = 'إنشاء الحسابات متوقف في Firebase. فعّل Authentication ← Settings ← User actions ← Enable create (sign-up) ثم أعد المحاولة.'; next();
        } else { errs.push(c || 'خطأ'); next(); }
      });
    }
    render(); next();
  }
  function ptSend(id) {
    var s = db.students.filter(function (x) { return x.id === id; })[0];
    if (!s || !s.code) return;
    if (!s.phone) { alert('لا يوجد رقم لولي الأمر. أضفه من تبويب الطلاب.'); return; }
    var url = new URL('student.html', location.href).href;
    var msg = 'السلام عليكم ورحمة الله،\nبيانات دخول الطالب ' + s.name + ' إلى تطبيق معهد الهلالي:\nالكود: ' + s.code + '\nكلمة السر: ' + s.pw + '\nرابط الدخول:\n' + url + '\nيمكنكم متابعة الحضور والعلامات والأقساط.\nإدارة معهد الهلالي.';
    window.open('https://wa.me/' + s.phone + '?text=' + encodeURIComponent(msg), '_blank');
  }
  function portalView() {
    if (!db.students.length) return '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    var done = db.students.filter(function (s) { return s.code && s.acc; });
    var todo = db.students.filter(function (s) { return !s.acc; });
    var h = '<div class="card"><div class="name">بوابة الطلاب 📱</div><div class="sub" style="margin-top:6px;line-height:1.8">حسابات جاهزة: ' + done.length + ' من ' + db.students.length + ' طالب</div>' +
      (todo.length ? '<button class="btn" data-a="ptcreate" style="margin-top:8px;width:100%"' + (ptBusy ? ' disabled' : '') + '>' + (ptBusy ? 'جارٍ الإنشاء...' : 'إنشاء حسابات ' + todo.length + ' طالب') + '</button>' : '') +
      (done.length ? '<button class="btn" data-a="ptpub" style="margin-top:8px;width:100%">نشر بيانات الطلاب الآن</button>' : '') + '</div>';
    if (todo.length) h += '<div class="card"><div class="sub" style="line-height:1.9;color:#b8860b">قبل الإنشاء: Firebase ← Authentication ← Settings ← User actions ← فعّل Enable create (sign-up) مؤقتاً، وبعد انتهاء الإنشاء أوقفه من جديد.</div></div>';
    h += done.map(function (s) {
      return '<div class="card"><div class="row"><div class="name">' + esc(s.name) + '</div></div>' +
        '<div class="sub" style="margin-top:4px">الكود: <b dir="ltr">' + esc(s.code) + '</b> · كلمة السر: <b dir="ltr">' + esc(s.pw || '') + '</b></div>' +
        '<button class="btn" data-a="ptsend" data-id="' + esc(s.id) + '" style="margin-top:8px">إرسال بيانات الدخول لولي الأمر</button></div>';
    }).join('');
    return h;
  }

  // ===== المتابعة: طلاب يحتاجون انتباه (غياب، تأخر، علامات) =====
  // ==fl==
  function flKey() { return 'hl_fl_' + CLS; }
  function flSent() { try { return JSON.parse(localStorage.getItem(flKey()) || '{}'); } catch (e) { return {}; } }
  function flMark(id) { var o = flSent(); o[id] = today(); try { localStorage.setItem(flKey(), JSON.stringify(o)); } catch (e) {} }
  function flCalc(s) {
    var from = wkAdd(today(), -29), rec = [], r = [], a = 0, l = 0, lastA = '', streak = 0;
    Object.keys(db.att || {}).sort().forEach(function (d) {
      var v = (db.att[d] || {})[s.id];
      if (v === 'p' || v === 'l' || v === 'a') rec.push([d, v]);
    });
    rec.forEach(function (x) {
      if (x[0] < from) return;
      if (x[1] === 'a') { a++; lastA = x[0]; } else if (x[1] === 'l') l++;
    });
    for (var i = rec.length - 1; i >= 0 && rec[i][1] === 'a'; i--) streak++;
    if (a >= ABS_LIMIT) r.push('غاب ' + a + ' مرات خلال آخر 30 يوماً (آخرها ' + lastA + ')');
    if (streak >= 2) r.push('غاب آخر ' + streak + ' أيام متتالية');
    if (l >= 5) r.push('تأخر ' + l + ' مرات خلال آخر 30 يوماً');
    var ex = [];
    (db.marks || []).forEach(function (m) {
      var v = m.scores && m.scores[s.id];
      if (v !== undefined && v !== null && m.max > 0) ex.push({ d: m.date || '', p: v / m.max * 100, s: m.subj, t: m.title });
    });
    ex.sort(function (x, y) { return x.d < y.d ? -1 : x.d > y.d ? 1 : 0; });
    if (ex.length && ex[ex.length - 1].d >= wkAdd(today(), -45)) {
      var last = ex[ex.length - 1], pr = null;
      if (ex.length >= 3) { var t = 0; ex.slice(0, -1).forEach(function (x) { t += x.p; }); pr = t / (ex.length - 1); }
      if (pr !== null && pr - last.p >= 15) r.push('تراجع في ' + last.s + ' (' + last.t + '): ' + Math.round(last.p) + '% بعد معدل ' + Math.round(pr) + '%');
      else if (last.p < 50) r.push('علامة منخفضة في ' + last.s + ' (' + last.t + '): ' + Math.round(last.p) + '%');
    }
    return r;
  }
  function flList() {
    return (db.students || []).map(function (s) { return { s: s, r: flCalc(s) }; })
      .filter(function (x) { return x.r.length; }).sort(function (x, y) { return y.r.length - x.r.length; });
  }
  function flMsg(x) {
    return 'السلام عليكم ورحمة الله،\nولي أمر الطالب ' + x.s.name + '،\nنودّ إعلامكم بما يلي:\n' + x.r.map(function (t) { return '• ' + t; }).join('\n') +
      '\nنأمل التواصل مع إدارة المعهد لمتابعة الأمر معاً لمصلحة الطالب.\nمع خالص التحية، إدارة معهد الهلالي.';
  }
  // ==/fl==
  function flView() {
    if (!db.students.length) return '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    var l = flList(), sent = flSent();
    var h = '<div class="card"><div class="name">🔎 متابعة الطلاب</div><div class="sub" style="margin-top:4px;line-height:1.8">طلاب يحتاجون انتباهك حسب آخر 30 يوماً: غياب متكرر أو متتالٍ، تأخر، أو علامة منخفضة أو متراجعة. اضغط واتساب لإرسال رسالة جاهزة لولي الأمر.</div></div>';
    if (!l.length) return h + '<div class="empty">لا يوجد طلاب بحاجة متابعة الآن 🎉</div>';
    return h + l.map(function (x) {
      var sd = sent[x.s.id];
      return '<div class="card"><div class="name">' + esc(x.s.name) + '</div>' +
        '<div class="sub" style="margin-top:4px;line-height:1.9">' + x.r.map(function (t) { return '• ' + esc(t); }).join('<br>') + '</div>' +
        (sd ? '<div class="sub" style="margin-top:4px;color:#1a8a5a">✓ تم التواصل بتاريخ <span dir="ltr">' + esc(sd) + '</span></div>' : '') +
        (x.s.phone ? '<button class="btn' + (sd ? ' x' : '') + '" data-a="flwa" data-id="' + esc(x.s.id) + '" style="margin-top:8px;width:100%">' + (sd ? 'إعادة الإرسال' : 'واتساب لولي الأمر') + '</button>'
          : '<div class="sub warn" style="margin-top:6px">لا يوجد رقم ولي أمر. أضفه من تبويب الطلاب.</div>') + '</div>';
    }).join('');
  }

  // ===== واجبات وامتحانات (مواعيد تظهر للطلاب مع عدّ تنازلي) =====
  function hwCapture() { var t = document.getElementById('hwt'), d = document.getElementById('hwd'); if (t) hwTitle = t.value; if (d) hwDate = d.value; }
  function hwDays(d) { return Math.round((Date.parse(d + 'T12:00:00') - Date.parse(today() + 'T12:00:00')) / 86400000); }
  function hwLeft(n) { return n < 0 ? 'انتهى' : n === 0 ? 'اليوم' : n === 1 ? 'غداً' : n === 2 ? 'بعد يومين' : 'بعد ' + n + ' أيام'; }
  function hwRow(x) {
    var n = hwDays(x.d);
    return '<div class="row" style="margin-top:8px;gap:8px"><div class="sub" style="line-height:1.7;flex:1">' + (x.k === 'ex' ? '📝' : '📚') + ' <b>' + ico(x.s) + esc(x.s) + '</b>: ' + esc(x.t) +
      '<br><span dir="ltr">' + esc(x.d) + '</span> · ' + hwLeft(n) + '</div><button class="btn x" data-a="hwdel" data-id="' + esc(x.id) + '">حذف</button></div>';
  }
  function hwView() {
    if (!db.students.length) return '<div class="empty">أضف الطلاب أولاً من تبويب الطلاب</div>';
    var subs = db.subjects || [];
    if (!hwSubj || subs.indexOf(hwSubj) < 0) hwSubj = subs[0] || '';
    if (!hwDate) hwDate = wkAdd(today(), 1);
    var kinds = '<div class="chips noprint">' + [['hw', '📚 واجب'], ['ex', '📝 امتحان']].map(function (k) {
      return '<button class="chip' + (hwKind === k[0] ? ' on' : '') + '" data-a="hwkind" data-v="' + k[0] + '">' + k[1] + '</button>';
    }).join('') + '</div>';
    var chips = '<div class="chips noprint">' + subs.map(function (x) {
      return '<button class="chip' + (hwSubj === x ? ' on' : '') + '" data-a="hwsubj" data-v="' + esc(x) + '">' + ico(x) + esc(x) + '</button>';
    }).join('') + '</div>';
    var h = '<div class="card"><div class="name">واجب أو امتحان لـ ' + esc(TITLE) + '</div>' + kinds + chips +
      '<input id="hwt" placeholder="' + (hwKind === 'ex' ? 'موضوع الامتحان (مثال: الوحدة الأولى)' : 'وصف الواجب (مثال: حل تمارين صفحة 45)') + '" value="' + esc(hwTitle) + '" style="margin-top:8px">' +
      '<div class="sub" style="margin-top:8px">' + (hwKind === 'ex' ? 'تاريخ الامتحان' : 'موعد التسليم') + '</div><input type="date" id="hwd" value="' + esc(hwDate) + '">' +
      '<button class="btn" data-a="hwadd" style="margin-top:8px;width:100%">إضافة وإظهار للطلاب</button>' +
      '<div class="sub" style="margin-top:6px;line-height:1.8">يظهر للطلاب بتبويب المواعيد مع عدّ تنازلي، ويصلهم إشعار بالجرس.</div></div>';
    var all = (db.hw || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    var up = all.filter(function (x) { return hwDays(x.d) >= 0; }), past = all.filter(function (x) { return hwDays(x.d) < 0; }).reverse().slice(0, 5);
    h += '<div class="card"><div class="name">القادمة (' + up.length + ')</div>' + (up.length ? up.map(hwRow).join('') : '<div class="sub" style="margin-top:6px">لا يوجد شيء قادم.</div>') + '</div>';
    if (past.length) h += '<div class="card"><div class="name">المنتهية</div>' + past.map(hwRow).join('') + '</div>';
    return h;
  }

  // ===== ملف المذاكرة (ملفات PDF وصور للطلاب) =====
  var SM_MAX = 8 * 1024 * 1024, SM_CH = 700000;
  function ico(n) {
    var m = [['رياض', '🧮'], ['فيزياء', '⚛️'], ['كيمياء', '🧪'], ['علوم', '🔬'], ['عرب', '📖'], ['انكليز', '🔤'], ['إنجليز', '🔤'], ['فرنس', '🗼'], ['اجتماع', '🌍'], ['دين', '🕌'], ['ديان', '🕌'], ['تاريخ', '📜'], ['جغراف', '🗺️']];
    n = String(n || '');
    for (var i = 0; i < m.length; i++) if (n.indexOf(m[i][0]) >= 0) return m[i][1] + ' ';
    return '';
  }
  function fmtSize(b) { return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function smPad(i) { return String(1000 + i).slice(1); }
  function smCapture() { var t = document.getElementById('smt'), u = document.getElementById('smu'); if (t) smTitle = t.value; if (u) smUrl = u.value; }
  function smView() {
    var subs = db.subjects || [];
    if (!subs.length) return '<div class="empty">أضف المواد أولاً</div>';
    if (!smSubj || subs.indexOf(smSubj) < 0) smSubj = subs[0];
    var cnt = {};
    (smList || []).forEach(function (f) { cnt[f.s] = (cnt[f.s] || 0) + 1; });
    var chips = '<div class="chips noprint">' + subs.map(function (x) {
      return '<button class="chip' + (smSubj === x ? ' on' : '') + '" data-a="smsubj" data-v="' + esc(x) + '">' + ico(x) + esc(x) + (cnt[x] ? ' (' + cnt[x] + ')' : '') + '</button>';
    }).join('') + '</div>';
    var h = '<div class="card"><div class="name">مذاكرات ' + esc(TITLE) + '</div><div class="sub" style="margin-top:4px">اختر المادة، ثم ارفع الملف أو تصفّح ملفاتها.</div>' + chips +
      '<input id="smt" placeholder="عنوان الملف (مثال: مذاكرة الجبر - الوحدة الأولى)" value="' + esc(smTitle) + '" style="margin-top:8px">' +
      '<input type="file" id="smf" accept="application/pdf,image/*" style="display:none">' +
      '<button class="btn x" data-a="smpick" style="margin-top:8px;width:100%"' + (smBusy ? ' disabled' : '') + '>اختيار ملف PDF أو صورة</button>' +
      '<div class="sub" style="margin-top:6px;line-height:1.8">' + (smFile ? '📎 ' + esc(smFile.name) + ' (' + fmtSize(smFile.size) + ')' : 'لم يتم اختيار ملف') + '</div>' +
      '<button class="btn" data-a="smup" style="margin-top:8px;width:100%"' + (smBusy ? ' disabled' : '') + '>' + (smBusy ? esc(smBusy) : 'رفع الملف للطلاب') + '</button>' +
      '<div class="sub" style="margin-top:6px;line-height:1.8">الحد الأقصى 8 ميغا للملف. الصور تُضغط تلقائياً. الملف يظهر عند طلاب ' + esc(TITLE) + ' فقط.</div>' +
      '<div style="margin-top:14px;padding-top:10px;border-top:1px dashed rgba(128,128,128,.5)"><div class="name">🎬 أو أضف فيديو بالرابط</div>' +
      '<input id="smu" dir="ltr" placeholder="https://youtu.be/..." value="' + esc(smUrl) + '" style="margin-top:8px;text-align:left">' +
      '<button class="btn" data-a="smvid" style="margin-top:8px;width:100%"' + (smBusy ? ' disabled' : '') + '>إضافة الفيديو للطلاب</button>' +
      '<div class="sub" style="margin-top:6px;line-height:1.8">ارفع الفيديو على يوتيوب بخيار «غير مدرج»، انسخ رابطه والصقه هنا، واكتب العنوان في الخانة أعلاه. يظهر للطلاب في المادة المختارة وبينفتح بنقرة.</div></div>' +
      (smMsg ? '<div class="sub" style="margin-top:6px;color:#1a6f6f">' + esc(smMsg) + '</div>' : '') + '</div>';
    if (smList === null) return h + '<div class="empty">' + (smLoading ? 'جارٍ تحميل الملفات...' : '') + '</div>';
    var mine = smList.filter(function (f) { return f.s === smSubj; });
    if (!mine.length) return h + '<div class="empty">لا توجد ملفات في مادة ' + esc(smSubj) + ' بعد</div>';
    [smSubj].forEach(function (sj) {
      h += '<div class="card"><div class="name">ملفات ' + esc(sj) + ' (' + mine.length + ')</div>' + mine.map(function (f) {
        return '<div class="row" style="margin-top:8px;gap:8px"><div class="sub" style="line-height:1.7;flex:1"><b>' + esc(f.t) + '</b><br><span dir="ltr">' + esc(new Date(f.w || 0).toISOString().slice(0, 10)) + '</span> · ' + (f.m === 'video/link' ? '🎬 فيديو' : fmtSize(f.sz || 0)) +
          '</div><button class="btn x" data-a="smdel" data-id="' + esc(f.id) + '">حذف</button></div>';
      }).join('') + '</div>';
    });
    return h;
  }
  function smLoad() {
    if (!fs || !FX) return;
    smLoading = true; render();
    FX.getDocs(FX.query(FX.collection(fs, 'study'), FX.where('c', '==', CLS))).then(function (snap) {
      var a = [];
      snap.forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); });
      a.sort(function (x, y) { return (y.w || 0) - (x.w || 0); });
      smList = a; smLoading = false; render();
    }).catch(function (e) {
      console.log('study', e); smLoading = false; if (smList === null) smList = [];
      smMsg = (e && e.code === 'permission-denied') ? 'لا توجد صلاحية. أضف قواعد المذاكرة في Firebase أولاً.' : 'تعذّر تحميل الملفات. تأكد من الإنترنت.';
      render();
    });
  }
  function smCompress(f) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        var r = Math.min(1, 1800 / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * r); c.height = Math.round(im.height * r);
        var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (b) res(b); else rej(new Error('img')); }, 'image/jpeg', 0.82);
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); };
      im.src = url;
    });
  }
  function smB64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result).split(',')[1] || ''); };
      fr.onerror = function () { rej(new Error('read')); };
      fr.readAsDataURL(blob);
    });
  }
  function smDelChunks(id, n) {
    var p = Promise.resolve();
    for (var j = 0; j < n; j++) (function (k) { p = p.then(function () { return FX.deleteDoc(FX.doc(fs, 'study', id, 'chunks', smPad(k))); }).catch(function () {}); })(j);
    return p;
  }
  function smUpload() {
    smCapture();
    if (smBusy) return;
    if (!fs || !FX || !navigator.onLine) { alert('تأكد من الاتصال بالإنترنت ثم أعد المحاولة.'); return; }
    var title = smTitle.trim();
    if (!smSubj) { alert('اختر المادة.'); return; }
    if (!title) { alert('اكتب عنوان الملف.'); return; }
    if (!smFile) { alert('اختر ملفاً.'); return; }
    var f = smFile, isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name), isImg = /^image\//.test(f.type);
    if (!isPdf && !isImg) { alert('المسموح: ملف PDF أو صورة فقط.'); return; }
    var id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), written = 0, pr, info;
    smBusy = 'جارٍ تجهيز الملف...'; smMsg = ''; render();
    pr = isPdf ? Promise.resolve(f) : smCompress(f);
    pr.then(function (blob) {
      info = { size: blob.size, mime: isPdf ? 'application/pdf' : 'image/jpeg', ext: isPdf ? 'pdf' : 'jpg' };
      if (blob.size > SM_MAX) throw new Error('big');
      return smB64(blob);
    }).then(function (b64) {
      var n = Math.ceil(b64.length / SM_CH);
      function next() {
        if (written >= n) return Promise.resolve();
        smBusy = 'جارٍ الرفع ' + (written + 1) + ' من ' + n + '...'; render();
        return FX.setDoc(FX.doc(fs, 'study', id, 'chunks', smPad(written)), { d: b64.slice(written * SM_CH, (written + 1) * SM_CH) }).then(function () { written++; return next(); });
      }
      return next().then(function () {
        return FX.setDoc(FX.doc(fs, 'study', id), { c: CLS, s: smSubj, t: title, n: n, sz: info.size, m: info.mime, x: info.ext, w: Date.now(), by: curEmail });
      });
    }).then(function () {
      smTitle = ''; smFile = null; smBusy = ''; smMsg = '✓ تم رفع الملف وصار ظاهراً للطلاب.'; smLoad();
    }).catch(function (e) {
      console.log('upload', e);
      smBusy = '';
      smMsg = (e && e.message === 'big') ? 'حجم الملف أكبر من 8 ميغا. صغّر الملف ثم أعد المحاولة.' :
        (e && e.code === 'permission-denied') ? 'لا توجد صلاحية. أضف قواعد المذاكرة في Firebase أولاً.' : 'فشل الرفع. تأكد من الإنترنت وأعد المحاولة.';
      smDelChunks(id, written + 1); render();
    });
  }
  function smVideo() {
    smCapture();
    if (smBusy) return;
    if (!fs || !FX || !navigator.onLine) { alert('تأكد من الاتصال بالإنترنت ثم أعد المحاولة.'); return; }
    var title = smTitle.trim(), url = smUrl.trim();
    if (!smSubj) { alert('اختر المادة.'); return; }
    if (!title) { alert('اكتب عنوان الفيديو.'); return; }
    if (!/^https:\/\/[^\s]+$/i.test(url)) { alert('الصق رابطاً صحيحاً يبدأ بـ https://'); return; }
    var id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    smBusy = 'جارٍ الإضافة...'; smMsg = ''; render();
    // الفيديو يُخزَّن كرابط فقط: الرابط في الحقل x والنوع m = video/link، بنفس مجموعة study الحالية
    FX.setDoc(FX.doc(fs, 'study', id), { c: CLS, s: smSubj, t: title, n: 0, sz: 0, m: 'video/link', x: url, w: Date.now(), by: curEmail }).then(function () {
      logAdd('إضافة فيديو ' + smSubj + ': ' + title.slice(0, 50)); save();
      smTitle = ''; smUrl = ''; smBusy = ''; smMsg = '✓ تمت إضافة الفيديو وصار ظاهراً للطلاب.'; smLoad();
    }).catch(function (e) {
      console.log('video', e); smBusy = '';
      smMsg = (e && e.code === 'permission-denied') ? 'لا توجد صلاحية. أضف قواعد المذاكرة في Firebase أولاً.' : 'فشلت الإضافة. تأكد من الإنترنت وأعد المحاولة.';
      render();
    });
  }
  function smDel(id) {
    var f = (smList || []).filter(function (x) { return x.id === id; })[0];
    if (!f || !fs || !FX) return;
    if (!confirm('حذف الملف "' + f.t + '" من تطبيق الطلاب؟')) return;
    FX.deleteDoc(FX.doc(fs, 'study', id)).then(function () { return smDelChunks(id, f.n || 0); }).then(function () {
      smMsg = '✓ تم حذف الملف.'; smLoad();
    }).catch(function (e) { console.log('del', e); smMsg = 'تعذّر الحذف. أعد المحاولة.'; render(); });
  }

  // ===== جدول الحصص الأسبوعي وسجل التعديلات =====
  var SC_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var SC_ORDER = [6, 0, 1, 2, 3, 4, 5];
  var SC_DEF = [['رياض', '#f1c40f'], ['عرب', '#27ae60'], ['علوم', '#e74c3c'], ['انكليز', '#3498db'], ['إنجليز', '#3498db'], ['فيزياء', '#8e44ad'], ['كيمياء', '#e67e22'], ['فرنس', '#e84393'], ['اجتماع', '#8d6e63'], ['ديان', '#607d8b'], ['دين', '#607d8b'], ['تاريخ', '#a0522d'], ['جغراف', '#00897b']];
  var SC_PAL = ['#16a085', '#d35400', '#2980b9', '#c0392b', '#7f8c8d', '#8e44ad'];
  function subjColor(n) {
    n = String(n || '');
    var c = db.col && db.col[n];
    if (c && /^#[0-9a-f]{6}$/i.test(c)) return c;
    for (var i = 0; i < SC_DEF.length; i++) if (n.indexOf(SC_DEF[i][0]) >= 0) return SC_DEF[i][1];
    var k = (db.subjects || []).indexOf(n);
    return SC_PAL[(k < 0 ? 0 : k) % SC_PAL.length];
  }
  function scTime(t) { return /^\d{2}:\d{2}$/.test(String(t || '')) ? t : ''; }
  function scCapture() { var a = document.getElementById('sca'), b = document.getElementById('scb'); if (a) scA = a.value; if (b) scB = b.value; }
  function scSorted(d) {
    return (db.sch || []).filter(function (x) { return x.d === d; }).sort(function (a, b) { return a.a < b.a ? -1 : a.a > b.a ? 1 : 0; });
  }
  function scPill(x, del) {
    var c = subjColor(x.s);
    return '<div style="display:flex;align-items:center;gap:8px;margin-top:6px;padding:8px 10px;border-radius:10px;background:' + c + '22;border-right:6px solid ' + c + '">' +
      '<span style="font-size:18px">' + (ico(x.s).trim() || '📘') + '</span><b style="flex:1">' + esc(x.s) + '</b>' +
      '<span dir="ltr" style="font-size:13px">' + esc(x.a) + ' – ' + esc(x.b) + '</span>' +
      (del ? '<button class="btn x noprint" data-a="scdel" data-id="' + esc(x.id) + '">حذف</button>' : '') + '</div>';
  }
  function scView() {
    var subs = db.subjects || [];
    if (!subs.length) return '<div class="empty">أضف المواد أولاً من تبويب العلامات</div>';
    if (!scSubj || subs.indexOf(scSubj) < 0) scSubj = subs[0];
    if (scDay < 0) scDay = new Date().getDay();
    var dchips = '<div class="chips noprint">' + SC_ORDER.map(function (d) {
      var has = (db.sch || []).some(function (x) { return x.d === d; });
      return '<button class="chip' + (scDay === d ? ' on' : '') + '" data-a="scday" data-v="' + d + '">' + SC_DAYS[d] + (has ? ' •' : '') + '</button>';
    }).join('') + '</div>';
    var schips = '<div class="chips noprint">' + subs.map(function (x) {
      return '<button class="chip' + (scSubj === x ? ' on' : '') + '" data-a="scsubj" data-v="' + esc(x) + '" style="border-right:5px solid ' + subjColor(x) + '">' + ico(x) + esc(x) + '</button>';
    }).join('') + '</div>';
    var h = '<div class="card noprint"><div class="name">إضافة حصة لـ ' + esc(TITLE) + '</div>' +
      '<div class="sub" style="margin-top:6px">اليوم</div>' + dchips +
      '<div class="sub" style="margin-top:6px">المادة</div>' + schips +
      '<div class="row" style="margin-top:8px;gap:8px"><div style="flex:1"><div class="sub">من</div><input type="time" id="sca" value="' + esc(scA) + '"></div>' +
      '<div style="flex:1"><div class="sub">إلى</div><input type="time" id="scb" value="' + esc(scB) + '"></div></div>' +
      '<button class="btn" data-a="scadd" style="margin-top:8px;width:100%">إضافة الحصة ليوم ' + SC_DAYS[scDay] + '</button>' +
      '<div class="sub" style="margin-top:6px;line-height:1.8">تظهر الحصص للطلاب في تبويب «الحصص» بنفس الألوان، ويصلهم إشعار بالجرس عند أي تغيير.</div></div>';
    var day = scSorted(scDay);
    h += '<div class="card noprint"><div class="name">حصص يوم ' + SC_DAYS[scDay] + ' (' + day.length + ')</div>' +
      (day.length ? day.map(function (x) { return scPill(x, true); }).join('') : '<div class="sub" style="margin-top:6px">لا توجد حصص في هذا اليوم.</div>') + '</div>';
    var wk = SC_ORDER.map(function (d) {
      var l = scSorted(d);
      if (!l.length) return '';
      return '<div style="margin-top:10px"><div class="name" style="font-size:15px">' + SC_DAYS[d] + '</div>' + l.map(function (x) { return scPill(x, false); }).join('') + '</div>';
    }).join('');
    h += '<div class="card"><div class="row"><div class="name">الجدول الأسبوعي كاملاً</div><button class="btn x noprint" data-a="pdf">حفظ PDF</button></div>' +
      (wk || '<div class="sub" style="margin-top:6px">لم تُضف أي حصة بعد.</div>') + '</div>';
    h += '<div class="card noprint"><div class="name">ألوان المواد</div>' + subs.map(function (x) {
      return '<div class="row" style="margin-top:8px;gap:8px"><div class="sub" style="flex:1"><b>' + ico(x) + esc(x) + '</b></div>' +
        '<input type="color" data-sj="' + esc(x) + '" value="' + subjColor(x) + '" style="width:56px;height:36px;padding:2px;margin:0"></div>';
    }).join('') + '<div class="sub" style="margin-top:6px">اضغط على المربع الملوّن لتغيير لون المادة.</div></div>';
    return h;
  }
  function logWho() {
    var e = String(curEmail || '').toLowerCase();
    return e === ADMIN ? 'الإدارة' : e === 'teacher1@alhilali.app' ? 'المعلم' : (e.split('@')[0] || 'مجهول');
  }
  function logAdd(x) {
    if (!db.log) db.log = [];
    db.log.push({ id: 'l' + Date.now() + Math.random().toString(36).slice(2, 5), w: Date.now(), by: logWho(), x: String(x).slice(0, 160) });
    if (db.log.length > 150) db.log = db.log.slice(-150);
  }
  function lgView() {
    if (!isAdmin) return '<div class="empty">سجل التعديلات متاح للإدارة فقط.</div>';
    var l = (db.log || []).slice().reverse();
    if (!l.length) return '<div class="empty">لا توجد تعديلات مسجلة بعد. ستظهر هنا من الآن فصاعداً.</div>';
    var h = '<div class="card"><div class="name">سجل التعديلات (' + l.length + ')</div><div class="sub" style="margin-top:6px;line-height:1.8">آخر 150 تعديلاً على بيانات ' + esc(TITLE) + '، الأحدث أولاً.</div></div>', lastDay = '';
    l.forEach(function (x) {
      var d = new Date(x.w || 0), ds = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' '), dy = ds.slice(0, 10);
      if (dy !== lastDay) { h += '<div class="sub" dir="ltr" style="margin:12px 4px 4px;text-align:right;font-weight:bold">' + dy + '</div>'; lastDay = dy; }
      h += '<div class="card" style="padding:10px 12px"><div style="line-height:1.7">' + esc(x.x) + '</div><div class="sub" style="margin-top:2px"><span dir="ltr">' + ds.slice(11) + '</span> · ' + esc(x.by || '') + '</div></div>';
    });
    return h;
  }

  // ===== منصة الدورات (للطلاب من خارج المعهد) =====
  var crList = null, crLessons = null, crSel = '', crMsg = '', crT = '', crD = '', crP = '', lsT = '', lsU = '', crS = '', crM = '', crL = '';
  var sbList = null, sbSubs = {}, sbOpen = '', sbCourse = '', sbDur = 30, sbMsg = '';
  var tpMap = null, tpAsk = false, tpMsg = '';
  function tpLoad() { FX.getDoc(FX.doc(fs, 'cfg', 'teachers')).then(function (sn) { tpMap = sn.exists() ? (sn.data().m || {}) : {}; render(); }).catch(function (e) { tpMap = {}; tpMsg = crErr(e, 'teachers'); render(); }); }
  function tpCard() {
    if (!crList || !crList.length) return '';
    var names = [], seen = {}; crList.forEach(function (c) { if (c.m && !seen[c.m]) { seen[c.m] = 1; names.push(c.m); } });
    if (!names.length) return '';
    if (tpMap === null && !tpAsk) { tpAsk = true; tpLoad(); }
    var h = '<div class="card"><div class="name">📸 صور الأساتذة</div><div class="sub" style="margin-top:4px;line-height:1.8">تظهر الصورة على بطاقات دورات الأستاذ في المنصة. اختر صورة واضحة للوجه.</div>';
    names.forEach(function (n) {
      var img = tpMap && tpMap[n];
      h += '<div class="row" style="margin-top:10px;gap:10px"><div style="width:46px;height:46px;border-radius:50%;background:#e6d3a3;display:grid;place-items:center;font-weight:bold;overflow:hidden;flex:none">' + (img ? '<img src="' + img + '" style="width:100%;height:100%;object-fit:cover">' : esc(n.charAt(0))) + '</div><div style="flex:1"><div class="name" style="font-size:15px">' + esc(n) + '</div></div><label class="btn x" style="display:inline-block;margin:0">' + (img ? 'تغيير' : 'إضافة صورة') + '<input type="file" id="tpf" data-n="' + esc(n) + '" accept="image/*" style="display:none"></label></div>';
    });
    return h + (tpMsg ? '<div class="sub" style="margin-top:8px;color:#1a6f6f">' + esc(tpMsg) + '</div>' : '') + '</div>';
  }
  var qzOpen = '', qzTxt = '', chOpen = '', chTxt = '';
  function chFmt(s) { var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), z = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (z < 10 ? '0' : '') + z; }
  function chToText(ch) { return (ch || []).map(function (x) { return chFmt(x.t) + ' ' + x.l; }).join('\n'); }
  function chParse(txt) {
    var ln = String(txt || '').replace(/\r/g, '').split('\n').map(function (z) { return z.trim(); }).filter(Boolean), out = [];
    for (var i = 0; i < ln.length; i++) {
      var m = ln[i].match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s+(.+)$/);
      if (!m) return { err: 'السطر ' + (i + 1) + ': اكتب الوقت ثم مسافة ثم العنوان، مثل: 1:30 شرح القانون' };
      var sec = m[3] !== undefined ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : (+m[1]) * 60 + (+m[2]);
      out.push({ t: sec, l: m[4].trim() });
    }
    if (!out.length) return { err: 'اكتب علامة واحدة على الأقل.' };
    if (out.length > 30) return { err: 'الحد الأقصى 30 علامة للدرس.' };
    out.sort(function (x, y) { return x.t - y.t; });
    return { ch: out };
  }
  function qzToText(q) { return (q || []).map(function (x) { return x.t + '\n' + x.o.map(function (o, i) { return (i === x.a ? '*' : '') + o; }).join('\n'); }).join('\n\n'); }
  function qzParse(txt) {
    var blocks = String(txt || '').replace(/\r/g, '').split(/\n\s*\n/).map(function (b) { return b.trim(); }).filter(Boolean), out = [];
    for (var i = 0; i < blocks.length; i++) {
      var ln = blocks[i].split('\n').map(function (z) { return z.trim(); }).filter(Boolean);
      if (ln.length < 3 || ln.length > 6) return { err: 'السؤال ' + (i + 1) + ': اكتب السؤال في سطر ثم من 2 إلى 5 خيارات، كل خيار في سطر.' };
      var opts = ln.slice(1), ok = -1, cnt = 0;
      opts = opts.map(function (o, k) { if (o.charAt(0) === '*') { ok = k; cnt++; return o.slice(1).trim(); } return o; });
      if (cnt !== 1) return { err: 'السؤال ' + (i + 1) + ': ضع علامة * قبل الجواب الصحيح (جواب واحد فقط).' };
      out.push({ t: ln[0], o: opts, a: ok });
    }
    if (!out.length) return { err: 'اكتب سؤالاً واحداً على الأقل.' };
    if (out.length > 10) return { err: 'الحد الأقصى 10 أسئلة للدرس.' };
    return { q: out };
  }
  var qbOn = false, qbLs = '', qbDf = 2, qbTxt = '', qbList = null;
  var QB_DF = { 1: 'سهل', 2: 'متوسط', 3: 'صعب' };
  function qbParse(txt) {
    var blocks = String(txt || '').replace(/\r/g, '').split(/\n\s*\n/).map(function (b) { return b.trim(); }).filter(Boolean), out = [];
    for (var i = 0; i < blocks.length; i++) {
      var ex = '';
      var ln = blocks[i].split('\n').map(function (z) { return z.trim(); }).filter(Boolean).filter(function (z) {
        var m = z.match(/^(?:الشرح|شرح)\s*[:：]\s*(.+)$/);
        if (m) { ex = m[1].trim(); return false; }
        return true;
      });
      if (ln.length < 3 || ln.length > 6) return { err: 'السؤال ' + (i + 1) + ': اكتب السؤال في سطر ثم من 2 إلى 5 خيارات، كل خيار في سطر (والشرح في سطر يبدأ بكلمة شرح:).' };
      var opts = ln.slice(1), ok = -1, cnt = 0;
      opts = opts.map(function (o, k) { if (o.charAt(0) === '*') { ok = k; cnt++; return o.slice(1).trim(); } return o; });
      if (cnt !== 1) return { err: 'السؤال ' + (i + 1) + ': ضع علامة * قبل الجواب الصحيح (جواب واحد فقط).' };
      out.push({ t: ln[0], o: opts, a: ok, e: ex });
    }
    if (!out.length) return { err: 'اكتب سؤالاً واحداً على الأقل.' };
    if (out.length > 30) return { err: 'الحد الأقصى 30 سؤالاً في المرة الواحدة.' };
    return { q: out };
  }
  function qbLoad(cid) {
    if (!fs || !FX) return;
    FX.getDocs(FX.collection(fs, 'courses', cid, 'qbank')).then(function (snap) {
      var a = []; snap.forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); });
      a.sort(function (x, y) { return (x.w || 0) - (y.w || 0); });
      if (crSel === cid) { qbList = a; crRender(); }
    }).catch(function (e) { if (crSel === cid) { qbList = []; crMsg = crErr(e, 'qbank'); crRender(); } });
  }
  function qbPanel(c) {
    var h = '<div style="margin-top:12px;padding-top:8px;border-top:1px dashed rgba(128,128,128,.5)">';
    if (!qbOn) return h + '<button class="btn" data-a="qbopen" style="width:100%">🏋️ بنك الأسئلة</button></div>';
    var cnt = {}, gen = 0;
    (qbList || []).forEach(function (x) { if (x.l) cnt[x.l] = (cnt[x.l] || 0) + 1; else gen++; });
    h += '<div class="row" style="gap:8px"><div class="name" style="flex:1">🏋️ بنك الأسئلة' + (qbList ? ' (' + qbList.length + ')' : '') + '</div><button class="btn x" data-a="qbopen">إغلاق</button></div>';
    h += '<div class="sub" style="margin-top:8px">اختر الدرس</div><div class="chips">' +
      '<button class="chip' + (!qbLs ? ' on' : '') + '" data-a="qbls" data-v="_g">أسئلة عامة (' + gen + ')</button>' +
      (crLessons || []).map(function (x) { return '<button class="chip' + (qbLs === x.id ? ' on' : '') + '" data-a="qbls" data-v="' + esc(x.id) + '">' + esc(String(x.t || '').slice(0, 22)) + ' (' + (cnt[x.id] || 0) + ')</button>'; }).join('') + '</div>';
    var cur = (qbList || []).filter(function (x) { return (x.l || '') === qbLs; });
    if (qbList === null) h += '<div class="sub" style="margin-top:8px">جارٍ التحميل...</div>';
    else if (!cur.length) h += '<div class="sub" style="margin-top:8px">لا توجد أسئلة في هذا الاختيار بعد.</div>';
    else h += cur.map(function (x, i) {
      return '<div class="row" style="margin-top:8px;gap:6px"><div class="sub" style="flex:1;line-height:1.7">' + (i + 1) + '. ' + esc(String(x.t || '').slice(0, 70)) + ' <span class="sub">· ' + (QB_DF[x.d] || 'متوسط') + (x.e ? ' · 💡' : '') + '</span></div><button class="btn x" data-a="qbdel" data-id="' + esc(x.id) + '">حذف</button></div>';
    }).join('');
    h += '<div class="sub" style="margin-top:12px">صعوبة الأسئلة التي ستضيفها</div><div class="chips">' +
      [1, 2, 3].map(function (d) { return '<button class="chip' + (qbDf === d ? ' on' : '') + '" data-a="qbdf" data-v="' + d + '">' + QB_DF[d] + '</button>'; }).join('') + '</div>' +
      '<div class="sub" style="margin-top:8px;line-height:1.9">اكتب كل سؤال في سطر، ثم الخيارات كل خيار في سطر، وضع <b>*</b> قبل الجواب الصحيح، ويمكنك إضافة سطر <b>شرح:</b> بعد الخيارات. اترك سطراً فارغاً بين الأسئلة (حتى 30 سؤالاً دفعة واحدة).<br>مثال:<br>ما نهاية 2x عندما x→3؟<br>5<br>*6<br>9<br>شرح: نعوّض x بـ 3 مباشرة فتصبح 6.</div>' +
      '<textarea id="qbt" rows="10" style="width:100%;margin-top:6px;border-radius:10px;padding:10px;font:inherit;direction:rtl">' + esc(qbTxt) + '</textarea>' +
      '<button class="btn" data-a="qbadd" style="margin-top:6px;width:100%">إضافة الأسئلة إلى البنك</button></div>';
    return h;
  }
  function crCapture() {
    var qz1 = document.getElementById('qzt'); if (qz1) qzTxt = qz1.value;
    var qb1 = document.getElementById('qbt'); if (qb1) qbTxt = qb1.value;
    var ch1 = document.getElementById('cht'); if (ch1) chTxt = ch1.value;
    var a = document.getElementById('crt'), b = document.getElementById('crd'), c = document.getElementById('crp'), d = document.getElementById('lst'), e = document.getElementById('lsu');
    if (a) crT = a.value; if (b) crD = b.value; if (c) crP = c.value; if (d) lsT = d.value; if (e) lsU = e.value;
    var f1 = document.getElementById('crs'), f2 = document.getElementById('crm'); if (f1) crS = f1.value; if (f2) crM = f2.value;
  }
  function crRender() { crCapture(); render(); }
  function crErr(e, what) {
    console.log(what, e);
    return (e && e.code === 'permission-denied') ? 'لا توجد صلاحية. أضف قواعد الدورات في Firebase أولاً.' : 'تعذّر الاتصال. تأكد من الإنترنت وأعد المحاولة.';
  }
  function crLoad() {
    if (!fs || !FX) return;
    FX.getDocs(FX.collection(fs, 'courses')).then(function (snap) {
      var a = []; snap.forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); });
      a.sort(function (x, y) { return (x.w || 0) - (y.w || 0); });
      crList = a; crRender();
    }).catch(function (e) { if (crList === null) crList = []; crMsg = crErr(e, 'courses'); crRender(); });
  }
  function crLessonsLoad(cid) {
    crLessons = null; crRender();
    FX.getDocs(FX.collection(fs, 'courses', cid, 'lessons')).then(function (snap) {
      var a = []; snap.forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); });
      a.sort(function (x, y) { return (x.o || 0) - (y.o || 0); });
      crLessons = a; crRender();
    }).catch(function (e) { crLessons = []; crMsg = crErr(e, 'lessons'); crRender(); });
  }
  function crLessonsPanel(c) {
    var h = '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed rgba(128,128,128,.5)">';
    if (crLessons === null) h += '<div class="sub">جارٍ تحميل الدروس...</div>';
    else if (!crLessons.length) h += '<div class="sub">لا توجد دروس بعد.</div>';
    else h += crLessons.map(function (x, i) {
      return '<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap;max-width:100%"><div class="sub" style="flex:1 1 100%;line-height:1.7">' + (i + 1) + '. <b>' + esc(x.t) + '</b>' + (x.pv ? ' <span class="sub">🎁 معاينة مجانية</span>' : '') + '</div><button class="btn x" data-a="lspv" data-id="' + esc(x.id) + '">' + (x.pv ? 'إلغاء المعاينة' : 'معاينة مجانية') + '</button><button class="btn x" data-a="lsqz" data-id="' + esc(x.id) + '">اختبار' + (x.q && x.q.length ? ' (' + x.q.length + ')' : '') + '</button><button class="btn x" data-a="lsch" data-id="' + esc(x.id) + '">علامات' + (x.ch && x.ch.length ? ' (' + x.ch.length + ')' : '') + '</button><button class="btn x" data-a="lsdel" data-id="' + esc(x.id) + '">حذف</button></div>' +
        (qzOpen === x.id ? '<div style="margin-top:6px"><div class="sub" style="line-height:1.9">اكتب كل سؤال في سطر، ثم الخيارات كل خيار في سطر، وضع <b>*</b> قبل الجواب الصحيح. اترك سطراً فارغاً بين الأسئلة.<br>مثال:<br>ما نهاية 2x عندما x→3؟<br>5<br>*6<br>9</div><textarea id="qzt" rows="10" style="width:100%;margin-top:6px;border-radius:10px;padding:10px;font:inherit;direction:rtl">' + esc(qzTxt) + '</textarea><div class="row" style="margin-top:6px;gap:8px"><button class="btn" data-a="lsqzsave" data-id="' + esc(x.id) + '" style="flex:1">حفظ الاختبار</button><button class="btn x" data-a="lsqzdel" data-id="' + esc(x.id) + '" style="flex:1">حذف الاختبار</button></div></div>' : '') +
        (chOpen === x.id ? '<div style="margin-top:6px"><div class="sub" style="line-height:1.9">اكتب كل علامة في سطر: الوقت ثم مسافة ثم العنوان. مثال:<br>0:40 القانون الأول<br>2:15 مثال محلول<br>1:05:30 ملخص<br><b>تعمل مع فيديوهات يوتيوب فقط.</b></div><textarea id="cht" rows="7" dir="rtl" style="width:100%;margin-top:6px;border-radius:10px;padding:10px;font:inherit;direction:rtl">' + esc(chTxt) + '</textarea><div class="row" style="margin-top:6px;gap:8px"><button class="btn" data-a="lschsave" data-id="' + esc(x.id) + '" style="flex:1">حفظ العلامات</button><button class="btn x" data-a="lschdel" data-id="' + esc(x.id) + '" style="flex:1">مسح العلامات</button></div></div>' : '');
    }).join('');
    h += '<input id="lst" placeholder="عنوان الدرس" value="' + esc(lsT) + '" style="margin-top:8px">' +
      '<input id="lsu" dir="ltr" placeholder="https://youtu.be/..." value="' + esc(lsU) + '" style="margin-top:8px;text-align:left">' +
      '<button class="btn" data-a="lsadd" style="margin-top:8px;width:100%">إضافة الدرس</button>' + qbPanel(c) +
      '<div class="row" style="margin-top:8px;gap:8px"><button class="btn x" data-a="crtog" data-id="' + esc(c.id) + '" style="flex:1">' + (c.off ? 'إظهار الدورة' : 'إخفاء الدورة') + '</button>' +
      '<button class="btn x" data-a="crdel" data-id="' + esc(c.id) + '" style="flex:1">حذف الدورة</button></div></div>';
    return h;
  }
  function crDl() {
    var s = {}, m = {};
    (crList || []).forEach(function (c) { if (c.s) s[c.s] = 1; if (c.m) m[c.m] = 1; });
    function opts(o) { return Object.keys(o).map(function (k) { return '<option value="' + esc(k) + '">'; }).join(''); }
    return '<datalist id="crsl">' + opts(s) + '</datalist><datalist id="crml">' + opts(m) + '</datalist>';
  }
  function crView() {
    if (!isAdmin) return '<div class="empty">صفحة الدورات متاحة للإدارة فقط.</div>';
    var dl = crDl();
    var h = '<div class="card"><div class="name">إضافة دورة جديدة</div>' +
      '<input id="crt" placeholder="اسم الدورة (مثال: رياضيات - النهايات)" value="' + esc(crT) + '" style="margin-top:8px">' +
      '<div class="sub" style="margin-top:8px">القسم</div><div class="chips">' + ['التاسع', 'البكالوريا'].map(function (l) { return '<button class="chip' + (crL === l ? ' on' : '') + '" data-a="crlv" data-v="' + l + '">' + l + '</button>'; }).join('') + '</div>' +
      '<input id="crs" list="crsl" placeholder="المادة (مثال: رياضيات)" value="' + esc(crS) + '" style="margin-top:8px">' +
      '<input id="crm" list="crml" placeholder="اسم الأستاذ (مثال: محمد هلالي)" value="' + esc(crM) + '" style="margin-top:8px">' + dl +
      '<input id="crd" placeholder="وصف قصير (اختياري)" value="' + esc(crD) + '" style="margin-top:8px">' +
      '<input id="crp" inputmode="numeric" placeholder="السعر بالليرة السورية الجديدة (0 = مجانية)" value="' + esc(crP) + '" style="margin-top:8px">' +
      '<button class="btn" data-a="cradd" style="margin-top:8px;width:100%">إضافة الدورة</button>' +
      (crMsg ? '<div class="sub" style="margin-top:6px;color:#1a6f6f">' + esc(crMsg) + '</div>' : '') + '</div>';
    if (crList === null) return h + '<div class="empty">جارٍ التحميل...</div>';
    if (!crList.length) return h + '<div class="empty">لا توجد دورات بعد</div>';
    h += tpCard();
    function crCard(c) {
      var on = crSel === c.id;
      return '<div class="card"><div class="row" style="gap:8px"><div style="flex:1"><div class="name">' + esc(c.t) + (c.off ? ' <span class="sub">(مخفية)</span>' : '') + '</div>' +
        '<div class="sub" style="line-height:1.7">' + esc((c.s || 'بدون مادة') + (c.m ? ' · ' + c.m : '')) + '<br>' + esc(c.d || '') + '<br>' + (c.p ? moneyH(c.p) : 'مجانية') + '</div></div>' +
        '<button class="btn x" data-a="crsel" data-id="' + esc(c.id) + '">' + (on ? 'إغلاق' : 'الدروس') + '</button></div>' + (on ? crLessonsPanel(c) : '') + '</div>';
    }
    return h + ['التاسع', 'البكالوريا', 'أخرى'].map(function (lv) {
      var L = crList.filter(function (c) { return (c.lv || 'أخرى') === lv; });
      if (!L.length) return '';
      return '<div class="name" style="margin:16px 4px 4px">' + (lv === 'أخرى' ? '📂 دورات بدون قسم' : '📘 قسم ' + lv) + ' (' + L.length + ')</div>' + L.map(crCard).join('');
    }).join('');
  }
  function sbLoad() {
    if (!fs || !FX) return;
    Promise.all([FX.getDocs(FX.collection(fs, 'outs')), FX.getDocs(FX.collection(fs, 'subs')), FX.getDocs(FX.collection(fs, 'courses'))]).then(function (r) {
      var a = [], m = {}, cs = [];
      r[0].forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); });
      r[1].forEach(function (d) { m[d.id] = d.data().c || {}; });
      r[2].forEach(function (d) { var o = d.data(); o.id = d.id; cs.push(o); });
      a.sort(function (x, y) { return (y.w || 0) - (x.w || 0); });
      cs.sort(function (x, y) { return (x.w || 0) - (y.w || 0); });
      sbList = a; sbSubs = m; crList = cs; render();
    }).catch(function (e) { if (sbList === null) sbList = []; sbMsg = crErr(e, 'subs'); render(); });
  }
  function sbDate(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function sbView() {
    if (!isAdmin) return '<div class="empty">صفحة الدورات متاحة للإدارة فقط.</div>';
    if (sbList === null) return '<div class="empty">جارٍ التحميل...</div>';
    var cs = crList || [];
    var h = '<div class="card"><div class="name">الطلاب المسجّلون (' + sbList.length + ')</div><div class="sub" style="margin-top:6px;line-height:1.8">اضغط «تفعيل دورة» بعد ما تتأكد من وصول الدفعة إلى حسابك بشام كاش.</div>' +
      (sbMsg ? '<div class="sub" style="margin-top:6px;color:#1a6f6f">' + esc(sbMsg) + '</div>' : '') + '</div>';
    if (!sbList.length) return h + '<div class="empty">لا يوجد طلاب مسجّلون بعد.</div>';
    return h + sbList.map(function (s) {
      var mine = sbSubs[s.id] || {}, act = Object.keys(mine).map(function (cid) {
        var c = cs.filter(function (x) { return x.id === cid; })[0], live = mine[cid] > Date.now();
        return '<div class="row" style="margin-top:6px;gap:8px"><div class="sub" style="flex:1;line-height:1.7">' + (live ? '✅ ' : '⌛ ') + esc(c ? c.t : pkName(cid)) + ' · <span dir="ltr">' + sbDate(mine[cid]) + '</span></div>' +
          '<button class="btn x" data-a="sbcancel" data-id="' + esc(s.id) + '" data-cid="' + esc(cid) + '">إلغاء</button></div>';
      }).join('');
      var panel = '';
      if (sbOpen === s.id) {
        panel = '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed rgba(128,128,128,.5)"><div class="sub">الدورة</div><div class="chips">' +
          cs.map(function (c) { return '<button class="chip' + (sbCourse === c.id ? ' on' : '') + '" data-a="sbcourse" data-v="' + esc(c.id) + '">' + esc(c.t) + '</button>'; }).join('') + '</div>' +
          '<div class="sub" style="margin-top:6px">المدة</div><div class="chips">' +
          [[30, 'شهر'], [90, '3 أشهر'], [365, 'سنة']].map(function (d) { return '<button class="chip' + (sbDur === d[0] ? ' on' : '') + '" data-a="sbdur" data-v="' + d[0] + '">' + d[1] + '</button>'; }).join('') + '</div>' +
          '<button class="btn" data-a="sbgrant" data-id="' + esc(s.id) + '" style="margin-top:8px;width:100%">تأكيد التفعيل</button></div>';
      }
      return '<div class="card"><div class="row" style="gap:8px"><div style="flex:1"><div class="name">' + esc(s.n || 'بدون اسم') + (s.lv ? ' <span class="sub">(' + esc(s.lv) + ')</span>' : '') + '</div><div class="sub" dir="ltr" style="text-align:right">' + esc(s.p || s.id) + '</div></div>' +
        '<button class="btn x" data-a="devreset" data-id="' + esc(s.id) + '">الأجهزة</button><button class="btn x" data-a="sbopen" data-id="' + esc(s.id) + '">' + (sbOpen === s.id ? 'إغلاق' : 'تفعيل دورة') + '</button></div>' + act + panel + '</div>';
    }).join('');
  }

  // ===== طلبات الاشتراك (شام كاش) =====
  var rqList = null, rqMsg = '', rqBig = '', pyImg = '', pyNote = '', pyWa = '', pyCfg = null;
  function rqCapture() { var n = document.getElementById('pyn'), w = document.getElementById('pyw'); if (n) pyNote = n.value; if (w) pyWa = w.value; }
  function payImg(file, max, q) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var r = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * r); c.height = Math.round(im.height * r);
        var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', q));
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); };
      im.src = url;
    });
  }
  function rqLoad() {
    if (!fs || !FX) return;
    function safe(p) { return p.catch(function (e) { console.log('rq', e); return null; }); }
    Promise.all([safe(FX.getDocs(FX.collection(fs, 'reqs'))), safe(FX.getDocs(FX.collection(fs, 'subs'))), safe(FX.getDoc(FX.doc(fs, 'cfg', 'pay')))]).then(function (r) {
      if (!r[0]) { rqList = []; rqMsg = 'لا توجد صلاحية. أضف قواعد الدفع في Firebase أولاً.'; render(); return; }
      var a = [], m = {};
      r[0].forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); });
      if (r[1]) r[1].forEach(function (d) { m[d.id] = d.data().c || {}; });
      rqList = a; sbSubs = m;
      pyCfg = (r[2] && r[2].exists()) ? r[2].data() : null;
      if (!pyNote && pyCfg) pyNote = pyCfg.note || '';
      if (!pyWa && pyCfg) pyWa = pyCfg.wa || '';
      render();
    });
  }
  function rqView() {
    if (!isAdmin) return '<div class="empty">صفحة الدورات متاحة للإدارة فقط.</div>';
    var cur = pyImg || (pyCfg && pyCfg.img) || '';
    var h = '<div class="card"><div class="name">إعدادات الدفع (شام كاش)</div>' +
      (cur ? '<img src="' + cur + '" style="display:block;max-width:220px;width:100%;margin:10px auto;border-radius:10px">' : '<div class="sub" style="margin-top:6px">لم تُضف صورة الباركود بعد.</div>') +
      '<label class="btn alt" style="display:block;text-align:center;margin-top:8px">اختيار صورة الباركود<input type="file" id="pyf" accept="image/*" style="display:none"></label>' +
      '<input id="pyw" dir="ltr" inputmode="tel" placeholder="رقم واتساب الإدارة مع رمز الدولة (مثال: 963912345678)" value="' + esc(pyWa) + '" style="margin-top:8px;text-align:left">' +
      '<input id="pyn" placeholder="ملاحظة تظهر للطالب (مثال: ادفع المبلغ ثم أرسل رقم العملية)" value="' + esc(pyNote) + '" style="margin-top:8px">' +
      '<button class="btn" data-a="pysave" style="margin-top:8px;width:100%">حفظ الإعدادات</button>' +
      (rqMsg ? '<div class="sub" style="margin-top:6px;color:#1a6f6f;line-height:1.8">' + esc(rqMsg) + '</div>' : '') + '</div>';
    if (rqList === null) return h + '<div class="empty">جارٍ التحميل...</div>';
    var L = rqList.slice().sort(function (x, y) { return ((x.st === 'new' ? 0 : 1) - (y.st === 'new' ? 0 : 1)) || ((y.w || 0) - (x.w || 0)); });
    var nn = L.filter(function (x) { return x.st === 'new'; }).length;
    h += '<div class="card"><div class="name">طلبات الاشتراك (' + nn + ' جديد)</div><div class="sub" style="margin-top:6px;line-height:1.8">قارن رقم العملية والمبلغ مع حركات حسابك في شام كاش قبل القبول. مدة التفعيل عند القبول:</div><div class="chips" style="margin-top:6px">' +
      [[30, 'شهر'], [90, '3 أشهر'], [365, 'سنة']].map(function (d) { return '<button class="chip' + (sbDur === d[0] ? ' on' : '') + '" data-a="rqdur" data-v="' + d[0] + '">' + d[1] + '</button>'; }).join('') + '</div></div>';
    if (!L.length) return h + '<div class="empty">لا توجد طلبات بعد</div>';
    return h + L.map(function (r) {
      var big = rqBig === r.id, d = new Date(r.w || 0), ds = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' ');
      return '<div class="card"><div class="row" style="gap:8px"><div style="flex:1"><div class="name">' + esc(r.n || 'بدون اسم') + '</div>' +
        '<div class="sub" dir="ltr" style="text-align:right">' + esc(r.ph) + '</div></div>' +
        '<span class="sub" style="font-weight:bold;white-space:nowrap">' + (r.st === 'ok' ? '✅ مفعّل' : r.st === 'no' ? '❌ مرفوض' : '⏳ جديد') + '</span></div>' +
        '<div class="sub" style="margin-top:6px;line-height:1.9">' + esc(r.ct || '') + ' · ' + (r.fp !== undefined && r.fp !== r.p ? '<s>' + moneyH(r.p || 0) + '</s> ← المطلوب <b>' + moneyH(r.fp) + '</b> (كود ' + esc(r.code || '') + ')' : moneyH(r.p || 0)) + '<br>رقم العملية: <b dir="ltr">' + esc(r.tx || '') + '</b><br><span dir="ltr">' + ds + '</span>' + (r.why ? '<br>السبب: ' + esc(r.why) : '') + '</div>' +
        (r.img ? '<button class="btn x" data-a="rqbig" data-id="' + esc(r.id) + '" style="margin-top:6px">' + (big ? 'إخفاء الإيصال' : 'عرض الإيصال') + '</button>' + (big ? '<img src="' + r.img + '" style="display:block;width:100%;margin-top:8px;border-radius:10px">' : '') : '') +
        (r.st === 'new' ? '<div class="row" style="margin-top:8px;gap:8px"><button class="btn" data-a="rqok" data-id="' + esc(r.id) + '" style="flex:1">قبول وتفعيل</button><button class="btn x" data-a="rqno" data-id="' + esc(r.id) + '" style="flex:1">رفض</button></div><button class="btn x" data-a="rqshort" data-id="' + esc(r.id) + '" style="margin-top:8px;width:100%">رفض مباشر: المبلغ ناقص</button>'
          : '<button class="btn x" data-a="rqdel" data-id="' + esc(r.id) + '" style="margin-top:8px">حذف الطلب</button>') + '</div>';
    }).join('');
  }

  // ===== أسئلة الطلاب (منصة الهلالي) =====
  var qaList = null, qaMsg = '', qaDraft = {}, qaBig = '', qaFlt = 'new';
  function qaNew() { return (qaList || []).filter(function (x) { return x.st !== 'done'; }).length; }
  function qaDate(ms) { var d = new Date(ms || 0); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' '); }
  function qaLoad() {
    if (!fs || !FX) return;
    FX.getDocs(FX.collection(fs, 'qa')).then(function (snap) {
      var a = []; snap.forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); });
      a.sort(function (x, y) { return (y.w || 0) - (x.w || 0); });
      qaList = a; render();
    }).catch(function (e) { if (qaList === null) qaList = []; qaMsg = crErr(e, 'qa'); render(); });
  }
  function qaView() {
    if (!isAdmin) return '<div class="empty">صفحة الأسئلة متاحة للإدارة فقط.</div>';
    var h = '<div class="card"><div class="name">أسئلة الطلاب (' + qaNew() + ' بانتظار الجواب)</div><div class="chips" style="margin-top:6px">' +
      [['new', 'بانتظار الجواب'], ['done', 'تمت الإجابة'], ['all', 'الكل']].map(function (k) { return '<button class="chip' + (qaFlt === k[0] ? ' on' : '') + '" data-a="qaflt" data-v="' + k[0] + '">' + k[1] + '</button>'; }).join('') + '</div>' +
      (qaMsg ? '<div class="sub" style="margin-top:6px;color:#1a6f6f;line-height:1.8">' + esc(qaMsg) + '</div>' : '') + '</div>';
    if (qaList === null) return h + '<div class="empty">جارٍ التحميل...</div>';
    var L = qaList.filter(function (x) { return qaFlt === 'all' || (qaFlt === 'done' ? x.st === 'done' : x.st !== 'done'); });
    if (!L.length) return h + '<div class="empty">لا توجد أسئلة</div>';
    return h + L.map(function (x) {
      var big = qaBig === x.id, dr = qaDraft[x.id] !== undefined ? qaDraft[x.id] : (x.a || '');
      return '<div class="card"><div class="row" style="gap:8px"><div style="flex:1"><div class="name">' + esc(x.n || 'بدون اسم') + '</div><div class="sub" dir="ltr" style="text-align:right">' + esc(x.ph || '') + '</div></div>' +
        '<span class="sub" style="font-weight:bold;white-space:nowrap">' + (x.st === 'done' ? '✅ تمت الإجابة' : '⏳ جديد') + '</span></div>' +
        '<div class="sub" style="margin-top:6px;line-height:1.8">' + esc(x.ct || '') + ' · ' + esc(x.lt || '') + '<br><span dir="ltr">' + qaDate(x.w) + '</span></div>' +
        '<div style="margin-top:8px;line-height:1.9;white-space:pre-wrap">' + esc(x.q || '') + '</div>' +
        (x.img ? '<button class="btn x" data-a="qabig" data-id="' + esc(x.id) + '" style="margin-top:6px">' + (big ? 'إخفاء الصورة' : 'عرض الصورة') + '</button>' + (big ? '<img src="' + x.img + '" style="display:block;width:100%;margin-top:8px;border-radius:10px">' : '') : '') +
        '<textarea id="qaa_' + esc(x.id) + '" rows="3" placeholder="اكتب جوابك للطالب..." style="margin-top:8px;width:100%">' + esc(dr) + '</textarea>' +
        '<div class="row" style="margin-top:8px;gap:8px"><button class="btn" data-a="qaans" data-id="' + esc(x.id) + '" style="flex:1">' + (x.st === 'done' ? 'تحديث الجواب' : 'إرسال الجواب') + '</button><button class="btn x" data-a="qadel" data-id="' + esc(x.id) + '">حذف</button></div></div>';
    }).join('');
  }

  // ===== الباقات والملازم (منصة الهلالي) =====
  var pkList = null, pkMsg = '', pkT = '', pkD = '', pkP = '', pkSel = {};
  var ntList = null, ntMsg = '', ntT = '', ntM = '', ntU = '';
  function pkName(id) { var p = (pkList || []).filter(function (x) { return x.id === id; })[0]; return p ? 'باقة: ' + p.t : id; }
  function pkCap() {
    var a = document.getElementById('pkt'), b = document.getElementById('pkd'), c = document.getElementById('pkp');
    if (a) pkT = a.value; if (b) pkD = b.value; if (c) pkP = c.value;
    var d = document.getElementById('ntt'), e = document.getElementById('ntm'), f = document.getElementById('ntu');
    if (d) ntT = d.value; if (e) ntM = e.value; if (f) ntU = f.value;
  }
  function pkLoad() {
    if (!fs || !FX) return;
    FX.getDocs(FX.collection(fs, 'packs')).then(function (snap) {
      var a = []; snap.forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); });
      a.sort(function (x, y) { return (x.w || 0) - (y.w || 0); });
      pkList = a; render();
    }).catch(function (e) { if (pkList === null) pkList = []; pkMsg = crErr(e, 'packs'); render(); });
  }
  function ntLoad() {
    if (!fs || !FX) return;
    FX.getDocs(FX.collection(fs, 'notes')).then(function (snap) {
      var a = []; snap.forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); });
      a.sort(function (x, y) { return (x.w || 0) - (y.w || 0); });
      ntList = a; render();
    }).catch(function (e) { if (ntList === null) ntList = []; ntMsg = crErr(e, 'notes'); render(); });
  }
  function pkView() {
    if (!isAdmin) return '<div class="empty">صفحة الباقات متاحة للإدارة فقط.</div>';
    var cs = crList || [], sum = 0, n = 0;
    cs.forEach(function (c) { if (pkSel[c.id]) { sum += c.p || 0; n++; } });
    var h = '<div class="card"><div class="name">إضافة باقة جديدة</div>' +
      '<input id="pkt" placeholder="اسم الباقة (مثال: الباقة الشاملة بكالوريا علمي)" value="' + esc(pkT) + '" style="margin-top:8px">' +
      '<input id="pkd" placeholder="وصف قصير (اختياري)" value="' + esc(pkD) + '" style="margin-top:8px">' +
      '<input id="pkp" inputmode="numeric" placeholder="سعر الباقة بالليرة السورية الجديدة" value="' + esc(pkP) + '" style="margin-top:8px">' +
      '<div class="sub" style="margin-top:8px">الدورات التي تشملها الباقة (اضغط للاختيار)</div><div class="chips">' +
      (cs.length ? cs.map(function (c) { return '<button class="chip' + (pkSel[c.id] ? ' on' : '') + '" data-a="pksel" data-v="' + esc(c.id) + '">' + esc(c.t) + '</button>'; }).join('') : '<span class="sub">أضف دورات أولاً من تبويب الدورات.</span>') + '</div>' +
      (n ? '<div class="sub" style="margin-top:6px">' + n + ' دورات، مجموع أسعارها ' + moneyH(sum) + '</div>' : '') +
      '<button class="btn" data-a="pkadd" style="margin-top:8px;width:100%">إضافة الباقة</button>' +
      (pkMsg ? '<div class="sub" style="margin-top:6px;color:#1a6f6f">' + esc(pkMsg) + '</div>' : '') + '</div>';
    if (pkList === null) return h + '<div class="empty">جارٍ التحميل...</div>';
    if (!pkList.length) return h + '<div class="empty">لا توجد باقات بعد</div>';
    return h + pkList.map(function (p) {
      var names = (p.cids || []).map(function (id) { var c = cs.filter(function (x) { return x.id === id; })[0]; return c ? c.t : ''; }).filter(Boolean).join('، ');
      return '<div class="card"><div class="row" style="gap:8px"><div style="flex:1"><div class="name">' + esc(p.t) + '</div><div class="sub" style="line-height:1.7">' + esc(p.d || '') + '<br>' + esc(names || 'بدون دورات') + '<br>' + moneyH(p.p || 0) + '</div></div>' +
        '<button class="btn x" data-a="pkdel" data-id="' + esc(p.id) + '">حذف</button></div></div>';
    }).join('');
  }
  function ntView() {
    if (!isAdmin) return '<div class="empty">صفحة الملازم متاحة للإدارة فقط.</div>';
    var h = '<div class="card"><div class="name">إضافة ملزمة جديدة</div>' +
      '<input id="ntt" placeholder="اسم الملزمة" value="' + esc(ntT) + '" style="margin-top:8px">' +
      '<input id="ntm" placeholder="اسم الأستاذ" value="' + esc(ntM) + '" style="margin-top:8px">' +
      '<input id="ntu" dir="ltr" placeholder="رابط الملف (يبدأ بـ https)" value="' + esc(ntU) + '" style="margin-top:8px;text-align:left">' +
      '<button class="btn" data-a="ntadd" style="margin-top:8px;width:100%">إضافة الملزمة</button>' +
      (ntMsg ? '<div class="sub" style="margin-top:6px;color:#1a6f6f">' + esc(ntMsg) + '</div>' : '') + '</div>';
    if (ntList === null) return h + '<div class="empty">جارٍ التحميل...</div>';
    if (!ntList.length) return h + '<div class="empty">لا توجد ملازم بعد</div>';
    return h + ntList.map(function (n) {
      return '<div class="card"><div class="row" style="gap:8px"><div style="flex:1"><div class="name">' + esc(n.t) + '</div><div class="sub">' + esc(n.m || '') + '</div></div>' +
        '<button class="btn x" data-a="ntdel" data-id="' + esc(n.id) + '">حذف</button></div></div>';
    }).join('');
  }

  // ===== النسخ الاحتياطي لبيانات المنصة =====
  var bkBusy = false, bkMsg = '';
  var BK_COLS = ['courses', 'packs', 'notes', 'outs', 'subs', 'reqs', 'prog', 'cfg', 'codes', 'ann', 'devs'];
  var BK_RESTORE = ['courses', 'packs', 'notes', 'subs', 'prog', 'cfg', 'codes', 'ann'];
  function bkLast() { try { return localStorage.getItem('hlplat_lastbackup') || ''; } catch (e) { return ''; } }
  function bkDays() { var l = bkLast(); return l ? Math.floor((new Date(today()) - new Date(l)) / 86400000) : 999; }
  function bkBanner() {
    if (!isAdmin || bkDays() < 7 || tab === 'bk') return '';
    var l = bkLast();
    return '<div class="card" style="border:1px solid #c0392b;background:#fdeeed"><div class="name" style="color:#c0392b">⚠️ حان وقت النسخة الاحتياطية للمنصة</div>' +
      '<div class="sub" style="margin-top:4px;line-height:1.8">' + (l ? 'مضى ' + bkDays() + ' يوم على آخر نسخة (' + esc(l) + ').' : 'لم تحفظ أي نسخة احتياطية للمنصة بعد.') + '</div>' +
      '<button class="btn" data-a="bkmake" style="margin-top:8px;width:100%">حفظ نسخة الآن</button></div>';
  }
  function bkView() {
    if (!isAdmin) return '<div class="empty">النسخ الاحتياطي متاح للإدارة فقط.</div>';
    var l = bkLast();
    return '<div class="card"><div class="name">النسخة الاحتياطية لبيانات المنصة</div>' +
      '<div class="sub" style="margin-top:4px;line-height:1.9">تشمل: الدورات والدروس والاختبارات، الباقات، الملازم، الطلاب المسجّلين، الاشتراكات، الطلبات، وتقدّم الطلاب.<br>' + (l ? 'آخر نسخة: ' + esc(l) + (bkDays() > 0 ? ' (قبل ' + bkDays() + ' يوم)' : ' (اليوم)') : '<b style="color:#c0392b">لم تحفظ نسخة بعد</b>') + '</div>' +
      '<button class="btn" data-a="bkmake" style="margin-top:10px;width:100%"' + (bkBusy ? ' disabled' : '') + '>' + (bkBusy ? 'جارٍ تجهيز النسخة...' : 'حفظ نسخة احتياطية الآن') + '</button>' +
      '<div class="sub" style="margin-top:8px;line-height:1.8">بعد الحفظ أرسل الملف لنفسك على واتساب أو ارفعه على Drive. ويُنصح بنسخة أسبوعياً.</div></div>' +
      '<div class="card"><div class="name">استرجاع من نسخة</div>' +
      '<div class="sub" style="margin-top:4px;line-height:1.9">يعيد الدورات والدروس والباقات والملازم والاشتراكات وتقدّم الطلاب. لا يحذف شيئاً موجوداً، بل يكتب فوق ما يطابقه. أما حسابات الطلاب والطلبات فتبقى في الملف للاطلاع فقط.</div>' +
      '<button class="btn alt" data-a="bkpick" style="margin-top:10px;width:100%">اختيار ملف نسخة واسترجاعها</button></div>' +
      (bkMsg ? '<div class="card"><div class="sub" style="line-height:1.8">' + esc(bkMsg) + '</div></div>' : '');
  }
  function bkClean(o) {
    var r = {}; Object.keys(o).forEach(function (k) { var v = o[k]; r[k] = (typeof v === 'string' && v.length > 30000) ? '' : v; }); return r;
  }
  function bkMake() {
    if (!isAdmin || bkBusy || !fs || !FX) return;
    bkBusy = true; bkMsg = ''; render();
    var out = { app: 'hilali-platform', v: 1, date: today(), data: {}, lessons: {}, qbank: {} };
    Promise.all(BK_COLS.map(function (n) {
      return FX.getDocs(FX.collection(fs, n)).then(function (snap) { var a = []; snap.forEach(function (d) { a.push({ id: d.id, d: bkClean(d.data()) }); }); out.data[n] = a; });
    })).then(function () {
      return Promise.all(out.data.courses.map(function (c) {
        return FX.getDocs(FX.collection(fs, 'courses', c.id, 'lessons')).then(function (snap) { var a = []; snap.forEach(function (d) { a.push({ id: d.id, d: bkClean(d.data()) }); }); out.lessons[c.id] = a; }).then(function () {
          return FX.getDocs(FX.collection(fs, 'courses', c.id, 'qbank')).then(function (sn3) { var b = []; sn3.forEach(function (d) { b.push({ id: d.id, d: bkClean(d.data()) }); }); out.qbank[c.id] = b; }).catch(function () { out.qbank[c.id] = []; });
        });
      }));
    }).then(function () {
      var cnt = 0; Object.keys(out.data).forEach(function (k) { cnt += out.data[k].length; });
      var blob = new Blob([JSON.stringify(out)], { type: 'application/json' }), fname = 'نسخة احتياطية منصة الهلالي ' + today() + '.json';
      function mark() { try { localStorage.setItem('hlplat_lastbackup', today()); } catch (e) {} bkBusy = false; bkMsg = '✓ تم تجهيز النسخة (' + cnt + ' عنصراً، ' + out.data.courses.length + ' دورات، ' + out.data.outs.length + ' طالباً مسجّلاً).'; render(); }
      function dl() { downloadBlob(blob, fname); alert('تم حفظ النسخة في جوالك (التنزيلات). أرسلها لنفسك على واتساب أو ارفعها على Drive.'); mark(); }
      var file = null; try { file = new File([blob], fname, { type: 'application/json' }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: fname }).then(mark, function (e) { if (!e || e.name !== 'AbortError') dl(); else { bkBusy = false; render(); } }); }
      else dl();
    }).catch(function (e) { bkBusy = false; bkMsg = crErr(e, 'backup'); render(); });
  }
  function bkPick() {
    var i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json,.json';
    i.onchange = function () { if (i.files && i.files[0]) bkRestore(i.files[0]); };
    i.click();
  }
  function bkRestore(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var o = null; try { o = JSON.parse(fr.result); } catch (e) {}
      if (!o || o.app !== 'hilali-platform' || !o.data) { alert('هذا الملف ليس نسخة احتياطية صالحة لمنصة الهلالي.'); return; }
      var jobs = [], n = 0;
      BK_RESTORE.forEach(function (c) { (o.data[c] || []).forEach(function (x) { jobs.push([[c, x.id], x.d]); }); });
      Object.keys(o.lessons || {}).forEach(function (cid) { o.lessons[cid].forEach(function (x) { jobs.push([['courses', cid, 'lessons', x.id], x.d]); }); });
      Object.keys(o.qbank || {}).forEach(function (cid) { o.qbank[cid].forEach(function (x) { jobs.push([['courses', cid, 'qbank', x.id], x.d]); }); });
      if (!jobs.length) { alert('الملف لا يحتوي بيانات للاسترجاع.'); return; }
      if (!confirm('سيتم كتابة ' + jobs.length + ' عنصراً (تاريخ النسخة: ' + (o.date || '؟') + ') فوق ما يطابقها في المنصة. هل تريد المتابعة؟')) return;
      bkBusy = true; bkMsg = 'جارٍ الاسترجاع...'; render();
      var p = Promise.resolve();
      jobs.forEach(function (j) { p = p.then(function () { n++; return FX.setDoc(FX.doc.apply(null, [fs].concat(j[0])), j[1]); }); });
      p.then(function () { bkBusy = false; bkMsg = '✓ تم استرجاع ' + n + ' عنصراً.'; render(); }).catch(function (e) { bkBusy = false; bkMsg = 'توقف الاسترجاع بعد ' + n + ' عنصراً. ' + crErr(e, 'restore'); render(); });
    };
    fr.onerror = function () { alert('تعذّرت قراءة الملف.'); };
    fr.readAsText(file);
  }

  // ===== اشتراكات قاربت على الانتهاء =====
  function exWa(ph, name, title, ms) {
    var d = String(ph || '').replace(/\D/g, ''); if (d.indexOf('00') === 0) d = d.slice(2); if (d.charAt(0) === '0') d = '963' + d.slice(1);
    var n = Math.ceil((ms - Date.now()) / 864e5), when = ms > Date.now() ? 'ينتهي بتاريخ ' + sbDate(ms) + ' (بعد ' + n + ' يوم)' : 'انتهى بتاريخ ' + sbDate(ms);
    var msg = 'السلام عليكم ' + (name || '') + ' 🌿\nنذكّرك بأن اشتراكك في «' + title + '» على منصة هلالي ' + when + '.\nللتجديد: افتح المنصة واختر الدورة ثم ادفع عبر شام كاش، وسيُضاف الوقت لاشتراكك الحالي:\nhttps://hilalymohamed0-dot.github.io/Alhilaly-/platform.html\n\nبالتوفيق ✨\nمعهد الهلالي';
    return 'https://wa.me/' + d + '?text=' + encodeURIComponent(msg);
  }
  function exView() {
    if (!isAdmin) return '<div class="empty">هذه الصفحة للإدارة فقط.</div>';
    if (sbList === null) return '<div class="empty">جارٍ التحميل...</div>';
    var now = Date.now(), rows = [], cs = crList || [], pk = pkList || [], inPack = {};
    sbList.forEach(function (s) { var m = sbSubs[s.id] || {}; pk.forEach(function (p) { if (m[p.id]) (p.cids || []).forEach(function (c) { if (m[c] && Math.abs(m[c] - m[p.id]) < 864e5) inPack[s.id + '|' + c] = 1; }); }); });
    sbList.forEach(function (s) {
      var m = sbSubs[s.id] || {};
      Object.keys(m).forEach(function (cid) {
        var d = (m[cid] - now) / 864e5; if (d > 7 || d <= -14 || inPack[s.id + '|' + cid]) return;
        var c = cs.filter(function (x) { return x.id === cid; })[0], p = pk.filter(function (x) { return x.id === cid; })[0];
        rows.push({ s: s, ms: m[cid], d: d, t: c ? c.t : p ? 'باقة ' + p.t : cid });
      });
    });
    rows.sort(function (x, y) { return x.ms - y.ms; });
    function card(r) {
      var n = Math.ceil(r.d);
      return '<div class="card"><div class="row" style="gap:8px"><div style="flex:1"><div class="name">' + esc(r.s.n || 'بدون اسم') + '</div><div class="sub" dir="ltr" style="text-align:right">' + esc(r.s.p || r.s.id) + '</div>' +
        '<div class="sub" style="line-height:1.8">' + esc(r.t) + ' · ' + sbDate(r.ms) + ' · <b>' + (r.d <= 0 ? 'انتهى منذ ' + Math.max(1, Math.ceil(-r.d)) + ' يوم' : n <= 1 ? 'يومان أو أقل' : 'بعد ' + n + ' أيام') + '</b></div></div>' +
        '<a class="btn" href="' + exWa(r.s.p || r.s.id, r.s.n, r.t, r.ms) + '" target="_blank" rel="noopener" style="text-decoration:none">رسالة تجديد</a></div></div>';
    }
    var soon = rows.filter(function (r) { return r.d > 0; }), gone = rows.filter(function (r) { return r.d <= 0; });
    var h = '<div class="card"><div class="name">اشتراكات قاربت على الانتهاء</div><div class="sub" style="margin-top:4px;line-height:1.8">يظهر هنا من ينتهي اشتراكه خلال 7 أيام، ومن انتهى خلال آخر 14 يوماً. اضغط «رسالة تجديد» فيفتح الواتساب برسالة جاهزة تضغط إرسال فقط.</div></div>';
    if (!rows.length) return h + '<div class="empty">لا توجد اشتراكات قريبة من الانتهاء الآن 👌</div>';
    if (soon.length) h += '<div class="name" style="margin:12px 4px 4px">⏰ تنتهي قريباً (' + soon.length + ')</div>' + soon.map(card).join('');
    if (gone.length) h += '<div class="name" style="margin:12px 4px 4px">⌛ انتهت حديثاً (' + gone.length + ')</div>' + gone.map(card).join('');
    return h;
  }

  // ===== لوحة الأرقام، الأكواد، الإعلانات =====
  var cdList = null, anList = null, cdMsg = '';
  function cdLoad() {
    if (!fs || !FX) return;
    Promise.all([FX.getDocs(FX.collection(fs, 'codes')), FX.getDocs(FX.collection(fs, 'ann'))]).then(function (r) {
      var c = [], n = []; r[0].forEach(function (d) { var o = d.data(); o.id = d.id; c.push(o); }); r[1].forEach(function (d) { var o = d.data(); o.id = d.id; n.push(o); });
      c.sort(function (x, y) { return (y.w || 0) - (x.w || 0); }); n.sort(function (x, y) { return (y.w || 0) - (x.w || 0); });
      cdList = c; anList = n; render();
    }).catch(function (e) { cdList = cdList || []; anList = anList || []; cdMsg = crErr(e, 'codes'); render(); });
  }
  function cdVal(i) { var e = document.getElementById(i); return e ? e.value : ''; }
  var cdDraft = { c: '', p: '', m: '', d: '', t: '', n: '14' };
  function cdCap() { ['c:cdc', 'p:cdp', 'm:cdm', 'd:cdd', 't:ant', 'n:and'].forEach(function (x) { var k = x.split(':'); var e = document.getElementById(k[1]); if (e) cdDraft[k[0]] = e.value; }); }
  function cdView() {
    if (!isAdmin) return '<div class="empty">هذه الصفحة للإدارة فقط.</div>';
    var h = '<div class="card"><div class="name">🏷️ أكواد الخصم</div><div class="sub" style="margin-top:4px;line-height:1.8">يكتب الطالب الكود عند الدفع فيرى السعر بعد الخصم، ويصلك الطلب مع الكود والمبلغ المطلوب، وتقارنه بحوالته في شام كاش.</div>' +
      '<input id="cdc" dir="ltr" placeholder="الكود (حروف إنكليزية وأرقام) مثل HILAL20" value="' + esc(cdDraft.c) + '" style="margin-top:8px;text-align:left">' +
      '<input id="cdp" inputmode="numeric" placeholder="نسبة الخصم ٪ (مثال 20)" value="' + esc(cdDraft.p) + '" style="margin-top:8px">' +
      '<input id="cdm" inputmode="numeric" placeholder="أقصى عدد استخدامات (اتركه فارغاً = بلا حد)" value="' + esc(cdDraft.m) + '" style="margin-top:8px">' +
      '<input id="cdd" inputmode="numeric" placeholder="صالح لكم يوم؟ (اتركه فارغاً = بلا انتهاء)" value="' + esc(cdDraft.d) + '" style="margin-top:8px">' +
      '<button class="btn" data-a="cdadd" style="margin-top:8px;width:100%">إضافة الكود</button></div>';
    if (cdList === null) h += '<div class="empty">جارٍ التحميل...</div>';
    else h += cdList.map(function (c) {
      var ex = c.ex ? sbDate(c.ex) : 'بلا انتهاء', gone = c.ex && c.ex < Date.now();
      return '<div class="card"><div class="row" style="gap:6px;flex-wrap:wrap"><div style="flex:1 1 100%"><div class="name" dir="ltr" style="text-align:right">' + esc(c.id) + ' · ' + (c.pct || 0) + '٪ ' + (c.off ? '⏸️' : gone ? '⌛' : '✅') + '</div><div class="sub">استُخدم ' + (c.used || 0) + (c.mx ? ' من ' + c.mx : '') + ' · ينتهي: ' + ex + '</div></div>' +
        '<button class="btn x" data-a="cdtog" data-id="' + esc(c.id) + '">' + (c.off ? 'تفعيل' : 'إيقاف') + '</button><button class="btn x" data-a="cddel" data-id="' + esc(c.id) + '">حذف</button></div></div>';
    }).join('');
    h += '<div class="card" style="margin-top:14px"><div class="name">📢 إعلان للطلاب</div><div class="sub" style="margin-top:4px;line-height:1.8">يظهر كشريط أخضر في الصفحة الرئيسية لكل طلاب المنصة (آخر إعلانين).</div>' +
      '<textarea id="ant" rows="3" placeholder="نص الإعلان، مثل: بدأت دورة الفيزياء الجديدة، سجّل الآن" style="width:100%;margin-top:8px;border-radius:10px;padding:10px;font:inherit;direction:rtl">' + esc(cdDraft.t) + '</textarea>' +
      '<input id="and" inputmode="numeric" placeholder="يبقى ظاهراً كم يوماً؟" value="' + esc(cdDraft.n) + '" style="margin-top:8px">' +
      '<button class="btn" data-a="anadd" style="margin-top:8px;width:100%">نشر الإعلان</button>' + (cdMsg ? '<div class="sub" style="margin-top:6px;color:#1a6f6f;line-height:1.8">' + esc(cdMsg) + '</div>' : '') + '</div>';
    if (anList) h += anList.map(function (n) {
      return '<div class="card"><div class="row" style="gap:6px;flex-wrap:wrap"><div class="sub" style="flex:1 1 100%;line-height:1.8">' + esc(n.t) + '<br>ينتهي: ' + (n.ex ? sbDate(n.ex) : 'بلا انتهاء') + '</div><button class="btn x" data-a="andel" data-id="' + esc(n.id) + '">حذف</button></div></div>';
    }).join('');
    return h;
  }
  function dashView() {
    if (!isAdmin) return '<div class="empty">هذه الصفحة للإدارة فقط.</div>';
    if (sbList === null || rqList === null) return '<div class="empty">جارٍ التحميل...</div>';
    var now = Date.now(), wk = now - 7 * 864e5, d0 = new Date(), ms0 = new Date(d0.getFullYear(), d0.getMonth(), 1).getTime();
    var newWk = 0, active = 0, ever = 0, soon = 0;
    sbList.forEach(function (s) {
      if ((s.w || 0) >= wk) newWk++;
      var m = sbSubs[s.id] || {}, ks = Object.keys(m), live = false, sn = false;
      if (ks.length) ever++;
      ks.forEach(function (k) { if (m[k] > now) live = true; if (m[k] > now && m[k] - now <= 7 * 864e5) sn = true; });
      if (live) active++; if (sn) soon++;
    });
    var inc = 0, incM = 0, pend = 0, by = {};
    rqList.forEach(function (r) {
      if (r.st === 'new') pend++;
      if (r.st !== 'ok') return;
      var amt = r.fp !== undefined ? r.fp : (r.p || 0), ts = r.t || r.w || 0;
      inc += amt; if (ts >= ms0) incM += amt; by[r.ct || '؟'] = (by[r.ct || '؟'] || 0) + 1;
    });
    var top = Object.keys(by).map(function (k) { return [k, by[k]]; }).sort(function (x, y) { return y[1] - x[1]; }).slice(0, 5), mx = top.length ? top[0][1] : 1;
    function box(n, l, c) { return '<div style="flex:1 1 45%;background:rgba(15,92,87,.08);border-radius:16px;padding:12px;text-align:center"><div style="font-size:24px;font-weight:700;color:' + (c || 'inherit') + '">' + n + '</div><div class="sub" style="font-size:12px">' + l + '</div></div>'; }
    var h = '<div class="card"><div class="name">📊 لوحة الأرقام</div><div class="row" style="flex-wrap:wrap;gap:8px;margin-top:10px">' +
      box(sbList.length, 'طالب مسجّل') + box(newWk, 'جدد هذا الأسبوع', '#1a6f6f') + box(active, 'اشتراك فعّال') + box(pend, 'طلب ينتظر المراجعة', pend ? '#c0392b' : '') +
      box(moneyH(incM), 'دخل هذا الشهر', '#1a6f6f') + box(moneyH(inc), 'إجمالي الدخل') + box(soon, 'ينتهي اشتراكهم خلال 7 أيام', soon ? '#c0392b' : '') + box(Math.max(0, sbList.length - ever), 'سجّلوا ولم يشتركوا بعد') + '</div>' +
      '<div class="sub" style="margin-top:8px;line-height:1.8">الدخل محسوب من الطلبات المقبولة (بعد الخصم إن وُجد).</div></div>';
    h += '<div class="card"><div class="name">🏆 الأكثر اشتراكاً</div>' + (top.length ? top.map(function (t) { return '<div style="margin-top:10px"><div class="row" style="gap:8px"><span style="flex:1">' + esc(t[0]) + '</span><b>' + t[1] + '</b></div><div style="height:8px;background:rgba(128,128,128,.2);border-radius:6px;margin-top:4px"><div style="height:100%;width:' + Math.round(t[1] / mx * 100) + '%;background:#1a8a8a;border-radius:6px"></div></div></div>'; }).join('') : '<div class="sub">لا توجد اشتراكات مقبولة بعد.</div>') + '</div>';
    return h;
  }

  // ===== الإحصائيات وقائمة التجديد =====
  var anLoaded = false, anMsg = '';
  function waNum(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.charAt(0) === '0') d = '963' + d.slice(1);
    return d;
  }
  function anLoad() {
    if (!fs || !FX) return;
    function safe(p) { return p.catch(function (e) { console.log('an', e); return null; }); }
    Promise.all([safe(FX.getDocs(FX.collection(fs, 'courses'))), safe(FX.getDocs(FX.collection(fs, 'outs'))), safe(FX.getDocs(FX.collection(fs, 'subs'))), safe(FX.getDocs(FX.collection(fs, 'reqs')))]).then(function (r) {
      function arr(sn) { var a = []; if (sn) sn.forEach(function (d) { var o = d.data(); o.id = d.id; a.push(o); }); return a; }
      anMsg = (r[0] && r[1] && r[2] && r[3]) ? '' : 'تعذّر تحميل بعض البيانات. تأكد من الإنترنت وقواعد Firebase.';
      crList = arr(r[0]); sbList = arr(r[1]); rqList = arr(r[3]);
      var m = {}; if (r[2]) r[2].forEach(function (d) { m[d.id] = d.data().c || {}; });
      sbSubs = m; anLoaded = true; render();
    });
  }
  function anView() {
    if (!isAdmin) return '<div class="empty">صفحة الدورات متاحة للإدارة فقط.</div>';
    if (!anLoaded) return '<div class="empty">جارٍ تحميل الإحصائيات...</div>';
    var now = Date.now(), DAY = 86400000, byId = {}, nm = {}, per = {}, rows = [], active = 0, rev = 0;
    crList.forEach(function (c) { byId[c.id] = c; per[c.id] = { act: 0, acc: 0, rev: 0 }; });
    sbList.forEach(function (s) { nm[s.id] = s; });
    Object.keys(sbSubs).forEach(function (ph) {
      var c = sbSubs[ph] || {};
      Object.keys(c).forEach(function (cid) {
        if (!byId[cid]) return;
        if (c[cid] > now) { active++; per[cid].act++; }
        rows.push({ ph: ph, cid: cid, u: c[cid] });
      });
    });
    rqList.forEach(function (r) { if (r.st === 'ok') { rev += r.p || 0; if (per[r.cid]) { per[r.cid].acc++; per[r.cid].rev += r.p || 0; } } });
    var nn = rqList.filter(function (r) { return r.st === 'new'; }).length, lvc = {};
    sbList.forEach(function (s) { var k = s.lv || 'بدون قسم'; lvc[k] = (lvc[k] || 0) + 1; });
    function line(a, b) { return '<div class="row" style="margin-top:8px"><div class="sub">' + a + '</div><b>' + b + '</b></div>'; }
    var h = (anMsg ? '<div class="card"><div class="sub" style="color:#b03a2e;line-height:1.8">' + esc(anMsg) + '</div></div>' : '') +
      '<div class="card"><div class="name">ملخص المنصة</div>' +
      line('👥 طلاب مسجّلون', sbList.length + (sbList.length ? ' <span class="sub">(' + Object.keys(lvc).map(function (k) { return esc(k) + ': ' + lvc[k]; }).join(' · ') + ')</span>' : '')) +
      line('✅ اشتراكات فعّالة', active) + line('⏳ طلبات تنتظر المراجعة', nn) +
      line('💰 مجموع الطلبات المقبولة', moneyH(rev)) +
      '<div class="sub" style="margin-top:6px;line-height:1.8">المبلغ تقديري: مجموع أسعار الدورات وقت قبول كل طلب.</div></div>';
    h += '<div class="card"><div class="name">الدورات</div>' + (crList.length ? crList.map(function (c) {
      var p = per[c.id];
      return '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed rgba(128,128,128,.4)"><b>' + esc(c.t) + '</b><div class="sub" style="line-height:1.8">' + esc((c.lv || '') + (c.s ? ' · ' + c.s : '') + (c.m ? ' · ' + c.m : '')) + '<br>فعّال: ' + p.act + ' · طلبات مقبولة: ' + p.acc + ' · ' + moneyH(p.rev) + '</div></div>';
    }).join('') : '<div class="sub" style="margin-top:6px">لا توجد دورات.</div>') + '</div>';
    var tm = {};
    crList.forEach(function (c) { var k = c.m || 'بدون أستاذ'; tm[k] = tm[k] || { acc: 0, rev: 0 }; tm[k].acc += per[c.id].acc; tm[k].rev += per[c.id].rev; });
    h += '<div class="card"><div class="name">حسب الأستاذ</div>' + (Object.keys(tm).length ? Object.keys(tm).map(function (k) {
      return line(esc(k) + ' <span class="sub">(' + tm[k].acc + ' طلب)</span>', moneyH(tm[k].rev));
    }).join('') : '<div class="sub" style="margin-top:6px">لا توجد بيانات.</div>') + '</div>';
    function rowHtml(x) {
      var s = nm[x.ph] || {}, co = byId[x.cid], who = s.n || x.ph, left = Math.ceil((x.u - now) / DAY);
      var msg = 'السلام عليكم ' + who + '، اشتراكك في دورة «' + co.t + '» ' + (x.u > now ? 'ينتهي بتاريخ ' : 'انتهى بتاريخ ') + sbDate(x.u) + '. هل ترغب بالتجديد؟';
      return '<div class="row" style="margin-top:8px;gap:8px"><div class="sub" style="flex:1;line-height:1.7"><b>' + esc(who) + '</b><br>' + esc(co.t) + ' · ' + sbDate(x.u) + (x.u > now ? ' (بعد ' + left + ' يوم)' : '') + '</div>' +
        '<a class="btn x" href="https://wa.me/' + waNum(x.ph) + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener" style="text-decoration:none">💬 واتساب</a></div>';
    }
    var soon = rows.filter(function (x) { return x.u > now && x.u <= now + 7 * DAY; }).sort(function (a, b) { return a.u - b.u; });
    var gone = rows.filter(function (x) { return x.u <= now && x.u > now - 30 * DAY; }).sort(function (a, b) { return b.u - a.u; });
    h += '<div class="card"><div class="name">⏰ تنتهي خلال 7 أيام (' + soon.length + ')</div>' + (soon.length ? soon.map(rowHtml).join('') : '<div class="sub" style="margin-top:6px">لا يوجد.</div>') + '</div>';
    h += '<div class="card"><div class="name">انتهت آخر 30 يوماً (' + gone.length + ')</div>' + (gone.length ? gone.map(rowHtml).join('') : '<div class="sub" style="margin-top:6px">لا يوجد.</div>') + '</div>';
    return h;
  }

  function grpOk(g) {
    if (COURSES) return isAdmin && (g.id === 'o' || g.id === 'l');
    return g.id !== 'o' && (g.id !== 'l' || isAdmin);
  }
  var GROUPS = [
    { id: 's', t: 'الطلاب', k: [['st', 'قائمة الطلاب'], ['pt', 'البوابة']] },
    { id: 'a', t: 'الحضور', k: [['at', 'تسجيل الحضور'], ['fl', 'المتابعة'], ['rp', 'تقرير الصف'], ['sr', 'تقرير طالب'], ['wk', 'أسبوعي'], ['mp', 'شهري']] },
    { id: 'm', t: 'الدراسة', k: [['mk', 'العلامات'], ['sm', 'المذاكرة'], ['sc', 'جدول الحصص']] },
    { id: 'f', t: 'الأقساط', k: [['fe', 'الأقساط']] },
    { id: 'n', t: 'الإعلانات', k: [['an', 'الإعلانات'], ['hw', 'واجبات وامتحانات']] },
    { id: 'o', t: 'الدورات', k: [['cr', 'الدورات'], ['sb', 'المشتركون'], ['rq', 'طلبات الاشتراك'], ['qa', 'أسئلة الطلاب'], ['ex', 'قرب الانتهاء'], ['dash', 'لوحة الأرقام'], ['cd', 'أكواد وإعلانات'], ['pk', 'الباقات'], ['nts', 'الملازم'], ['bk', 'النسخ الاحتياطي'], ['stt', 'الإحصائيات']] },
    { id: 'l', t: 'السجل', k: [['lg', 'سجل التعديلات']] }
  ];
  var lastIn = {};

  function render() {
    if (authState !== 'in') { app.innerHTML = authView(); return; }
    var v = tab === 'st' ? studentsView() : tab === 'at' ? attView() : tab === 'rp' ? repView() : tab === 'mk' ? marksView() : tab === 'fe' ? feesView() : tab === 'an' ? annView() : tab === 'wk' ? wkView() : tab === 'mp' ? mpView() : tab === 'pt' ? portalView() : tab === 'sm' ? smView() : tab === 'hw' ? hwView() : tab === 'fl' ? flView() : tab === 'sc' ? scView() : tab === 'lg' ? lgView() : tab === 'cr' ? crView() : tab === 'sb' ? sbView() : tab === 'rq' ? rqView() : tab === 'stt' ? anView() : tab === 'dash' ? dashView() : tab === 'cd' ? cdView() : tab === 'ex' ? exView() : tab === 'pk' ? pkView() : tab === 'nts' ? ntView() : tab === 'bk' ? bkView() : tab === 'qa' ? qaView() : stuView();
    var ph = '';
    if (tab === 'rp') ph = printHead('تقرير الصف الشهري');
    else if (tab === 'sr' && curStudent()) ph = printHead('تقرير الطالب: ' + curStudent().name, false, stuAll ? 'كل المدة' : 'الشهر: ' + month);
    else if (tab === 'mk' && mkmode === 'rep') ph = printHead('تقرير العلامات', true);
    else if (tab === 'sc') ph = printHead('جدول الحصص الأسبوعي', true);
    var cur = null;
    GROUPS.forEach(function (g) { if (g.k.some(function (x) { return x[0] === tab; })) { cur = g; lastIn[g.id] = tab; } });
    var flN = 0; try { flN = flList().length; } catch (e) { flN = 0; }
    function n(g) { return '<button class="' + (cur === g ? 'on' : '') + '" data-a="tab" data-v="' + (lastIn[g.id] || g.k[0][0]) + '">' + g.t + (g.id === 'a' && flN ? ' <span style="background:#c0392b;color:#fff;border-radius:999px;padding:0 6px;font-size:11px">' + flN + '</span>' : '') + '</button>'; }
    var sub = cur && cur.k.length > 1 ? '<div class="subnav noprint">' + cur.k.map(function (x) { return '<button class="chip' + (tab === x[0] ? ' on' : '') + '" data-a="tab" data-v="' + x[0] + '">' + x[1] + (x[0] === 'fl' && flN ? ' (' + flN + ')' : '') + (x[0] === 'qa' && qaNew() ? ' (' + qaNew() + ')' : '') + '</button>'; }).join('') + '</div>' : '';
    app.innerHTML = '<header class="brand"><img src="icon-192.png" alt=""><div><h1>' + (COURSES ? 'إدارة منصة هلالي' : 'معهد الهلالي') + '</h1><span>' + TITLE + cloudHTML() + '</span></div>' + (COURSES ? '<a class="back" href="javascript:void(0)" data-a="logout">خروج</a>' : '<a class="back" href="index.html">الرئيسية</a>') + '</header>' +
      '<nav>' + GROUPS.filter(grpOk).map(n).join('') + '</nav>' + sub + (tab === 'st' ? '' : (COURSES ? bkBanner() : backupBanner())) + ph + v;
  }

  function reportHTML(s, all) {
    var o = stuStats(s, all);
    var period = all ? 'كل المدة' : 'شهر ' + month;
    function box(n, l, c) {
      return '<div style="flex:1;border:1px solid #d9d2bd;border-radius:10px;padding:10px;text-align:center">' +
        '<div style="font-size:26px;font-weight:bold;color:' + c + '">' + n + '</div><div style="font-size:13px;color:#555">' + l + '</div></div>';
    }
    function chips(arr) {
      if (!arr.length) return '<span style="font-size:13px;color:#555">لا يوجد</span>';
      return arr.map(function (d) {
        return '<span style="display:inline-block;direction:ltr;margin:0 0 5px 6px;padding:1px 8px;border:1px solid #cfc7ae;border-radius:6px;font-size:13px">' + d + '</span>';
      }).join('');
    }
    function sec(title, inner) {
      return '<div style="margin-top:14px"><div style="font-weight:bold;font-size:15px;color:#1a6f6f;margin-bottom:5px">' + title + '</div>' + inner + '</div>';
    }
    var th = 'border:1px solid #bbb;padding:7px;background:#f3ead0;font-size:13px';
    var td = 'border:1px solid #bbb;padding:7px;font-size:13px;vertical-align:top';
    var att;
    if (o.t) {
      att = '<div style="display:flex;gap:10px;margin-top:6px">' + box(o.p, 'حاضر', '#1a8a5a') + box(o.l, 'متأخر', '#b8860b') + box(o.a, 'غائب', '#c0392b') + box(o.pc + '%', 'نسبة الحضور', '#1a6f6f') + '</div>' +
        sec('أيام الغياب (' + o.ad.length + ')', chips(o.ad)) +
        sec('أيام التأخر (' + o.ld.length + ')', chips(o.ld)) +
        sec('أيام الحضور (' + o.pd.length + ')', chips(o.pd));
    } else {
      att = '<div style="font-size:13px;color:#555;margin-top:6px">لا توجد بيانات حضور في هذه الفترة</div>';
    }
    var nl = stuNotes(s, all), notesSec = '';
    if (nl.length) {
      notesSec = sec('ملاحظات الإدارة', nl.map(function (n) {
        var k = NK[n.k] || NK.gen;
        return '<div style="font-size:13px;line-height:1.8;margin-bottom:6px;border-right:3px solid ' + k.c + ';padding-right:8px"><b style="color:' + k.c + '">' + k.t + '</b> <span style="direction:ltr;display:inline-block;color:#777">(' + esc(n.d) + ')</span>: ' + noteHtml(n.x) + '</div>';
      }).join(''));
    }
    var rows = '', tot = 0, n = 0;
    db.subjects.forEach(function (sj) {
      var ex = db.marks.filter(function (m) { return m.subj === sj && m.scores[s.id] !== undefined; })
        .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      if (!ex.length) return;
      var av = subjAvg(s.id, sj);
      tot += av; n++;
      var list = ex.map(function (m) {
        return esc(m.title) + ' <span style="direction:ltr;display:inline-block">(' + m.date + ')</span>: <b>' +
          '<span style="direction:ltr;display:inline-block">' + m.scores[s.id] + ' / ' + m.max + '</span></b>';
      }).join('<br/>');
      rows += '<tr><td style="' + td + ';font-weight:bold">' + esc(sj) + (db.maxes[sj] ? ' <span style="color:#777;font-weight:normal">(' + db.maxes[sj] + ')</span>' : '') + '</td>' +
        '<td style="' + td + ';line-height:1.8">' + list + '</td>' +
        '<td style="' + td + ';text-align:center;font-weight:bold;color:' + (av < 50 ? '#c0392b' : '#1a1a1a') + '">' + av + '%</td>' +
        '<td style="' + td + ';text-align:center">' + rk(subjRank(s.id, sj)) + '</td></tr>';
    });
    var marks;
    if (n) {
      var g = Math.round(tot / n);
      marks = '<table style="width:100%;border-collapse:collapse"><thead><tr><th style="' + th + '">المادة</th><th style="' + th + '">الامتحانات والعلامات</th><th style="' + th + '">المتوسط</th><th style="' + th + '">الترتيب</th></tr></thead><tbody>' + rows +
        '<tr><td style="' + td + ';font-weight:bold" colspan="2">المعدل العام</td><td style="' + td + ';text-align:center;font-weight:bold;color:' + (g < 50 ? '#c0392b' : '#1a1a1a') + '">' + g + '%</td><td style="' + td + ';text-align:center;font-weight:bold">' + rk(genRank(s.id)) + '</td></tr></tbody></table>';
    } else {
      marks = '<div style="font-size:13px;color:#555">لا توجد علامات مسجلة</div>';
    }
    return '<div style="width:794px;box-sizing:border-box;padding:30px;background:#fff;color:#1a1a1a;direction:rtl;text-align:right;font-family:Tahoma,Arial,sans-serif">' +
      '<div style="display:flex;align-items:center;gap:16px;border-bottom:4px solid #c9a227;padding-bottom:14px">' +
      (logoData ? '<img src="' + logoData + '" style="width:84px;height:84px;object-fit:contain" alt=""/>' : '') +
      '<div><div style="font-size:28px;font-weight:bold;color:#1a6f6f">معهد الهلالي</div>' +
      '<div style="font-size:15px;margin-top:4px">' + esc(TITLE) + ' — تقرير الطالب</div>' +
      '<div style="font-size:13px;color:#666;margin-top:2px">الفترة: ' + period + ' · تاريخ الإصدار: ' + today() + '</div></div></div>' +
      '<div style="margin-top:16px;font-size:22px;font-weight:bold">الطالب: ' + esc(s.name) + '</div>' +
      sec('الحضور والغياب', att) +
      sec('العلامات', marks) +
      notesSec +
      '<div style="margin-top:26px;border-top:1px solid #ddd;padding-top:10px;font-size:12px;color:#777;text-align:center">إدارة معهد الهلالي</div></div>';
  }

  function u8(str) { var a = new Uint8Array(str.length); for (var i = 0; i < str.length; i++) a[i] = str.charCodeAt(i) & 255; return a; }
  function b64ToU8(b64) { var bin = atob(b64), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }

  function buildPDF(pages) {
    var PW = 595.28, PH = 841.89, chunks = [], pos = 0, offs = [];
    function push(x) { var a = typeof x === 'string' ? u8(x) : x; chunks.push(a); pos += a.length; }
    function obj(n, head, stream) {
      offs[n] = pos; push(n + ' 0 obj\n' + head + '\n');
      if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
      push('endobj\n');
    }
    var n = pages.length;
    push('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    var kids = pages.map(function (p, i) { return (3 + 3 * i) + ' 0 R'; }).join(' ');
    obj(2, '<< /Type /Pages /Kids [' + kids + '] /Count ' + n + ' >>');
    pages.forEach(function (p, i) {
      var H = PW * p.h / p.w, y = PH - H;
      var cs = 'q ' + PW.toFixed(2) + ' 0 0 ' + H.toFixed(2) + ' 0 ' + y.toFixed(2) + ' cm /Im0 Do Q';
      obj(3 + 3 * i, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + (5 + 3 * i) + ' 0 R >> >> /Contents ' + (4 + 3 * i) + ' 0 R >>');
      obj(4 + 3 * i, '<< /Length ' + cs.length + ' >>', cs);
      obj(5 + 3 * i, '<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.d.length + ' >>', p.d);
    });
    var total = 3 + 3 * n, xr = pos;
    var x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var i = 1; i < total; i++) x += ('0000000000' + offs[i]).slice(-10) + ' 00000 n \n';
    push(x);
    push('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function htmlToCanvas(html) {
    return new Promise(function (res, rej) {
      var wrap = document.createElement('div');
      wrap.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;';
      wrap.innerHTML = html;
      document.body.appendChild(wrap);
      var el = wrap.firstChild, imgs = el.querySelectorAll('img'), pending = imgs.length, started = false;
      function go() {
        if (started) return; started = true;
        var h = el.offsetHeight, xml = new XMLSerializer().serializeToString(el);
        document.body.removeChild(wrap);
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="794" height="' + h + '"><foreignObject x="0" y="0" width="794" height="' + h + '">' + xml + '</foreignObject></svg>';
        var im = new Image();
        im.onload = function () {
          try {
            var sc = h > 2600 ? 1.5 : 2, cw = Math.round(794 * sc), ch = Math.round(h * sc);
            var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
            var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch);
            cx.drawImage(im, 0, 0, cw, ch);
            res(cv);
          } catch (e) { rej(e); }
        };
        im.onerror = function () { rej(new Error('render')); };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      }
      if (!pending) { go(); return; }
      function one() { pending--; if (pending <= 0) go(); }
      for (var i = 0; i < imgs.length; i++) {
        if (imgs[i].complete) one(); else { imgs[i].onload = one; imgs[i].onerror = one; }
      }
      setTimeout(go, 3000);
    });
  }

  function makeReportPDF(s) {
    return htmlToCanvas(reportHTML(s, stuAll)).then(function (cv) {
      var cw = cv.width, ch = cv.height, pageH = Math.round(cw * 841.89 / 595.28), pages = [];
      for (var y = 0; y < ch; y += pageH) {
        var sh = Math.min(pageH, ch - y);
        var c2 = document.createElement('canvas'); c2.width = cw; c2.height = sh;
        var x2 = c2.getContext('2d'); x2.fillStyle = '#fff'; x2.fillRect(0, 0, cw, sh);
        x2.drawImage(cv, 0, y, cw, sh, 0, 0, cw, sh);
        pages.push({ d: b64ToU8(c2.toDataURL('image/jpeg', 0.92).split(',')[1]), w: cw, h: sh });
      }
      return buildPDF(pages);
    });
  }

  function downloadBlob(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
  }

  function sendPDF(btn) {
    var st = curStudent();
    if (!st) return;
    var o = stuStats(st, stuAll);
    var hasMarks = db.marks.some(function (m) { return m.scores[st.id] !== undefined; });
    if (!o.t && !hasMarks && !stuNotes(st, stuAll).length) { alert('لا توجد بيانات حضور أو علامات لهذا الطالب.'); return; }
    var old = btn.textContent;
    btn.textContent = 'جارٍ تجهيز الملف...'; btn.disabled = true;
    function done() { btn.textContent = old; btn.disabled = false; }
    makeReportPDF(st).then(function (blob) {
      var fname = 'تقرير ' + st.name.replace(/[\\\/:*?"<>|]/g, ' ') + '.pdf';
      var file = null;
      try { file = new File([blob], fname, { type: 'application/pdf' }); } catch (e) {}
      var text = 'السلام عليكم ورحمة الله،\nتقرير الطالب ' + st.name + ' من معهد الهلالي (' + (stuAll ? 'كل المدة' : 'شهر ' + month) + ').';
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: fname, text: text }).catch(function (e) {
          if (!e || e.name !== 'AbortError') throw e;
        });
      }
      downloadBlob(blob, fname);
      alert('تم حفظ الملف في جوالك (التنزيلات). أرفقه الآن في واتساب مع ولي الأمر.');
      if (st.phone) window.open('https://wa.me/' + st.phone + '?text=' + encodeURIComponent(text), '_blank');
    }).then(done, function () {
      done();
      if (confirm('تعذّر إنشاء الملف مباشرة. هل تريد حفظ التقرير عبر الطباعة بدلاً من ذلك؟')) printPDF();
    });
  }

  function makeBackup() {
    var snap = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf('hilali_') === 0) snap[k] = localStorage.getItem(k);
    }
    var blob = new Blob([JSON.stringify({ app: 'hilali', v: 1, date: today(), data: snap })], { type: 'application/json' });
    var fname = 'نسخة احتياطية الهلالي ' + today() + '.json';
    function mark() { try { localStorage.setItem('hilalimeta_lastbackup', today()); } catch (e) {} render(); }
    function dl() {
      downloadBlob(blob, fname);
      alert('تم حفظ النسخة الاحتياطية في جوالك (التنزيلات). أرسلها لنفسك على واتساب أو ارفعها على Drive لتبقى محفوظة خارج الجوال.');
      mark();
    }
    var file = null;
    try { file = new File([blob], fname, { type: 'application/json' }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: fname }).then(mark, function (e) {
        if (!e || e.name !== 'AbortError') dl();
      });
    } else dl();
  }

  function restoreFrom(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var obj = null;
      try { obj = JSON.parse(fr.result); } catch (e) {}
      var keys = [], students = 0;
      if (obj && obj.app === 'hilali' && obj.data && typeof obj.data === 'object') {
        Object.keys(obj.data).forEach(function (k) {
          if (k.indexOf('hilali_') !== 0) return;
          var d = null;
          try { d = JSON.parse(obj.data[k]); } catch (e) {}
          if (d && d.students) { keys.push(k); students += d.students.length; }
        });
      }
      if (!keys.length) { alert('هذا الملف ليس نسخة احتياطية صالحة لتطبيق الهلالي.'); return; }
      if (!confirm('سيتم استبدال البيانات الحالية بمحتوى النسخة الاحتياطية.\nتاريخ النسخة: ' + (obj.date || '؟') + '\nعدد الصفوف: ' + keys.length + '، عدد الطلاب: ' + students + '\nهل تريد المتابعة؟')) return;
      keys.forEach(function (k) { localStorage.setItem(k, obj.data[k]); });
      alert('تم استرجاع البيانات بنجاح.');
      location.reload();
    };
    fr.onerror = function () { alert('تعذّرت قراءة الملف.'); };
    fr.readAsText(file);
  }

  function printPDF() {
    var old = document.title, st = curStudent(), ls = null;
    if (tab === 'mk') {
      document.title = 'تقرير العلامات ' + TITLE + ' ' + today();
      ls = document.createElement('style');
      ls.textContent = '@page{size:A4 landscape}';
      document.head.appendChild(ls);
    } else if (tab === 'sc') {
      document.title = 'جدول الحصص ' + TITLE;
    } else if (tab === 'sr' && st) {
      document.title = 'تقرير ' + st.name + ' ' + (stuAll ? 'كامل' : month);
    } else {
      document.title = 'تقرير ' + TITLE + ' ' + month;
    }
    function back() {
      document.title = old;
      if (ls && ls.parentNode) ls.parentNode.removeChild(ls);
      window.removeEventListener('afterprint', back);
    }
    window.addEventListener('afterprint', back);
    window.print();
  }

  function sendWA(id) {
    var st = db.students.filter(function (s) { return s.id === id; })[0];
    if (!st) return;
    if (!st.phone) { alert('لا يوجد رقم لولي أمر هذا الطالب. أضفه من تبويب الطلاب.'); return false; }
    var v = (db.att[date] || {})[id];
    var what = v === 'a' ? 'تغيّب عن' : 'تأخر عن';
    var msg = 'السلام عليكم ورحمة الله،\nنود إعلامكم بأن الطالب ' + st.name + ' ' + what + ' معهد الهلالي بتاريخ ' + date + '.\nمع خالص التحية، إدارة معهد الهلالي.';
    window.open('https://wa.me/' + st.phone + '?text=' + encodeURIComponent(msg), '_blank');
    return true;
  }
  function sentKey() { return 'hl_sent_' + CLS + '_' + date; }
  function getSent() { try { return JSON.parse(localStorage.getItem(sentKey()) || '{}'); } catch (e) { return {}; } }
  function markSent(id) {
    var o = getSent(); o[id] = (db.att[date] || {})[id] || 1;
    try { localStorage.setItem(sentKey(), JSON.stringify(o)); } catch (e) {}
  }
  function bulkList() {
    var r = db.att[date] || {};
    return db.students.filter(function (s) { return r[s.id] === 'a' || r[s.id] === 'l'; });
  }
  function bulkNext() {
    var r = db.att[date] || {}, sent = getSent();
    return bulkList().filter(function (s) { return s.phone && sent[s.id] !== r[s.id]; })[0];
  }

  function sendMarks() {
    var st = curStudent();
    if (!st) return;
    if (!st.phone) { alert('لا يوجد رقم لولي أمر هذا الطالب. أضفه من تبويب الطلاب.'); return; }
    var lines = [], low = [];
    db.subjects.forEach(function (sj) {
      var av = subjAvg(st.id, sj);
      if (av === null) return;
      lines.push(sj + ': ' + av + '%');
      if (av < 50) low.push(sj);
    });
    if (!lines.length) { alert('لا توجد علامات مسجلة لهذا الطالب.'); return; }
    var gr = genRank(st.id);
    var msg = 'السلام عليكم ورحمة الله،\nكشف علامات الطالب ' + st.name + ' في معهد الهلالي (' + TITLE + '):\n' + lines.join('\n') +
      '\nالمعدل العام: ' + genAvg(st.id) + '%' + (gr ? ' · الترتيب ' + gr.r + ' من ' + gr.n : '') + '\n' +
      (low.length ? 'مواد تحتاج متابعة: ' + low.join('، ') + '\n' : '') + 'مع خالص التحية، إدارة معهد الهلالي.';
    window.open('https://wa.me/' + st.phone + '?text=' + encodeURIComponent(msg), '_blank');
  }
  function sendWarn(id) {
    var st = db.students.filter(function (s) { return s.id === id; })[0];
    if (!st) return;
    if (!st.phone) { alert('لا يوجد رقم لولي أمر هذا الطالب. أضفه من تبويب الطلاب.'); return; }
    var ym = date.slice(0, 7), n = monthAbsMap(ym)[id] || 0;
    var msg = 'السلام عليكم ورحمة الله،\nنود إعلامكم بأن الطالب ' + st.name + ' تغيّب ' + n + ' مرات خلال شهر ' + ym + ' في معهد الهلالي.\nنرجو المتابعة والتواصل مع الإدارة عند الحاجة.\nمع خالص التحية، إدارة معهد الهلالي.';
    window.open('https://wa.me/' + st.phone + '?text=' + encodeURIComponent(msg), '_blank');
  }

  function sendReport() {
    var st = curStudent();
    if (!st) return;
    if (!st.phone) { alert('لا يوجد رقم لولي أمر هذا الطالب. أضفه من تبويب الطلاب.'); return; }
    var o = stuStats(st, false);
    var msg = 'السلام عليكم ورحمة الله،\nتقرير حضور الطالب ' + st.name + ' لشهر ' + month + ' في معهد الهلالي:\n' +
      'حاضر: ' + o.p + ' | متأخر: ' + o.l + ' | غائب: ' + o.a + '\n' +
      'نسبة الحضور: ' + o.pc + '%\n';
    if (o.ad.length) msg += 'أيام الغياب: ' + o.ad.join('، ') + '\n';
    if (o.ld.length) msg += 'أيام التأخر: ' + o.ld.join('، ') + '\n';
    msg += 'مع خالص التحية، إدارة معهد الهلالي.';
    window.open('https://wa.me/' + st.phone + '?text=' + encodeURIComponent(msg), '_blank');
  }

  app.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]');
    if (!t) return;
    var nt0 = document.getElementById('nt'); if (nt0) noteDraft = nt0.value;
    var im0 = document.getElementById('imp'); if (im0) impDraft = im0.value;
    captureAnn(); captureWk(); smCapture(); hwCapture(); scCapture(); crCapture(); rqCapture();
    var cr0 = document.getElementById('cr'), cs0 = curStudent();
    if (cr0 && cs0) certText = (cr0.value.trim() === certAuto(cs0).trim()) ? '' : cr0.value;
    var a = t.dataset.a, id = t.dataset.id;
    if (a === 'login') { doLogin(); return; }
    if (a === 'retry') { location.reload(); return; }
    if (a === 'logout') { doLogout(); return; }
    if (authState !== 'in') return;
    if ((a === 'del' || a === 'delmk' || a === 'delsub' || a === 'delpay' || a === 'restore') && !isAdmin) { alert('هذا الإجراء للإدارة فقط.'); return; }
    if (a === 'ptcreate') { ptCreate(); return; }
    if (a === 'ptpub') { ptPublishBtn(); return; }
    if (a === 'ptsend') { ptSend(id); return; }
    if (a === 'wa') { sendWA(id); return; }
    if (a === 'wmk') { sendMarks(); return; }
    if (a === 'wawarn') { sendWarn(id); return; }
    if (a === 'wasend') { if (sendWA(id)) markSent(id); render(); return; }
    if (a === 'wanext') { var nxs = bulkNext(); if (nxs && sendWA(nxs.id)) markSent(nxs.id); render(); return; }
    if (a === 'wr') { sendReport(); return; }
    if (a === 'certpdf') { sendCert(t); return; }
    if (a === 'rcpt') { sendReceipt(t, id, t.dataset.pid); return; }
    if (a === 'warem') { sendFeeRemind(id); return; }
    if (a === 'pdf') { printPDF(); return; }
    if (a === 'sendpdf') { sendPDF(t); return; }
    if (a === 'mpnext') { mpSend(t); return; }
    if (a === 'backup') { makeBackup(); return; }
    if (a === 'bkmake') { bkMake(); return; }
    if (a === 'bkpick') { bkPick(); return; }
    if (a === 'smpick') { var smi = document.getElementById('smf'); if (smi) smi.click(); return; }
    if (a === 'smup') { smUpload(); return; }
    if (a === 'smdel') { smDel(t.dataset.id); return; }
    if (a === 'smvid') { smVideo(); return; }
    if (a === 'restore') { var rf = document.getElementById('rf'); if (rf) rf.click(); return; }
    if (a === 'tab') { tab = t.dataset.v; if (tab === 'sm') smLoad(); if (tab === 'cr') crLoad(); if (tab === 'sb') sbLoad(); if (tab === 'rq') rqLoad(); if (tab === 'ex') { sbLoad(); pkLoad(); } if (tab === 'dash') { sbLoad(); rqLoad(); } if (tab === 'cd') cdLoad(); if (tab === 'pk') { pkLoad(); if (crList === null) crLoad(); } if (tab === 'nts') ntLoad(); if (tab === 'qa') qaLoad(); if (tab === 'stt') anLoad(); }
    else if (a === 'smsubj') { smSubj = t.dataset.v; }
    else if (a === 'pksel') { pkCap(); pkSel[t.dataset.v] = !pkSel[t.dataset.v]; render(); return; }
    else if (a === 'pkadd') {
      pkCap();
      var pt1 = pkT.trim(), pp1 = pkP.trim() === '' ? null : num(pkP), pc1 = Object.keys(pkSel).filter(function (k) { return pkSel[k]; });
      if (!pt1) { alert('اكتب اسم الباقة.'); return; }
      if (pp1 === null || pp1 < 0) { alert('اكتب سعر الباقة بالأرقام.'); return; }
      if (!pc1.length) { alert('اختر دورة واحدة على الأقل.'); return; }
      if (!fs || !FX) { alert('تأكد من الاتصال بالإنترنت.'); return; }
      FX.setDoc(FX.doc(fs, 'packs', 'p' + Date.now().toString(36)), { t: pt1, d: pkD.trim(), p: pp1, cids: pc1, w: Date.now() }).then(function () {
        pkT = ''; pkD = ''; pkP = ''; pkSel = {}; pkMsg = '✓ تمت إضافة الباقة.'; pkLoad();
      }).catch(function (e) { pkMsg = crErr(e, 'pkadd'); render(); });
      return;
    }
    else if (a === 'pkdel') {
      if (!isAdmin) { alert('هذا الإجراء للإدارة فقط.'); return; }
      if (!confirm('حذف هذه الباقة؟ الطلاب المفعّلة لهم دوراتها يحتفظون بها.')) return;
      FX.deleteDoc(FX.doc(fs, 'packs', id)).then(function () { pkLoad(); }).catch(function (e) { pkMsg = crErr(e, 'pkdel'); render(); });
      return;
    }
    else if (a === 'ntadd') {
      pkCap();
      var nt1 = ntT.trim(), nu1 = ntU.trim();
      if (!nt1) { alert('اكتب اسم الملزمة.'); return; }
      if (!/^https:\/\//i.test(nu1)) { alert('اكتب رابطاً صحيحاً يبدأ بـ https.'); return; }
      if (!fs || !FX) { alert('تأكد من الاتصال بالإنترنت.'); return; }
      FX.setDoc(FX.doc(fs, 'notes', 'n' + Date.now().toString(36)), { t: nt1, m: ntM.trim(), u: nu1, w: Date.now() }).then(function () {
        ntT = ''; ntM = ''; ntU = ''; ntMsg = '✓ تمت إضافة الملزمة.'; ntLoad();
      }).catch(function (e) { ntMsg = crErr(e, 'ntadd'); render(); });
      return;
    }
    else if (a === 'ntdel') {
      if (!isAdmin) { alert('هذا الإجراء للإدارة فقط.'); return; }
      if (!confirm('حذف هذه الملزمة؟')) return;
      FX.deleteDoc(FX.doc(fs, 'notes', id)).then(function () { ntLoad(); }).catch(function (e) { ntMsg = crErr(e, 'ntdel'); render(); });
      return;
    }
    else if (a === 'flwa') {
      var flx = flList().filter(function (z) { return z.s.id === id; })[0];
      if (!flx || !flx.s.phone) { alert('لا يوجد رقم لولي هذا الطالب.'); return; }
      window.open('https://wa.me/' + flx.s.phone + '?text=' + encodeURIComponent(flMsg(flx)), '_blank');
      flMark(id);
    }
    else if (a === 'cradd') {
      var crt1 = crT.trim(), crs1 = crS.trim(), crm1 = crM.trim(), crp1 = crP.trim() === '' ? 0 : num(crP);
      if (!crt1) { alert('اكتب اسم الدورة.'); return; }
      if (!crL) { alert('اختر القسم: التاسع أو البكالوريا.'); return; }
      if (!crs1 || !crm1) { alert('اكتب المادة واسم الأستاذ.'); return; }
      if (crp1 === null || crp1 < 0) { alert('اكتب السعر بالأرقام (0 = مجانية).'); return; }
      if (!fs || !FX) { alert('تأكد من الاتصال بالإنترنت.'); return; }
      FX.setDoc(FX.doc(fs, 'courses', 'k' + Date.now().toString(36)), { t: crt1, lv: crL, s: crs1, m: crm1, d: crD.trim(), p: crp1, off: false, w: Date.now() }).then(function () {
        crT = ''; crD = ''; crP = ''; crMsg = '✓ تمت إضافة الدورة.'; crLoad();
      }).catch(function (e) { crMsg = crErr(e, 'cradd'); crRender(); });
      return;
    }
    else if (a === 'crsel') { crSel = (crSel === id) ? '' : id; lsT = ''; lsU = ''; crMsg = ''; crLessons = null; qbOn = false; qbList = null; qbLs = ''; qbTxt = ''; if (crSel) crLessonsLoad(crSel); }
    else if (a === 'crtog') {
      var ctc = (crList || []).filter(function (x) { return x.id === id; })[0];
      if (!ctc) return;
      FX.updateDoc(FX.doc(fs, 'courses', id), { off: !ctc.off }).then(function () { crLoad(); }).catch(function (e) { crMsg = crErr(e, 'crtog'); crRender(); });
      return;
    }
    else if (a === 'crdel') {
      if (!isAdmin) { alert('هذا الإجراء للإدارة فقط.'); return; }
      if (!confirm('حذف الدورة وكل دروسها نهائياً؟')) return;
      FX.getDocs(FX.collection(fs, 'courses', id, 'lessons')).then(function (snap) {
        var ps = []; snap.forEach(function (d) { ps.push(FX.deleteDoc(d.ref)); });
        return Promise.all(ps);
      }).then(function () {
        return FX.getDocs(FX.collection(fs, 'courses', id, 'qbank')).then(function (sn2) { var p2 = []; sn2.forEach(function (d) { p2.push(FX.deleteDoc(d.ref)); }); return Promise.all(p2); }).catch(function () {});
      }).then(function () { return FX.deleteDoc(FX.doc(fs, 'courses', id)); }).then(function () {
        crSel = ''; crLessons = null; crMsg = '✓ تم حذف الدورة.'; crLoad();
      }).catch(function (e) { crMsg = crErr(e, 'crdel'); crRender(); });
      return;
    }
    else if (a === 'lsadd') {
      var lst1 = lsT.trim(), lsu1 = lsU.trim();
      if (!crSel) return;
      if (!lst1) { alert('اكتب عنوان الدرس.'); return; }
      if (!/^https:\/\/[^\s]+$/i.test(lsu1)) { alert('الصق رابطاً صحيحاً يبدأ بـ https://'); return; }
      var lsord = (crLessons || []).reduce(function (m, x) { return Math.max(m, x.o || 0); }, 0) + 1;
      FX.setDoc(FX.doc(fs, 'courses', crSel, 'lessons', 'l' + Date.now().toString(36)), { t: lst1, u: lsu1, o: lsord, w: Date.now() }).then(function () {
        lsT = ''; lsU = ''; crMsg = '✓ تمت إضافة الدرس.'; crLessonsLoad(crSel);
      }).catch(function (e) { crMsg = crErr(e, 'lsadd'); crRender(); });
      return;
    }
    else if (a === 'lspv') {
      var lsx = (crLessons || []).filter(function (x) { return x.id === id; })[0];
      if (!crSel || !lsx) return;
      FX.updateDoc(FX.doc(fs, 'courses', crSel, 'lessons', id), { pv: !lsx.pv }).then(function () {
        crMsg = lsx.pv ? '✓ أُلغيت المعاينة المجانية للدرس.' : '✓ صار الدرس معاينة مجانية لكل الطلاب.'; crLessonsLoad(crSel);
      }).catch(function (e) { crMsg = crErr(e, 'lspv'); crRender(); });
      return;
    }
    else if (a === 'cdadd') {
      cdCap(); var cc = cdDraft.c.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''), cp = parseInt(cdDraft.p, 10), cm = cdDraft.m.trim() === '' ? 0 : parseInt(cdDraft.m, 10), cdy = cdDraft.d.trim() === '' ? 0 : parseInt(cdDraft.d, 10);
      if (cc.length < 3) { alert('اكتب كوداً من 3 خانات على الأقل (حروف إنكليزية وأرقام).'); return; }
      if (!(cp >= 1 && cp <= 100)) { alert('اكتب نسبة خصم بين 1 و100.'); return; }
      if (isNaN(cm) || cm < 0 || isNaN(cdy) || cdy < 0) { alert('تحقق من الأرقام.'); return; }
      FX.setDoc(FX.doc(fs, 'codes', cc), { pct: cp, mx: cm, ex: cdy ? Date.now() + cdy * 864e5 : 0, used: 0, off: false, cid: '', w: Date.now() }).then(function () { cdDraft.c = ''; cdDraft.p = ''; cdDraft.m = ''; cdDraft.d = ''; cdMsg = '✓ تمت إضافة الكود ' + cc; cdLoad(); }).catch(function (e) { cdMsg = crErr(e, 'cdadd'); render(); });
      return;
    }
    else if (a === 'cdtog') {
      var cx = (cdList || []).filter(function (x) { return x.id === id; })[0]; if (!cx) return;
      FX.updateDoc(FX.doc(fs, 'codes', id), { off: !cx.off }).then(function () { cdLoad(); }).catch(function (e) { cdMsg = crErr(e, 'cdtog'); render(); });
      return;
    }
    else if (a === 'cddel') {
      if (!confirm('حذف الكود ' + id + '؟')) return;
      FX.deleteDoc(FX.doc(fs, 'codes', id)).then(function () { cdLoad(); }).catch(function (e) { cdMsg = crErr(e, 'cddel'); render(); });
      return;
    }
    else if (a === 'anadd') {
      cdCap(); var at = cdDraft.t.trim(), ad = parseInt(cdDraft.n, 10);
      if (!at) { alert('اكتب نص الإعلان.'); return; }
      if (!(ad >= 1 && ad <= 365)) ad = 14;
      FX.setDoc(FX.doc(fs, 'ann', 'a' + Date.now().toString(36)), { t: at.slice(0, 300), ex: Date.now() + ad * 864e5, w: Date.now() }).then(function () { cdDraft.t = ''; cdMsg = '✓ تم نشر الإعلان.'; cdLoad(); }).catch(function (e) { cdMsg = crErr(e, 'anadd'); render(); });
      return;
    }
    else if (a === 'andel') {
      if (!confirm('حذف هذا الإعلان؟')) return;
      FX.deleteDoc(FX.doc(fs, 'ann', id)).then(function () { cdLoad(); }).catch(function (e) { cdMsg = crErr(e, 'andel'); render(); });
      return;
    }
    else if (a === 'devreset') {
      if (!confirm('تصفير أجهزة هذا الطالب؟ سيستطيع الدخول من جهازين جديدين.')) return;
      FX.deleteDoc(FX.doc(fs, 'devs', id)).then(function () { sbMsg = '✓ تم تصفير الأجهزة.'; render(); }).catch(function (e) { sbMsg = crErr(e, 'devreset'); render(); });
      return;
    }
    else if (a === 'lsch') {
      crCapture(); var lc = (crLessons || []).filter(function (x) { return x.id === id; })[0];
      if (chOpen === id) { chOpen = ''; } else { chOpen = id; chTxt = chToText(lc && lc.ch); }
      crMsg = ''; render(); return;
    }
    else if (a === 'lschsave') {
      crCapture(); var cp = chParse(chTxt);
      if (cp.err) { alert(cp.err); return; }
      FX.updateDoc(FX.doc(fs, 'courses', crSel, 'lessons', id), { ch: cp.ch }).then(function () { crMsg = '✓ تم حفظ العلامات (' + cp.ch.length + ').'; chOpen = ''; crLessonsLoad(crSel); }).catch(function (e) { crMsg = crErr(e, 'lschsave'); crRender(); });
      return;
    }
    else if (a === 'lschdel') {
      if (!confirm('مسح علامات هذا الدرس؟')) return;
      FX.updateDoc(FX.doc(fs, 'courses', crSel, 'lessons', id), { ch: [] }).then(function () { crMsg = '✓ تم مسح العلامات.'; chOpen = ''; chTxt = ''; crLessonsLoad(crSel); }).catch(function (e) { crMsg = crErr(e, 'lschdel'); crRender(); });
      return;
    }
    else if (a === 'qbopen') {
      crCapture(); qbOn = !qbOn; crMsg = '';
      if (qbOn) { qbList = null; qbLs = (crLessons && crLessons[0]) ? crLessons[0].id : ''; qbLoad(crSel); }
    }
    else if (a === 'qbls') { crCapture(); qbLs = t.dataset.v === '_g' ? '' : t.dataset.v; }
    else if (a === 'qbdf') { crCapture(); qbDf = parseInt(t.dataset.v, 10) || 2; }
    else if (a === 'qbadd') {
      crCapture(); var qbp = qbParse(qbTxt);
      if (qbp.err) { alert(qbp.err); return; }
      if (!crSel || !fs || !FX) { alert('تأكد من الاتصال بالإنترنت.'); return; }
      var qbT0 = Date.now(), qbL0 = qbLs, qbD0 = qbDf;
      Promise.all(qbp.q.map(function (x, i) {
        return FX.setDoc(FX.doc(fs, 'courses', crSel, 'qbank', 'q' + qbT0.toString(36) + i), { l: qbL0, t: x.t, o: x.o, a: x.a, d: qbD0, e: x.e || '', w: qbT0 + i });
      })).then(function () { qbTxt = ''; crMsg = '✓ تمت إضافة ' + qbp.q.length + ' سؤالاً إلى البنك.'; qbLoad(crSel); }).catch(function (e) { crMsg = crErr(e, 'qbadd'); crRender(); });
      return;
    }
    else if (a === 'qbdel') {
      if (!crSel || !confirm('حذف هذا السؤال من البنك؟')) return;
      FX.deleteDoc(FX.doc(fs, 'courses', crSel, 'qbank', id)).then(function () { qbLoad(crSel); }).catch(function (e) { crMsg = crErr(e, 'qbdel'); crRender(); });
      return;
    }
    else if (a === 'lsqz') {
      crCapture(); var lq = (crLessons || []).filter(function (x) { return x.id === id; })[0];
      if (qzOpen === id) { qzOpen = ''; } else { qzOpen = id; qzTxt = qzToText(lq && lq.q); }
      crMsg = ''; render(); return;
    }
    else if (a === 'lsqzsave') {
      crCapture(); var qp = qzParse(qzTxt);
      if (qp.err) { alert(qp.err); return; }
      FX.updateDoc(FX.doc(fs, 'courses', crSel, 'lessons', id), { q: qp.q }).then(function () { crMsg = '✓ تم حفظ الاختبار (' + qp.q.length + ' أسئلة).'; qzOpen = ''; crLessonsLoad(crSel); }).catch(function (e) { crMsg = crErr(e, 'lsqzsave'); crRender(); });
      return;
    }
    else if (a === 'lsqzdel') {
      if (!confirm('حذف اختبار هذا الدرس؟')) return;
      FX.updateDoc(FX.doc(fs, 'courses', crSel, 'lessons', id), { q: [] }).then(function () { crMsg = '✓ تم حذف الاختبار.'; qzOpen = ''; qzTxt = ''; crLessonsLoad(crSel); }).catch(function (e) { crMsg = crErr(e, 'lsqzdel'); crRender(); });
      return;
    }
    else if (a === 'lsdel') {
      if (!crSel || !confirm('حذف هذا الدرس؟')) return;
      FX.deleteDoc(FX.doc(fs, 'courses', crSel, 'lessons', id)).then(function () { crLessonsLoad(crSel); }).catch(function (e) { crMsg = crErr(e, 'lsdel'); crRender(); });
      return;
    }
    else if (a === 'sbopen') { sbOpen = (sbOpen === id) ? '' : id; sbMsg = ''; if (!sbCourse && crList && crList.length) sbCourse = crList[0].id; }
    else if (a === 'sbcourse') { sbCourse = t.dataset.v; }
    else if (a === 'sbdur') { sbDur = parseInt(t.dataset.v, 10) || 30; }
    else if (a === 'sbgrant') {
      if (!sbCourse) { alert('اختر الدورة.'); return; }
      var sbcur = (sbSubs[id] || {})[sbCourse] || 0, sbx = {};
      sbx[sbCourse] = Math.max(sbcur, Date.now()) + sbDur * 86400000;
      FX.setDoc(FX.doc(fs, 'subs', id), { c: sbx, u: Date.now() }, { merge: true }).then(function () {
        sbMsg = '✓ تم تفعيل الدورة حتى ' + sbDate(sbx[sbCourse]) + '.'; sbOpen = ''; sbLoad();
      }).catch(function (e) { sbMsg = crErr(e, 'sbgrant'); render(); });
      return;
    }
    else if (a === 'sbcancel') {
      if (!confirm('إلغاء اشتراك هذا الطالب بالدورة؟')) return;
      var sbup = {}; sbup['c.' + t.dataset.cid] = FX.deleteField();
      FX.updateDoc(FX.doc(fs, 'subs', id), sbup).then(function () { sbMsg = '✓ تم إلغاء الاشتراك.'; sbLoad(); }).catch(function (e) { sbMsg = crErr(e, 'sbcancel'); render(); });
      return;
    }
    else if (a === 'rqdur') { sbDur = parseInt(t.dataset.v, 10) || 30; }
    else if (a === 'rqbig') { rqBig = (rqBig === id) ? '' : id; }
    else if (a === 'pysave') {
      if (!fs || !FX) { alert('تأكد من الاتصال بالإنترنت.'); return; }
      var pyo = { note: pyNote.trim(), wa: String(pyWa).replace(/\D/g, ''), img: pyImg || (pyCfg && pyCfg.img) || '', w: Date.now() };
      FX.setDoc(FX.doc(fs, 'cfg', 'pay'), pyo).then(function () { pyImg = ''; rqMsg = '✓ تم حفظ إعدادات الدفع.'; rqLoad(); }).catch(function (e) { rqMsg = crErr(e, 'pysave'); render(); });
      return;
    }
    else if (a === 'rqok') {
      var rq1 = (rqList || []).filter(function (x) { return x.id === id; })[0];
      if (!rq1) return;
      if (!confirm('تفعيل «' + rq1.ct + '» للطالب ' + rq1.n + ' لمدة ' + sbDur + ' يوماً؟')) return;
      FX.getDoc(FX.doc(fs, 'packs', rq1.cid)).catch(function () { return null; }).then(function (pd) {
        var keys = [rq1.cid].concat(pd && pd.exists() ? (pd.data().cids || []) : []);
        var rqcur = sbSubs[rq1.ph] || {}, rqx = {};
        keys.forEach(function (k) { rqx[k] = Math.max(rqcur[k] || 0, Date.now()) + sbDur * 86400000; });
        return FX.setDoc(FX.doc(fs, 'subs', rq1.ph), { c: rqx, u: Date.now() }, { merge: true }).then(function () {
          return FX.updateDoc(FX.doc(fs, 'reqs', id), { st: 'ok', t: Date.now() });
        }).then(function () {
          if (rq1.code) { FX.getDoc(FX.doc(fs, 'codes', rq1.code)).then(function (cs) { if (cs.exists()) return FX.updateDoc(FX.doc(fs, 'codes', rq1.code), { used: (cs.data().used || 0) + 1 }); }).catch(function () {}); }
          logAdd('قبول اشتراك ' + rq1.n + ' في ' + rq1.ct); save();
          rqMsg = '✓ تم التفعيل حتى ' + sbDate(rqx[rq1.cid]) + (keys.length > 1 ? ' (' + (keys.length - 1) + ' دورات من الباقة).' : '.'); rqBig = ''; rqLoad();
        });
      }).catch(function (e) { rqMsg = crErr(e, 'rqok'); render(); });
      return;
    }
    else if (a === 'rqno') {
      var rq2 = (rqList || []).filter(function (x) { return x.id === id; })[0];
      if (!rq2) return;
      var rqwhy = prompt('سبب الرفض (يظهر للطالب بالتطبيق). مثال: المبلغ ناقص، أو رقم العملية غير صحيح:', '');
      if (rqwhy === null) return;
      rqwhy = String(rqwhy).trim().slice(0, 200);
      FX.updateDoc(FX.doc(fs, 'reqs', id), { st: 'no', why: rqwhy, t: Date.now() }).then(function () {
        logAdd('رفض طلب اشتراك ' + rq2.n + ' بدورة ' + rq2.ct + (rqwhy ? ' - السبب: ' + rqwhy.slice(0, 60) : '')); save(); rqMsg = '✓ تم رفض الطلب.'; rqLoad();
      }).catch(function (e) { rqMsg = crErr(e, 'rqno'); render(); });
      return;
    }
    else if (a === 'rqshort') {
      var rq3 = (rqList || []).filter(function (x) { return x.id === id; })[0];
      if (!rq3 || !confirm('رفض طلب ' + rq3.n + ' لأن المبلغ ناقص؟ سيصله السبب تلقائياً.')) return;
      var shWhy = 'المبلغ المدفوع ناقص. أكمل الفرق عبر شام كاش، ثم أرسل طلباً جديداً برقم العملية الجديدة.';
      FX.updateDoc(FX.doc(fs, 'reqs', id), { st: 'no', why: shWhy, t: Date.now() }).then(function () {
        logAdd('رفض طلب اشتراك ' + rq3.n + ' بدورة ' + rq3.ct + ' - السبب: المبلغ ناقص'); save(); rqMsg = '✓ تم الرفض وإرسال السبب للطالب.'; rqLoad();
      }).catch(function (e) { rqMsg = crErr(e, 'rqshort'); render(); });
      return;
    }
    else if (a === 'rqdel') {
      if (!confirm('حذف هذا الطلب نهائياً؟ (بعد الحذف يقدر الطالب يرسل طلباً جديداً بنفس رقم العملية)')) return;
      FX.deleteDoc(FX.doc(fs, 'reqs', id)).then(function () { rqLoad(); }).catch(function (e) { rqMsg = crErr(e, 'rqdel'); render(); });
      return;
    }
    else if (a === 'qaflt') { qaFlt = t.dataset.v; qaMsg = ''; }
    else if (a === 'qabig') { qaBig = (qaBig === id) ? '' : id; }
    else if (a === 'qaans') {
      var qx = (qaList || []).filter(function (x) { return x.id === id; })[0];
      if (!qx) return;
      var qta = document.getElementById('qaa_' + id), qtx = String(qta ? qta.value : (qaDraft[id] || '')).trim();
      if (!qtx) { alert('اكتب الجواب أولاً.'); return; }
      FX.updateDoc(FX.doc(fs, 'qa', id), { a: qtx.slice(0, 2000), st: 'done', t: Date.now() }).then(function () {
        delete qaDraft[id]; qaMsg = '✓ تم إرسال الجواب للطالب.'; qaLoad();
      }).catch(function (e) { qaMsg = crErr(e, 'qaans'); render(); });
      return;
    }
    else if (a === 'qadel') {
      if (!confirm('حذف هذا السؤال نهائياً؟')) return;
      FX.deleteDoc(FX.doc(fs, 'qa', id)).then(function () { delete qaDraft[id]; qaLoad(); }).catch(function (e) { qaMsg = crErr(e, 'qadel'); render(); });
      return;
    }
    else if (a === 'crlv') { crL = t.dataset.v; }
    else if (a === 'scday') { scDay = parseInt(t.dataset.v, 10); }
    else if (a === 'scsubj') { scSubj = t.dataset.v; }
    else if (a === 'scadd') {
      var sc1 = scTime(scA), sc2 = scTime(scB);
      if (!scSubj) { alert('اختر المادة.'); return; }
      if (!sc1 || !sc2) { alert('اختر وقت البداية ووقت النهاية.'); return; }
      if (sc2 <= sc1) { alert('وقت النهاية يجب أن يكون بعد وقت البداية.'); return; }
      var sclash = scSorted(scDay).filter(function (x) { return sc1 < x.b && sc2 > x.a; })[0];
      if (sclash) { alert('تتعارض مع حصة ' + sclash.s + ' (' + sclash.a + ' – ' + sclash.b + ').'); return; }
      if (!db.sch) db.sch = [];
      db.sch.push({ id: 'c' + Date.now(), d: scDay, s: scSubj, a: sc1, b: sc2 });
      db.schTs = Date.now();
      logAdd('إضافة حصة ' + scSubj + ' يوم ' + SC_DAYS[scDay] + ' ' + sc1 + '–' + sc2);
      scA = sc2; scB = ''; save();
    }
    else if (a === 'scdel') {
      var scx = (db.sch || []).filter(function (x) { return x.id === id; })[0];
      if (!scx || !confirm('حذف حصة ' + scx.s + ' من الجدول؟')) return;
      db.sch = db.sch.filter(function (x) { return x.id !== id; });
      db.schTs = Date.now();
      logAdd('حذف حصة ' + scx.s + ' يوم ' + SC_DAYS[scx.d] + ' ' + scx.a + '–' + scx.b);
      save();
    }
    else if (a === 'hwkind') { hwKind = t.dataset.v; }
    else if (a === 'hwsubj') { hwSubj = t.dataset.v; }
    else if (a === 'hwadd') {
      var hwt = hwTitle.trim();
      if (!hwSubj) { alert('اختر المادة.'); return; }
      if (!hwt) { alert('اكتب وصف الواجب أو موضوع الامتحان.'); return; }
      if (!hwDate || hwDays(hwDate) < 0) { alert('اختر تاريخاً صحيحاً (اليوم أو بعده).'); return; }
      if (!db.hw) db.hw = [];
      db.hw.push({ id: 'h' + Date.now(), k: hwKind, s: hwSubj, t: hwt, d: hwDate, ts: Date.now() });
      db.hw = db.hw.slice(-100);
      logAdd('إضافة ' + (hwKind === 'ex' ? 'امتحان ' : 'واجب ') + hwSubj + ': ' + hwt.slice(0, 50));
      hwTitle = ''; save();
      alert('تمت الإضافة. سيظهر للطلاب خلال لحظات.');
    }
    else if (a === 'hwdel') {
      if (!confirm('حذف هذا الموعد من تطبيق الطلاب؟')) return;
      var hdx = (db.hw || []).filter(function (x) { return x.id === id; })[0];
      logAdd('حذف ' + (hdx ? (hdx.k === 'ex' ? 'امتحان ' : 'واجب ') + hdx.s : 'موعد'));
      db.hw = (db.hw || []).filter(function (x) { return x.id !== id; });
      save();
    }
    else if (a === 'stuall') { stuAll = !stuAll; }
    else if (a === 'bulkopen') { bulkOpen = !bulkOpen; }
    else if (a === 'pick') { captureDraft(); subj = t.dataset.v; }
    else if (a === 'stuopen') { stuOpen = !stuOpen; }
    else if (a === 'pickstu') { sel = id; stuOpen = false; certText = ''; }
    else if (a === 'impopen') { impOpen = !impOpen; }
    else if (a === 'impgo') {
      var rows = parseImport(impDraft);
      if (!rows.length) { alert('ألصق قائمة الطلاب أولاً.'); return; }
      var seen = {}, add = [], dup = 0, nop = 0;
      db.students.forEach(function (x) { seen[normName(x.name)] = 1; });
      rows.forEach(function (r) {
        var k = normName(r.name);
        if (seen[k]) { dup++; return; }
        seen[k] = 1; add.push(r); if (!r.phone) nop++;
      });
      if (!add.length) { alert('كل الأسماء موجودة مسبقاً (' + dup + ').'); return; }
      if (!confirm('سيتم إضافة ' + add.length + ' طالب' + (nop ? ' (بينهم ' + nop + ' بلا رقم)' : '') + (dup ? ' وتخطي ' + dup + ' مكرر' : '') + '. متابعة؟')) return;
      var base = Date.now();
      add.forEach(function (r, i) { db.students.push({ id: 's' + (base + i), name: r.name, phone: r.phone }); });
      logAdd('استيراد ' + add.length + ' طالب من قائمة'); impDraft = ''; impOpen = false; save();
    }
    else if (a === 'certkind') { certKind = t.dataset.v; certText = ''; }
    else if (a === 'annkind') { annKind = t.dataset.v; }
    else if (a === 'anngen') { annGen(); }
    else if (a === 'frnext') {
      var fnx = frNext();
      if (!fnx) { alert('تم الإرسال للجميع.'); return; }
      window.open('https://wa.me/' + fnx.phone + '?text=' + encodeURIComponent(frMsg(fnx)), '_blank');
      frMark(fnx.id);
    }
    else if (a === 'frreset') { if (!confirm('إعادة الإرسال للجميع من البداية؟')) return; try { localStorage.removeItem(frKey()); } catch (e) {} }
    else if (a === 'mpreset') { if (!confirm('إعادة الإرسال للجميع من البداية؟')) return; try { localStorage.removeItem(mpKey()); } catch (e) {} }
    else if (a === 'wknext') {
      var wnx = wkNext();
      if (!wnx) { alert('تم الإرسال للجميع.'); return; }
      window.open('https://wa.me/' + wnx.phone + '?text=' + encodeURIComponent(wkMsg(wnx)), '_blank');
      wkMark(wnx.id);
    }
    else if (a === 'wkreset') { if (!confirm('إعادة الإرسال للجميع من البداية؟')) return; try { localStorage.removeItem(wkKey()); } catch (e) {} }
    else if (a === 'annpub') {
      var apx = annText.trim();
      if (!apx) return;
      if ((db.ann || []).some(function (n) { return n.t === apx && n.d === today(); })) { alert('هذا الإعلان منشور اليوم بالفعل.'); return; }
      if (!confirm('نشر هذا الإعلان كإشعار لدى طلاب ' + TITLE + '؟')) return;
      if (!db.ann) db.ann = [];
      db.ann.push({ id: 'n' + Date.now(), k: annKind, t: apx, ts: Date.now(), d: today() });
      db.ann = db.ann.slice(-50);
      logAdd('نشر إعلان: ' + apx.slice(0, 50));
      save();
      alert('تم نشر الإعلان. سيصل الطلاب خلال لحظات.');
    }
    else if (a === 'anndel') {
      if (!confirm('حذف هذا الإعلان من تطبيق الطلاب؟')) return;
      var adx = (db.ann || []).filter(function (n) { return n.id === id; })[0];
      logAdd('حذف إعلان: ' + (adx ? String(adx.t || '').slice(0, 50) : ''));
      db.ann = (db.ann || []).filter(function (n) { return n.id !== id; });
      save();
    }
    else if (a === 'annnext') {
      if (!annText.trim()) return;
      var anx = annNext();
      if (!anx) { alert('تم الإرسال للجميع.'); return; }
      window.open('https://wa.me/' + anx.phone + '?text=' + encodeURIComponent(annMsg(anx)), '_blank');
      annMark(anx.id);
    }
    else if (a === 'annreset') { if (!confirm('إعادة الإرسال للجميع من البداية؟')) return; try { localStorage.removeItem(annKey()); } catch (e) {} }
    else if (a === 'feefilter') { feeFilter = t.dataset.v; }
    else if (a === 'feeopen') { feeOpen = (feeOpen === id) ? '' : id; }
    else if (a === 'setfee') {
      var sf = db.students.filter(function (x) { return x.id === id; })[0];
      if (!sf) return;
      var fv = prompt('المبلغ الكلي لرسوم ' + sf.name + ' (بالليرة السورية)', sf.fee || '');
      if (fv === null) return;
      var fn = num(fv);
      if (!fn || fn <= 0) { alert('اكتب مبلغاً صحيحاً.'); return; }
      sf.fee = fn; logAdd('تحديد رسوم ' + sf.name + ': ' + money(fn)); save();
    }
    else if (a === 'addpay') {
      var sp = db.students.filter(function (x) { return x.id === id; })[0];
      if (!sp) return;
      var pv = prompt('مبلغ الدفعة من ' + sp.name + ' (بالليرة السورية)\nالمتبقي الآن: ' + money(feeLeft(sp)), '');
      if (pv === null) return;
      var pn = num(pv);
      if (!pn || pn <= 0) { alert('اكتب مبلغاً صحيحاً.'); return; }
      if (pn > feeLeft(sp) && !confirm('المبلغ أكبر من المتبقي (' + money(feeLeft(sp)) + '). تسجيله على أي حال؟')) return;
      (sp.pay || (sp.pay = [])).push({ id: 'p' + Date.now(), d: today(), a: pn });
      feeOpen = sp.id; logAdd('دفعة من ' + sp.name + ': ' + money(pn)); save();
    }
    else if (a === 'delpay') {
      var sd = db.students.filter(function (x) { return x.id === id; })[0];
      if (!sd || !confirm('حذف هذه الدفعة؟')) return;
      logAdd('حذف دفعة من ' + sd.name);
      sd.pay = (sd.pay || []).filter(function (x) { return x.id !== t.dataset.pid; });
      save();
    }
    else if (a === 'notekind') { noteKind = t.dataset.v; }
    else if (a === 'addnote') {
      var stn = curStudent(), ntx = (noteDraft || '').trim();
      if (!stn || !ntx) { alert('اكتب نص الملاحظة أولاً.'); return; }
      (stn.notes || (stn.notes = [])).push({ id: 'n' + Date.now(), d: today(), k: noteKind, x: ntx });
      logAdd('إضافة ملاحظة للطالب ' + stn.name); noteDraft = ''; save();
    } else if (a === 'delnote') {
      var std = curStudent();
      if (!std || !confirm('حذف هذه الملاحظة؟')) return;
      logAdd('حذف ملاحظة للطالب ' + std.name);
      std.notes = (std.notes || []).filter(function (n) { return n.id !== id; });
      save();
    }
    else if (a === 'mkmode') { if (mkmode === 'in') captureDraft(); mkmode = t.dataset.v; }
    else if (a === 'add') {
      var inp = document.getElementById('nm'), name = inp.value.trim();
      var phone = digits(document.getElementById('ph').value);
      if (!name) return;
      db.students.push({ id: 's' + Date.now(), name: name, phone: phone }); logAdd('إضافة الطالب: ' + name); save();
    } else if (a === 'ph') {
      var st = db.students.filter(function (s) { return s.id === id; })[0];
      if (!st) return;
      var nv = prompt('رقم ولي أمر ' + st.name + ' (مع رمز الدولة)', st.phone || '');
      if (nv === null) return;
      st.phone = digits(nv); logAdd('تعديل رقم ولي أمر ' + st.name); save();
    } else if (a === 'del') {
      if (!confirm('حذف هذا الطالب؟')) return;
      var dst = db.students.filter(function (s) { return s.id === id; })[0];
      logAdd('حذف الطالب: ' + (dst ? dst.name : ''));
      db.students = db.students.filter(function (s) { return s.id !== id; });
      Object.keys(db.att).forEach(function (d) { delete db.att[d][id]; });
      db.marks.forEach(function (m) { delete m.scores[id]; });
      save();
    } else if (a === 'set') {
      var r = db.att[date] || (db.att[date] = {});
      var prv = r[id];
      if (r[id] === t.dataset.v) delete r[id]; else r[id] = t.dataset.v;
      if (prv) {
        var ast = db.students.filter(function (s) { return s.id === id; })[0], AL = { p: 'حاضر', l: 'متأخر', a: 'غائب' };
        logAdd('تعديل حضور ' + (ast ? ast.name : '') + ' بتاريخ ' + date + ': ' + AL[prv] + ' ← ' + (r[id] ? AL[r[id]] : 'مسح'));
      }
      if (!Object.keys(r).length) delete db.att[date];
      save();
    } else if (a === 'savemk') {
      saveMarks();
    } else if (a === 'delmk') {
      if (!confirm('حذف هذا الامتحان وعلاماته؟')) return;
      var dmk = db.marks.filter(function (m) { return m.id === id; })[0];
      logAdd('حذف امتحان ' + (dmk ? dmk.subj + ' - ' + dmk.title : ''));
      db.marks = db.marks.filter(function (m) { return m.id !== id; });
      save();
    } else if (a === 'addsub') {
      var sn = document.getElementById('nsub'), nm2 = sn ? sn.value.trim() : '';
      if (!nm2) return;
      var sm = num((document.getElementById('nsubm') || {}).value);
      if (db.subjects.indexOf(nm2) < 0) db.subjects.push(nm2);
      logAdd('إضافة مادة ' + nm2);
      if (sm && sm > 0) db.maxes[nm2] = sm;
      save();
      subj = nm2; exMaxFor = '';
    } else if (a === 'setmax') {
      var nv2 = prompt('العلامة العظمى لمادة ' + subj, db.maxes[subj] || '');
      if (nv2 === null) return;
      var mv = num(nv2);
      if (!mv || mv <= 0) { alert('اكتب رقماً صحيحاً.'); return; }
      db.maxes[subj] = mv; logAdd('تعديل العلامة العظمى لمادة ' + subj + ': ' + mv); save(); exMaxFor = '';
    } else if (a === 'delsub') {
      if (!confirm('حذف مادة ' + subj + ' وكل علاماتها؟')) return;
      var cur = subj;
      logAdd('حذف مادة ' + cur);
      db.subjects = db.subjects.filter(function (x) { return x !== cur; });
      db.marks = db.marks.filter(function (m) { return m.subj !== cur; });
      delete db.maxes[cur];
      subj = ''; save();
    }
    render();
  });
  app.addEventListener('change', function (e) {
    if (e.target.type === 'color' && e.target.getAttribute('data-sj')) {
      var csj = e.target.getAttribute('data-sj');
      if (!db.col) db.col = {};
      db.col[csj] = e.target.value;
      logAdd('تغيير لون مادة ' + csj);
      save(); render(); return;
    }
    if (e.target.id === 'dt' && e.target.value) { date = e.target.value; render(); }
    if (e.target.id === 'wkd' && e.target.value) { captureWk(); render(); }
    if (e.target.id === 'mo' && e.target.value) { month = e.target.value; render(); }
    if (e.target.id === 'sel' && e.target.value) { sel = e.target.value; render(); }
    if (e.target.id === 'sj' && e.target.value) { captureDraft(); subj = e.target.value; render(); }
    if (e.target.id === 'tpf' && e.target.files && e.target.files[0]) {
      var tn = e.target.dataset.n; tpMsg = 'جارٍ تجهيز الصورة...'; render();
      payImg(e.target.files[0], 220, 0.82).then(function (d) { tpMap = tpMap || {}; tpMap[tn] = d; return FX.setDoc(FX.doc(fs, 'cfg', 'teachers'), { m: tpMap }); }).then(function () { tpMsg = '✓ تم حفظ صورة ' + tn; render(); }).catch(function (er) { tpMsg = crErr(er, 'tpf'); render(); });
      return;
    }
    if (e.target.id === 'pyf' && e.target.files && e.target.files[0]) {
      rqCapture(); rqMsg = 'جارٍ تجهيز الصورة...'; render();
      payImg(e.target.files[0], 900, 0.85).then(function (d) { pyImg = d; rqMsg = 'اضغط «حفظ الإعدادات» لاعتماد الصورة.'; render(); }).catch(function () { rqMsg = 'تعذّر قراءة الصورة.'; render(); });
      return;
    }
    if (e.target.id === 'smf' && e.target.files && e.target.files[0]) { smCapture(); smFile = e.target.files[0]; smMsg = ''; render(); }
    if (e.target.id === 'rf' && e.target.files && e.target.files[0] && isAdmin) { restoreFrom(e.target.files[0]); }
  });
  app.addEventListener('input', function (e) {
    if (e.target.id === 'smt') { smTitle = e.target.value; return; }
    if (e.target.id === 'smu') { smUrl = e.target.value; return; }
    if (e.target.id === 'pyn' || e.target.id === 'pyw') { rqCapture(); return; }
    if (e.target.id === 'crs' || e.target.id === 'crm' || e.target.id === 'crt' || e.target.id === 'crd' || e.target.id === 'crp' || e.target.id === 'lst' || e.target.id === 'lsu') { crCapture(); return; }
    if (/^qaa_/.test(e.target.id)) { qaDraft[e.target.id.slice(4)] = e.target.value; return; }
    if (e.target.id === 'hwt') { hwTitle = e.target.value; return; }
    if (e.target.id === 'hwd') { hwDate = e.target.value; return; }
    if (e.target.id !== 'sq') return;
    var q = e.target.value.trim().toLowerCase(), its = app.querySelectorAll('.pitem');
    for (var i = 0; i < its.length; i++) its[i].style.display = (!q || its[i].textContent.toLowerCase().indexOf(q) >= 0) ? '' : 'none';
  });
  app.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && (e.target.id === 'em' || e.target.id === 'pw')) { e.preventDefault(); doLogin(); return; }
    if (e.key === 'Enter' && (e.target.id === 'nm' || e.target.id === 'ph')) { e.preventDefault(); app.querySelector('[data-a="add"]').click(); }
  });

  // ===== المزامنة السحابية (Firestore) =====
  var FB_VER = '10.12.2', fs = null, FX = null, ready = false, syncState = '';
  var authState = 'loading', isAdmin = false, curEmail = '', loginErr = '', loginEm = '', AU = null, ADMIN = 'admin@alhilali.app', STAFF = ['admin@alhilali.app', 'teacher1@alhilali.app'], FB = null;
  var legacy = null, legacyDone = true;
  function authView() {
    var head = '<header class="brand"><img src="icon-192.png" alt=""><div><h1>' + (COURSES ? 'إدارة منصة هلالي' : 'معهد الهلالي') + '</h1><span>' + TITLE + '</span></div>' + (COURSES ? '' : '<a class="back" href="index.html">الرئيسية</a>') + '</header>';
    if (authState === 'loading') return head + '<div class="empty">جارٍ التحميل...</div>';
    if (authState === 'error') return head + '<div class="card"><div class="name">تعذّر الاتصال</div><div class="sub">افتح التطبيق مرة بوجود إنترنت لتسجيل الدخول.</div><button class="btn" data-a="retry" style="margin-top:8px">إعادة المحاولة</button></div>';
    return head + '<div class="card"><div class="name">تسجيل الدخول</div>' +
      '<input id="em" dir="ltr" autocomplete="username" autocapitalize="none" placeholder="اسم المستخدم" value="' + esc(loginEm) + '" style="margin-top:8px">' +
      '<input id="pw" dir="ltr" type="password" autocomplete="current-password" placeholder="كلمة المرور" style="margin-top:8px">' +
      (loginErr ? '<div class="sub" style="color:#c0392b;margin-top:8px">' + loginErr + '</div>' : '') +
      '<button class="btn" data-a="login" style="margin-top:8px">دخول</button></div>';
  }
  function accountCard() {
    return '<div class="card"><div class="sub">الحساب: ' + esc(curEmail) + (isAdmin ? ' (إدارة)' : '') + '</div>' +
      '<button class="btn" data-a="logout" style="margin-top:8px">تسجيل الخروج</button></div>';
  }
  function doLogin() {
    var e = ((document.getElementById('em') || {}).value || '').trim().toLowerCase(), p = (document.getElementById('pw') || {}).value || '';
    loginEm = e;
    if (!e || !p) { loginErr = 'اكتب اسم المستخدم وكلمة المرور'; render(); return; }
    if (e.indexOf('@') < 0) e += '@alhilali.app';
    if (!AU) { loginErr = 'الخدمة غير جاهزة، أعد المحاولة بعد لحظات'; render(); return; }
    var b = app.querySelector('[data-a="login"]'); if (b) { b.textContent = 'جارٍ الدخول...'; b.disabled = true; }
    AU.mod.signInWithEmailAndPassword(AU.auth, e, p).then(function () { loginErr = ''; }, function (err) {
      var c = (err && err.code) || '';
      loginErr = c === 'auth/network-request-failed' ? 'لا يوجد اتصال بالإنترنت'
        : c === 'auth/too-many-requests' ? 'محاولات كثيرة، انتظر قليلاً ثم أعد المحاولة'
        : 'اسم المستخدم أو كلمة المرور غير صحيحة';
      render();
    });
  }
  function doLogout() {
    if (!confirm('تسجيل الخروج من هذا الجهاز؟')) return;
    if (AU) AU.mod.signOut(AU.auth).then(function () { location.reload(); }, function () { location.reload(); });
  }
  var shadow = {}, remote = { students: {}, marks: {}, att: {}, meta: {} }, got = {}, mstat = {};
  try { shadow = JSON.parse(localStorage.getItem('hilalisync_' + CLS)) || {}; } catch (e) { shadow = {}; }

  function cloudHTML() { return syncState ? ' · <span id="cl">' + syncState + '</span>' : ''; }
  function setSync(t) {
    if (t === syncState) return;
    var had = !!syncState; syncState = t;
    var el = document.getElementById('cl');
    if (el) el.textContent = t; else if (!had) renderIfIdle();
  }
  function busy() {
    var els = app.querySelectorAll('input,textarea');
    for (var i = 0; i < els.length; i++) {
      var ty = els[i].type;
      if (ty === 'date' || ty === 'month' || ty === 'file') continue;
      if (els[i] === document.activeElement || els[i].value) return true;
    }
    return false;
  }
  function renderIfIdle() { if (!busy()) render(); }
  function nid(x) { return parseInt(String(x.id).replace(/\D/g, ''), 10) || 0; }

  function flat(d) {
    var o = {};
    d.students.forEach(function (x) { o['s/' + x.id] = JSON.stringify(x); });
    d.marks.forEach(function (x) { o['m/' + x.id] = JSON.stringify(x); });
    Object.keys(d.att).forEach(function (dt) {
      var r = d.att[dt] || {};
      Object.keys(r).forEach(function (sid) { if (r[sid]) o['a/' + dt + '/' + sid] = r[sid]; });
    });
    var mt = { subjects: d.subjects || [], maxes: d.maxes || {}, ann: d.ann || [], hw: d.hw || [] };
    if (d.sch && d.sch.length) mt.sch = d.sch;
    if (d.col && Object.keys(d.col).length) mt.col = d.col;
    if (d.log && d.log.length) mt.log = d.log;
    if (d.schTs) mt.schTs = d.schTs;
    o.meta = JSON.stringify(mt);
    return o;
  }
  function build(M) {
    var d = { students: [], att: {}, marks: [], subjects: [], maxes: {}, ann: [], hw: [], sch: [], col: {}, log: [], schTs: 0 };
    Object.keys(M).forEach(function (k) {
      try {
        if (k === 'meta') { var m = JSON.parse(M[k]); d.subjects = m.subjects || []; d.maxes = m.maxes || {}; d.ann = m.ann || []; d.hw = m.hw || []; d.sch = m.sch || []; d.col = m.col || {}; d.log = m.log || []; d.schTs = m.schTs || 0; }
        else if (k.indexOf('s/') === 0) d.students.push(JSON.parse(M[k]));
        else if (k.indexOf('m/') === 0) d.marks.push(JSON.parse(M[k]));
        else if (k.indexOf('a/') === 0) { var p = k.split('/'); (d.att[p[1]] || (d.att[p[1]] = {}))[p[2]] = M[k]; }
      } catch (e) {}
    });
    d.students.sort(function (a, b) { return nid(a) - nid(b); });
    d.marks.sort(function (a, b) { return nid(a) - nid(b); });
    return d;
  }
  function remoteFlat() {
    var o = {};
    Object.keys(remote.students).forEach(function (id) { o['s/' + id] = remote.students[id]; });
    Object.keys(remote.marks).forEach(function (id) { o['m/' + id] = remote.marks[id]; });
    Object.keys(remote.att).forEach(function (dt) {
      var r = remote.att[dt] || {};
      Object.keys(r).forEach(function (sid) { if (r[sid]) o['a/' + dt + '/' + sid] = r[sid]; });
    });
    if (remote.meta.main !== undefined) o.meta = remote.meta.main;
    return o;
  }
  // دمج ثلاثي: ما غيّرتُه محلياً منذ آخر مزامنة يفوز، وإلا نأخذ ما في السحابة
  function mergeFlat(R, L, S) {
    var keys = {}, M = {};
    [R, L, S].forEach(function (o) { Object.keys(o).forEach(function (k) { keys[k] = 1; }); });
    Object.keys(keys).forEach(function (k) {
      var l = L[k], r = R[k], sv = S[k], v;
      if (k === 'meta') {
        var chg = sv !== undefined && l !== sv;
        v = (r !== undefined && !chg) ? r : l;
      } else {
        v = (l !== sv) ? l : r;
      }
      if (v !== undefined) M[k] = v;
    });
    return M;
  }
  function diffFlat(base, tgt) {
    var ops = [];
    Object.keys(tgt).forEach(function (k) { if (tgt[k] !== base[k]) ops.push({ k: k, v: tgt[k] }); });
    Object.keys(base).forEach(function (k) { if (tgt[k] === undefined && k !== 'meta') ops.push({ k: k, del: true }); });
    return ops;
  }
  function sameFlat(a, b) {
    var ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var i = 0; i < ka.length; i++) if (a[ka[i]] !== b[ka[i]]) return false;
    return true;
  }
  function legacyFlat(j) {
    var d = JSON.parse(j);
    return flat({ students: d.students || [], att: d.att || {}, marks: d.marks || [], subjects: d.subjects || [], maxes: d.maxes || {} });
  }
  function persistShadow() { try { localStorage.setItem('hilalisync_' + CLS, JSON.stringify(shadow)); } catch (e) {} }

  function exec(ops) {
    if (!fs || !FX) return;
    var items = [], attOps = {};
    ops.forEach(function (o) {
      var p = o.k.split('/');
      if (o.k === 'meta') {
        items.push(function (b) { b.set(FX.doc(fs, 'classes', CLS, 'meta', 'main'), { j: o.v }); });
      } else if (p[0] === 'a') {
        var r = attOps[p[1]] || (attOps[p[1]] = {});
        r[p[2]] = o.del ? FX.deleteField() : o.v;
      } else {
        var col = p[0] === 's' ? 'students' : 'marks';
        items.push(function (b) {
          var ref = FX.doc(fs, 'classes', CLS, col, p[1]);
          if (o.del) b.delete(ref); else b.set(ref, { j: o.v });
        });
      }
    });
    Object.keys(attOps).forEach(function (dt) {
      items.push(function (b) { b.set(FX.doc(fs, 'classes', CLS, 'att', dt), { r: attOps[dt] }, { merge: true }); });
    });
    for (var i = 0; i < items.length; i += 400) {
      var b = FX.writeBatch(fs);
      items.slice(i, i + 400).forEach(function (f) { f(b); });
      b.commit().catch(function (e) { console.log('sync write', e); setSync('⚠️ تعذّر الحفظ في السحابة'); });
    }
  }

  function pushSync() {
    if (!ready) return;
    var Lf = flat(db), ops = diffFlat(shadow, Lf);
    shadow = Lf; persistShadow();
    if (ops.length) { setSync('⏳ جارٍ الحفظ'); exec(ops); }
  }

  function updateBadge() {
    var pend = false, cache = true;
    ['students', 'marks', 'att', 'meta'].forEach(function (n) {
      if (mstat[n]) { if (mstat[n].pend) pend = true; if (!mstat[n].cache) cache = false; }
    });
    setSync(pend ? '⏳ جارٍ الحفظ' : cache ? '📴 بلا اتصال' : '☁️ متزامن');
  }

  function onRemote() {
    var Rreal = remoteFlat(), Rf = Rreal, allCache = true;
    if (!ready && !Object.keys(Rreal).length && legacy) Rf = legacy;
    ['students', 'marks', 'att', 'meta'].forEach(function (n) { if (mstat[n] && !mstat[n].cache) allCache = false; });
    // لا نثق بنسخة فارغة قادمة من الذاكرة المؤقتة فقط
    if (allCache && !Object.keys(Rreal).length && Object.keys(shadow).length) { updateBadge(); return; }
    var Lf = flat(db), M = mergeFlat(Rf, Lf, shadow), ops = diffFlat(Rreal, M);
    var changed = !sameFlat(Lf, M);
    shadow = M; persistShadow();
    if (changed) {
      db = build(M);
      try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
    }
    ready = true;
    if (ops.length) exec(ops);
    updateBadge();
    if (changed) renderIfIdle();
  }

  function initSync(a, F) {
    FX = F;
    try {
      fs = F.initializeFirestore(a, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
    } catch (e) { fs = F.getFirestore(a); }
    function tryRemote() { if (legacyDone && got.students && got.marks && got.att && got.meta) onRemote(); }
    if (!Object.keys(shadow).length) {
      legacyDone = false;
      var fin = function () { if (!legacyDone) { legacyDone = true; tryRemote(); } };
      setTimeout(fin, 6000);
      F.getDoc(F.doc(fs, 'classes', CLS)).then(function (sn) {
        try { if (sn.exists() && typeof sn.data().json === 'string') legacy = legacyFlat(sn.data().json); } catch (e) {}
        fin();
      }, fin);
    }
    ['students', 'marks', 'att', 'meta'].forEach(function (nm) {
      F.onSnapshot(F.collection(fs, 'classes', CLS, nm), { includeMetadataChanges: true }, function (snap) {
        var o = {};
        snap.forEach(function (d) {
          var x = d.data();
          if (nm === 'att') o[d.id] = x.r || {};
          else if (typeof x.j === 'string') o[d.id] = x.j;
        });
        remote[nm] = o; got[nm] = 1;
        mstat[nm] = { cache: snap.metadata.fromCache, pend: snap.metadata.hasPendingWrites };
        tryRemote();
      }, function (err) { console.log('sync', err); setSync('⚠️ تعذّرت المزامنة'); });
    });
  }

  function startAuth() {
    var base = 'https://www.gstatic.com/firebasejs/' + FB_VER + '/';
    fetch('firebase-config.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('no config'); return r.json(); })
      .then(function (cfg) {
        if (!cfg || !cfg.projectId || !cfg.apiKey) throw new Error('bad config');
        return Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-firestore.js'), import(base + 'firebase-auth.js')])
          .then(function (m) {
            var a = m[0].initializeApp(cfg), au = m[2].getAuth(a);
            FB = { cfg: cfg, app: m[0], auth: m[2] };
            AU = { auth: au, mod: m[2] };
            m[2].onAuthStateChanged(au, function (u) {
              if (u && STAFF.indexOf(String(u.email || '').toLowerCase()) < 0) {
                m[2].signOut(au).then(function () { location.replace('student.html'); }, function () { location.replace('student.html'); });
                return;
              }
              if (u) {
                curEmail = u.email || ''; isAdmin = curEmail.toLowerCase() === ADMIN; authState = 'in';
                try { if (!fs) initSync(a, m[1]); } catch (e) { console.log('sync init', e); }
                if (COURSES) { crLoad(); qaLoad(); }
              } else { authState = 'out'; if (!COURSES) location.replace('index.html'); }
              render();
            });
          });
      })
      .catch(function (e) { console.log('auth init', e && e.message); authState = 'error'; render(); });
  }
  startAuth();

  render();
})();

/* Aqua Global — one-tap backup, restore, and a weekly backup reminder */
(function () {
  'use strict';
  var WEEK = 7 * 86400000;

  function lastAt() {
    var s = state.settings || {};
    return Number(s.backupAt || 0);
  }
  function markBackup() {
    state.settings.backupAt = Date.now();
    persistOrWarn();
  }
  function stale() {
    var t = lastAt();
    return !t || (Date.now() - t) > WEEK;
  }
  function ago() {
    var t = lastAt();
    if (!t) return 'لسه معملتش نسخة';
    var d = Math.floor((Date.now() - t) / 86400000);
    if (d <= 0) return 'النهاردة';
    if (d === 1) return 'إمبارح';
    return 'قبل ' + nfmt(d) + ' يوم';
  }
  function size() { return Math.round(JSON.stringify(state).length / 1024); }

  function fileName() {
    var d = new Date();
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return 'aqua-backup-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + '.json';
  }

  function quickBackup() {
    try {
      downloadFile(fileName(), JSON.stringify(state, null, 2), 'application/json');
      markBackup();
      render();
      toast('اتنزلت النسخة الاحتياطية — احفظها في مكان آمن', 'ok');
    } catch (e) {
      toast('مش قادر أعمل النسخة دلوقتي', 'err');
    }
  }

  function sheet() {
    var body = '<div class="banner"><span class="bi">' + icon('shield', 18) + '</span><div>' +
      'النسخة الاحتياطية ملف JSON فيه كل حاجة: المستخدمين، الطلبات، المهام، المخزون، الرسائل والإعدادات. ' +
      'بتنفع تنقل بياناتك لجهاز تاني أو ترجّعها بعد أي تجربة.</div></div>' +
      '<div class="kv"><span class="k">حجم البيانات</span><span class="v">' + nfmt(size()) + ' كيلوبايت</span></div>' +
      '<div class="kv"><span class="k">آخر نسخة</span><span class="v">' + esc(ago()) + '</span></div>' +
      (stale() ? '<div class="kv"><span class="k">التنبيه</span><span class="v" style="color:var(--bad)">عدّى أسبوع — اعمل نسخة</span></div>' : '') +
      '<button class="btn block" style="margin-top:12px" data-act="backup-now">' + icon('download', 17) + ' نزّل النسخة دلوقتي</button>' +
      '<button class="btn soft block" style="margin-top:8px" data-act="copy-backup">' + icon('copy', 17) + ' نسخ البيانات كنص</button>' +
      '<div class="sec-title" style="margin:18px 2px 8px">استيراد نسخة</div>' +
      '<form data-form="import-backup" novalidate>' +
        '<div class="field"><label for="imp-file">ملف النسخة الاحتياطية</label>' +
          '<input class="input" id="imp-file" name="file" type="file" accept="application/json,.json"></div>' +
        '<div class="field"><label for="imp-text">أو الصق نص النسخة هنا</label>' +
          '<textarea class="textarea" id="imp-text" name="text" placeholder=\'{"version":4,...}\' style="direction:ltr;text-align:left;font-size:12px"></textarea></div>' +
        '<button class="btn soft block" type="submit">' + icon('upload', 17) + ' استيراد واستبدال البيانات</button>' +
        '<p class="hint">الاستيراد بيستبدل البيانات الحالية. بنحفظ نسخة من اللي قبلها ونقدر نرجّعها.</p>' +
      '</form>' +
      (rawGet(BACKUP_KEY) ? '<button class="btn danger block" style="margin-top:12px" data-act="restore-previous">' + icon('clock', 17) + ' استرجاع النسخة السابقة</button>' : '');
    return sheetShell('نسخة احتياطية', body);
  }

  function install() {
    actions['backup-now'] = quickBackup;

    var prevExport = actions['export-backup'];
    if (prevExport) {
      actions['export-backup'] = function (el) {
        var r = prevExport.call(this, el);
        markBackup();
        return r;
      };
    }
    var prevCopy = actions['copy-backup'];
    if (prevCopy) {
      actions['copy-backup'] = function (el) {
        var r = prevCopy.call(this, el);
        markBackup();
        return r;
      };
    }

    window.backupSheet = sheet;

    var prevMore = window.moreScreen;
    window.moreScreen = function (u) {
      var html = prevMore ? prevMore(u) : '';
      if (u && u.role === 'admin') {
        var warn = stale();
        var row = '<div class="card" style="margin-bottom:10px' + (warn ? ';border-color:#7a2b2b' : '') + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
            '<div><div style="font-weight:800">النسخة الاحتياطية</div>' +
            '<div style="font-size:12px;color:var(--muted)">آخر نسخة: ' + esc(ago()) + '</div></div>' +
            '<button class="btn xs" data-act="backup-now">نزّل نسخة</button>' +
          '</div>' +
          (warn ? '<div style="font-size:12px;color:var(--bad);margin-top:6px">عدّى أسبوع من غير نسخة — لو الموبايل ضاع هتضيع البيانات.</div>' : '') +
        '</div>';
        html = html.replace('<div class="sec-title">أدوات</div>', row + '<div class="sec-title">أدوات</div>');
        if (html.indexOf('النسخة الاحتياطية') < 0) html = row + html;
      }
      return html;
    };

    setTimeout(function () {
      var u = me();
      if (!u || u.role !== 'admin' || !stale()) return;
      var nagged = Number((state.settings || {}).backupNaggedAt || 0);
      if (Date.now() - nagged < 86400000) return;
      state.settings.backupNaggedAt = Date.now();
      persistOrWarn();
      toast('عدّى أسبوع من غير نسخة احتياطية — اضغط "نزّل نسخة"', 'err');
    }, 7000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();

  window.__aquaBackup = { now: quickBackup, last: lastAt, stale: stale };
})();

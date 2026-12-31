/* 오사카 토요코인 비교 — 앱 로직 */
(function () {
  'use strict';
  var D = window.TOYOKO_DATA;
  if (!D) return;

  var H = D.hotels.slice();
  var RATE = D.rate.krw / D.rate.jpy; // 원/엔
  var state = { sort: 'score', filter: 'all' };

  /* ---------- 유틸 ---------- */
  function krw(yen) { return Math.round(yen * RATE / 1000) * 1000; } // 엔 * (816.74/100) → 원, 천원 반올림
  function won(n) { return '약 ' + (n / 10000).toFixed(1) + '만원'; }
  function num(n) { return n.toLocaleString('en-US'); }
  function stars(score) {
    var full = Math.round(score);
    var s = '';
    for (var i = 1; i <= 5; i++) s += i <= full ? '★' : '☆';
    return s;
  }
  function grade(v) { return v >= 4.2 ? 'hi' : (v >= 3.6 ? 'mid' : 'lo'); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function yearOf(d) { return d.slice(0, 4); }
  function ymd(d) { var a = d.split('-'); return a[0] + '.' + a[1] + '.' + a[2]; }
  /* 개관 연도 배지 — 리뉴얼이 확인된 지점은 "2006년 · '24 리뉴얼"처럼 함께 표기 */
  function openBadge(h) {
    var renewTxt = '';
    if (h.renewal) {
      var m = String(h.renewal).match(/(?:19|20)\d{2}/);
      renewTxt = m ? "'" + m[0].slice(2) + ' 리뉴얼' : '리뉴얼';
    }
    var tip = '개관 ' + ymd(h.open) + (h.renewal ? ' · ' + h.renewal : '');
    return '<span class="yr-badge" title="' + esc(tip) + '">' +
      '<span class="yr-open">' + yearOf(h.open) + '년</span>' +
      (renewTxt ? '<i class="yr-dot">·</i><span class="yr-renew">' + esc(renewTxt) + '</span>' : '') +
      '</span>';
  }

  /* ---------- 정렬 ---------- */
  function sortKey(a, b) {
    switch (state.sort) {
      case 'near': return a.walk - b.walk;
      case 'wd': {
        var aw = a.wd.soldout ? 1e9 : a.wd.gen, bw = b.wd.soldout ? 1e9 : b.wd.gen;
        return aw - bw || a.walk - b.walk;
      }
      case 'we': {
        var ae = a.we.soldout ? 1e9 : a.we.gen, be = b.we.soldout ? 1e9 : b.we.gen;
        return ae - be || a.walk - b.walk;
      }
      case 'grate': return b.grate - a.grate || b.gcnt - a.gcnt;
      case 'new': return b.open.localeCompare(a.open);
      default: return b.score - a.score || a.walk - b.walk;
    }
  }

  /* ---------- 필터 ---------- */
  function passFilter(h) {
    switch (state.filter) {
      case 'near20': return h.walk <= 20 || h.transitDoor <= 20;
      case 'newbuild': return h.star >= 4 || !!h.renewal;
      case 'quiet40': return h.quiet >= 4.0;
      case 'warm40': return h.heat >= 4.0;
      case 'avail': return !h.wd.soldout || !h.we.soldout;
      default: return true;
    }
  }

  function current() {
    return H.filter(passFilter).sort(sortKey);
  }

  /* ---------- TOP3 ---------- */
  function renderTop3() {
    var ranked = H.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
    var reasons = {
      '弁天町': '2023년 신축에 고속도로 쪽 소음까지 잡혀 <b>난방 4.6 · 정숙 4.2</b>. 병원까지 차량 7분, 지하철 포함 도어투도어 약 19분으로 이동도 가장 편합니다.',
      'ドーム前': '수록 지점 중 유일하게 <b>병원 도보 20분</b>. 신축(2023)에 가습기·담요 대여까지 확인돼 난방이 강점. 다만 선로가 가까워 전철 소리는 상시 있습니다.',
      '本町2': '<b>정숙 4.4</b>로 수록 지점 중 가장 조용하고 청결 4.6(じゃらん)도 최상위. 오피스가라 밤이 조용합니다. 단 주말(1/9)은 만실.'
    };
    var html = ranked.map(function (h, i) {
      var wdTxt = h.wd.soldout ? '만실' : '¥' + num(h.wd.gen);
      var weTxt = h.we.soldout ? '만실' : '¥' + num(h.we.gen);
      return '' +
        '<article class="t3 rank' + (i + 1) + '">' +
          '<div class="t3-head">' +
            '<span class="t3-medal">' + (i + 1) + '</span>' +
            '<div><div class="t3-name">' + esc(h.name) + ' ' + openBadge(h) + '<span class="t3-ja">' + esc(h.nameJa) + '</span></div></div>' +
          '</div>' +
          '<p class="t3-why">' + (reasons[h.id] || esc(h.tip)) + '</p>' +
          '<div class="t3-stats">' +
            '<span class="t3-stat">맞춤 <b>' + h.score.toFixed(2) + '</b></span>' +
            '<span class="t3-stat">구글 <b>' + h.grate.toFixed(1) + '</b></span>' +
            '<span class="t3-stat">도보 <b>' + h.walk + '분</b></span>' +
            '<span class="t3-stat">평일 <b>' + wdTxt + '</b></span>' +
            '<span class="t3-stat">주말 <b>' + weTxt + '</b></span>' +
          '</div>' +
          '<button class="t3-go" data-goto="' + esc(h.id) + '">상세 카드 보기 ↓</button>' +
        '</article>';
    }).join('');
    document.getElementById('top3').innerHTML = '<div class="top3-cards">' + html + '</div>';
  }

  /* ---------- 비교표 ---------- */
  function renderTable() {
    var rows = current();
    var tb = document.getElementById('cmpBody');
    tb.innerHTML = rows.map(function (h, i) {
      var wd = h.wd.soldout
        ? '<span class="y">만실</span>'
        : '<span class="y">¥' + num(h.wd.gen) + '</span><span class="k">' + won(krw(h.wd.gen)) + '</span>';
      var we = h.we.soldout
        ? '<span class="y">만실</span>'
        : '<span class="y">¥' + num(h.we.gen) + '</span><span class="k">' + won(krw(h.we.gen)) + '</span>';
      return '<tr class="' + (i === 0 && state.sort === 'score' ? 'top1' : '') + '">' +
        '<td class="c-name"><button class="nm-btn" data-goto="' + esc(h.id) + '">' + esc(h.name.replace('토요코인 오사카 ', '').replace('토요코인 ', '')) + ' ' + openBadge(h) +
          '<span class="nm-sub">' + esc(h.nameJa) + '</span></button></td>' +
        '<td class="price-cell"><span class="y">' + h.walk + '분</span><span class="k">' + h.walkKm.toFixed(1) + 'km</span></td>' +
        '<td class="price-cell ' + (h.wd.soldout ? 'sold' : '') + '">' + wd + '</td>' +
        '<td class="price-cell ' + (h.we.soldout ? 'sold' : '') + '">' + we + '</td>' +
        '<td><span class="badge-g">★' + h.grate.toFixed(1) + '<small>' + num(h.gcnt) + '</small></span></td>' +
        '<td class="num ' + grade(h.clean) + '">' + h.clean.toFixed(1) + '</td>' +
        '<td class="num ' + grade(h.heat) + '">' + h.heat.toFixed(1) + '</td>' +
        '<td class="num ' + grade(h.quiet) + '">' + h.quiet.toFixed(1) + '</td>' +
        '<td class="num ' + grade((h.service + h.breakfast) / 2) + '">' + ((h.service + h.breakfast) / 2).toFixed(1) + '</td>' +
        '<td><span class="num mid">' + yearOf(h.open) + '</span></td>' +
        '<td class="stars-cell">' + stars(h.star) + '<b>' + h.star + '</b></td>' +
        '<td class="c-score"><span class="scorepill">' + h.score.toFixed(2) + '</span></td>' +
      '</tr>';
    }).join('');
  }

  /* ---------- 카드 ---------- */
  function bar(cls, v) {
    return '<div class="bar"><i class="' + cls + '" style="width:' + Math.max(2, Math.min(100, v / 5 * 100)) + '%"></i></div>';
  }
  function rrow(cls, label, src, val, note) {
    return '<div class="rrow">' +
      '<div class="rrow-head"><span class="rrow-lab">' + label + (src ? '<span class="src">' + src + '</span>' : '') + '</span>' +
      '<span class="rrow-val">' + val.toFixed(1) + '</span></div>' +
      bar(cls, val) +
      (note ? '<p class="rrow-note">' + note + '</p>' : '') +
    '</div>';
  }
  function priceCell(h, key, label) {
    var p = h[key];
    if (p.soldout) {
      var extra = p.std ? '<div class="pr-plan">스탠다드 기준 ¥' + num(p.std.gen) + '까지 조회됐지만 잔여 0실</div>' : '';
      return '<div class="pr ' + key + ' sold"><div class="pr-d">' + label + '</div><div class="pr-y">만실</div>' +
        '<div class="pr-k">공식 사이트 잔여 0실</div>' + extra + '</div>';
    }
    return '<div class="pr ' + key + '">' +
      '<div class="pr-d">' + label + '</div>' +
      '<div class="pr-y">¥' + num(p.gen) + ' <small>일반</small></div>' +
      '<div class="pr-k">' + won(krw(p.gen)) + ' · 회원 ¥' + num(p.mem) + ' (' + won(krw(p.mem)) + ')</div>' +
      '<div class="pr-plan">' + esc(p.room) + ' · ' + esc(p.plan) + (p.vac <= 3 ? ' <b>잔여 ' + p.vac + '실</b>' : '') + '</div>' +
    '</div>';
  }

  function renderCards() {
    var rows = current();
    var all = H.slice().sort(function (a, b) { return a.walk - b.walk; });
    var box = document.getElementById('cards');
    document.getElementById('emptyState').hidden = rows.length > 0;
    box.innerHTML = rows.map(function (h) {
      var rank = all.findIndex(function (x) { return x.id === h.id; }) + 1;
      var tags = [];
      if (h.walk <= 20) tags.push('<span class="tag t-near">📍 병원 도보 ' + h.walk + '분</span>');
      else if (h.transitDoor <= 20) tags.push('<span class="tag t-near">📍 병원 20분 이내(지하철 포함)</span>');
      if (h.star >= 4) tags.push('<span class="tag t-new">🆕 ' + yearOf(h.open) + '년 ' + (h.star === 5 ? '신축' : '준신축') + '</span>');
      else if (h.star <= 2) tags.push('<span class="tag">🏚 ' + yearOf(h.open) + '년 개관</span>');
      if (h.renewal) tags.push('<span class="tag t-new">🔧 ' + esc(h.renewal.split(' ')[0]) + ' 리뉴얼</span>');
      if (h.heat >= 4.0) tags.push('<span class="tag t-warm">🌡️ 따뜻함 ' + h.heat.toFixed(1) + '</span>');
      if (h.quiet >= 4.0) tags.push('<span class="tag t-quiet">🤫 조용함 ' + h.quiet.toFixed(1) + '</span>');
      if (h.note && h.note.indexOf('⚠') === 0) tags.push('<span class="tag t-warn">⚠ 공사·점검</span>');
      var hasWarn = h.note && (h.note.indexOf('⚠') === 0);

      return '<article class="card" id="card-' + esc(h.id) + '">' +
        '<div class="card-top">' +
          '<div class="card-img">' +
            (h.img ? '<img src="' + esc(h.img) + '" alt="' + esc(h.name) + ' 외관" loading="lazy" width="600" height="900">' : '') +
            '<span class="card-rank">도보 ' + h.walk + '분 · 근접 ' + rank + '위</span>' +
          '</div>' +
          '<div class="card-head">' +
            '<h3 class="card-name">' + esc(h.name) + ' ' + openBadge(h) + '</h3>' +
            '<p class="card-ja">' + esc(h.nameJa) + ' · ' + esc(h.addr) + '</p>' +
            '<div class="card-tags">' + tags.join('') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card-body">' +

          '<div class="kv-grid">' +
            '<div class="kv"><span class="k">병원까지 도보</span><span class="v">' + h.walk + '분<small> ' + h.walkKm.toFixed(1) + 'km</small></span></div>' +
            '<div class="kv"><span class="k">지하철 포함</span><span class="v">' + h.transitDoor + '분<small> 도어투도어</small></span></div>' +
            '<div class="kv"><span class="k">차량</span><span class="v">' + h.drive + '분<small> ' + h.driveKm.toFixed(1) + 'km</small></span></div>' +
          '</div>' +

          '<div class="priceblock">' +
            priceCell(h, 'wd', '평일 ' + esc(D.dates.weekday)) +
            priceCell(h, 'we', '주말 ' + esc(D.dates.weekend)) +
          '</div>' +

          '<div class="newsblock">' +
            '<div><span class="nb-l">개관</span><span class="nb-y">' + ymd(h.open) + '</span></div>' +
            (h.renewal ? '<div><span class="nb-l">리뉴얼</span><span class="nb-y" style="font-size:12px">' + esc(h.renewal) + '</span></div>' : '') +
            '<div class="nb-stars">' + stars(h.star) + '<small>신축도 ' + h.star + '/5' + (h.isNewest ? ' · 최신' : (h.isOldest ? ' · 최고(最古)' : '')) + '</small></div>' +
          '</div>' +

          rrow('clean', '청결', 'じゃらん 실투숙', h.clean, '清潔感 평균 · じゃらん クチコミ ' + (h.jalanCnt ? Number(h.jalanCnt).toLocaleString('en-US') : '?') + '건') +
          rrow('heat', '🌡️ 난방·보온 (춥지 않음)', '추정', h.heat, esc(h.heatEv)) +
          rrow('quiet', '🤫 정숙성 (조용함)', '추정', h.quiet, esc(h.quietEv)) +
          rrow('serv', '서비스·조식', 'じゃらん 실투숙', (h.service + h.breakfast) / 2, '접객·서비스 ' + h.service.toFixed(1) + ' / 조식 ' + h.breakfast.toFixed(1)) +
          rrow('newb', '🆕 신축도 (개관연도)', '추정', h.star, esc(h.starBucket) + ' 개관 · ' + (h.isNewest ? '수록 지점 중 최신' : (h.isOldest ? '수록 지점 중 가장 오래됨' : '같은 구간 공동'))) +

          '<div class="tipbox"><b>객실 팁</b> — ' + esc(h.heatTip) + ' · ' + esc(h.quietTip) + '</div>' +
          (h.tip ? '<div class="tipbox"><b>한 줄 판단</b> — ' + esc(h.tip) + '</div>' : '') +
          (hasWarn ? '<div class="warnbox">' + esc(h.note.replace('⚠ ', '')) + '</div>' : (h.note ? '<div class="tipbox">' + esc(h.note) + '</div>' : '')) +

          '<div class="actions">' +
            '<a class="act primary" href="' + esc(h.official) + '" target="_blank" rel="noopener">공식 예약 페이지 ↗</a>' +
            '<div class="actrow">' +
              '<a class="act" href="' + esc(h.gmap) + '" target="_blank" rel="noopener">구글 지도 ↗</a>' +
              '<a class="act tel" href="tel:' + esc(h.tel) + '">📞 ' + esc(h.phone) + '</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  /* ---------- 전체 렌더 ---------- */
  function render() {
    renderTable();
    renderCards();
    var n = current().length;
    var allChip = document.querySelector('.filterchip[data-filter="all"] b');
    if (allChip) allChip.textContent = n;
  }

  /* ---------- 이벤트 ---------- */
  document.querySelector('.sortrow').addEventListener('click', function (e) {
    var b = e.target.closest('.sortbtn'); if (!b) return;
    document.querySelectorAll('.sortbtn').forEach(function (x) { x.classList.remove('is-active'); x.setAttribute('aria-selected', 'false'); });
    b.classList.add('is-active'); b.setAttribute('aria-selected', 'true');
    state.sort = b.dataset.sort;
    render();
  });
  document.querySelector('.filterrow').addEventListener('click', function (e) {
    var b = e.target.closest('.filterchip'); if (!b) return;
    document.querySelectorAll('.filterchip').forEach(function (x) { x.classList.remove('is-active'); });
    b.classList.add('is-active');
    state.filter = b.dataset.filter;
    render();
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-goto]'); if (!t) return;
    var id = t.dataset.goto;
    state.filter = 'all';
    document.querySelectorAll('.filterchip').forEach(function (x) { x.classList.toggle('is-active', x.dataset.filter === 'all'); });
    render();
    var el = document.getElementById('card-' + id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      el.classList.remove('hl');
      void el.offsetWidth;
      el.classList.add('hl');
    }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.copybtn'); if (!b) return;
    var txt = b.dataset.copy;
    var done = function () { toast('복사했어요 — 프런트에 보여 주세요'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { legacy(txt, done); });
    } else legacy(txt, done);
  });
  function legacy(txt, cb) {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-100px;left:-100px;opacity:0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); cb(); } catch (err) { toast('복사가 막혔어요 — 문구를 길게 눌러 복사하세요'); }
    document.body.removeChild(ta);
  }
  var toastTimer;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }

  /* ---------- 시작 ---------- */
  document.getElementById('rateChip').textContent = D.rate.krw.toFixed(2);
  renderTop3();
  render();
})();

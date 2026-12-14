/* Шахматный квест: 31 день — 32 фигуры (в последний день — оба короля). */
(function () {
  'use strict';

  var TOTAL = 31;          // days
  var PIECES_TOTAL = 32;   // pieces in the set
  var FILES = 'abcdefgh';

  // Which pieces are earned on which day (one list per day), and where they stand in the collection.
  var SCHEDULE = (function () {
    var s = [];
    // Pawns alternate: white, black, white, black… file by file.
    'abcdefgh'.split('').forEach(function (f) {
      s.push({ c: 'w', t: 'p', sq: f + '2' }, { c: 'b', t: 'p', sq: f + '7' });
    });
    // Pieces alternate too: white, black, white, black…
    s.push({ c: 'w', t: 'n', sq: 'b1' }, { c: 'b', t: 'n', sq: 'b8' });
    s.push({ c: 'w', t: 'n', sq: 'g1' }, { c: 'b', t: 'n', sq: 'g8' });
    s.push({ c: 'w', t: 'b', sq: 'c1' }, { c: 'b', t: 'b', sq: 'c8' });
    s.push({ c: 'w', t: 'b', sq: 'f1' }, { c: 'b', t: 'b', sq: 'f8' });
    s.push({ c: 'w', t: 'r', sq: 'a1' }, { c: 'b', t: 'r', sq: 'a8' });
    s.push({ c: 'w', t: 'r', sq: 'h1' }, { c: 'b', t: 'r', sq: 'h8' });
    s.push({ c: 'w', t: 'q', sq: 'd1' }, { c: 'b', t: 'q', sq: 'd8' });
    var days = s.map(function (p) { return [p]; });
    days.push([{ c: 'w', t: 'k', sq: 'e1' }, { c: 'b', t: 'k', sq: 'e8' }]); // finale: both kings
    return days;
  })();

  var NAMES = {
    p: ['Белая пешка', 'Чёрная пешка'], n: ['Белый конь', 'Чёрный конь'],
    b: ['Белый слон', 'Чёрный слон'], r: ['Белая ладья', 'Чёрная ладья'],
    q: ['Белый ферзь', 'Чёрный ферзь'], k: ['Белый король', 'Чёрный король']
  };
  function pieceName(p) { return NAMES[p.t][p.c === 'w' ? 0 : 1]; }
  function piecesName(list) { return list.length === 2 && list[0].t === 'k' ? 'Оба короля' : list.map(pieceName).join(' и '); }

  // ---------- data decoding (must match build.py) ----------
  function fnv(str) {
    var b = new TextEncoder().encode(str), h = 0x811c9dc5;
    for (var i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  function keyId(key) { return ('0000000' + fnv('id:' + key).toString(16)).slice(-8); }
  function decode(key, b64) {
    var s = fnv('seed:' + key) || 1, raw = atob(b64), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      out[i] = raw.charCodeAt(i) ^ (s & 255);
    }
    return JSON.parse(new TextDecoder().decode(out));
  }

  // ---------- storage ----------
  function loadSolved() {
    try { return JSON.parse(localStorage.getItem('cq_solved') || '[]'); } catch (e) { return []; }
  }
  function saveSolved(day) {
    try {
      var s = loadSolved();
      if (s.indexOf(day) < 0) { s.push(day); localStorage.setItem('cq_solved', JSON.stringify(s)); }
    } catch (e) { /* private mode — fine */ }
  }
  // Days whose piece she has actually found (pressed "Нашла!"). Only found pieces join the collection.
  function loadFound() {
    try { return JSON.parse(localStorage.getItem('cq_found') || '[]'); } catch (e) { return []; }
  }
  function saveFound(day) {
    try {
      var s = loadFound();
      if (s.indexOf(day) < 0) { s.push(day); localStorage.setItem('cq_found', JSON.stringify(s)); }
    } catch (e) { /* private mode — fine */ }
  }

  // ---------- helpers ----------
  var $ = function (id) { return document.getElementById(id); };
  function pieceHTML(c, t, extra, real) {
    var cls = 'pc ' + c + (extra ? ' ' + extra : '');
    // real = the received piece: drawn after the 3D-printed model (pieces3d.js), if loaded.
    var svg = real && window.pieceSVG3d ? window.pieceSVG3d(c, t) : window.pieceSVG(c, t);
    return '<span class="' + cls + '">' + svg + '</span>';
  }
  // Reward: the flat icon flips over and turns into the real (3D-model) piece.
  function flipHTML(c, t, animate) {
    return '<span class="flipper' + (animate ? '' : ' flipped instant') + '"><span class="flip-in">' +
      '<span class="face front">' + pieceHTML(c, t) + '</span>' +
      '<span class="face back">' + pieceHTML(c, t, '', true) + '</span></span></span>';
  }
  function squaresOrder(orientation) {
    var res = [];
    for (var r = 0; r < 8; r++) for (var f = 0; f < 8; f++) {
      var rank = orientation === 'w' ? 8 - r : r + 1;
      var file = orientation === 'w' ? f : 7 - f;
      res.push(FILES[file] + rank);
    }
    return res;
  }
  function setStatus(text, kind) {
    var s = $('status');
    s.textContent = text || ' ';
    s.className = 'status' + (kind ? ' ' + kind : '');
  }
  var PROMO_NAME = { q: 'ферзя', r: 'ладью', b: 'слона', n: 'коня' };
  var PROMO_INSTR = { q: 'ферзём', r: 'ладьёй', b: 'слоном', n: 'конём' };
  function isLight(sq) { return (FILES.indexOf(sq[0]) + parseInt(sq[1], 10)) % 2 === 0; }
  function uci(m) { return m.from + m.to + (m.promotion || ''); }

  // ---------- mate search (puzzles are mate in 1–2) ----------
  function canMate(g, n) {
    var ms = g.moves({ verbose: true });
    for (var i = 0; i < ms.length; i++) {
      g.move(ms[i]);
      var ok = g.in_checkmate() || (n > 1 && !g.game_over() && allRepliesLose(g, n - 1));
      g.undo();
      if (ok) return true;
    }
    return false;
  }
  function allRepliesLose(g, n) {
    var ms = g.moves({ verbose: true });
    if (!ms.length) return false;
    for (var i = 0; i < ms.length; i++) {
      g.move(ms[i]);
      var ok = canMate(g, n);
      g.undo();
      if (!ok) return false;
    }
    return true;
  }
  function moveWins(g, n) { // after the player's move is already made
    return g.in_checkmate() || (n > 1 && !g.game_over() && allRepliesLose(g, n - 1));
  }

  // ---------- collection ----------
  function renderCollection(owned, freshDay) {
    var box = $('collection'), html = '';
    var bySq = {};
    SCHEDULE.forEach(function (list, i) { list.forEach(function (p) { bySq[p.sq] = { p: p, day: i + 1 }; }); });
    var count = 0;
    Object.keys(bySq).forEach(function (sq) { if (owned.indexOf(bySq[sq].day) >= 0) count++; });
    squaresOrder('w').forEach(function (sq) {
      var cell = '<div class="sq ' + (isLight(sq) ? 'l' : 'd') + '">';
      var e = bySq[sq];
      if (e) {
        var has = owned.indexOf(e.day) >= 0;
        cell += pieceHTML(e.p.c, e.p.t, has ? (e.day === freshDay ? 'fresh' : '') : 'ghosted', has);
      }
      html += cell + '</div>';
    });
    box.innerHTML = html;
    $('collCount').textContent = 'Собрано ' + count + ' из ' + PIECES_TOTAL;
    $('collectionBox').hidden = false;
  }

  // ---------- puzzle board ----------
  function Puzzle(data) {
    this.data = data;
    this.game = new Chess(data.fen);
    this.player = this.game.turn();
    this.movesLeft = data.n;
    this.line = data.solution.slice();
    this.ply = 0;            // index in solution line
    this.onLine = true;
    this.lastMove = data.lastMove ? [data.lastMove.slice(0, 2), data.lastMove.slice(2, 4)] : null;
    this.sel = null;
    this.targets = [];
    this.hint = [];
    this.hintLevel = 0;
    this.locked = false;
    this.solved = false;
    this.el = $('board');
    this.bind();
    this.render();
  }

  Puzzle.prototype.render = function () {
    var g = this.game, self = this, html = '';
    var order = squaresOrder(this.player);
    var checkSq = null;
    if (g.in_check()) {
      order.forEach(function (sq) { var p = g.get(sq); if (p && p.type === 'k' && p.color === g.turn()) checkSq = sq; });
    }
    order.forEach(function (sq, idx) {
      var cls = ['sq', isLight(sq) ? 'l' : 'd'];
      if (self.lastMove && self.lastMove.indexOf(sq) >= 0) cls.push('last');
      if (sq === self.sel) cls.push('sel');
      if (self.hint.indexOf(sq) >= 0) cls.push('hint');
      if (sq === checkSq) cls.push('check');
      var p = g.get(sq);
      if (self.targets.indexOf(sq) >= 0) cls.push('tgt', p ? 'occ' : '');
      var cell = '<div class="' + cls.join(' ') + '" data-sq="' + sq + '">';
      if (p) cell += pieceHTML(p.color, p.type);
      html += cell + '</div>';
    });
    this.el.innerHTML = html;
  };

  Puzzle.prototype.sqAt = function (x, y) {
    var t = document.elementFromPoint(x, y);
    var s = t && t.closest ? t.closest('.sq') : null;
    return s && this.el.contains(s) ? s.getAttribute('data-sq') : null;
  };

  Puzzle.prototype.select = function (sq) {
    this.sel = sq;
    this.targets = sq ? this.game.moves({ square: sq, verbose: true }).map(function (m) { return m.to; }) : [];
    this.render();
  };

  Puzzle.prototype.bind = function () {
    var self = this, drag = null;
    this.el.addEventListener('pointerdown', function (e) {
      if (self.locked || self.solved) return;
      var sq = self.sqAt(e.clientX, e.clientY);
      if (!sq) return;
      if (self.sel && self.targets.indexOf(sq) >= 0) { self.tryMove(self.sel, sq); return; }
      var p = self.game.get(sq);
      if (p && p.color === self.player) {
        self.select(sq);
        drag = { from: sq, x: e.clientX, y: e.clientY, ghost: null };
        try { self.el.setPointerCapture(e.pointerId); } catch (_) {}
      } else {
        self.select(null);
      }
    });
    this.el.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (!drag.ghost) {
        if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 6) return;
        var cell = self.el.querySelector('[data-sq="' + drag.from + '"] .pc');
        if (!cell) return;
        drag.ghost = cell.cloneNode(true);
        drag.ghost.classList.add('drag-ghost');
        document.body.appendChild(drag.ghost);
        cell.classList.add('hide');
      }
      drag.ghost.style.left = e.clientX + 'px';
      drag.ghost.style.top = e.clientY + 'px';
    });
    var end = function (e) {
      if (!drag) return;
      var d = drag; drag = null;
      if (!d.ghost) return; // simple tap: keep selection
      d.ghost.remove();
      var to = self.sqAt(e.clientX, e.clientY);
      if (to && self.targets.indexOf(to) >= 0) self.tryMove(d.from, to);
      else self.render();
    };
    this.el.addEventListener('pointerup', end);
    this.el.addEventListener('pointercancel', function () {
      if (drag && drag.ghost) drag.ghost.remove();
      drag = null; self.render();
    });
  };

  Puzzle.prototype.setStatus = function (text, kind) { setStatus(text, kind); };

  // Is the move just made (already on the board) winning? Mate in 3+ is too slow to search on a
  // phone, so there only the main line counts (build-time check guarantees the first move is unique).
  Puzzle.prototype.wins = function (m) {
    // Promotion days: the pawn has to become the day's piece, even if a queen would also mate.
    if (this.data.promo && m.promotion && m.promotion !== this.data.promo) return false;
    // "Guess the move": only the move actually played in the game counts.
    if (this.data.strict && this.onLine && this.ply === 0) return uci(m) === this.line[0];
    if (this.movesLeft > 2) return this.onLine && uci(m) === this.line[this.ply];
    return moveWins(this.game, this.movesLeft);
  };

  // Pawn reached the last rank: let her pick the new piece.
  Puzzle.prototype.askPromotion = function (from, to) {
    var self = this, c = this.player;
    this.locked = true;
    var box = document.createElement('div');
    box.className = 'promo';
    box.innerHTML = '<div class="promo-card"><div class="promo-title">Во что превратить пешку?</div><div class="promo-row">' +
      ['q', 'r', 'b', 'n'].map(function (t) {
        return '<button type="button" class="promo-btn" data-t="' + t + '">' + pieceHTML(c, t) + '</button>';
      }).join('') + '</div></div>';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.promo-btn');
      box.remove();
      self.locked = false;
      if (b) self.tryMove(from, to, b.getAttribute('data-t'));
      else self.select(null);
    });
    this.el.parentNode.appendChild(box);
  };

  Puzzle.prototype.tryMove = function (from, to, promo) {
    var g = this.game, self = this;
    var piece = g.get(from);
    if (piece.type === 'p' && (to[1] === '8' || to[1] === '1') && !promo) return this.askPromotion(from, to);
    var m = g.move({ from: from, to: to, promotion: promo });
    if (!m) { this.select(null); return; }
    this.sel = null; this.targets = []; this.hint = [];
    this.lastMove = [from, to];

    if (this.wins(m)) {
      if (this.onLine && uci(m) !== this.line[this.ply]) this.onLine = false;
      this.ply++;
      this.render();
      if (g.in_checkmate()) return this.win();
      this.movesLeft--;
      this.hintLevel = 0;
      this.locked = true;
      this.setStatus('Отличный ход! Соперник думает…', 'good');
      setTimeout(function () { self.reply(); }, 750);
    } else {
      this.render();
      this.locked = true;
      var wrongPromo = this.data.promo && m.promotion && m.promotion !== this.data.promo;
      this.setStatus(wrongPromo ? 'Сегодня пешка должна стать ' + PROMO_INSTR[this.data.promo] + '!' :
        this.data.strict && this.ply === 0 ? 'Морфи сыграл иначе. Попробуй ещё' :
        g.in_check() ? 'Шах, но мата нет. Попробуй ещё' : 'Не то. Попробуй ещё', 'bad');
      this.el.classList.add('shake');
      setTimeout(function () {
        self.el.classList.remove('shake');
        g.undo();
        self.lastMove = self.prevLast();
        self.locked = false;
        self.render();
      }, 650);
    }
  };

  Puzzle.prototype.prevLast = function () {
    var h = this.game.history({ verbose: true });
    if (h.length) { var x = h[h.length - 1]; return [x.from, x.to]; }
    return this.data.lastMove ? [this.data.lastMove.slice(0, 2), this.data.lastMove.slice(2, 4)] : null;
  };

  Puzzle.prototype.reply = function () {
    var g = this.game, choice = null;
    var ms = g.moves({ verbose: true });
    if (this.onLine) {
      var want = this.line[this.ply];
      ms.forEach(function (m) { if (uci(m) === want || uci(m) + 'q' === want) choice = m; });
    }
    if (!choice) {
      // Off the main line: pick the defence that leaves the fewest mating replies.
      var best = Infinity, self = this;
      ms.forEach(function (m) {
        g.move(m);
        var cnt = 0;
        g.moves({ verbose: true }).forEach(function (r) { g.move(r); if (moveWins(g, self.movesLeft)) cnt++; g.undo(); });
        g.undo();
        if (cnt < best) { best = cnt; choice = m; }
      });
      this.onLine = false;
    }
    g.move(choice);
    this.ply++;
    this.lastMove = [choice.from, choice.to];
    this.locked = false;
    this.setStatus(this.movesLeft === 1 ? 'Теперь — мат в 1 ход!' : 'Твой ход');
    this.render();
  };

  Puzzle.prototype.findWinningMove = function () {
    var g = this.game, n = this.movesLeft;
    var ms = g.moves({ verbose: true });
    if (this.onLine) {
      var want = this.line[this.ply];
      ms.sort(function (a) { return uci(a) === want ? -1 : 1; });
    }
    for (var i = 0; i < ms.length; i++) {
      g.move(ms[i]); var ok = this.wins(ms[i]); g.undo();
      if (ok) return ms[i];
    }
    return null;
  };

  Puzzle.prototype.showHint = function () {
    if (this.locked || this.solved) return;
    var m = this.findWinningMove();
    if (!m) return;
    this.hintLevel = Math.min(this.hintLevel + 1, 2);
    this.hint = this.hintLevel === 1 ? [m.from] : [m.from, m.to];
    this.sel = null; this.targets = [];
    this.setStatus(this.hintLevel === 1 ? 'Этой фигурой нужно ходить' :
      m.promotion ? 'Вот сюда! И превращай в ' + PROMO_NAME[m.promotion] : 'Вот сюда!');
    this.render();
  };

  Puzzle.prototype.reset = function () {
    if (this.locked) return;
    this.game = new Chess(this.data.fen);
    this.movesLeft = this.data.n;
    this.ply = 0; this.onLine = true;
    this.lastMove = this.prevLast();
    this.sel = null; this.targets = []; this.hint = []; this.hintLevel = 0;
    this.solved = false;
    this.setStatus('');
    this.render();
  };

  Puzzle.prototype.win = function () {
    this.solved = true;
    this.setStatus('Мат! Задача решена', 'good');
    $('btnHint').disabled = true;
    $('btnReset').disabled = true;
    if (this.onWin) this.onWin();
  };

  // ---------- shared helpers for the special boards ----------
  function boardWin(ctrl, text) {
    ctrl.solved = true;
    setStatus(text, 'good');
    $('btnHint').disabled = true;
    $('btnReset').disabled = true;
    $('btnUndo').disabled = true;
    if (ctrl.onWin) ctrl.onWin();
  }
  function shakeSq(el) {
    if (!el) return;
    el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope');
  }
  function parseFen(fen) { // placement only; works for impossible positions chess.js would reject
    var map = {};
    fen.split(' ')[0].split('/').forEach(function (row, r) {
      var f = 0;
      row.split('').forEach(function (ch) {
        if (/\d/.test(ch)) { f += +ch; return; }
        map[FILES[f] + (8 - r)] = { c: ch === ch.toUpperCase() ? 'w' : 'b', t: ch.toLowerCase() };
        f++;
      });
    });
    return map;
  }

  // ---------- knight's tour on a small board ----------
  function Tour(data) {
    this.data = data;
    this.N = data.size || 5;
    this.color = data.color || 'b';
    this.start = data.start || [0, 0];
    this.el = $('board');
    this.el.classList.add('small');
    this.el.style.setProperty('--n', this.N);
    var self = this;
    this.el.onclick = function (e) {
      var s = e.target.closest('.sq');
      if (!s || self.solved) return;
      self.tap(+s.getAttribute('data-x'), +s.getAttribute('data-y'));
    };
    this.reset();
  }
  Tour.prototype.key = function (x, y) { return x + ',' + y; };
  Tour.prototype.moves = function (x, y, visited) {
    var N = this.N, res = [];
    [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]].forEach(function (d) {
      var nx = x + d[0], ny = y + d[1];
      if (nx >= 0 && ny >= 0 && nx < N && ny < N && !visited[nx + ',' + ny]) res.push([nx, ny]);
    });
    return res;
  };
  Tour.prototype.visitedMap = function () {
    var v = {}, self = this;
    this.path.forEach(function (p) { v[self.key(p[0], p[1])] = true; });
    return v;
  };
  Tour.prototype.render = function () {
    var N = this.N, self = this, html = '', v = this.visitedMap();
    var cur = this.path[this.path.length - 1];
    var nxt = this.moves(cur[0], cur[1], v).map(function (p) { return self.key(p[0], p[1]); });
    var num = {};
    this.path.forEach(function (p, i) { num[self.key(p[0], p[1])] = i + 1; });
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var k = this.key(x, y), cls = ['sq', (x + y) % 2 ? 'd' : 'l'];
      var here = cur[0] === x && cur[1] === y;
      if (num[k] && !here) cls.push('vis');
      if (nxt.indexOf(k) >= 0 && !this.solved) cls.push('tgt');
      if (this.hint === k) cls.push('hint');
      html += '<div class="' + cls.join(' ') + '" data-x="' + x + '" data-y="' + y + '">' +
        (here ? pieceHTML(this.color, 'n') : num[k] ? '<span class="num">' + num[k] + '</span>' : '') + '</div>';
    }
    this.el.innerHTML = html;
  };
  Tour.prototype.status = function () {
    var total = this.N * this.N, n = this.path.length, cur = this.path[n - 1];
    if (n === total) return;
    if (!this.moves(cur[0], cur[1], this.visitedMap()).length) setStatus('Тупик! Нажми «Назад» и попробуй другой путь', 'bad');
    else setStatus('Пройдено ' + n + ' из ' + total);
  };
  Tour.prototype.tap = function (x, y) {
    var cur = this.path[this.path.length - 1];
    var ok = this.moves(cur[0], cur[1], this.visitedMap()).some(function (p) { return p[0] === x && p[1] === y; });
    if (!ok) {
      if (!(cur[0] === x && cur[1] === y)) {
        shakeSq(this.el.querySelector('[data-x="' + x + '"][data-y="' + y + '"]'));
        setStatus('Конь ходит буквой «Г» и не возвращается на пройденные клетки', 'bad');
      }
      return;
    }
    this.path.push([x, y]);
    this.hint = null;
    if (this.path.length === this.N * this.N) { this.solved = true; this.render(); return boardWin(this, 'Обход завершён! Конь побывал на всех клетках'); }
    this.render();
    this.status();
  };
  Tour.prototype.undo = function () {
    if (this.solved || this.path.length < 2) return;
    this.path.pop(); this.hint = null; this.render(); this.status();
  };
  Tour.prototype.reset = function () {
    if (this.solved) return;
    this.path = [this.start.slice()]; this.hint = null; this.render(); this.status();
  };
  Tour.prototype.solve = function () { // DFS with Warnsdorff ordering from the current path
    var self = this, total = this.N * this.N, v = this.visitedMap(), steps = 0;
    function dfs(x, y, n) {
      if (n === total) return [];
      if (++steps > 200000) return null;
      var ms = self.moves(x, y, v).sort(function (a, b) {
        return self.moves(a[0], a[1], v).length - self.moves(b[0], b[1], v).length;
      });
      for (var i = 0; i < ms.length; i++) {
        var k = self.key(ms[i][0], ms[i][1]);
        v[k] = true;
        var r = dfs(ms[i][0], ms[i][1], n + 1);
        v[k] = false;
        if (r) return [ms[i]].concat(r);
      }
      return null;
    }
    var cur = this.path[this.path.length - 1];
    return dfs(cur[0], cur[1], this.path.length);
  };
  Tour.prototype.showHint = function () {
    if (this.solved) return;
    var r = this.solve();
    if (r && r.length) { this.hint = this.key(r[0][0], r[0][1]); this.render(); setStatus('Попробуй прыгнуть сюда'); }
    else setStatus('Отсюда обход уже не закончить — вернись на пару ходов назад', 'bad');
  };

  // ---------- eight queens ----------
  function Queens(data) {
    this.data = data;
    this.color = data.color || 'w';
    this.el = $('board');
    var self = this;
    this.el.onclick = function (e) {
      var s = e.target.closest('.sq');
      if (s && !self.solved) self.tap(s.getAttribute('data-sq'));
    };
    this.reset();
  }
  function qAttack(a, b) {
    var fx = FILES.indexOf(a[0]) - FILES.indexOf(b[0]), ry = +a[1] - +b[1];
    return fx === 0 || ry === 0 || Math.abs(fx) === Math.abs(ry);
  }
  Queens.prototype.conflicts = function () {
    var q = this.q, bad = {};
    for (var i = 0; i < q.length; i++) for (var j = i + 1; j < q.length; j++)
      if (qAttack(q[i], q[j])) { bad[q[i]] = true; bad[q[j]] = true; }
    return bad;
  };
  Queens.prototype.render = function () {
    var self = this, bad = this.conflicts(), html = '';
    squaresOrder('w').forEach(function (sq) {
      var cls = ['sq', isLight(sq) ? 'l' : 'd'];
      if (bad[sq]) cls.push('check');
      if (self.hint === sq) cls.push('hint');
      html += '<div class="' + cls.join(' ') + '" data-sq="' + sq + '">' +
        (self.q.indexOf(sq) >= 0 ? pieceHTML(self.color, 'q') : '') + '</div>';
    });
    this.el.innerHTML = html;
  };
  Queens.prototype.status = function () {
    var nBad = Object.keys(this.conflicts()).length;
    setStatus('Ферзей: ' + this.q.length + ' из 8' + (nBad ? ' · подсвеченные бьют друг друга' : ''), nBad ? 'bad' : '');
  };
  Queens.prototype.tap = function (sq) {
    var i = this.q.indexOf(sq);
    this.hint = null;
    if (i >= 0) this.q.splice(i, 1);
    else if (this.q.length >= 8) { setStatus('Уже 8 ферзей — убери лишнего', 'bad'); return; }
    else this.q.push(sq);
    this.render();
    if (this.q.length === 8 && !Object.keys(this.conflicts()).length) return boardWin(this, 'Получилось! Ни один ферзь не бьёт другого');
    this.status();
  };
  Queens.prototype.reset = function () {
    if (this.solved) return;
    this.q = []; this.hint = null; this.render(); this.status();
  };
  Queens.prototype.complete = function (fixed) { // fill the free files so that all 8 queens are safe
    var placed = fixed.slice(), files = {};
    fixed.forEach(function (s) { files[s[0]] = true; });
    var free = FILES.split('').filter(function (f) { return !files[f]; });
    function go(i) {
      if (i === free.length) return true;
      for (var r = 1; r <= 8; r++) {
        var sq = free[i] + r;
        if (placed.every(function (p) { return !qAttack(p, sq); })) {
          placed.push(sq);
          if (go(i + 1)) return true;
          placed.pop();
        }
      }
      return false;
    }
    return go(0) ? placed.slice(fixed.length) : null;
  };
  Queens.prototype.showHint = function () {
    if (this.solved) return;
    var bad = Object.keys(this.conflicts());
    if (bad.length) { this.hint = bad[0]; this.render(); setStatus('Этот ферзь под боем — переставь его', 'bad'); return; }
    var add = this.complete(this.q);
    if (add && add.length) { this.hint = add[0]; this.render(); setStatus('Попробуй поставить ферзя сюда'); return; }
    for (var i = 0; i < this.q.length; i++) {
      var rest = this.q.slice(0, i).concat(this.q.slice(i + 1));
      if (this.complete(rest)) { this.hint = this.q[i]; this.render(); setStatus('С этим ферзём решения нет — убери его'); return; }
    }
  };

  // ---------- "what is wrong on this board?" ----------
  function Wrong(data) {
    this.data = data;
    this.pos = parseFen(data.fen);
    this.errors = data.errors;           // [{sq:[...], text:'...'}]
    this.el = $('board');
    var self = this;
    this.el.onclick = function (e) {
      var s = e.target.closest('.sq');
      if (s && !self.solved) self.tap(s.getAttribute('data-sq'));
    };
    this.reset();
  }
  Wrong.prototype.render = function () {
    var self = this, html = '', found = {};
    this.found.forEach(function (i) { self.errors[i].sq.forEach(function (s) { found[s] = true; }); });
    squaresOrder('w').forEach(function (sq) {
      var cls = ['sq', isLight(sq) ? 'l' : 'd'], p = self.pos[sq];
      if (found[sq]) cls.push('found');
      if (self.hint === sq) cls.push('hint');
      html += '<div class="' + cls.join(' ') + '" data-sq="' + sq + '">' + (p ? pieceHTML(p.c, p.t) : '') + '</div>';
    });
    this.el.innerHTML = html;
    var notes = $('notes');
    notes.innerHTML = '';
    this.found.forEach(function (i) {
      var li = document.createElement('li');
      li.textContent = self.errors[i].text;
      notes.appendChild(li);
    });
    notes.hidden = !this.found.length;
  };
  Wrong.prototype.tap = function (sq) {
    var idx = -1;
    this.errors.forEach(function (e, i) { if (e.sq.indexOf(sq) >= 0) idx = i; });
    if (idx >= 0 && this.found.indexOf(idx) < 0) {
      this.found.push(idx); this.hint = null; this.render();
      if (this.found.length === this.errors.length) return boardWin(this, 'Все ошибки найдены!');
      setStatus('Верно! Найдено ' + this.found.length + ' из ' + this.errors.length, 'good');
    } else if (idx < 0 && this.pos[sq]) {
      shakeSq(this.el.querySelector('[data-sq="' + sq + '"]'));
      setStatus('Здесь всё в порядке. Ищи дальше', 'bad');
    }
  };
  Wrong.prototype.reset = function () {
    if (this.solved) return;
    this.found = []; this.hint = null; this.render();
    setStatus('Найдено 0 из ' + this.errors.length);
  };
  Wrong.prototype.showHint = function () {
    if (this.solved) return;
    for (var i = 0; i < this.errors.length; i++) if (this.found.indexOf(i) < 0) {
      this.hint = this.errors[i].sq[0]; this.render(); setStatus('Присмотрись к этой фигуре'); return;
    }
  };

  // ---------- snow (Dec 24–25) ----------
  function letItSnow(shell) {
    if (shell.querySelector('.snow')) return;
    var s = '<div class="snow" aria-hidden="true">';
    for (var i = 0; i < 34; i++) {
      var size = 8 + Math.random() * 14;
      s += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;font-size:' + size.toFixed(0) + 'px;' +
        'animation-duration:' + (5 + Math.random() * 7).toFixed(1) + 's,' + (2 + Math.random() * 3).toFixed(1) + 's;' +
        'animation-delay:-' + (Math.random() * 12).toFixed(1) + 's,0s;opacity:' + (0.55 + Math.random() * 0.45).toFixed(2) + '">❄</i>';
    }
    shell.insertAdjacentHTML('beforeend', s + '</div>');
  }

  // ---------- page ----------
  function owned(day, solvedToday) {
    var s = loadFound();
    for (var d = 1; d < day; d++) if (s.indexOf(d) < 0) s.push(d); // earlier cards imply earlier days
    if (solvedToday && s.indexOf(day) < 0) s.push(day);
    if (!solvedToday) s = s.filter(function (d) { return d !== day; });
    return s;
  }

  function showLanding(msg) {
    $('landing').hidden = false;
    if (msg) { $('landingTitle').textContent = msg.title; $('landingText').textContent = msg.text; }
    var s = loadFound();
    if (s.length) renderCollection(s, null);
  }

  function showDay(d) {
    var pieces = SCHEDULE[d.day - 1];
    $('dayChip').hidden = false;
    $('dayChip').textContent = 'День ' + d.day + ' из ' + TOTAL;
    $('pieceTitle').textContent = d.title || ('Задача дня №' + d.day);
    var mode = d.mode || 'mate';
    var side = '';
    if (mode === 'mate') {
      var mateIn = '<b>мат в ' + d.n + (d.n === 1 ? ' ход' : ' хода') + '</b>';
      side = new Chess(d.fen).turn() === 'w' ? 'Ход белых' : 'Ход чёрных';
      $('prompt').innerHTML = side + '. ' + (d.promo ? 'Преврати пешку в <b>' + PROMO_NAME[d.promo] + '</b> и поставь ' + mateIn :
        d.strict ? 'Найди ход, который сделал Морфи: ' + mateIn : 'Поставь ' + mateIn) + '.';
    } else {
      $('prompt').innerHTML = d.prompt || '';
    }
    $('puzzle').hidden = false;
    $('foot').textContent = d.foot || '';
    if (d.snow) letItSnow(document.querySelector('.board-shell'));

    var alreadySolved = loadSolved().indexOf(d.day) >= 0;
    var pz = mode === 'tour' ? new Tour(d) : mode === 'queens' ? new Queens(d) : mode === 'wrong' ? new Wrong(d) : new Puzzle(d);
    $('btnHint').onclick = function () { pz.showHint(); };
    $('btnReset').onclick = function () { pz.reset(); };
    $('btnUndo').hidden = mode !== 'tour';
    $('btnUndo').onclick = function () { if (pz.undo) pz.undo(); };

    // Non-trivial days: explain the task first (until it has been solved once).
    if (d.task && !alreadySolved) {
      $('taskTitle').textContent = d.task.title || d.title || '';
      $('taskText').textContent = d.task.text;
      $('task').hidden = false;
      $('puzzle').hidden = true;
      $('collectionBox').classList.add('later');
      $('btnTask').onclick = function () {
        $('task').hidden = true;
        $('puzzle').hidden = false;
        $('collectionBox').classList.remove('later');
        window.scrollTo(0, 0);
      };
    }

    // Reward card. hunting = solved, piece still hidden somewhere (flat icon + clue + "Нашла!");
    // otherwise the piece is found: shown in its 3D look, collection and next quest below.
    function fillReward(hunting) {
      var many = pieces.length > 1;
      $('rewardPiece').innerHTML = pieces.map(function (p) { return flipHTML(p.c, p.t, hunting); }).join('');
      $('rewardLabel').textContent = many ? 'Сегодняшние фигуры' : 'Сегодняшняя фигура';
      $('rewardName').textContent = piecesName(pieces);
      $('huntText').textContent = (many ? 'Наши друзья — ' : 'Наш друг — ') + piecesName(pieces).toLowerCase() +
        (many ? ' — ждут тебя здесь:' : ' — ждёт тебя здесь:');
      $('clueText').textContent = d.clue;
      $('storyText').textContent = d.story || '';
      $('storyText').hidden = !d.story;
      $('reward').classList.toggle('hunting', hunting);
      $('reward').hidden = false;
    }
    function showHunt() {
      $('puzzle').hidden = true;
      $('collectionBox').hidden = true;
      $('nextWrap').hidden = true;
      fillReward(true);
      $('btnFound').onclick = found;
      window.scrollTo(0, 0);
    }
    function found() {
      saveFound(d.day);
      $('reward').classList.remove('hunting');
      [].forEach.call($('rewardPiece').querySelectorAll('.flipper'), function (f) { f.classList.add('flipped'); });
      setTimeout(function () {
        renderCollection(owned(d.day, true), d.day);
        showNext(d);
        $('collectionBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 1000);
    }
    function showFound() {
      fillReward(false);
      renderCollection(owned(d.day, true), null);
      showNext(d);
    }
    pz.onWin = function () {
      saveSolved(d.day);
      if (loadFound().indexOf(d.day) >= 0) return showFound(); // replayed an already found day
      setTimeout(showHunt, 1300); // let her see the mate first
    };

    if (alreadySolved && loadFound().indexOf(d.day) < 0) {
      showHunt(); // solved earlier, but the piece has not been found yet
    } else if (alreadySolved) {
      setStatus('Эта задача уже решена. Можно решить ещё раз', 'good');
      showFound();
    } else {
      if (mode === 'mate') setStatus(side + ', твой ход');
      // No collection under the board while solving: it appears after "Нашла!".
    }
    if (d.day === 1 && !introDone()) showIntro(d.welcome);
  }

  function introDone() {
    try { return localStorage.getItem('cq_intro_done') === '1'; } catch (e) { return false; }
  }

  // ---------- day 1: meet the pieces ----------
  var GLOSSARY = [
    { t: 'k', c: 'w', en: 'King', ru: 'Король',
      fact: '«Шах и мат» — от персидского «шах мат»: «король повержен».' },
    { t: 'q', c: 'b', en: 'Queen', ru: 'Ферзь',
      fact: 'Название — от персидского «ферзин», советник. Самой сильной фигурой стал только в XV веке.' },
    { t: 'r', c: 'w', en: 'Rook', ru: 'Ладья',
      fact: 'Rook — от персидского «рух», колесница. А у нас она стала лодкой.' },
    { t: 'b', c: 'b', en: 'Bishop', ru: 'Слон',
      fact: 'В древней индийской игре это был боевой слон. В Европе его сделали епископом.' },
    { t: 'n', c: 'w', en: 'Knight', ru: 'Конь',
      fact: 'Задачу обойти конём все 64 клетки, побывав на каждой по одному разу, решал ещё математик Эйлер.' },
    { t: 'p', c: 'b', en: 'Pawn', ru: 'Пешка',
      fact: 'И английское pawn, и русская «пешка» значат одно и то же — пеший солдат.' }
  ];

  function showIntro(welcome) {
    var rows = GLOSSARY, tray = $('tray'), list = $('glossary'), btn = $('btnIntro');
    list.innerHTML = rows.map(function (g, i) {
      return '<li style="animation-delay:' + (i * 0.08) + 's"><div class="slot" data-t="' + g.t + '"></div>' +
        '<div><div class="name">' + g.en + ' <span>(' + g.ru + ')</span></div>' +
        '<div class="fact">' + g.fact + '</div></div></li>';
    }).join('');
    // Shuffle the tiles so that no piece starts next to its own description order.
    var order = rows.slice();
    do {
      for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = order[i]; order[i] = order[j]; order[j] = x; }
    } while (order.some(function (g, i) { return g === rows[i]; }));
    tray.innerHTML = order.map(function (g) {
      return '<div class="tile" data-t="' + g.t + '" data-c="' + g.c + '">' + pieceHTML(g.c, g.t) + '</div>';
    }).join('');
    tray.hidden = false;

    var matched = 0, selected = null, drag = null, scrollTimer = null;
    // Hide everything else while the game is on; remember what was visible to restore it.
    var others = ['puzzle', 'reward', 'collectionBox', 'nextWrap'].filter(function (id) { return !$(id).hidden; });
    others.forEach(function (id) { $(id).hidden = true; });
    // Welcome screen first (text and optional picture from config), then the matching game.
    welcome = welcome || {};
    // First line is the big greeting, the rest is a normal paragraph.
    var wl = (welcome.text || 'Привет!').split('\n');
    $('welcomeText').textContent = wl[0];
    var wBody = document.createElement('p');
    wBody.className = 'welcome-body';
    wBody.textContent = wl.slice(1).join('\n').trim();
    if (wBody.textContent) $('welcomeText').after(wBody);
    if (welcome.image) {
      $('welcomeImg').innerHTML = '<img alt="" src="' + encodeURI(welcome.image) + '">';
      $('welcomeImg').hidden = false;
    }
    $('welcome').hidden = false;
    $('intro').hidden = true;
    $('btnWelcome').onclick = function () {
      $('welcome').hidden = true;
      $('intro').hidden = false;
      window.scrollTo(0, 0);
    };

    function slotAt(x, y) {
      var el = document.elementFromPoint(x, y);
      return el && el.closest ? el.closest('.slot') : null;
    }
    function clearOver() { [].forEach.call(list.querySelectorAll('.slot.over'), function (s) { s.classList.remove('over'); }); }
    function select(tile) {
      if (selected) selected.classList.remove('sel');
      selected = tile;
      if (tile) tile.classList.add('sel');
    }
    function place(tile, slot) {
      if (!slot || slot.classList.contains('ok')) return false;
      if (slot.getAttribute('data-t') !== tile.getAttribute('data-t')) {
        slot.classList.remove('bad'); void slot.offsetWidth; slot.classList.add('bad');
        setTimeout(function () { slot.classList.remove('bad'); }, 450);
        return false;
      }
      slot.innerHTML = pieceHTML(tile.getAttribute('data-c'), tile.getAttribute('data-t'));
      slot.classList.add('ok');
      if (selected === tile) select(null);
      tile.remove();
      matched++;
      if (matched === rows.length) {
        tray.hidden = true;
        $('introSub').textContent = 'Отлично! Вся команда в сборе.';
        btn.disabled = false;
        btn.textContent = 'К доске!';
        setTimeout(function () { btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 300);
      }
      return true;
    }
    function autoScroll(y) {
      clearInterval(scrollTimer);
      var edge = 70, dy = y > innerHeight - edge ? 9 : (y < edge ? -9 : 0);
      if (dy) scrollTimer = setInterval(function () { window.scrollBy(0, dy); }, 16);
    }

    tray.onpointerdown = function (e) {
      var tile = e.target.closest ? e.target.closest('.tile') : null;
      if (!tile) return;
      e.preventDefault();
      drag = { tile: tile, x: e.clientX, y: e.clientY, ghost: null };
    };
    window.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (!drag.ghost) {
        if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 6) return;
        drag.ghost = drag.tile.cloneNode(true);
        drag.ghost.classList.remove('sel');
        drag.ghost.classList.add('drag-tile');
        document.body.appendChild(drag.ghost);
        drag.tile.classList.add('lifted');
      }
      drag.ghost.style.left = e.clientX + 'px';
      drag.ghost.style.top = e.clientY + 'px';
      clearOver();
      var s = slotAt(e.clientX, e.clientY);
      if (s && !s.classList.contains('ok')) s.classList.add('over');
      autoScroll(e.clientY);
    });
    function endDrag(e) {
      if (!drag) return;
      var d = drag; drag = null;
      clearInterval(scrollTimer); clearOver();
      if (!d.ghost) { select(selected === d.tile ? null : d.tile); return; } // a tap selects
      d.ghost.remove();
      d.tile.classList.remove('lifted');
      if (e && e.type === 'pointerup') place(d.tile, slotAt(e.clientX, e.clientY));
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    list.onclick = function (e) {
      var slot = e.target.closest ? e.target.closest('.slot') : null;
      if (slot && selected) place(selected, slot);
    };

    btn.onclick = function () {
      if (btn.disabled) return;
      try { localStorage.setItem('cq_intro_done', '1'); } catch (e) { /* private mode */ }
      $('intro').hidden = true;
      others.forEach(function (id) { $(id).hidden = false; });
      window.scrollTo(0, 0);
    };
  }


  // ---------- next quest & date lock ----------
  function fmtOpens(dt) {
    return dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + ' в ' +
      ('0' + dt.getHours()).slice(-2) + ':' + ('0' + dt.getMinutes()).slice(-2);
  }

  function showNext(d) {
    var wrap = $('nextWrap'), btn = $('btnNext'), note = $('nextNote');
    wrap.hidden = false;
    btn.hidden = false;
    if (!d.next) {
      btn.textContent = 'Поздравляю! 🎉';
      btn.removeAttribute('href');
      btn.classList.add('congrats');
      note.textContent = 'Это была последняя задача. Комплект собран — с Новым годом!';
      return;
    }
    btn.textContent = 'Следующий квест →';
    btn.classList.remove('congrats');
    btn.href = '?k=' + encodeURIComponent(d.next) + (devMode() ? '&dev=1' : '');
    var nextOpen = new Date(new Date(d.opens).getTime() + 24 * 3600 * 1000);
    note.textContent = Date.now() < nextOpen.getTime() ? 'Откроется ' + fmtOpens(nextOpen) : '';
  }

  // Local testing: ?dev=1 skips the lock, but only on this computer.
  function devMode() {
    return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) &&
      new URLSearchParams(location.search).get('dev') === '1';
  }

  function isOpen(d) {
    if (!d.opens || devMode()) return true;
    return Date.now() >= new Date(d.opens).getTime();
  }

  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  function showLocked(d) {
    var opens = new Date(d.opens), pieces = SCHEDULE[d.day - 1];
    $('dayChip').hidden = false;
    $('dayChip').textContent = 'День ' + d.day + ' из ' + TOTAL;
    $('lockPiece').innerHTML = pieces.map(function (p) { return pieceHTML(p.c, p.t, 'mystery'); }).join('');
    $('lockTitle').textContent = 'Ещё рано!';
    $('lockText').textContent = 'Задача дня №' + d.day + ' откроется ' + fmtOpens(opens) + '.';
    $('locked').hidden = false;
    renderCollection(owned(d.day, false), null);

    function tick() {
      var left = Math.max(0, opens.getTime() - Date.now());
      if (left === 0) { location.reload(); return; }
      var s = Math.floor(left / 1000), days = Math.floor(s / 86400);
      var h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
      var pad = function (x) { return ('0' + x).slice(-2); };
      $('countdown').innerHTML = (days ? '<b>' + days + '</b> ' + plural(days, 'день', 'дня', 'дней') + ' ' : '') +
        '<b>' + pad(h) + ':' + pad(m) + ':' + pad(sec) + '</b>';
    }
    tick();
    setInterval(tick, 1000);
  }

  // Walk the chain of days from the given key (each day knows the next key) up to the first unfound one.
  function resumeKey(key) {
    var found = loadFound();
    for (var i = 0; i < TOTAL; i++) {
      var blob = (window.QUEST_DATA || {})[keyId(key)], d;
      if (!blob) break;
      try { d = decode(key, blob); } catch (e) { break; }
      if (found.indexOf(d.day) < 0 || !d.next) return key;
      key = d.next;
    }
    return key;
  }

  function init() {
    var key = (new URLSearchParams(location.search).get('k') || '').trim();
    if (!key) return showLanding();
    var blob = (window.QUEST_DATA || {})[keyId(key)];
    if (!blob) return showLanding({ title: 'Карточка не найдена', text: 'Похоже, QR-код считался неправильно. Попробуй отсканировать ещё раз.' });
    var d;
    try { d = decode(key, blob); } catch (e) { return showLanding({ title: 'Карточка не читается', text: 'Попробуй отсканировать QR-код ещё раз.' }); }
    // "Continue" card (?go=1, made from the day-1 key): jump to the first day whose piece is not found yet.
    // If that day has not opened yet, its page shows the countdown.
    if (new URLSearchParams(location.search).get('go') === '1') {
      var target = resumeKey(key);
      if (target !== key) {
        location.replace('?k=' + encodeURIComponent(target) + (devMode() ? '&dev=1' : ''));
        return;
      }
    }
    if (isOpen(d)) showDay(d); else showLocked(d);
  }

  if (typeof Chess === 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      showLanding({ title: 'Нет связи', text: 'Не удалось загрузить шахматный движок. Проверь интернет и обнови страницу.' });
    });
  } else {
    init();
  }
})();

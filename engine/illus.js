/* Flat, friendly spot illustrations (original), drawn as inline SVG on a 120x120 grid.
   ART.svg(name, opts) returns an <svg>; ART.forModule(course, id) picks the subject for a module. */
(function () {
  var P = {
    red: '#ff6b4a', redD: '#e2522f', green: '#5cc98a', greenD: '#3a9e66', yellow: '#ffc94d', yellowD: '#eea92a',
    blue: '#7c8cff', blueD: '#5a69e6', sky: '#62b2ff', pink: '#ff9eb5', cream: '#f6eddd', creamD: '#e2d3bb',
    tan: '#e9a866', tanD: '#cf8a48', purple: '#b391ff', purpleD: '#8f6ae8', ink: '#2a2420', limb: '#ece4d6'
  };
  /* tile tints per subject hue */
  var T = { red: 'rgb(255 107 74/.13)', green: 'rgb(92 201 138/.13)', yellow: 'rgb(255 201 77/.13)', blue: 'rgb(124 140 255/.15)', sky: 'rgb(98 178 255/.13)', pink: 'rgb(255 158 181/.13)', purple: 'rgb(179 145 255/.14)', tan: 'rgb(233 168 102/.13)' };

  function face(x, y, s, eye) {
    s = s || 1; eye = eye || P.ink;
    return '<g class="fc"><circle cx="' + (x - 5 * s) + '" cy="' + y + '" r="' + 1.9 * s + '" fill="' + eye + '"/><circle cx="' + (x + 5 * s) + '" cy="' + y + '" r="' + 1.9 * s + '" fill="' + eye + '"/>' +
      '<path d="M' + (x - 3 * s) + ' ' + (y + 3.6 * s) + 'Q' + x + ' ' + (y + 6.8 * s) + ' ' + (x + 3 * s) + ' ' + (y + 3.6 * s) + '" fill="none" stroke="' + eye + '" stroke-width="' + 1.6 * s + '" stroke-linecap="round"/>' +
      '<circle cx="' + (x - 9 * s) + '" cy="' + (y + 3.5 * s) + '" r="' + 2.3 * s + '" fill="' + P.pink + '" opacity=".75"/><circle cx="' + (x + 9 * s) + '" cy="' + (y + 3.5 * s) + '" r="' + 2.3 * s + '" fill="' + P.pink + '" opacity=".75"/></g>';
  }
  function spark(x, y, r, c) { return '<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + c + '"/>'; }
  function dot(x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'; }
  function line(d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + (c || P.limb) + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function rect(x, y, w, h, r, c, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="' + c + '"' + (extra || '') + '/>'; }
  function shine(x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + Math.min(w, h) / 2 + '" fill="#fff" opacity=".35"/>'; }
  function legs(x1, x2, y, len) { len = len || 12; return line('M' + x1 + ' ' + y + 'l-2 ' + len) + line('M' + x2 + ' ' + y + 'l2 ' + len) + '<ellipse cx="' + (x1 - 4) + '" cy="' + (y + len + 1) + '" rx="4.5" ry="2.6" fill="' + P.red + '"/><ellipse cx="' + (x2 + 4) + '" cy="' + (y + len + 1) + '" rx="4.5" ry="2.6" fill="' + P.red + '"/>'; }
  function gear(cx, cy, r, n, c) {
    var d = '', i, a, k = Math.PI / n;
    for (i = 0; i < n * 2; i++) { a = i * k - Math.PI / 2; var rr = i % 2 ? r : r * 1.2, a1 = a - k * 0.42, a2 = a + k * 0.42; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a1)).toFixed(1) + ' ' + (cy + rr * Math.sin(a1)).toFixed(1) + 'L' + (cx + rr * Math.cos(a2)).toFixed(1) + ' ' + (cy + rr * Math.sin(a2)).toFixed(1); }
    return '<path d="' + d + 'Z" fill="' + c + '" stroke="' + c + '" stroke-width="3" stroke-linejoin="round"/>';
  }

  /* subjects: [tile hue, body] */
  var S = {
    chip: ['blue', function () {
      var pins = '', i; for (i = 0; i < 4; i++) { pins += rect(28, 44 + i * 10, 8, 4, 2, P.creamD) + rect(84, 44 + i * 10, 8, 4, 2, P.creamD) + rect(44 + i * 10, 28, 4, 8, 2, P.creamD); }
      return pins + line('M36 66 L24 56') + line('M84 66 L97 54') + legs(50, 70, 86) + rect(34, 34, 52, 52, 10, P.blue) + rect(42, 42, 36, 36, 6, P.blueD) + shine(38, 38, 14, 4) + face(60, 58, 1, P.cream) + spark(20, 26, 6, P.yellow) + dot(100, 92, 3, P.green);
    }],
    terminal: ['sky', function () {
      return legs(48, 72, 84) + rect(24, 30, 72, 56, 10, P.sky) + rect(24, 30, 72, 14, 10, P.blueD) + rect(24, 38, 72, 6, 0, P.blueD) + dot(33, 37, 2.4, P.red) + dot(41, 37, 2.4, P.yellow) + dot(49, 37, 2.4, P.green) +
        rect(31, 49, 58, 30, 5, P.ink) + line('M38 57 l6 5 -6 5', P.green, 3) + line('M50 68 h10', P.green, 3) + face(74, 62, .7, P.cream) + spark(102, 22, 6, P.yellow) + dot(16, 92, 3, P.pink);
    }],
    gate: ['green', function () {
      return line('M14 50 H34', P.limb, 4) + line('M14 74 H34', P.limb, 4) + line('M82 62 H100', P.limb, 4) + dot(103, 62, 5, P.yellow) + dot(14, 50, 3.5, P.yellow) + dot(14, 74, 3.5, P.creamD) +
        '<path d="M32 36 H56 A26 26 0 0 1 56 88 H32 Z" fill="' + P.green + '"/>' + shine(38, 42, 16, 4) + face(54, 60, 1) + spark(98, 28, 6, P.yellow) + dot(28, 100, 3, P.blue);
    }],
    toggle: ['purple', function () {
      return line('M22 34 h12 v-12 h14 v12 h14 v-12 h14 v12 h14', P.yellow, 3.5) + rect(24, 50, 72, 34, 17, P.purple) + shine(32, 55, 18, 4) + '<circle cx="77" cy="67" r="14" fill="' + P.cream + '"/>' + face(77, 65, .8) + dot(40, 67, 4, P.purpleD) + spark(18, 92, 5, P.green) + dot(104, 96, 3, P.red);
    }],
    binary: ['red', function () {
      var t = function (x, c, ch, rot) { return '<g transform="rotate(' + rot + ' ' + (x + 12) + ' 60)">' + rect(x, 44, 24, 32, 6, c) + '<text x="' + (x + 12) + '" y="68" text-anchor="middle" font-family="ui-sans-serif,system-ui" font-weight="800" font-size="20" fill="' + P.ink + '">' + ch + '</text></g>'; };
      return t(18, P.red, '1', -8) + t(48, P.yellow, '0', 0) + t(78, P.green, '1', 8) + legs(54, 66, 76, 10) + spark(60, 26, 7, P.sky) + dot(22, 96, 3, P.blue) + dot(100, 30, 3, P.pink);
    }],
    balloon: ['red', function () {
      return line('M60 82 C54 90 66 96 60 106', P.limb, 2.5) + '<ellipse cx="60" cy="50" rx="25" ry="29" fill="' + P.red + '"/><path d="M55 79 L65 79 L60 85 Z" fill="' + P.redD + '"/>' + shine(44, 34, 6, 14) + face(60, 52, 1) +
        '<ellipse cx="94" cy="36" rx="9" ry="11" fill="' + P.yellow + '"/>' + line('M94 47 v12', P.limb, 2) + spark(22, 30, 6, P.sky) + dot(26, 92, 3, P.green);
    }],
    gears: ['yellow', function () {
      return gear(84, 40, 14, 8, P.blue) + dot(84, 40, 5, P.blueD) + gear(54, 66, 24, 10, P.yellow) + dot(54, 66, 15, P.yellowD) + face(54, 64, .95) + spark(22, 28, 6, P.green) + dot(98, 92, 3.5, P.red);
    }],
    pipe: ['sky', function () {
      return rect(14, 80, 92, 10, 5, P.creamD) + dot(24, 85, 3, P.tanD) + dot(60, 85, 3, P.tanD) + dot(96, 85, 3, P.tanD) +
        rect(18, 56, 22, 22, 5, P.red) + rect(49, 48, 24, 30, 6, P.sky) + rect(82, 56, 22, 22, 5, P.green) + face(61, 62, .7) + line('M30 40 q30 -18 60 0', P.yellow, 3) + line('M84 34 l6 6 -8 3', P.yellow, 3) + spark(20, 24, 5, P.purple);
    }],
    fork: ['green', function () {
      return rect(57, 40, 7, 62, 3, P.creamD) + '<path d="M60 30 H92 L102 40 L92 50 H60 Z" fill="' + P.green + '"/><path d="M62 56 H30 L20 66 L30 76 H62 Z" fill="' + P.red + '"/>' + face(80, 38, .75) + dot(38, 66, 2.5, P.cream) + dot(46, 66, 2.5, P.cream) +
        '<ellipse cx="60" cy="103" rx="16" ry="4" fill="' + P.greenD + '" opacity=".6"/>' + spark(22, 30, 6, P.yellow) + dot(100, 88, 3, P.blue);
    }],
    cache: ['green', function () {
      var c = '', i; for (i = 0; i < 9; i++) c += rect(26 + i * 8, 78, 4, 7, 1, P.yellow);
      return legs(46, 74, 85, 10) + rect(20, 42, 80, 40, 6, P.green) + c + rect(28, 50, 16, 20, 3, P.greenD) + rect(76, 50, 16, 20, 3, P.greenD) + rect(50, 48, 20, 24, 4, P.cream) + face(60, 58, .75) + shine(24, 45, 20, 3) + spark(100, 28, 6, P.yellow) + dot(18, 30, 3, P.pink);
    }],
    pages: ['blue', function () {
      return '<g transform="rotate(-10 60 60)">' + rect(30, 28, 50, 64, 6, P.blue) + '</g><g transform="rotate(6 60 60)">' + rect(36, 28, 50, 64, 6, P.sky) + '</g>' +
        '<path d="M34 30 H74 L86 42 V92 a6 6 0 0 1 -6 6 H40 a6 6 0 0 1 -6 -6 V36 a6 6 0 0 1 6 -6Z" fill="' + P.cream + '"/><path d="M74 30 V42 H86 Z" fill="' + P.creamD + '"/>' +
        line('M44 74 h28', P.creamD, 3) + line('M44 82 h20', P.creamD, 3) + face(60, 56, .9) + spark(100, 24, 6, P.yellow) + dot(18, 96, 3, P.red);
    }],
    cores: ['purple', function () {
      var c = function (x, y, col, f) { return rect(x, y, 30, 30, 7, col) + (f ? face(x + 15, y + 13, .55) : dot(x + 10, y + 14, 2, P.ink) + dot(x + 20, y + 14, 2, P.ink)); };
      return line('M45 60 H75 M60 45 V75', P.limb, 3) + c(26, 26, P.purple, 1) + c(64, 26, P.yellow) + c(26, 64, P.green) + c(64, 64, P.red, 1) + spark(106, 106, 5, P.sky) + spark(14, 14, 5, P.pink);
    }],
    rocket: ['red', function () {
      return '<g transform="rotate(35 60 60)"><path d="M52 82 Q60 108 68 82 Z" fill="' + P.yellow + '"/><path d="M48 66 L34 86 L50 82 Z" fill="' + P.red + '"/><path d="M72 66 L86 86 L70 82 Z" fill="' + P.red + '"/>' +
        '<path d="M60 18 C76 32 78 58 72 84 H48 C42 58 44 32 60 18 Z" fill="' + P.cream + '"/><circle cx="60" cy="50" r="10" fill="' + P.sky + '" stroke="' + P.creamD + '" stroke-width="3"/>' + face(60, 49, .55) + '</g>' +
        spark(22, 26, 6, P.yellow) + dot(100, 96, 3, P.blue) + dot(28, 96, 2.5, P.green);
    }],
    heap: ['yellow', function () {
      return line('M60 36 L42 62 M60 36 L78 62 M42 62 L30 88 M42 62 L52 88 M78 62 L70 88 M78 62 L90 88', P.limb, 2.5) +
        dot(30, 88, 8, P.green) + dot(52, 88, 8, P.sky) + dot(70, 88, 8, P.pink) + dot(90, 88, 8, P.purple) + dot(42, 62, 10, P.yellow) + dot(78, 62, 10, P.yellow) + dot(60, 36, 13, P.red) + face(60, 35, .75) + spark(98, 24, 6, P.yellow) + dot(18, 36, 3, P.blue);
    }],
    bars: ['blue', function () {
      return rect(14, 92, 92, 4, 2, P.creamD) + rect(20, 70, 14, 22, 4, P.sky) + rect(40, 60, 14, 32, 4, P.blue) + rect(60, 48, 14, 44, 4, P.green) + rect(80, 34, 16, 58, 4, P.yellow) + face(88, 46, .55) +
        line('M24 40 q14 -16 32 -12', P.limb, 3) + line('M52 22 l5 6 -7 3', P.limb, 3) + spark(18, 22, 5, P.red);
    }],
    tree: ['green', function () {
      return line('M60 34 L38 62 M60 34 L82 62 M38 62 L26 88 M38 62 L50 88 M82 62 L94 88', P.limb, 2.5) +
        dot(26, 88, 7, P.red) + dot(50, 88, 7, P.pink) + dot(94, 88, 7, P.yellow) + dot(38, 62, 10, P.sky) + dot(82, 62, 10, P.blue) + dot(60, 34, 13, P.green) + face(60, 33, .75) + spark(98, 24, 6, P.yellow) + dot(78, 98, 3, P.purple);
    }],
    layers: ['purple', function () {
      var n = function (x, y, c) { return rect(x - 7, y - 7, 14, 14, 4, c); };
      return line('M20 34 H100', P.limb, 2.5) + line('M20 60 H100', P.limb, 2.5) + line('M20 86 H100', P.limb, 2.5) +
        n(20, 34, P.purple) + n(100, 34, P.purple) + n(20, 60, P.sky) + n(60, 60, P.sky) + n(100, 60, P.sky) + n(20, 86, P.green) + n(40, 86, P.green) + n(60, 86, P.green) + n(80, 86, P.green) + n(100, 86, P.green) +
        rect(48, 22, 24, 24, 7, P.yellow) + face(60, 32, .6) + spark(104, 106, 5, P.red);
    }],
    key: ['yellow', function () {
      return rect(52, 54, 50, 12, 4, P.yellow) + rect(80, 64, 8, 14, 2, P.yellow) + rect(92, 64, 8, 10, 2, P.yellow) + '<circle cx="40" cy="60" r="22" fill="' + P.yellow + '"/><circle cx="40" cy="60" r="22" fill="none" stroke="' + P.yellowD + '" stroke-width="4"/>' +
        shine(28, 44, 10, 4) + face(40, 60, .9) + spark(96, 28, 6, P.sky) + dot(26, 98, 3, P.red);
    }],
    hash: ['purple', function () {
      var g = '', cols = [P.purple, 0, P.yellow, 0, P.green, 0, P.sky, P.red, 0], i;
      for (i = 0; i < 9; i++) g += rect(26 + (i % 3) * 24, 26 + Math.floor(i / 3) * 24, 20, 20, 5, cols[i] || 'rgb(236 228 214/.16)');
      return g + face(84, 84, .55) + spark(14, 18, 5, P.yellow) + dot(106, 22, 3, P.pink);
    }],
    range: ['sky', function () {
      return rect(30, 30, 56, 48, 8, 'rgb(98 178 255/.22)', ' stroke="' + P.sky + '" stroke-width="2.5" stroke-dasharray="6 5"') +
        dot(42, 44, 5, P.yellow) + dot(70, 40, 5, P.green) + dot(52, 66, 5, P.red) + dot(18, 92, 4, P.creamD) + dot(98, 24, 4, P.creamD) + dot(100, 88, 4, P.creamD) + dot(26, 20, 4, P.creamD) +
        '<circle cx="72" cy="64" r="11" fill="' + P.purple + '"/>' + face(72, 63, .6) + spark(94, 104, 5, P.yellow);
    }],
    lens: ['sky', function () {
      return line('M70 70 L94 94', P.red, 10) + '<circle cx="52" cy="52" r="26" fill="' + P.sky + '" stroke="' + P.cream + '" stroke-width="6"/>' + shine(36, 38, 12, 4) + face(52, 56, .95) +
        rect(20, 94, 10, 6, 2, P.creamD) + rect(34, 94, 10, 6, 2, P.yellow) + rect(48, 94, 10, 6, 2, P.creamD) + spark(100, 26, 6, P.yellow);
    }],
    box: ['tan', function () {
      return '<path d="M30 48 L60 38 L90 48 L60 58 Z" fill="' + P.tanD + '"/>' + rect(30, 48, 60, 44, 4, P.tan) + rect(56, 48, 8, 16, 1, P.creamD) + face(60, 74, .9) +
        line('M10 70 h12 M16 64 l6 6 -6 6', P.yellow, 3.5) + line('M110 70 h-12 M104 64 l-6 6 6 6', P.yellow, 3.5) + spark(96, 26, 6, P.sky) + dot(24, 28, 3, P.green);
    }],
    disk: ['blue', function () {
      return rect(32, 36, 56, 52, 0, P.blue) + '<ellipse cx="60" cy="88" rx="28" ry="10" fill="' + P.blue + '"/>' + line('M32 54 q28 14 56 0', P.blueD, 3) + line('M32 70 q28 14 56 0', P.blueD, 3) +
        '<ellipse cx="60" cy="36" rx="28" ry="10" fill="' + P.sky + '"/>' + face(60, 60, .85, P.cream) + spark(100, 24, 6, P.yellow) + dot(20, 98, 3, P.red) + dot(16, 30, 2.5, P.green);
    }],
    bolt: ['yellow', function () {
      return '<path d="M66 16 L32 66 H56 L48 104 L88 48 H62 Z" fill="' + P.yellow + '" stroke="' + P.yellowD + '" stroke-width="3" stroke-linejoin="round"/>' + face(60, 56, .8) + spark(24, 28, 6, P.red) + spark(98, 88, 5, P.sky) + dot(96, 26, 3, P.green);
    }],
    cards: ['green', function () {
      return '<g transform="rotate(-12 60 60)">' + rect(26, 32, 50, 64, 8, P.green) + '</g><g transform="rotate(8 60 60)">' + rect(42, 26, 50, 64, 8, P.cream) + '</g>' + face(68, 52, .9) +
        line('M60 76 q8 6 16 0', P.creamD, 3) + line('M20 22 a14 14 0 0 1 22 -4', P.yellow, 3) + line('M38 12 l4 6 -7 2', P.yellow, 3) + dot(100, 100, 3, P.red);
    }],
    notebook: ['blue', function () {
      var r = '', i; for (i = 0; i < 5; i++) r += rect(26, 34 + i * 12, 10, 4, 2, P.creamD);
      return rect(30, 26, 54, 72, 8, P.blue) + rect(40, 32, 40, 60, 4, P.cream) + r + line('M48 70 h22 M48 78 h16', P.creamD, 3) + face(60, 50, .8) +
        '<g transform="rotate(35 92 60)">' + rect(88, 30, 9, 50, 3, P.red) + '<path d="M88 80 L92.5 90 L97 80Z" fill="' + P.cream + '"/>' + rect(88, 30, 9, 8, 3, P.pink) + '</g>' + spark(18, 20, 5, P.yellow);
    }],
    flask: ['green', function () {
      return '<path d="M50 22 H70 V46 L92 92 a6 6 0 0 1 -5 8 H33 a6 6 0 0 1 -5 -8 L50 46 Z" fill="' + P.cream + '"/><path d="M41 66 H79 L92 92 a6 6 0 0 1 -5 8 H33 a6 6 0 0 1 -5 -8 Z" fill="' + P.green + '"/>' +
        rect(46, 18, 28, 8, 4, P.creamD) + face(60, 80, .85) + dot(68, 58, 3, P.green) + dot(62, 48, 2.2, P.green) + dot(72, 34, 3.5, P.sky) + dot(80, 22, 2.5, P.sky) + spark(22, 30, 6, P.yellow) + dot(100, 60, 3, P.pink);
    }],
    stopwatch: ['red', function () {
      return rect(53, 18, 14, 10, 3, P.red) + rect(80, 30, 10, 8, 3, P.redD, ' transform="rotate(40 85 34)"') + '<circle cx="60" cy="66" r="32" fill="' + P.red + '"/><circle cx="60" cy="66" r="25" fill="' + P.cream + '"/>' +
        line('M60 66 V48', P.ink, 3) + line('M60 66 L70 72', P.ink, 3) + dot(60, 66, 3, P.ink) + face(60, 80, .55) + spark(20, 30, 6, P.yellow) + dot(102, 96, 3, P.blue);
    }],
    bulb: ['yellow', function () {
      return line('M60 10 v8 M30 22 l6 6 M90 22 l-6 6 M18 50 h8 M102 50 h-8', P.yellow, 3.5) + '<circle cx="60" cy="52" r="24" fill="' + P.yellow + '"/><path d="M48 70 H72 V78 H48 Z" fill="' + P.yellow + '"/>' +
        rect(47, 78, 26, 7, 3, P.creamD) + rect(49, 86, 22, 7, 3, P.creamD) + rect(54, 93, 12, 6, 3, P.tanD) + shine(44, 36, 6, 12) + face(60, 54, .95) + dot(22, 92, 3, P.blue) + spark(100, 92, 5, P.green);
    }],
    sticky: ['pink', function () {
      return '<g transform="rotate(-6 60 60)"><path d="M28 26 H92 V76 L74 94 H28 Z" fill="' + P.yellow + '"/><path d="M92 76 L74 94 V76 Z" fill="' + P.yellowD + '"/>' + line('M38 60 h36 M38 70 h26', P.yellowD, 3) + face(60, 44, .85) + '</g>' +
        dot(60, 26, 6, P.red) + spark(102, 22, 5, P.sky) + dot(20, 98, 3, P.green);
    }],
    calendar: ['red', function () {
      var g = '', i; for (i = 0; i < 8; i++) g += rect(34 + (i % 4) * 14, 58 + Math.floor(i / 4) * 14, 9, 9, 2, i === 6 ? P.green : P.creamD);
      return rect(26, 30, 68, 66, 8, P.cream) + rect(26, 30, 68, 20, 8, P.red) + rect(26, 42, 68, 8, 0, P.red) + rect(40, 22, 6, 14, 3, P.ink) + rect(74, 22, 6, 14, 3, P.ink) + g + face(60, 40, .6, P.cream) + spark(104, 100, 5, P.yellow) + dot(16, 22, 3, P.blue);
    }],
    trophy: ['yellow', function () {
      return line('M38 40 h-8 a10 10 0 0 0 10 18 M82 40 h8 a10 10 0 0 1 -10 18', P.yellowD, 5) + '<path d="M36 30 H84 V48 a24 24 0 0 1 -48 0 Z" fill="' + P.yellow + '"/>' + rect(55, 70, 10, 12, 0, P.yellowD) + rect(42, 82, 36, 10, 4, P.tan) + face(60, 46, .9) +
        spark(20, 24, 7, P.red) + spark(100, 22, 6, P.sky) + spark(98, 86, 4, P.green) + dot(22, 90, 3, P.purple);
    }],
    books: ['blue', function () {
      return rect(22, 80, 76, 14, 4, P.red) + rect(28, 66, 66, 14, 4, P.green) + rect(26, 52, 70, 14, 4, P.blue) + line('M30 87 h40 M36 73 h30', P.cream, 2.5) +
        '<g transform="rotate(-8 60 38)">' + rect(36, 26, 48, 26, 5, P.yellow) + '</g>' + face(60, 38, .75) + spark(102, 30, 6, P.yellow) + dot(16, 40, 3, P.pink);
    }]
  };
  var MOD = {
    '240': { m01: 'rocket', m02: 'heap', m03: 'bars', m04: 'tree', m05: 'layers', m06: 'key', m07: 'hash', m08: 'range', m09: 'lens', m10: 'box', m11: 'disk' },
    '251': { m01: 'terminal', m02: 'gate', t4: 'toggle', m03: 'toggle', m04: 'binary', m05: 'balloon', m06: 'gears', m07: 'pipe', m08: 'fork', m09: 'cache', m10: 'pages', m11: 'cores' }
  };
  function svg(name, o) {
    o = o || {}; var s = S[name] || S.books;
    return '<svg class="ill" viewBox="0 0 120 120" role="img" aria-hidden="true"' + (o.size ? ' width="' + o.size + '" height="' + o.size + '"' : '') + '>' + s[1]() + '</svg>';
  }
  function tile(name, cls) { var s = S[name] || S.books; return '<span class="art ' + (cls || '') + '">' + svg(name) + '</span>'; }
  function forModule(course, id) { var m = MOD[String(course || '').replace(/\D/g, '')] || {}; return m[id] || 'books'; }
  /* hero: a small cast of subjects on one stage */
  function hero(main) {
    var g = function (n, x, y, s, r) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (r || 0) + ' 60 60) scale(' + s + ')">' + S[n][1]() + '</g>'; };
    return '<svg class="ill hero-art" viewBox="0 0 300 200" aria-hidden="true">' +
      
      g('bulb', 10, 18, .62, -10) + g('stopwatch', 206, 96, .66, 10) + g(main || 'chip', 92, 26, 1.25) + g('cards', 214, 4, .58, 8) + g(main === 'books' ? 'bolt' : 'books', 4, 104, .7, 0) +
      spark(262, 176, 6, P.green) + spark(30, 10, 5, P.red) + '</svg>';
  }
  window.ART = { svg: svg, tile: tile, forModule: forModule, hero: hero, names: Object.keys(S) };
})();

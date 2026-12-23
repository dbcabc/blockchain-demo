/*
 * Six old ways to hide or encode a word, all fed by the same input.
 * Each method returns one output per letter; `order` says where each letter ends up when
 * the method shuffles them. The current letter is followed through every drawing.
 */
(function() {
  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', SIZE = 8;
  var MORSE = '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..'.split(' ');
  var KEYWORD = 'CLE';

  function at(c) { return ABC.indexOf(c); }
  function letter(n) { return ABC[(n % 26 + 26) % 26]; }

  // Enigma I: rotors I, II, III, reflector B, start position AAA, no plugboard
  var ROTORS = ['EKMFLGDQVZNTOWYHXUSPAIBRCJ', 'AJDKSIRUXBLHWTMCQGZNPYFVOE', 'BDFHJLCPRTXVZNYEIWGAKMUSQO'];
  var NOTCH = ['Q', 'E', 'V'], REFLECTOR = 'YRUHQSLDPXNGOKMIEBFZCWVJAT';
  function enigma(word) {
    var pos = [0, 0, 0];
    return word.split('').map(function(c) {
      if (letter(pos[1]) === NOTCH[1]) { pos[0]++; pos[1]++; }
      else if (letter(pos[2]) === NOTCH[2]) pos[1]++;
      pos[2]++;
      var n = at(c), i;
      for (i = 2; i >= 0; i--) n = at(letter(at(ROTORS[i][(n + pos[i]) % 26]) - pos[i]));
      n = at(REFLECTOR[n]);
      for (i = 0; i < 3; i++) n = at(letter(ROTORS[i].indexOf(letter(n + pos[i])) - pos[i]));
      return {out: letter(n), pos: pos.map(letter)};
    });
  }

  function svg(content) { return '<svg viewBox="0 0 300 170" aria-hidden="true">' + content + '</svg>'; }
  function label(x, y, words, cls) { return '<text class="ch-text ' + (cls || '') + '" x="' + x + '" y="' + y + '" text-anchor="middle">' + words + '</text>'; }
  function mark(on, name) { return name + (on ? ' ch-on' : ''); }

  function disc(radius, turn, cls, current) {
    var out = '';
    for (var i = 0; i < 26; i++) {
      var a = ((i - turn) * 360 / 26 - 90) * Math.PI / 180;
      out += '<text class="' + mark(ABC[i] === current, 'ch-disc ' + cls) + '" x="' + (150 + radius * Math.cos(a)) + '" y="' + (85 + radius * Math.sin(a) + 3.5) + '" text-anchor="middle">' + ABC[i] + '</text>';
    }
    return out;
  }

  var METHODS = {
    // the word is written along the stick, over two rows; unrolled, the strip reads column by column
    scytale: {
      encode: function(word) { while (word.length % 2) word += 'X'; return word.split(''); },
      order: function(n) { var half = Math.ceil(n / 2), o = []; for (var i = 0; i < half; i++) o.push(i, i + half); return o; },
      draw: function(word, out, i) {
        var half = out.length / 2, w = 200 / half, s = '<rect class="sm-line" x="14" y="62" width="272" height="50" rx="25" fill="#c98b4e"/>';
        for (var c = 0; c < half; c++) {
          var x = 50 + c * w;
          s += '<path class="sm-line" fill="#fdfbf3" d="M' + (x + 8) + ' 56 H' + (x + w + 4) + ' L' + (x + w - 8) + ' 118 H' + (x - 4) + ' Z"/>' +
            label(x + w / 2 + 2, 82, out[c], mark(c === i, '')) + label(x + w / 2 - 2, 107, out[c + half], mark(c + half === i, ''));
        }
        return s + '<path class="sm-line" fill="none" d="M' + (46 + 200) + ' 118 q 10 26 34 30"/>';
      }
    },
    polybe: {
      encode: function(word) { return word.split('').map(function(c) { var n = 'ABCDEFGHIKLMNOPQRSTUVWXYZ'.indexOf(c === 'J' ? 'I' : c); return '' + (Math.floor(n / 5) + 1) + (n % 5 + 1); }); },
      draw: function(word, out, i) {
        var s = '', r = +out[i][0], c = +out[i][1];
        for (var n = 0; n < 25; n++) {
          var row = Math.floor(n / 5) + 1, col = n % 5 + 1, hit = row === r && col === c;
          s += '<rect x="' + (72 + col * 28) + '" y="' + (-2 + row * 27) + '" width="28" height="27" class="ch-cell' + (hit ? ' ch-hit' : row === r || col === c ? ' ch-line' : '') + '"/>' +
            label(86 + col * 28, 17 + row * 27, 'ABCDEFGHIKLMNOPQRSTUVWXYZ'[n]);
        }
        for (n = 1; n < 6; n++) s += label(86 + n * 28, 16, n, mark(n === c, 'ch-num')) + label(88, 17 + n * 27, n, mark(n === r, 'ch-num'));
        return s;
      }
    },
    cesar: {
      encode: function(word) { return word.split('').map(function(c) { return letter(at(c) + 3); }); },
      draw: function(word, out, i) {
        return '<circle class="sm-line" cx="150" cy="85" r="80" fill="#fff"/><circle class="sm-line" cx="150" cy="85" r="59" fill="#ddcaff"/>' +
          disc(69, 0, '', word[i]) + disc(49, 3, '', out[i]) + label(150, 92, word[i] + ' → ' + out[i], 'ch-big');
      }
    },
    vigenere: {
      encode: function(word) { return word.split('').map(function(c, i) { return letter(at(c) + at(KEYWORD[i % 3])); }); },
      draw: function(word, out, i) {
        var w = 260 / Math.max(word.length, 5), s = '', x0 = 150 - word.length * w / 2;
        [word.split(''), word.split('').map(function(c, n) { return KEYWORD[n % 3]; }), out].forEach(function(row, r) {
          row.forEach(function(c, n) {
            s += '<rect class="ch-cell' + (n === i ? ' ch-hit' : r === 1 ? ' ch-key' : '') + '" x="' + (x0 + n * w + 2) + '" y="' + (22 + r * 48) + '" width="' + (w - 4) + '" height="32" rx="4"/>' + label(x0 + (n + 0.5) * w, 44 + r * 48, c);
          });
        });
        return s + label(150, 67, '+', 'ch-num') + label(150, 115, '=', 'ch-num');
      }
    },
    morse: {
      encode: function(word) { return word.split('').map(function(c) { return MORSE[at(c)].replace(/\./g, '•').replace(/-/g, '–'); }); },
      draw: function(word, out, i) {
        var s = '', x = 0;
        out[i].split('').forEach(function(m) { var w = m === '•' ? 16 : 44; s += '<rect class="ch-beep" x="' + x + '" width="' + w + '" height="16" rx="8" style="animation-delay:' + x * 6 + 'ms"/>'; x += w + 10; });
        return '<path class="sm-line" fill="#fff" d="M40 128 H200 V140 H40 Z"/><path class="sm-line" fill="#c98b4e" d="M60 112 L190 100 L192 108 L62 120 Z"/><circle class="sm-line" cx="196" cy="94" r="12" fill="#070037"/><rect class="sm-line" x="112" y="108" width="14" height="20" fill="#ffe45c"/>' +
          '<path class="sm-line" fill="none" d="M40 134 C14 134 20 90 8 84"/>' + label(256, 122, word[i], 'ch-huge') + '<g transform="translate(' + (150 - (x - 10) / 2) + ' 34)">' + s + '</g>';
      }
    },
    enigma: {
      encode: function(word) { return enigma(word).map(function(e) { return e.out; }); },
      draw: function(word, out, i) {
        var pos = enigma(word)[i].pos, s = '<rect class="sm-line" x="30" y="8" width="240" height="154" rx="8" fill="#c98b4e"/><rect class="sm-line" x="42" y="18" width="216" height="134" rx="4" fill="#3a3557"/>';
        pos.forEach(function(p, n) { s += '<rect class="sm-line" x="' + (92 + n * 42) + '" y="26" width="32" height="34" rx="4" fill="#fff"/>' + label(108 + n * 42, 50, p); });
        ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'].forEach(function(row, r) {
          row.split('').forEach(function(c, n) {
            var x = 150 + (n - (row.length - 1) / 2) * 23, y = 80 + r * 26;
            s += '<circle cx="' + x + '" cy="' + y + '" r="10" class="ch-lamp' + (c === out[i] ? ' ch-lit' : '') + '"/>' + '<text class="ch-disc" x="' + x + '" y="' + (y + 3.5) + '" text-anchor="middle">' + c + '</text>';
          });
        });
        return s;
      }
    }
  };

  window.setupHistory = function(section) {
    var $input = $(section).find('.ch-input'), word, current = 0, visible = true;
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function render() {
      $(section).find('.ch-card').each(function() {
        var method = METHODS[$(this).data('method')], out = method.encode(word);
        var order = method.order ? method.order(out.length) : out.map(function(o, i) { return i; });
        $(this).find('.ch-drawing').html(svg(method.draw(word, out, current)));
        $(this).find('.ch-out').html(order.map(function(i) { return '<span class="' + (i === current ? 'ch-on' : '') + '">' + out[i] + '</span>'; }).join(''));
      });
      $(section).find('.ch-word').html(word.split('').map(function(c, i) { return '<span class="' + (i === current ? 'ch-on' : '') + '">' + c + '</span>'; }).join(''));
    }

    function read() {
      word = $input.val().normalize('NFD').replace(/œ/gi, 'oe').toUpperCase().replace(/[^A-Z]/g, '').substr(0, SIZE) || 'BONJOUR';
      current = 0;
      render();
    }

    $input.on('input', read);
    read();
    if (calm) return;
    if (window.IntersectionObserver) new IntersectionObserver(function(e) { visible = e[e.length - 1].isIntersecting; }).observe(section);
    setInterval(function() { if (visible && !document.hidden) { current = (current + 1) % word.length; render(); } }, 1300);
  };
  window.setupHistory.enigma = enigma;
})();

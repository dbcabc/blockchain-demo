/*
 * A paper ledger turning into a chain of blocks, one step at a time.
 * The scene is drawn once; the data-step attribute of the container drives the
 * transitions (see "From paper to blocks" in xrpl-commons.css).
 * The seals are real: each one is the SHA-256 fingerprint of number + nonce + data +
 * previous hash, as on the Blockchain page. The nonces below were mined beforehand:
 * changing a line means mining them again.
 */
(function() {
  var PAGES = [
    {nonce: 38026, lines: ['Alice → Bob : 20 €', 'Bob → Chloé : 35 €', 'Chloé → David : 10 €']},
    {nonce: 25045, lines: ['David → Alice : 15 €', 'Alice → Chloé : 5 €', 'Bob → David : 10 €']},
    {nonce: 1961, lines: ['Chloé → Alice : 25 €', 'David → Bob : 5 €', 'Alice → David : 10 €']}
  ];
  var STEPS = [
    ['Un cahier', 'Au départ, un registre papier : des écritures notées à la main, l’une après l’autre.'],
    ['Des pages', 'On détache les pages et on les numérote. Chaque page contient quelques écritures.'],
    ['Le sceau 1', 'La page 1 est terminée : on y appose un sceau, calculé à partir de son contenu. Si on change une ligne, le sceau ne correspond plus.'],
    ['Le sceau 1, puis le sceau 2', 'On recopie d’abord le sceau 1 sur la page 2. Ensuite seulement, on peut la sceller : le sceau 2 dépend de ses écritures et du sceau 1.'],
    ['Le sceau 2, puis le sceau 3', 'Même règle pour la page 3 : elle reçoit le sceau 2, puis son propre sceau. Changer la page 1 obligerait donc à refaire tous les sceaux suivants.'],
    ['Une chaîne de blocs', 'La page devient un bloc, le sceau devient un hash et le fil devient une chaîne : c’est une blockchain.']
  ];
  var X = [30, 410, 790], TOP = 50, WIDTH = 260, HEIGHT = 320;
  var PREV_Y = 205, HASH_Y = 275;   // centre of both rows, inside a page

  function text(x, y, cls, content, anchor) {
    return '<text x="' + x + '" y="' + y + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + content + '</text>';
  }

  function seal(x, y, size, hash) {
    var inner = size * 0.66, gap = (size - inner) / 2;
    return '<rect class="p2b-seal-ring" x="' + x + '" y="' + (y - size / 2) + '" width="' + size + '" height="' + size + '"/>' +
      '<svg x="' + (x + gap) + '" y="' + (y - inner / 2) + '" width="' + inner + '" height="' + inner + '" viewBox="0 0 5 5">' + drawFingerprint(hash) + '</svg>';
  }

  function short(hash) { return hash.substr(0, 10) + '…'; }

  function page(p, i) {
    var out = '<g class="p2b-page p2b-page-' + (i + 1) + '"><rect class="p2b-shadow" y="5" width="' + WIDTH + '" height="' + HEIGHT + '"/>' +
      '<rect class="p2b-sheet" width="' + WIDTH + '" height="' + HEIGHT + '"/><g class="p2b-paper">';
    for (var y = 88; y < HEIGHT; y += 32) out += '<line x1="0" x2="' + WIDTH + '" y1="' + y + '" y2="' + y + '" stroke="#c9d6f2"/>';
    out += '<line x1="32" x2="32" y1="0" y2="' + HEIGHT + '" stroke="#e05a5a" stroke-width="1.2"/>' +
      '<line x1="14" x2="' + (WIDTH - 14) + '" y1="54" y2="54" stroke="#070037" stroke-width="1.5"/>' +
      '<g class="p2b-page-number">' + text(WIDTH / 2, 38, 'p2b-serif', 'Page ' + (i + 1), 'middle') + '</g></g>';
    out += '<g class="p2b-digital">' + text(22, 38, 'p2b-title', 'Bloc ' + (i + 1)) +
      text(WIDTH - 18, 37, 'p2b-mono', 'Nonce ' + p.nonce, 'end') + '</g>';
    p.lines.forEach(function(line, n) {
      out += '<g class="p2b-paper">' + text(44, 80 + n * 32, 'p2b-hand', line) + '</g>' +
        '<g class="p2b-digital">' + text(22, 80 + n * 32, 'p2b-mono p2b-data', line) + '</g>';
    });
    return out + '<g class="p2b-seal">' + seal(40, HASH_Y, 56, p.hash) + '</g>' +
      '<g class="p2b-seal-name p2b-paper">' + text(108, HASH_Y + 6, 'p2b-hand', 'sceau ' + (i + 1)) + '</g>' +
      '<g class="p2b-digital">' + text(108, HASH_Y - 5, 'p2b-label', 'Hash') + text(108, HASH_Y + 14, 'p2b-mono', short(p.hash)) + '</g></g>';
  }

  // the copy of a seal leaves the page before it and lands on this one
  function copy(p, i) {
    var first = i === 0;
    return '<g transform="translate(' + X[i] + ' ' + TOP + ')"><g class="' + (first ? 'p2b-digital' : 'p2b-copy p2b-copy-' + (i + 1)) + '">' + seal(46, PREV_Y, 44, p.previous) + '</g>' +
      (first ? '' : '<g class="p2b-copy-name p2b-copy-name-' + (i + 1) + ' p2b-paper">' + text(108, PREV_Y + 6, 'p2b-hand', 'sceau ' + i) + '</g>') +
      '<g class="p2b-digital">' + text(108, PREV_Y - 5, 'p2b-label', 'Prev') + text(108, PREV_Y + 14, 'p2b-mono', short(p.previous)) + '</g></g>';
  }

  function thread(i) {
    var x1 = X[i] + WIDTH - 12, y1 = TOP + HASH_Y, x2 = X[i + 1] + 12, y2 = TOP + PREV_Y;
    var length = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)), step = length / 7;
    var out = '<path class="p2b-thread p2b-thread-' + (i + 2) + '" pathLength="1" d="M' + x1 + ' ' + y1 + ' C' + (x1 + 70) + ' ' + (y1 + 40) + ' ' + (x2 - 70) + ' ' + (y2 - 40) + ' ' + x2 + ' ' + y2 + '"/>' +
      '<g class="p2b-digital" transform="translate(' + x1 + ' ' + y1 + ') rotate(' + Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI + ')">';
    function both(shape) { out += shape.replace('/>', ' class="p2b-link-outline"/>') + shape.replace('/>', ' class="p2b-link-fill p2b-link-' + (i + 1) + '"/>'); }
    out += '<circle r="7" fill="#070037"/><circle cx="' + length + '" r="7" fill="#070037"/>';
    for (var a = 1; a < 7; a += 2) both('<rect x="' + (a * step - 5) + '" y="-9" width="' + (step + 10) + '" height="18" rx="9"/>');
    for (var b = 0; b < 7; b += 2) both('<line x1="' + (b * step) + '" x2="' + ((b + 1) * step) + '" y1="0" y2="0"/>');
    return out + '</g>';
  }

  window.setupPaperToBlocks = function(box) {
    var previous = new Array(65).join('0');
    PAGES.forEach(function(p, i) {
      p.previous = previous;
      p.hash = previous = CryptoJS.SHA256((i + 1) + '' + p.nonce + p.lines.join('\n') + p.previous).toString();
    });

    $(box).find('.p2b-scene').html(
      '<svg viewBox="0 0 1080 420" role="img" aria-label="Un registre papier se transforme en chaîne de blocs">' +
      '<g class="p2b-cover"><rect x="264" y="36" width="558" height="350" rx="12" fill="#070037"/></g>' +
      page(PAGES[2], 2) + page(PAGES[0], 0) + page(PAGES[1], 1) +
      '<g class="p2b-cover"><path d="M540 50 V370" stroke="#070037" stroke-width="3"/><path d="M546 52 V368 M534 52 V368" stroke="#070037" stroke-opacity=".18" stroke-width="7"/></g>' +
      thread(0) + thread(1) + PAGES.map(copy).join('') + '</svg>');

    var dots = $(box).find('.p2b-dots'), step = 0;
    STEPS.forEach(function(s, i) {
      $('<button type="button" class="p2b-dot"></button>').text(i + 1).attr('aria-label', 'Étape ' + (i + 1) + ' : ' + s[0])
        .click(function() { go(i); }).appendTo(dots);
    });

    function go(to) {
      step = to;
      $(box).attr('data-step', step + 1);
      // one class per step already reached, so that the styles can say "from step 3 on"
      for (var i = 1; i <= STEPS.length; i++) $(box).toggleClass('p2b-from-' + i, i <= step + 1);
      $(box).find('.p2b-caption strong').text(STEPS[step][0]);
      $(box).find('.p2b-caption span').text(STEPS[step][1]);
      dots.children().each(function(i) { $(this).toggleClass('active', i === step).attr('aria-current', i === step ? 'step' : null); });
      $(box).find('.p2b-prev').prop('disabled', step === 0);
      $(box).find('.p2b-next').text(step === STEPS.length - 1 ? 'Revoir' : 'Suivant');
    }

    $(box).find('.p2b-prev').click(function() { if (step > 0) go(step - 1); });
    $(box).find('.p2b-next').click(function() { go((step + 1) % STEPS.length); });
    go(0);
  };
})();

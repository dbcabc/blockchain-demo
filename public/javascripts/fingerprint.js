/*
 * Visual fingerprint of a hash: a small symmetrical 5x5 pattern with its own colour,
 * drawn next to the "Hash" and "Prev" fields. Same hash, same pattern.
 * Usage: setupFingerprints(block, chain) once, then updateFingerprints(block, chain)
 */
(function() {
  var SIZE = 5;

  function draw(hash) {
    if (/^0*$/.test(hash)) {   // "Prev" of the first block: there is nothing before it
      return '<rect x="1.5" y="1.5" width="2" height="2" rx="1" fill="#c9c6bd"/>';
    }
    // read from the end: a valid hash always starts with the same zeros
    var tail = hash.substr(-20);
    var fill = 'hsl(' + parseInt(tail.substr(0, 4), 16) % 360 + ',' +
      (60 + parseInt(tail[4], 16) * 2) + '%,' + (32 + parseInt(tail[5], 16)) + '%)';
    var cells = '';
    for (var i = 0; i < 15; i++) {   // three columns, the first two are mirrored
      if (parseInt(tail[i % 14 + 6], 16) >> (i < 14 ? 0 : 1) & 1) {
        var x = Math.floor(i / SIZE), y = i % SIZE;
        cells += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02"/>';
        if (x < 2) cells += '<rect x="' + (SIZE - 1 - x) + '" y="' + y + '" width="1.02" height="1.02"/>';
      }
    }
    return '<g fill="' + fill + '">' + cells + '</g>';
  }

  window.drawFingerprint = draw;   // inner SVG of a 5x5 pattern, for other drawings

  function field(block, chain, name) { return $('#block' + block + 'chain' + chain + name); }

  window.setupFingerprints = function(block, chain) {
    ['previous', 'hash'].forEach(function(name) {
      field(block, chain, name).before('<span class="xc-print" aria-hidden="true"></span>')
        .parent().addClass('xc-print-row').closest('.form-group').addClass('xc-print-group');
    });
  };

  window.updateFingerprints = function(block, chain) {
    ['previous', 'hash'].forEach(function(name) {
      var input = field(block, chain, name), print = input.prev('.xc-print'), hash = input.val();
      if (print.data('hash') === hash) return;
      print.data('hash', hash).html('<svg viewBox="-.6 -.6 6.2 6.2">' + draw(hash) + '</svg>');
    });
  };
})();

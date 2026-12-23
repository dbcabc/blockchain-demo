/*
 * Alice sends a secret message to Bob while Ève listens, one step at a time.
 * The cipher is Caesar's: every letter moves forward by as many places as the key says.
 * It is easy to follow, and easy to break: the last step tries every key.
 * Styles: "Cryptography" in xrpl-commons.css, on top of the "From paper to blocks" ones.
 */
(function() {
  var A = 185, E = 540, B = 895, TILE = 28, MAX = 12;
  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function normalize(message) {
    return message.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/gi, 'oe').toUpperCase().substr(0, MAX);
  }

  function shift(message, key) {
    return message.split('').map(function(c) {
      var i = LETTERS.indexOf(c);
      return i < 0 ? c : LETTERS[(i + key + 26) % 26];
    }).join('');
  }

  function key(x, who) {
    return '<g transform="translate(' + x + ' 96)"><g class="sm-key sm-key-' + who + '">' + drawKey() + '</g></g>';
  }

  window.setupSecretMessage = function(box) {
    var timers = [];
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var $message = $(box).find('.sm-message'), $key = $(box).find('.sm-key-input');

    $(box).find('.p2b-scene').html(
      '<svg viewBox="0 0 1080 350" role="img" aria-label="Alice envoie un message secret à Bob, sous les yeux d’Ève">' +
      '<path d="M' + A + ' 272 H' + B + '" stroke="#070037" stroke-width="2" stroke-dasharray="3 8" stroke-linecap="round"/>' +
      drawPerson('alice', A, 'écrit le message') + drawPerson('eve', E, 'espionne la ligne') + drawPerson('bob', B, 'reçoit le message') +
      key(A + 82, 'alice') + key(B - 138, 'bob') +
      '<g class="sm-strip sm-copy"></g><g class="sm-strip sm-main"></g>' +
      '<text class="sm-status sm-status-alice" x="' + A + '" y="324" text-anchor="middle"></text>' +
      '<text class="sm-status sm-status-eve" x="' + E + '" y="324" text-anchor="middle"></text>' +
      '<text class="sm-status sm-status-bob" x="' + B + '" y="324" text-anchor="middle"></text></svg>');

    var $main = $(box).find('.sm-main'), $copy = $(box).find('.sm-copy');

    function later(ms, fn) { timers.push(setTimeout(fn, ms)); }

    function draw($strip, letters, look) {
      $strip.html(letters.split('').map(function(c, i) {
        return '<g transform="translate(' + ((i - letters.length / 2 + 0.5) * TILE) + ' 272)"><g class="sm-tile ' + look + '">' +
          '<rect x="-13" y="-19" width="26" height="38" rx="5"/><text y="7" text-anchor="middle"></text></g></g>';
      }).join(''));
      $strip.find('text').each(function(i) { this.textContent = letters[i]; });
    }

    // turn the tiles over one after the other
    function turn($strip, letters, look, wait) {
      $strip.find('.sm-tile').each(function(i) {
        var tile = this;
        later(wait + i * 130, function() {
          $(tile).find('text')[0].textContent = letters[i];
          tile.setAttribute('class', 'sm-tile sm-turn ' + look);
        });
      });
      return wait + letters.length * 130;
    }

    function place($strip, x, animate) {
      $strip[0].style.transition = animate ? '' : 'none';
      $strip[0].style.transform = 'translate(' + x + 'px, 0px)';
      $strip[0].getBoundingClientRect();
    }

    function status(who, words, look) {
      var el = $(box).find('.sm-status-' + who)[0];
      el.textContent = words;
      el.setAttribute('class', 'sm-status sm-status-' + who + (look ? ' ' + look : ''));
    }

    var STEPS = [
      ['Un message en clair', function() { return 'Alice veut écrire à Bob. Si elle envoie son message tel quel, tous ceux qui surveillent la ligne peuvent le lire.'; }],
      ['Alice chiffre', function() { var k = +$key.val(); return 'Alice et Bob partagent un secret : la clé ' + k + '. Alice avance chaque lettre de ' + k + (k > 1 ? ' places' : ' place') + ' dans l’alphabet : A devient ' + shift('A', k) + ', B devient ' + shift('B', k) + '.'; }],
      ['Le message voyage', function() { return 'Ève intercepte le message et le recopie. Mais sans la clé, elle ne voit qu’une suite de lettres sans queue ni tête.'; }],
      ['Bob déchiffre', function() { var k = +$key.val(); return 'Bob a la même clé. Il recule chaque lettre de ' + k + (k > 1 ? ' places' : ' place') + ' et retrouve le message d’Alice.'; }],
      ['Ève essaie toutes les clés', function() { return 'Ici, il n’y a que 25 clés : Ève les essaie une par une et finit par lire le message. Les vrais chiffrements ont tellement de clés possibles que tous les ordinateurs du monde n’y suffiraient pas.'; }]
    ];

    function show(step, still, previous) {
      var k = +$key.val(), plain = normalize($message.val().trim() || 'SALUT BOB'), secret = shift(plain, k), end = 0;
      var animate = !still && !calm;
      timers.forEach(clearTimeout);
      timers = [];

      $(box).find('.sm-key-number').each(function() { this.textContent = k; });
      $(box).find('.sm-key-value').text(k);
      status('alice', step === 0 ? 'en clair' : step === 1 ? 'chiffré' : '');
      status('eve', step === 2 || step === 3 ? 'illisible sans la clé' : '');
      status('bob', step > 2 ? 'en clair' : '');

      // where the message is, then what happens to it
      var from = step === 2 ? A : step === 3 ? E : null, at = [A, A, E, B, B][step];
      $copy[0].setAttribute('class', 'sm-strip sm-copy' + (step < 3 ? ' sm-hidden' : ''));   // jQuery 2 cannot toggle classes in an SVG
      draw($copy, secret, 'sm-secret');
      place($copy, E, false);

      if (!animate) {
        draw($main, step === 1 || step === 2 ? secret : plain, step === 1 || step === 2 ? 'sm-secret' : '');
        place($main, at, false);
        if (step === 4) found();
      } else {
        draw($main, step === 0 || step === 1 || step === 4 ? plain : secret, step === 0 || step === 1 || step === 4 ? '' : 'sm-secret');
        place($main, from || at, false);
        if (from) place($main, at, true);
        if (step === 1) { status('alice', ''); end = turn($main, secret, 'sm-secret', 300); later(end, function() { status('alice', 'chiffré'); }); }
        if (step === 2) { status('eve', ''); later(1300, function() { status('eve', 'illisible sans la clé'); }); }
        if (step === 3) { status('bob', ''); end = turn($main, plain, '', 1400); later(end, function() { status('bob', 'en clair'); }); }
        if (step === 4) attack(1);
      }

      function attack(guess) {
        if (guess === k) return found();
        draw($copy, shift(secret, -guess), 'sm-secret');
        status('eve', 'clé ' + guess + ' ? non');
        later(320, function() { attack(guess + 1); });
      }

      function found() {
        draw($copy, plain, 'sm-found');
        status('eve', 'clé ' + k + ' : trouvé !', 'sm-status-found');
      }

      // on a narrow screen, follow the message
      if (!still || previous !== step) followScene(box, [A, A, E, B, E][step], animate);
    }

    var steps = setupSteps(box, STEPS, show);
    $message.add($key).on('input', steps.refresh);
  };
})();

/* A public key drawn as an open padlock, a private key as the only key that opens it.
 * The moves are in the "Two keys" and "After quantum computers" parts of xrpl-commons.css. */
(function() {
  var A = 185, E = 540, B = 895, Y = 300;

  function put(x, y, cls, content) { return '<g transform="translate(' + x + ' ' + y + ')"><g class="' + cls + '">' + content + '</g></g>'; }
  function note(x, y, cls, words) { return '<text class="sm-status ' + cls + '" x="' + x + '" y="' + y + '" text-anchor="middle">' + words + '</text>'; }

  window.setupTwoKeys = function(box) {
    $(box).find('.p2b-scene').html('<svg viewBox="0 0 1080 385" role="img" aria-label="Bob distribue des cadenas ouverts et garde la seule clé">' +
      '<path d="M' + A + ' ' + Y + ' H' + B + '" stroke="#070037" stroke-width="2" stroke-dasharray="3 8" stroke-linecap="round"/>' +
      drawPerson('alice', A, 'veut écrire à Bob') + drawPerson('eve', E, 'espionne la ligne') + drawPerson('bob', B, 'attend le message') +
      put(A - 20, Y, 'pk-old', drawKey('3')) + put(E + 90, 96, 'pk-old-copy', drawKey('3')) + note(E + 112, 142, 'pk-old-copy sm-status-found', 'copiée !') +
      put(B - 105, 66, 'pk-made pk-open', drawLock('#70ee97')) + note(B - 105, 108, 'pk-made', 'publique') +
      put(A + 100, 96, 'pk-given pk-given-alice pk-open', drawLock('#70ee97')) + put(E + 100, 96, 'pk-given pk-given-eve pk-open', drawLock('#70ee97')) +
      put(A, Y, 'pk-chest', '<g class="pk-shake">' + drawChest('Salut Bob') + '<g class="pk-chest-lock">' + drawLock('#70ee97') + '</g></g>') +
      put(B - 135, 150, 'pk-made pk-private', drawKey()) + note(B - 113, 192, 'pk-made pk-private-name', 'privée') +
      note(E, 366, 'pk-blocked', 'elle a le cadenas, pas la clé') + '</svg>');

    setupSteps(box, [
      ['Le problème de la clé', 'Avec une seule clé, Alice doit d’abord la transmettre à Bob. Si Ève la copie au passage, il n’y a plus de secret.'],
      ['Bob fabrique deux clés', 'Elles vont ensemble. La clé publique est comme un cadenas ouvert : elle sert seulement à fermer. La clé privée est la seule qui peut ouvrir ce cadenas.'],
      ['Il distribue la clé publique', 'Bob envoie son cadenas ouvert à tout le monde, même à Ève : ce n’est pas un secret. Il garde la clé privée pour lui et ne l’envoie jamais.'],
      ['Alice ferme le coffre', 'Alice met son message dans un coffre et le ferme avec le cadenas de Bob. Une fois fermé, elle-même ne peut plus l’ouvrir.'],
      ['Le coffre voyage', 'Ève peut intercepter le coffre, mais son cadenas ne lui sert à rien : il ferme, il n’ouvre pas.'],
      ['Bob ouvre', 'Avec sa clé privée, Bob ouvre le coffre et lit le message. Aucun secret n’a voyagé sur la ligne.']
    ], function(step, still) { if (!still) followScene(box, [E, B, E, A, E, B][step], true); });
  };

  window.setupQuantum = function(box) {
    var lattice = '<path d="M-14 0 H14 M-14 8 H14 M-14 16 H14 M-10 -5 V21 M0 -5 V21 M10 -5 V21" stroke="#070037" stroke-width="1.8"/>';
    $(box).find('.p2b-scene').html('<svg viewBox="0 0 1080 385" role="img" aria-label="Un ordinateur quantique ouvre un ancien cadenas, mais pas un nouveau">' +
      drawPerson('eve', A, 'veut lire le message') +
      '<g class="q-now">' + note(540, 40, '', 'Aujourd’hui') + '</g><g class="q-later">' + note(540, 40, '', 'Un jour, peut-être') + '</g>' +
      '<g class="q-shelf"><path class="sm-line" d="M80 345 H290"/></g>' +
      put(540, 215, 'q-chest', '<g class="pk-shake">' + drawChest('Secret') + '<g class="q-old">' + drawLock('#70ee97') + '</g><g class="q-new">' + drawLock('#c9a8ff', lattice) + '</g></g>') +
      put(B, 150, 'q-now', '<rect class="sm-line" x="-80" y="-64" width="160" height="104" rx="8" fill="#fff"/><path class="sm-line" d="M-22 40 L-28 62 H28 L22 40"/><text class="p2b-mono q-tries" y="-18" text-anchor="middle">essai 1</text><text class="p2b-mono" y="6" text-anchor="middle">raté</text>') +
      note(B, 245, 'q-now', 'Ordinateur classique') +
      put(B, 150, 'q-later', '<path class="sm-line" d="M-70 -70 H70"/><path class="sm-line" fill="#ffe45c" d="M-60 -70 H60 V-54 H-60 Z M-46 -36 H46 V-22 H-46 Z M-32 -4 H32 V10 H-32 Z"/><path class="sm-line" d="M-40 -54 V-36 M0 -54 V-36 M40 -54 V-36 M-24 -22 V-4 M0 -22 V-4 M24 -22 V-4"/><rect class="sm-line q-chip" x="-14" y="26" width="28" height="28" rx="4" fill="#c9a8ff"/><path class="sm-line" d="M0 10 V26"/>') +
      note(B, 245, 'q-later', 'Ordinateur quantique') + note(540, 300, 'q-fail', 'le cadenas résiste') + note(540, 300, 'q-win sm-status-found', 'le cadenas cède') + '</svg>');

    var timer, tries = $(box).find('.q-tries')[0];
    setupSteps(box, [
      ['Aujourd’hui, le cadenas tient', 'Pour ouvrir le cadenas sans la clé, il faut résoudre un calcul énorme. Un ordinateur classique y passerait bien plus que l’âge de l’univers.'],
      ['Ève met le coffre de côté', 'Elle ne peut pas l’ouvrir, mais elle peut le garder et attendre. C’est le risque dès maintenant pour les secrets qui doivent durer : dossiers médicaux, secrets d’État.'],
      ['L’ordinateur quantique', 'Une machine quantique assez puissante saurait résoudre ce calcul. Elle n’existe pas encore, et personne ne sait dire quand elle arrivera.'],
      ['Un nouveau cadenas', 'La parade existe déjà : des cadenas fondés sur d’autres calculs, que l’on pense trop difficiles même pour un ordinateur quantique. C’est la cryptographie post-quantique.']
    ], function(step, still) {
      var n = 0;
      clearInterval(timer);
      if (step === 0) timer = setInterval(function() { if (!document.hidden) tries.textContent = 'essai ' + (n += 7919).toLocaleString('fr-FR'); }, 90);
      if (!still) followScene(box, [540, A, 700, 700][step], true);
    });
  };
})();

/*
 * Two forms using the real cryptography of the browser (Web Crypto), nothing is sent anywhere:
 * - encrypt with Bob's public key, decrypt with a private key (RSA-OAEP, 2048 bits);
 * - sign with Alice's private key, check with her public key (ECDSA, P-256).
 */
(function() {
  var RSA = {name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256'};
  var EC = {name: 'ECDSA', namedCurve: 'P-256'}, SIGN = {name: 'ECDSA', hash: 'SHA-256'};
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function base64(buffer) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buffer))); }
  function bytes(words) { return new TextEncoder().encode(words); }

  // letters spin for a moment, then settle from left to right
  function reveal(el, words) {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', start = Date.now(), last = 700;
    clearInterval(el.spin);
    if (calm) { el.textContent = words; return; }
    function frame() {
      var done = Math.floor((Date.now() - start) / last * words.length), out = words.substr(0, done);
      for (var i = done; i < words.length; i++) out += words[i] === ' ' ? ' ' : chars[Math.floor(Math.random() * chars.length)];
      el.textContent = out;
      if (done >= words.length) clearInterval(el.spin);
    }
    el.spin = setInterval(frame, 40);
    frame();
  }

  // a key is long: show its beginning, and a pattern drawn from it
  function showKey(el, key) {
    return crypto.subtle.exportKey('spki', key).then(function(raw) {
      var words = base64(raw);
      $(el).find('.xc-print').html('<svg viewBox="0 0 5 5">' + drawFingerprint(CryptoJS.SHA256(words).toString()) + '</svg>');
      $(el).find('code').text(words.substr(-24, 20) + '…');
    });
  }

  function setupEncryption(box) {
    var bob, eve, secret, turn = 0;
    var $message = $(box).find('.cf-message'), $sent = $(box).find('.cf-sent'), $result = $(box).find('.cf-result');

    function forget() {
      secret = null;
      turn++;
      clearInterval($sent[0].spin);
      $sent.text('Rien n’a encore été envoyé.').removeClass('cf-full');
      $result.attr('class', 'cf-result').text('');
      $(box).find('.cf-open').prop('disabled', true);
    }

    function newKeys() {
      forget();
      $(box).find('.cf-encrypt').prop('disabled', true);
      var mine = turn;
      return Promise.all([crypto.subtle.generateKey(RSA, false, ['encrypt', 'decrypt']), crypto.subtle.generateKey(RSA, false, ['encrypt', 'decrypt'])]).then(function(pairs) {
        if (mine !== turn) return;
        bob = pairs[0];
        eve = pairs[1];
        $(box).find('.cf-encrypt').prop('disabled', false);
        return showKey($(box).find('.cf-key')[0], bob.publicKey);
      });
    }

    $(box).find('.cf-new').click(newKeys);
    $message.on('input', forget);
    $(box).find('form').submit(function(e) {
      e.preventDefault();
      if (!bob) return;
      forget();
      var mine = turn;
      crypto.subtle.encrypt({name: 'RSA-OAEP'}, bob.publicKey, bytes($message.val())).then(function(out) {
        if (mine !== turn) return;
        secret = out;
        $sent.addClass('cf-full');
        reveal($sent[0], base64(out));
        $(box).find('.cf-open').prop('disabled', false);
      });
    });
    $(box).find('.cf-open').click(function() {
      var who = $(this).data('who'), mine = turn;
      crypto.subtle.decrypt({name: 'RSA-OAEP'}, (who === 'bob' ? bob : eve).privateKey, secret).then(function(out) {
        if (mine !== turn) return;
        $result.attr('class', 'cf-result cf-good');
        reveal($result[0], 'Bob lit : ' + new TextDecoder().decode(out));
      }, function() {
        if (mine !== turn) return;
        clearInterval($result[0].spin);
        $result.attr('class', 'cf-result').text('');
        $result[0].getBoundingClientRect();
        $result.attr('class', 'cf-result cf-bad').text('Impossible : cette clé n’ouvre pas ce message.');
      });
    });
    return newKeys();
  }

  /*
   * Checking a signature means asking whether three things fit together: the transaction,
   * the signature and Alice's public key. The panel shows them going into the calculation.
   */
  function setupSignature(box) {
    var alice, eve, signature, turn = 0;
    var $fields = $(box).find('.cf-field'), $signature = $(box).find('.cf-sent'), $signer = $(box).find('.cf-signer');
    var $verdict = $(box).find('.cf-result'), $panel = $(box).find('.cv'), $answer = $(box).find('.cv-answer');

    function values() { return $fields.map(function() { return $(this).val().trim(); }).get(); }
    function wait(ms) { return new Promise(function(done) { setTimeout(done, calm ? 0 : ms); }); }

    // show the ingredients, without an answer yet
    function prepare(message) {
      var v = values();
      turn++;
      $panel.removeClass('cv-run cv-yes cv-no');
      $answer.text('?');
      $(box).find('.cv-transaction').text(v[0] + ' → ' + v[1] + ' : ' + v[2] + ' €');
      $verdict.attr('class', 'cf-result').text(message);
    }

    function sign(who) {
      return crypto.subtle.sign(SIGN, (who === 'eve' ? eve : alice).privateKey, bytes(values().join('|'))).then(function(out) {
        signature = out;
        $signature.addClass('cf-full');
        reveal($signature[0], base64(out));
        $signer.text(who === 'eve' ? 'Faite avec la clé privée d’Ève.' : 'Faite avec la clé privée d’Alice.');
        $(box).find('.cv-signature').text(base64(out).substr(0, 14) + '…');
        $(box).find('.cf-verify').prop('disabled', false);
        prepare('Pas encore vérifiée.');
      });
    }

    function verify() {
      prepare('Vérification…');
      var mine = turn;
      $panel[0].getBoundingClientRect();
      $panel.addClass('cv-run');
      return Promise.all([crypto.subtle.verify(SIGN, alice.publicKey, signature, bytes(values().join('|'))), wait(2300)]).then(function(r) {
        if (mine !== turn) return;
        $panel.removeClass('cv-run').addClass(r[0] ? 'cv-yes' : 'cv-no');
        $answer.text(r[0] ? 'Oui' : 'Non');
        $verdict.attr('class', 'cf-result ' + (r[0] ? 'cf-good' : 'cf-bad')).text(r[0] ?
          'Oui, les trois vont ensemble : c’est bien la clé d’Alice, et rien n’a changé depuis.' :
          'Non, les trois ne vont pas ensemble : la transaction a été modifiée, ou ce n’est pas la clé d’Alice. On la refuse.');
      });
    }

    // three ready-made cases, from start to finish
    var playing = 0;
    function play(name) {
      var mine = ++playing;
      function still(next) { return function() { if (mine === playing) return next(); }; }
      $fields.eq(0).val('Alice');
      $fields.eq(1).val('Bob');
      $fields.eq(2).val('20');
      sign(name === 'eve' ? 'eve' : 'alice').then(function() { return wait(900); }).then(still(function() {
        if (name === 'changed') { $fields.eq(2).val('2000').addClass('cf-changed'); prepare('Le montant vient de changer.'); }
        return wait(name === 'changed' ? 1100 : 0);
      })).then(still(verify));
    }

    function byHand() { playing++; $fields.removeClass('cf-changed'); }
    $fields.on('input', function() { byHand(); prepare(signature ? 'Vérifie à nouveau.' : 'Signe d’abord la transaction.'); });
    $(box).find('form').submit(function(e) { e.preventDefault(); if (alice) { byHand(); sign('alice'); } });
    $(box).find('.cf-verify').click(function() { byHand(); verify(); });
    $(box).find('.cv-case').click(function() { $fields.removeClass('cf-changed'); play($(this).data('case')); });

    return Promise.all([crypto.subtle.generateKey(EC, false, ['sign', 'verify']), crypto.subtle.generateKey(EC, false, ['sign', 'verify'])]).then(function(pairs) {
      alice = pairs[0];
      eve = pairs[1];
      $(box).find('.cf-sign, .cv-case').prop('disabled', false);
      prepare('Signe d’abord la transaction.');
      return showKey($(box).find('.cf-key')[0], alice.publicKey);
    }).then(function() {
      $(box).find('.cv-key').html($(box).find('.cf-key .xc-print')[0].outerHTML);
    });
  }

  window.setupCryptoForms = function(encryption, signature) {
    if (!window.crypto || !crypto.subtle) {
      $(encryption).add(signature).find('button').prop('disabled', true);
      $(encryption).add(signature).find('.cf-result').attr('class', 'cf-result cf-bad').text('Cette démonstration a besoin d’une adresse sécurisée (https).');
      return;
    }
    setupEncryption(encryption);
    setupSignature(signature);
  };
})();

/*
 * Live mining: the nonce and the hash scroll on screen while the browser really
 * searches, slowly at first, then as fast as it can. Four slots next to the Mine
 * button show the first characters of the hash: the block is valid at 0000.
 * Usage: setupMining(block, chain) for each block, before its first updateHash()
 *        mineBlock(block, chain, done) to mine from code; done(true) once it is valid
 */
(function() {
  var FRAME_BUDGET = 12;   // ms of hashing per frame, so that the page stays fluid
  var SPEED_UP = 1.07;     // growth of the number of tries, per 1/60 s
  var PRINT_EVERY = 350;   // ms between two fingerprints while mining: no fast flashing colours
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var running = null;      // one block is mined at a time

  function get(block, chain, name) { return $('#block' + block + 'chain' + chain + name); }
  function isValid(hash) { return hash.substr(0, patternLen) <= pattern; }

  function changed() { if (window.onChainChange) onChainChange(); }   // see distributed.js

  function say(block, chain, text) { get(block, chain, 'well').find('.xc-mine-note').text(text); }

  function stop() {
    if (!running) return;
    var job = running;
    running = null;
    cancelAnimationFrame(job.frame);
    $('.xc-chain .ladda-button').prop('disabled', false);
    get(job.block, job.chain, 'well').removeClass('xc-mining');
    for (var b = job.block; b <= 5; b++) updateFingerprints(b, job.chain);
    changed();
  }

  function celebrate(block, chain) {
    var well = get(block, chain, 'well');
    well.removeClass('xc-mined');
    well[0].offsetWidth;   // restarts the animation
    well.addClass('xc-mined');
  }

  // blockchain.js calls this each time the hash of a block is updated
  window.onHashChange = function(block, chain) {
    if (!running || running.showPrints) updateFingerprints(block, chain);
    var start = get(block, chain, 'hash').val().substr(0, difficultyMajor);
    get(block, chain, 'well').find('.xc-slot').each(function(i) {
      $(this).text(start[i]).toggleClass('xc-slot-ok', start[i] === '0');
    });
    changed();
  };

  function mineLive(block, chain, done) {
    if (running) return;
    if (isValid(get(block, chain, 'hash').val())) {
      say(block, chain, 'Déjà valide : modifie-le d’abord');
      if (done) done(true);
      return;
    }

    var before = get(block, chain, 'number').val();
    var after = get(block, chain, 'data').val() + (get(block, chain, 'previous').val() || '');   // no "Prev" on the Block page
    var nonce = -1, started = performance.now();
    running = {block: block, chain: chain};
    $('.xc-chain .ladda-button').prop('disabled', true);
    get(block, chain, 'well').removeClass('xc-mined').addClass('xc-mining');

    function frame() {
      var now = performance.now(), end = now + FRAME_BUDGET, tries = 0, found = false;
      var pace = calm ? Infinity : Math.pow(SPEED_UP, (now - started) * 0.06);
      do {
        nonce++;
        tries++;
        found = isValid(CryptoJS.SHA256(before + nonce + after).toString());
      } while (!found && nonce < maximumNonce && tries < pace && performance.now() < end);

      running.showPrints = now - (running.printed || 0) > PRINT_EVERY;
      if (running.showPrints) running.printed = now;
      get(block, chain, 'nonce').val(nonce);
      updateChain(block, chain);   // the next blocks follow, as they copy this hash
      var count = (nonce + 1).toLocaleString('fr-FR');

      if (found) {
        stop();
        say(block, chain, 'Trouvé en ' + count + ' essais');
        celebrate(block, chain);
        if (done) done(true);
      } else if (nonce >= maximumNonce) {
        stop();
        say(block, chain, 'Rien trouvé en ' + count + ' essais');
      } else {
        say(block, chain, 'Essai n° ' + count);
        running.frame = requestAnimationFrame(frame);
      }
    }
    running.frame = requestAnimationFrame(frame);
  }

  window.mineBlock = mineLive;

  window.setupMining = function(block, chain) {
    var well = get(block, chain, 'well'), button = get(block, chain, 'mineButton');
    var slots = $('<span class="xc-slots" aria-hidden="true"></span>');
    for (var i = 0; i < difficultyMajor; i++) slots.append('<span class="xc-slot"></span>');
    var legend = $('<div class="xc-slots-legend">Le hash doit commencer par <b></b></div>');
    legend.find('b').text(pattern.substr(0, difficultyMajor));
    button.after(slots, legend, $('<div class="xc-mine-note"></div>'));
    well.append('<div class="xc-stamp" aria-hidden="true">Validé</div>');

    button.click(function(e) {
      e.preventDefault();
      mineLive(block, chain);
    });
    // typing in a block stops the search and clears the messages that are out of date
    well.on('input', function() {
      if (running) {
        var job = running;
        stop();
        say(job.block, job.chain, 'Minage interrompu');
        updateChain(Math.min(job.block, block), chain);
      }
      well.removeClass('xc-mined');
      for (var b = block; b <= 5; b++) say(b, chain, '');
    });
  };
})();

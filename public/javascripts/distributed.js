/*
 * The network seen at a glance: one column per computer, holding its copy of the
 * chain. The full blocks below stay the reference; the columns mirror them.
 * Only valid chains count when looking for the version shared by most computers.
 * Any copy that is broken, or valid but different from that version, is rejected.
 */
(function() {
  var BLOCKS = 5;

  function field(block, chain, name) { return $('#block' + block + 'chain' + chain + name); }
  function hashOf(block, chain) { return field(block, chain, 'hash').val(); }
  function isBroken(block, chain) { return field(block, chain, 'well').hasClass('well-error'); }

  window.setupNetwork = function(peers) {
    var pending = false;
    var common = 0;   // a computer holding the shared version, 0 when there is none

    function column(chain) { return $('.xc-peer[data-chain=' + chain + ']'); }
    function name(chain) { return column(chain).data('peer'); }

    function firstBroken(chain) {
      for (var b = 1; b <= BLOCKS; b++) if (isBroken(b, chain)) return b;
      return 0;
    }

    // the last hash depends on every block, so comparing it compares the whole copy
    function findCommon() {
      var votes = {}, best = 0, tie = false;
      for (var c = 1; c <= peers; c++) {
        if (firstBroken(c)) continue;
        var tip = hashOf(BLOCKS, c);
        votes[tip] = votes[tip] || {count: 0, chain: c};
        votes[tip].count++;
      }
      Object.keys(votes).forEach(function(tip) {
        var vote = votes[tip];
        if (!best || vote.count > best.count) { best = vote; tie = false; }
        else if (vote.count === best.count) tie = true;
      });
      return best && !tie ? best.chain : 0;
    }

    function refresh() {
      pending = false;
      common = findCommon();
      var mining = $('.xc-mining').length > 0, rejected = [];

      for (var c = 1; c <= peers; c++) {
        var col = column(c), broken = firstBroken(c);
        var agrees = common && !broken && hashOf(BLOCKS, c) === hashOf(BLOCKS, common);
        var refused = broken || (common && !agrees);
        if (refused) rejected.push(name(c));

        var verdict = agrees ? 'Copie identique aux autres'
          : broken ? 'Falsifiée : chaîne rompue au bloc ' + broken
          : common ? 'Chaîne valide, mais différente des autres'
          : 'Pas de majorité';
        var busy = $('#detail' + c + ' .xc-mining');
        if (busy.length) verdict = 'Minage du bloc ' + busy.find('input[id$=number]').val() + '…';

        col.toggleClass('xc-peer-ok', !!agrees).toggleClass('xc-peer-refused', !!refused)
          .find('.xc-peer-verdict').text(verdict);
        col.find('.xc-peer-screen').html(field(BLOCKS, c, 'hash').prev('.xc-print').html());
        col.find('.xc-peer-remine').toggleClass('xc-off', !broken).prop('disabled', mining);
        col.find('.xc-peer-copy').toggleClass('xc-off', !common || !!agrees).prop('disabled', mining);

        col.find('.xc-mini').each(function() {
          var b = $(this).data('block'), input = $(this).find('input')[0], data = field(b, c, 'data').val();
          if (document.activeElement !== input && input.value !== data) input.value = data;
          $(this).find('.xc-mini-print').html(field(b, c, 'hash').prev('.xc-print').html());
          $(this).toggleClass('xc-mini-broken', isBroken(b, c))
            .toggleClass('xc-mini-different', !!common && hashOf(b, c) !== hashOf(b, common) || isBroken(b, c));
        });
      }

      var text = 'Les ' + peers + ' copies sont identiques : modifie les données d’un ordinateur pour tricher.';
      if (!common) text = 'Aucune version n’est majoritaire : le réseau ne sait plus quelle copie croire.';
      else if (rejected.length === 1) text = (peers - 1) + ' copies sur ' + peers + ' sont d’accord : celle de l’ordinateur ' + rejected[0] + ' est rejetée.';
      else if (rejected.length) text = 'Les copies des ordinateurs ' + rejected.slice(0, -1).join(', ') + ' et ' + rejected[rejected.length - 1] + ' sont rejetées.';
      var status = $('#network-status');
      if (status.text() !== text) status.text(text);
      status.toggleClass('xc-status-broken', !common || rejected.length > 0);
    }

    // mining.js calls this each time a block changes
    window.onChainChange = function() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(refresh);
    };

    function show(chain) {
      $('.xc-detail').hide();
      $('#detail' + chain).show();
      $('.xc-detail-tab').each(function() {
        var on = $(this).data('chain') === chain;
        $(this).toggleClass('active', on).attr('aria-pressed', on);
      });
    }

    // the cheater's way out: mine every broken block again, one after the other
    function remine(chain) {
      var broken = firstBroken(chain);
      if (broken) mineBlock(broken, chain, function(found) { if (found) remine(chain); });
    }

    function copyCommon(chain) {
      for (var b = 1; b <= BLOCKS; b++) {
        ['number', 'nonce', 'data'].forEach(function(part) {
          field(b, chain, part).val(field(b, common, part).val());
        });
      }
      field(1, chain, 'data').trigger('input');   // recomputes the whole chain
    }

    $('.xc-peer').each(function() {
      var chain = $(this).data('chain');
      $(this).on('focusin', function() { show(chain); });
      $(this).find('.xc-mini input').on('input', function() {
        show(chain);
        field($(this).closest('.xc-mini').data('block'), chain, 'data').val(this.value).trigger('input');
      });
      $(this).find('.xc-peer-remine').click(function() { show(chain); remine(chain); });
      $(this).find('.xc-peer-copy').click(function() { show(chain); if (common) copyCommon(chain); });
    });
    $('.xc-detail-tab').click(function() { show($(this).data('chain')); });

    show(1);
    refresh();
  };
})();

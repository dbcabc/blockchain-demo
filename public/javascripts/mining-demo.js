/*
 * Block page: four demonstrations of mining, before the free block.
 * 1. .mh  one nonce per click, shown as four 16-sided dice, then the browser goes on alone
 * 2. .md  the number of zeros asked for, and what each of them costs
 * 3. .mr  how Bitcoin adjusts that difficulty every 2,016 blocks
 * 4. .mt  a mined block that somebody tries to change
 */
(function() {
  var FRAME_BUDGET = 12;   // ms of hashing per frame, so that the page stays fluid
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function hashOf(number, nonce, data) { return CryptoJS.SHA256(number + nonce + data).toString(); }
  function fr(n) { return n.toLocaleString('fr-FR'); }
  function zeros(n) { return new Array(n + 1).join('0'); }

  /* ---------- Mine by hand ---------- */
  function setupHand(root) {
    var NUMBER = '1', DATA = root.find('.mh-data').text(), ZEROS = 4, KEPT = 5;
    var SPEED_UP = 1.045;   // growth of the number of tries, per 1/60 s
    var next = root.find('.mh-next'), auto = root.find('.mh-auto'), again = root.find('.mh-again');
    var dice = root.find('.mh-die'), log = root.find('.mh-log');
    var nonce, last, frame = null;

    function say(title, text) {
      root.find('.mh-say strong').text(title);
      root.find('.mh-say span').text(text);
    }

    function show(hash) {
      root.find('.mh-nonce').text(fr(nonce));
      root.find('.mh-count').text(fr(nonce + 1));
      dice.each(function(i) {
        $(this).toggleClass('mh-ok', hash[i] === '0').find('b').text(hash[i]);
      });
      root.find('.mh-hash').empty().append($('<b>').text(hash.substr(0, ZEROS)), document.createTextNode(hash.substr(ZEROS)));
    }

    function remember(hash) {
      log.children('.mh-empty').remove();
      $('<li>').append($('<span>').text('nonce ' + fr(nonce)), $('<code>').text(hash.substr(0, ZEROS) + '…'),
        $('<em>').text(isWon(hash) ? 'gagné' : 'perdu')).toggleClass('mh-won', isWon(hash)).prependTo(log);
      log.children().slice(KEPT).remove();
    }

    function isWon(hash) { return hash.substr(0, ZEROS) === zeros(ZEROS); }

    function roll() {
      if (calm) return;
      root.removeClass('mh-roll');
      root[0].offsetWidth;   // restarts the animation
      root.addClass('mh-roll');
    }

    function won() {
      root.removeClass('mh-running').addClass('mh-done');
      next.add(auto).prop('disabled', true);
      auto.text('Laisser l’ordinateur continuer');
      say('Gagné en ' + fr(nonce + 1) + ' essais !',
        'Le nonce ' + fr(nonce) + ' donne quatre zéros : le bloc est validé. Pour le vérifier, un seul calcul suffit.');
    }

    function tryNext() {
      nonce++;
      last = hashOf(NUMBER, nonce, DATA);
      return isWon(last);
    }

    function byHand() {
      var found = tryNext(), hits = last.substr(0, ZEROS).split('0').length - 1;
      show(last);
      remember(last);
      roll();
      if (found) return won();
      if (nonce === 0) say('Perdu.', 'Il faut quatre zéros. On change le nonce et on relance.');
      else if (nonce < 4) say('Encore perdu.', hits ? 'Un zéro ne suffit pas, et il ne sera pas gardé au prochain essai.' : 'Le nonce n’a augmenté que de 1, et le hash est complètement différent.');
      else say('Toujours perdu.', 'Aucune astuce : le résultat est imprévisible, il faut essayer. L’ordinateur peut le faire bien plus vite que toi.');
    }

    function pause() {
      cancelAnimationFrame(frame);
      frame = null;
      root.removeClass('mh-running');
      next.prop('disabled', false);
      auto.text('Laisser l’ordinateur continuer');
      if (last) remember(last);
      say('En pause.', 'Déjà ' + fr(nonce + 1) + ' essais, et toujours pas de quatre zéros.');
    }

    function byComputer() {
      if (frame !== null) return pause();
      var started = performance.now();
      root.removeClass('mh-roll').addClass('mh-running');
      next.prop('disabled', true);
      auto.text('Mettre en pause');
      say('L’ordinateur essaie…', 'Il fait exactement comme toi : nonce suivant, nouveau hash, on regarde les quatre premiers caractères.');

      function step() {
        var now = performance.now(), end = now + FRAME_BUDGET, tries = 0, found;
        var pace = calm ? Infinity : Math.pow(SPEED_UP, (now - started) * 0.06);
        do {
          found = tryNext();
          tries++;
        } while (!found && tries < pace && performance.now() < end);
        show(last);
        if (found) {
          frame = null;
          remember(last);
          won();
        } else {
          frame = requestAnimationFrame(step);
        }
      }
      frame = requestAnimationFrame(step);
    }

    function reset() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      nonce = -1;
      last = null;
      root.removeClass('mh-running mh-done mh-roll');
      next.add(auto).prop('disabled', false);
      auto.text('Laisser l’ordinateur continuer');
      root.find('.mh-nonce').text('?');
      root.find('.mh-count').text('0');
      root.find('.mh-hash').text('pas encore calculé');
      dice.removeClass('mh-ok').find('b').text('?');
      log.html('<li class="mh-empty">Tes essais s’afficheront ici.</li>');
      say('À toi de lancer les dés.', 'Le but : obtenir quatre zéros.');
    }

    next.click(byHand);
    auto.click(byComputer);
    again.click(reset);
    reset();
  }

  /* ---------- Choose the difficulty ---------- */
  function setupDifficulty(root) {
    var MAX = 5, KEPT = 4;
    var slider = root.find('.md-slider'), button = root.find('.md-mine'), log = root.find('.md-log');
    var level = 0, frame = null;

    // the surface of each square is the average number of tries: 16 times more, so a side 4 times longer
    function drawSquares() {
      var svg = '', side = 320;
      for (var n = MAX; n >= 1; n--, side /= 4) {
        svg += '<rect class="md-square" data-level="' + n + '" x="1" y="' + (321 - side) + '" width="' + side + '" height="' + side + '"/>';
      }
      root.find('.md-squares').html('<svg viewBox="0 0 322 322" aria-hidden="true">' + svg + '</svg>');
    }

    function slots(hash) {
      root.find('.md-slot').each(function(i) {
        var asked = i < level;
        $(this).toggleClass('md-asked', asked).toggleClass('md-ok', asked && !!hash && hash[i] === '0')
          .text(hash ? hash[i] : asked ? '0' : '·');
      });
    }

    function say(text) { root.find('.md-say').text(text); }

    function stop() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      root.removeClass('md-running');
      button.text('Miner un bloc');
    }

    function choose() {
      stop();
      level = +slider.val();
      var average = Math.pow(16, level);
      root.find('.md-level').text(level + (level > 1 ? ' zéros' : ' zéro'));
      slider.attr('aria-valuetext', level + (level > 1 ? ' zéros' : ' zéro'));
      root.find('.md-average').text(fr(average));
      root.find('.md-square').each(function() {
        this.classList.toggle('md-on', +this.getAttribute('data-level') === level);   // jQuery cannot do it in SVG
      });
      root.find('.md-times').text(level === 1 ? 'Une chance sur 16 à chaque essai.'
        : 'Une chance sur ' + fr(average) + ' à chaque essai, soit 16 fois plus de travail qu’avec ' + (level - 1) + (level > 2 ? ' zéros.' : ' zéro.'));
      slots(null);
      say('');
    }

    function mineOne() {
      if (frame !== null) {
        stop();
        say('Arrêté avant d’avoir trouvé.');
        return;
      }
      // a new block each time, otherwise the answer would always be the same
      var data = 'Bloc d’essai ' + Math.random(), nonce = -1, spent = 0, goal = zeros(level), wanted = level;
      root.addClass('md-running');
      button.text('Arrêter');

      function step() {
        var start = performance.now(), hash, found;
        do {
          nonce++;
          hash = hashOf('1', nonce, data);
          found = hash.substr(0, wanted) === goal;
        } while (!found && performance.now() - start < FRAME_BUDGET);
        spent += performance.now() - start;
        slots(hash);
        if (!found) {
          say('Essai n° ' + fr(nonce + 1));
          frame = requestAnimationFrame(step);
          return;
        }
        stop();
        var time = spent < 100 ? 'moins de 0,1 s' : fr(Math.round(spent / 100) / 10) + ' s';
        say('Trouvé en ' + fr(nonce + 1) + (nonce ? ' essais' : ' essai') + ', ' + time + ' de calcul.');
        log.children('.md-empty').remove();
        $('<li>').append($('<code>').text(goal), $('<span>').text(fr(nonce + 1) + (nonce ? ' essais' : ' essai')), $('<em>').text(time)).prependTo(log);
        log.children().slice(KEPT).remove();
      }
      frame = requestAnimationFrame(step);
    }

    drawSquares();
    slider.on('input change', function() { if (+slider.val() !== level) choose(); });
    button.click(mineOne);
    choose();
  }

  /* ---------- Who chooses the number of zeros: Bitcoin's adjustment, one period per click ---------- */
  function setupRetarget(root) {
    var GOAL = 10, KEPT = 8, MOST = 16;   // minutes per block, bars on screen, highest power and difficulty
    var START = 0x10000;                  // first 8 characters of the limit: a hash below 00010000 has four zeros
    var bars = root.find('.mr-bars'), power, difficulty, period;

    function say(title, text) {
      root.find('.mh-say strong').text(title);
      root.find('.mh-say span').text(text);
    }

    function times(n) { return n >= 1 ? '× ' + fr(n) : '÷ ' + fr(1 / n); }

    function show() {
      root.find('.mr-power').text(times(power));
      root.find('.mr-difficulty').text(times(difficulty));
      root.find('.mr-limit').text(('0000000' + (START / difficulty).toString(16)).slice(-8) + '…');
      root.find('.mr-go').each(function() {
        var after = power * $(this).data('factor');
        $(this).prop('disabled', after > MOST || after < 1 / MOST);
      });
    }

    function addBar(minutes) {
      period++;
      $('<li>').addClass(minutes < GOAL ? 'mr-fast' : minutes > GOAL ? 'mr-slow' : '')
        .append($('<b>').text(minutes + ' min').css('height', minutes / 24 * 100 + '%'), $('<span>').text(period)).appendTo(bars);
      bars.children().slice(0, -KEPT).remove();
    }

    function play(factor) {
      power *= factor;
      var minutes = GOAL * difficulty / power;   // the difficulty still is the one of the previous period
      difficulty = power;                        // never more than 4 times higher or lower here, as Bitcoin requires
      addBar(minutes);
      show();
      if (minutes < GOAL) say('Trop rapide : ' + minutes + ' min.', 'Le réseau double la difficulté pour la période suivante. Clique sur « Autant de mineurs » pour voir l’effet.');
      else if (minutes > GOAL) say('Trop lent : ' + minutes + ' min.', 'Le réseau divise la difficulté par deux pour la période suivante. Clique sur « Autant de mineurs » pour voir l’effet.');
      else say('Pile à l’objectif.', 'Un bloc toutes les 10 minutes : la difficulté ne change pas.');
    }

    function reset() {
      power = difficulty = 1;
      period = 0;
      bars.empty();
      addBar(GOAL);
      show();
      say('Tout est réglé.', 'Un bloc toutes les 10 minutes. Que se passe-t-il si des mineurs arrivent ?');
    }

    root.find('.mr-go').click(function() { play(+$(this).data('factor')); });
    root.find('.mr-again').click(reset);
    reset();
  }

  /* ---------- Try to cheat: change a mined block ---------- */
  function setupCheat(root) {
    var HONEST = 'Alice paie 20 € à Bob', FORGED = 'Alice paie 90 € à Bob', NONCE = 28928, ZEROS = 4, SPEED_UP = 1.045;
    var cheat = root.find('.mt-cheat'), mine = root.find('.mt-mine'), frame = null, data, nonce;

    function say(title, text) {
      root.find('.mh-say strong').text(title);
      root.find('.mh-say span').text(text);
    }

    function show() {
      var hash = hashOf('1', nonce, data), valid = hash.substr(0, ZEROS) === zeros(ZEROS);
      root.toggleClass('mh-done', valid).toggleClass('mt-broken', !valid);
      root.find('.mt-data').text(data);
      root.find('.mh-nonce').text(fr(nonce));
      root.find('.mt-mined').text(frame === null && !valid ? '?' : fr(nonce + 1));
      root.find('.mh-hash').empty().append($('<b>').text(hash.substr(0, ZEROS)), document.createTextNode(hash.substr(ZEROS)));
      root.find('.mt-check').text(valid ? 'Vérification : le hash commence par 0000, le bloc est valide.'
        : 'Vérification : le hash commence par ' + hash.substr(0, ZEROS) + ', le bloc est refusé.');
      return valid;
    }

    function reset() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      data = HONEST;
      nonce = NONCE;
      show();
      cheat.prop('disabled', false);
      mine.prop('disabled', true);
      say('Un bloc honnête.', 'Il a été miné : son hash commence par quatre zéros. Essaie de changer le montant.');
    }

    cheat.click(function() {
      data = FORGED;
      show();
      cheat.prop('disabled', true);
      mine.prop('disabled', false);
      say('Démasquée !', 'Un seul chiffre a changé, et le hash n’a plus rien à voir. Le sceau est brisé, et tout le monde le voit en un calcul.');
    });

    mine.click(function() {
      var started = performance.now();
      nonce = -1;
      mine.prop('disabled', true);
      say('Tout est à refaire…', 'L’ancien nonce ne marche plus. Il faut en chercher un autre, depuis le début.');

      function step() {
        var now = performance.now(), end = now + FRAME_BUDGET, tries = 0, found;
        var pace = calm ? Infinity : Math.pow(SPEED_UP, (now - started) * 0.06);
        do {
          nonce++;
          tries++;
          found = hashOf('1', nonce, data).substr(0, ZEROS) === zeros(ZEROS);
        } while (!found && tries < pace && performance.now() < end);
        if (found) {
          frame = null;
          show();
          say('Miné à nouveau, mais…', 'Il a fallu ' + fr(nonce + 1) + ' essais pour ce seul bloc. Dans une chaîne, il faudrait aussi miner à nouveau tous les blocs suivants, plus vite que tout le réseau.');
        } else {
          show();
          frame = requestAnimationFrame(step);
        }
      }
      frame = requestAnimationFrame(step);
    });

    root.find('.mh-again').click(reset);
    reset();
  }

  $(function() {
    $('.mh:not(.mt)').each(function() { setupHand($(this)); });
    $('.md').each(function() { setupDifficulty($(this)); });
    $('.mr').each(function() { setupRetarget($(this)); });
    $('.mt').each(function() { setupCheat($(this)); });
  });
})();

/* Shared by the animated scenes of the Cryptographie page. */
(function() {
  // the "Previous / Next" bar under a scene; render(step, still, previous) draws the step
  window.setupSteps = function(box, steps, render) {
    var step = 0, dots = $(box).find('.p2b-dots');

    function go(to, still) {
      var previous = step;
      step = to;
      $(box).attr('data-step', step + 1);
      for (var i = 1; i <= steps.length; i++) $(box).toggleClass('p2b-from-' + i, i <= step + 1);
      $(box).find('.p2b-caption strong').text(steps[step][0]);
      $(box).find('.p2b-caption span').text(typeof steps[step][1] === 'function' ? steps[step][1]() : steps[step][1]);
      dots.children().each(function(i) { $(this).toggleClass('active', i === step).attr('aria-current', i === step ? 'step' : null); });
      $(box).find('.p2b-prev').prop('disabled', step === 0);
      $(box).find('.p2b-next').text(step === steps.length - 1 ? 'Revoir' : 'Suivant');
      if (render) render(step, still, previous);
    }

    steps.forEach(function(s, i) {
      $('<button type="button" class="p2b-dot"></button>').text(i + 1).attr('aria-label', 'Étape ' + (i + 1) + ' : ' + s[0])
        .click(function() { go(i); }).appendTo(dots);
    });
    $(box).find('.p2b-prev').click(function() { if (step > 0) go(step - 1); });
    $(box).find('.p2b-next').click(function() { go((step + 1) % steps.length); });
    go(0, true);
    return {refresh: function() { go(step, true); }};
  };

  // on a narrow screen the scene scrolls sideways: keep x (0 to 1080) in view
  window.followScene = function(box, x, smooth) {
    var scene = $(box).find('.p2b-scene')[0];
    scene.scrollTo({left: x / 1080 * scene.scrollWidth - scene.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto'});
  };

  var EYES = '<circle cx="-12" cy="74" r="3.5" fill="#070037"/><circle cx="12" cy="74" r="3.5" fill="#070037"/>';
  var DISGUISE = '<path class="sm-line" fill="#070037" d="M-54 58 H54 L30 50 L24 22 H-24 L-30 50 Z"/>' +
    '<g class="sm-line" fill="#070037"><rect x="-26" y="68" width="21" height="13" rx="5"/><rect x="5" y="68" width="21" height="13" rx="5"/><path d="M-5 73 H5"/></g>';
  var PEOPLE = {
    alice: ['Alice', '#70ee97', EYES],
    eve: ['Ève', '#ffb8ae', DISGUISE],
    bob: ['Bob', '#a9ccff', EYES]
  };

  window.drawPerson = function(who, x, role) {
    var p = PEOPLE[who];
    return '<g transform="translate(' + x + ' 0)"><path class="sm-line" fill="' + p[1] + '" d="M-62 172 C-62 128 -34 118 0 118 C34 118 62 128 62 172 Z"/>' +
      '<circle class="sm-line" cy="78" r="36" fill="#fff"/><path class="sm-line" fill="none" d="M-12 90 Q0 100 12 90"/>' + p[2] +
      '<text y="200" class="p2b-title" text-anchor="middle">' + p[0] + '</text>' +
      '<text y="220" class="sm-small" text-anchor="middle">' + role + '</text></g>';
  };

  window.drawKey = function(label) {
    return '<path class="sm-line" fill="#ffe45c" d="M17 -6 H62 V14 H52 V6 H44 V11 H34 V6 H17 Z"/>' +
      '<circle class="sm-line" r="20" fill="#ffe45c"/><text class="sm-key-number" y="6" text-anchor="middle">' + (label || '') + '</text>';
  };

  window.drawLock = function(color, mark) {
    return '<path class="pk-shackle" d="M-13 -8 V-20 A13 13 0 0 1 13 -20 V-8" fill="none"/>' +
      '<rect class="sm-line" x="-22" y="-9" width="44" height="34" rx="6" fill="' + color + '"/>' +
      (mark || '<circle cy="5" r="4.5" fill="#070037"/><path d="M0 6 V15" stroke="#070037" stroke-width="4" stroke-linecap="round"/>');
  };

  // a chest centred on 0,0: lid, body and the letter that comes out of it
  window.drawChest = function(words) {
    return '<g class="pk-lid"><path class="sm-line" fill="#d9a066" d="M-58 -10 V-20 Q-58 -34 -44 -34 H44 Q58 -34 58 -20 V-10 Z"/></g>' +
      '<g class="pk-letter"><rect class="sm-line" x="-46" y="-34" width="92" height="46" rx="3" fill="#fff"/><text class="pk-words" y="-7" text-anchor="middle">' + words + '</text></g>' +
      '<rect class="sm-line" x="-58" y="-10" width="116" height="48" rx="4" fill="#c98b4e"/><path class="sm-line" d="M-40 -10 V38 M40 -10 V38"/>';
  };
})();

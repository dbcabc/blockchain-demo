/*
 * Draws a chain between consecutive blocks: from the "Hash" row of a block
 * to the "Prev" row of the next one. Both rows share the colour of the link.
 * When a block becomes invalid (.well-error), the chain leaving it snaps, and
 * the break spreads block after block. It joins up again once the block is mined.
 * Usage: drawChain(rowElement, chain, numberOfBlocks, onChange)
 *   onChange(firstInvalidBlock) is called at start and on every change; 0 = all valid
 */
(function() {
  var COLORS = ['#ffe45c', '#c9a8ff', '#8fc1ff', '#ffb27a'];
  var NAVY = '#070037';
  var EYELET = 12;     // distance from the card edge to the hole the chain goes through
  var LINKS = 7;       // the middle one is the link that breaks
  var CASCADE = 380;   // ms between a block turning red and the next one
  var NS = 'http://www.w3.org/2000/svg';

  function el(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    for (var key in attrs) node.setAttribute(key, attrs[key]);
    parent.appendChild(node);
    return node;
  }

  // the same shape twice, thick navy then thinner colour: a coloured ring with an outline
  function outlined(name, attrs, parent, cap) {
    ['xc-link-outline', 'xc-link-fill'].forEach(function(cls) {
      var node = el(name, attrs, parent);
      node.setAttribute('class', cls);
      node.setAttribute('stroke-linecap', cap || 'round');
    });
  }

  // half a chain, drawn from its hole (0,0) towards the right; ends with half a link
  function drawHalf(parent, step) {
    var over = 5, r = 8, half = (LINKS - 1) / 2;
    el('circle', {cx: 0, cy: 0, r: 7, fill: NAVY}, parent);
    outlined('rect', {x: step - over, y: -r, width: step + 2 * over, height: 2 * r, rx: r}, parent);
    var left = half * step - over, middle = (half + 0.5) * step + 0.3;
    outlined('path', {
      d: 'M' + middle + ' ' + (-r) + ' H' + (left + r) + ' A' + r + ' ' + r + ' 0 0 0 ' + (left + r) + ' ' + r + ' H' + middle
    }, parent, 'butt');
    for (var i = 0; i < half; i += 2) {   // links seen edge-on, passing through the others
      outlined('line', {x1: i === 0 ? 0 : i * step - 1, y1: 0, x2: (i + 1) * step + 1, y2: 0}, parent);
    }
  }

  function drawLink(svg, from, to, color) {
    var dx = to.x - from.x, dy = to.y - from.y;
    var length = Math.sqrt(dx * dx + dy * dy);
    var angle = Math.atan2(dy, dx) * 180 / Math.PI;
    var link = el('g', {'class': 'xc-link'}, svg);
    link.style.setProperty('--link', color);

    // [hole, direction towards the other hole, direction once broken]
    [[from, angle, 58], [to, angle + 180, 122]].forEach(function(side) {
      var turn = ((side[2] - side[1] + 540) % 360) - 180;
      var place = el('g', {transform: 'translate(' + side[0].x + ' ' + side[0].y + ') rotate(' + side[1] + ')'}, link);
      var swing = el('g', {'class': 'xc-link-half'}, place);
      swing.style.setProperty('--drop', turn + 'deg');
      drawHalf(swing, length / LINKS);
    });

    // sparks where the chain snaps
    var burst = el('g', {transform: 'translate(' + (from.x + to.x) / 2 + ' ' + (from.y + to.y) / 2 + ')'}, link);
    var sparks = el('g', {'class': 'xc-link-sparks'}, burst);
    for (var a = 0; a < 360; a += 45) {
      el('line', {x1: 14, y1: 0, x2: 26, y2: 0, transform: 'rotate(' + a + ')'}, sparks);
    }
    return link;
  }

  window.drawChain = function(row, chain, count, onChange) {
    var svg = el('svg', {'class': 'xc-chain-links', 'aria-hidden': 'true'}, row);
    var links = {};    // links[b] goes from block b to block b+1
    var invalid = {};

    function field(block, name) { return document.getElementById('block' + block + 'chain' + chain + name); }
    function well(block) { return field(block, 'well'); }

    for (var b = 1; b < count; b++) {
      [[b, 'hash', 'xc-link-out'], [b + 1, 'previous', 'xc-link-in']].forEach(function(side) {
        var group = $(field(side[0], side[1])).closest('.form-group');
        group.addClass(side[2])[0].style.setProperty('--link', COLORS[(b - 1) % COLORS.length]);
      });
    }

    function draw() {
      var origin = row.getBoundingClientRect();
      function point(block, name, edge) {
        var card = well(block).getBoundingClientRect(), input = field(block, name).getBoundingClientRect();
        return {
          x: (edge === 'right' ? card.right - EYELET : card.left + EYELET) - origin.left + row.scrollLeft,
          y: input.top + input.height / 2 - origin.top
        };
      }
      var last = well(count).getBoundingClientRect();
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.setAttribute('width', last.right - origin.left + row.scrollLeft);
      svg.setAttribute('height', row.clientHeight);
      for (var b = 1; b < count; b++) {
        links[b] = drawLink(svg, point(b, 'hash', 'right'), point(b + 1, 'previous', 'left'), COLORS[(b - 1) % COLORS.length]);
        if (invalid[b]) links[b].classList.add('xc-broken');
      }
    }

    // compares the colour of the cards with what is drawn, and breaks or mends the chain
    function refresh() {
      var first = 0, firstChanged = 0;
      for (var b = 1; b <= count; b++) {
        var bad = well(b).classList.contains('well-error');
        if (bad && !first) first = b;
        if (bad && !invalid[b]) {
          firstChanged = firstChanged || b;
          var delay = (b - firstChanged) * CASCADE;
          well(b).style.transitionDelay = delay + 'ms';
          if (links[b]) {
            links[b].style.setProperty('--delay', delay + CASCADE / 2 + 'ms');
            links[b].classList.add('xc-broken', 'xc-snap');
          }
        } else if (!bad && invalid[b]) {
          well(b).style.transitionDelay = '0ms';
          if (links[b]) {
            links[b].style.setProperty('--delay', '0ms');
            links[b].classList.remove('xc-broken', 'xc-snap');
          }
        }
        invalid[b] = bad;
      }
      if (onChange) onChange(first);
    }

    draw();
    refresh();

    // blockchain.js switches the class of the cards; this runs before the browser repaints
    var watcher = new MutationObserver(refresh);
    for (var w = 1; w <= count; w++) watcher.observe(well(w), {attributes: true, attributeFilter: ['class']});

    // a card changes size with the window, the fonts, or a resized Data field
    if (window.ResizeObserver) {
      var observer = new ResizeObserver(draw);
      for (var i = 1; i <= count; i++) observer.observe(well(i));
    } else {
      $(window).on('resize load', draw);
    }
  };
})();

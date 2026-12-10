/*
 * A Drop in the Ocean: The Game
 * You manage Microsoft's Natick underwater data center for 24 months.
 * Game logic first, then the page code at the bottom.
 */
(function (root) {
  'use strict';

  var START = { servers: 864, budget: 46, trust: 50 };
  var MONTHS = 24;
  var INCOME = -1;      // power and crew cost a little more than customers pay, every month
  var LOSS_SCALE = 4;   // makes dead servers hurt more than in real life
  var DRIFT = -1;       // your boss gets a little more impatient every month

  // Each outcome: p = chance, text = what happens, s/b/t = change in servers/budget/trust.
  // scene = which picture to show. icon = emoji on the dialog and the buttons.
  var EVENTS = [
    {
      title: 'Barnacles move in', icon: '🐚', scene: 'barnacles',
      text: 'A layer of algae and barnacles is growing on the pod. The sea anemones are getting big.',
      choices: [
        { label: 'Ignore them', icon: '🙈', outcomes: [
          { p: 0.8, text: 'They are just decorating. The servers do not care.' },
          { p: 0.2, text: 'Barnacles clog a heat exchanger. A few servers overheat.', s: -3 }
        ] },
        { label: 'Send a diver to scrub', icon: '🤿', cost: 8, outcomes: [
          { p: 1, text: 'Squeaky clean. The diver says the anemones were cute.', b: -8, t: 2 }
        ] }
      ]
    },
    {
      title: 'A storm hits Orkney', icon: '⛈️', scene: 'storm',
      text: 'Waves crash on the surface far above you. The pod barely notices, but the power cable might.',
      choices: [
        { label: 'Ride it out', icon: '🤞', outcomes: [
          { p: 0.7, text: 'The pod does not even wobble.' },
          { p: 0.3, text: 'A cable glitch knocks out part of a rack.', s: -3 }
        ] },
        { label: 'Switch to backup power', icon: '🔋', cost: 6, outcomes: [
          { p: 1, text: 'Smooth sailing. Nobody notices a thing.', b: -6, t: 1 }
        ] }
      ]
    },
    {
      title: 'A server goes dark', icon: '💀', scene: 'dead',
      text: 'One server has died. You cannot open the pod to fix it. It is sealed shut, 117 feet underwater.',
      choices: [
        { label: 'Route work around it', icon: '🔀', outcomes: [
          { p: 1, text: 'The rest pick up the slack. That server is gone for good.', s: -1 }
        ] },
        { label: 'Run remote diagnostics', icon: '🔧', cost: 5, outcomes: [
          { p: 0.5, text: 'You find a loose fan setting and fix it remotely. Nice work.', b: -5, t: 2 },
          { p: 0.5, text: 'Nothing to fix. It is just dead.', b: -5, s: -1 }
        ] }
      ]
    },
    {
      title: 'A big customer wants more', icon: '🏢', scene: 'customer',
      text: 'Azure wants to run heavier workloads on your pod. The money is tempting.',
      choices: [
        { label: 'Say yes', icon: '🤝', outcomes: [
          { p: 0.6, text: 'Everything runs hot but holds. Payday!', b: 15, t: 2 },
          { p: 0.4, text: 'It overheats. You lose servers and the customer is annoyed.', b: 5, s: -5, t: -4 }
        ] },
        { label: 'Politely say no', icon: '🙅', outcomes: [
          { p: 1, text: 'Safe, but the customer sulks.', t: -2 }
        ] }
      ]
    },
    {
      title: 'Heat wave warms the sea', icon: '🌡️', scene: 'heat',
      text: 'The water around the pod is a few degrees warmer than usual. Free cooling is less free.',
      choices: [
        { label: 'Turn up the cooling pumps', icon: '💨', cost: 6, outcomes: [
          { p: 1, text: 'Cool as ever. Your electricity bill is not.', b: -6 }
        ] },
        { label: 'Do nothing', icon: '😎', outcomes: [
          { p: 0.5, text: 'No problem at all. Lucky you.' },
          { p: 0.5, text: 'A few servers overheat and die.', s: -2, t: -2 }
        ] }
      ]
    },
    {
      title: 'Scientists need computing power', icon: '🧬', scene: 'science',
      text: 'Researchers want your idle servers to help search for a COVID-19 vaccine.',
      choices: [
        { label: 'Donate the capacity', icon: '💝', outcomes: [
          { p: 1, text: 'You help the science. Everyone loves you.', t: 8, b: -3 }
        ] },
        { label: 'Charge them for it', icon: '💵', outcomes: [
          { p: 1, text: 'They pay, but word gets around.', b: 10, t: -5 }
        ] }
      ]
    },
    {
      title: 'A crab visits', icon: '🦀', scene: 'crab',
      text: 'A crab crawls across the pod, as if it owns the place.',
      choices: [
        { label: 'Name the crab', icon: '🏷️', outcomes: [
          { p: 1, text: 'You name it Kevin. The whole team is thrilled.', t: 3 }
        ] },
        { label: 'Ignore the crab', icon: '😐', outcomes: [
          { p: 1, text: 'Kevin does not care what you think.' }
        ] }
      ]
    },
    {
      title: 'The boss wants an update', icon: '👔', scene: 'boss',
      text: 'Microsoft headquarters asks how the experiment is going.',
      choices: [
        { label: 'Hype it up', icon: '🚀', outcomes: [
          { p: 0.6, text: 'The boss is thrilled.', t: 6 },
          { p: 0.4, text: 'The boss finds out you exaggerated.', t: -7 }
        ] },
        { label: 'Be honest about the risks', icon: '🤓', outcomes: [
          { p: 1, text: 'The boss appreciates the honesty.', t: 2 }
        ] }
      ]
    },
    {
      title: 'Budget review', icon: '🧾', scene: 'budget',
      text: 'Finance has questions about your spending.',
      choices: [
        { label: 'Cut a corner', icon: '✂️', outcomes: [
          { p: 0.65, text: 'You save a bundle.', b: 12 },
          { p: 0.35, text: 'The corner was holding up a rack.', b: 12, s: -3, t: -3 }
        ] },
        { label: 'Defend your spending', icon: '🛡️', outcomes: [
          { p: 1, text: 'You win the argument, barely.', t: 3, b: -3 }
        ] }
      ]
    },
    {
      title: 'A fishing boat drifts close', icon: '🚢', scene: 'boat',
      text: 'A trawler is dragging a net near your power cable.',
      choices: [
        { label: 'Radio them to move', icon: '📻', outcomes: [
          { p: 1, text: 'They wave and move on.', t: 1 }
        ] },
        { label: 'Hope for the best', icon: '🙏', outcomes: [
          { p: 0.7, text: 'They miss it. Phew.' },
          { p: 0.3, text: 'Snag! The cable is damaged and repairs are pricey.', s: -4, b: -10 }
        ] }
      ]
    },
    {
      title: 'A journalist calls', icon: '📰', scene: 'press',
      text: 'A tech reporter wants a story about the data center in the sea.',
      choices: [
        { label: 'Give an interview', icon: '🎤', outcomes: [
          { p: 0.7, text: 'Great press!', t: 5 },
          { p: 0.3, text: 'They only print the part where you said "um."', t: -3 }
        ] },
        { label: 'No comment', icon: '🤐', outcomes: [
          { p: 1, text: 'Nothing happens. The ocean stays quiet.' }
        ] }
      ]
    },
    {
      title: 'The power flickers', icon: '⚡', scene: 'power',
      text: 'The Orkney grid, run on wind and waves, takes a moment.',
      choices: [
        { label: 'Switch to batteries', icon: '🔋', cost: 5, outcomes: [
          { p: 1, text: 'No hiccup at all.', b: -5 }
        ] },
        { label: 'Wait it out', icon: '⏳', outcomes: [
          { p: 0.6, text: 'It passes.' },
          { p: 0.4, text: 'A rack reboots badly and loses a few servers.', s: -2 }
        ] }
      ]
    },
    {
      title: 'A tidal turbine test next door', icon: '🌀', scene: 'turbine',
      text: 'Engineers nearby are testing tidal turbines. The water gets bumpy.',
      choices: [
        { label: 'Ask to swap data', icon: '🤝', outcomes: [
          { p: 1, text: 'New friends and a new idea or two.', t: 3 }
        ] },
        { label: 'Ignore it', icon: '🙄', outcomes: [
          { p: 1, text: 'Meh. The bumps stop.' }
        ] }
      ]
    },
    {
      title: 'A quiet month', icon: '😴', scene: 'quiet',
      text: 'Nothing happens. Hundreds of servers hum along in the dark.',
      choices: [
        { label: 'Enjoy the quiet', icon: '🌊', outcomes: [
          { p: 1, text: 'The ocean is very peaceful today.', b: 3 }
        ] }
      ]
    },
    {
      title: 'Your pod warms the water', icon: '🌡️', scene: 'plume',
      text: 'Your servers give off heat and the sea carries it away. Engineers say the warming is tiny, but a scientist wants proof that holds up over the long run.',
      choices: [
        { label: 'Install temperature sensors', icon: '📡', cost: 5, outcomes: [
          { p: 1, text: 'The data shows only a small warm patch. You share it, and scientists respect that.', b: -5, t: 4 }
        ] },
        { label: 'Trust the estimate', icon: '🤷', outcomes: [
          { p: 0.7, text: 'Nobody asks. For now.' },
          { p: 0.3, text: 'A researcher says nobody has tracked the long-term effects. Bad headline.', t: -6 }
        ] }
      ]
    },
    {
      title: 'Fish move in', icon: '🐟', scene: 'fish',
      text: 'Crabs and fish gather around the pod within a day. It is turning into a little reef, and barnacles love it too.',
      choices: [
        { label: 'Let the sea life stay', icon: '🐠', outcomes: [
          { p: 0.7, text: 'A mini reef! Marine biologists are delighted.', t: 4 },
          { p: 0.3, text: 'Growth blocks a cooling intake. A few servers overheat.', s: -2 }
        ] },
        { label: 'Coat the pod in anti-fouling paint', icon: '🎨', cost: 5, outcomes: [
          { p: 0.6, text: 'Squeaky clean pod, and the servers stay cool.', b: -5 },
          { p: 0.4, text: 'The paint flakes into the sea. An ocean group is furious.', b: -5, t: -5 }
        ] }
      ]
    },
    {
      title: 'A whale swims by', icon: '🐋', scene: 'whale',
      text: 'Whale watchers ask if noise from your pumps and service ships could bother whales. Underwater noise is a real worry for ocean life.',
      choices: [
        { label: 'Run a noise test', icon: '🎧', cost: 6, outcomes: [
          { p: 1, text: 'Quiet enough. You share the results and everyone relaxes.', b: -6, t: 4 }
        ] },
        { label: 'Say it is probably fine', icon: '🙂', outcomes: [
          { p: 0.6, text: 'Nobody checks. Phew.' },
          { p: 0.4, text: 'A conservation group calls you out for not testing.', t: -6 }
        ] }
      ]
    },
    {
      title: 'Local fishers want a say', icon: '🎣', scene: 'fishers',
      text: 'Fishing families near Orkney use these waters. They worry about nets, cables, and who gets to use the sea.',
      choices: [
        { label: 'Hold a town meeting', icon: '🏘️', cost: 3, outcomes: [
          { p: 1, text: 'Tea, honest talk, and a deal on fishing routes.', b: -3, t: 4 }
        ] },
        { label: 'Stick to your permit', icon: '📄', outcomes: [
          { p: 0.6, text: 'Legal, and quiet.' },
          { p: 0.4, text: 'The local paper runs an angry story.', t: -5 }
        ] }
      ]
    },
    {
      title: 'Who gets the benefit?', icon: '🌍', scene: 'access',
      text: 'Sea-side servers can sit close to millions of people in coastal cities. Nearby towns and schools still have slow internet.',
      choices: [
        { label: 'Give cheap access to local schools', icon: '🏫', cost: 4, outcomes: [
          { p: 1, text: 'Students get faster internet. Great story.', b: -4, t: 5 }
        ] },
        { label: 'Sell only to big customers', icon: '🏦', outcomes: [
          { p: 1, text: 'Profit is up, but the local paper asks why the town gets nothing.', b: 10, t: -4 }
        ] }
      ]
    }
  ];

  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }

  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function newGame(rng) {
    return { month: 1, servers: START.servers, budget: START.budget, trust: START.trust, bag: [], rng: rng || Math.random, over: null };
  }

  function nextEvent(g) {
    if (!g.bag.length) g.bag = shuffle(EVENTS.map(function (e, i) { return i; }), g.rng);
    return EVENTS[g.bag.pop()];
  }

  function canAfford(g, choice) { return (choice.cost || 0) <= g.budget; }

  function resolve(g, choice) {
    var r = g.rng(), acc = 0, pick = choice.outcomes[choice.outcomes.length - 1];
    for (var i = 0; i < choice.outcomes.length; i++) {
      acc += choice.outcomes[i].p;
      if (r < acc) { pick = choice.outcomes[i]; break; }
    }
    g.servers = clamp(g.servers + (pick.s || 0) * LOSS_SCALE, 0, START.servers);
    g.budget += (pick.b || 0);
    g.trust = clamp(g.trust + (pick.t || 0), 0, 100);
    return pick;
  }

  // Call after the result screen: monthly costs, then checks win and lose.
  function endMonth(g) {
    g.budget += INCOME;
    g.trust = clamp(g.trust + DRIFT, 0, 100);
    if (g.trust <= 0) g.over = 'fired';
    else if (g.budget < 0) g.over = 'broke';
    else if (g.month >= MONTHS) g.over = 'done';
    else g.month++;
    return g.over;
  }

  function score(g) {
    var s = g.servers / START.servers * 40 + clamp(g.budget, 0, 80) / 80 * 30 + g.trust / 100 * 30;
    return Math.round(s);
  }

  function rank(sc) {
    if (sc >= 85) return 'Deep Sea Legend';
    if (sc >= 65) return 'Solid Ocean Manager';
    if (sc >= 40) return 'Barely Afloat';
    return 'Sunk';
  }

  function stars(sc) { return sc >= 85 ? 3 : sc >= 65 ? 2 : sc >= 40 ? 1 : 0; }

  var ENDINGS = {
    fired: { icon: '😵', title: 'You are fired!', text: 'Your boss lost faith in the project. Microsoft calls it off early and sends a ship to haul up the pod.' },
    broke: { icon: '💸', title: 'Out of money!', text: 'The budget hit zero. Nobody can pay for the ship, the crew, or the electricity. The pod goes dark.' },
    done: { icon: '🏆', title: 'Retrieval day!', text: 'After 24 months, a crane lifts the pod out of the sea, covered in barnacles. The servers inside are still humming.' }
  };

  var REAL = [
    'In real life, Natick’s servers failed at one eighth the rate of servers on land.',
    'In 2024, Microsoft confirmed it is not building underwater data centers anywhere.',
    'A great result was not enough. Cost, maintenance, and scale mattered too.',
    'Scientists still ask how undersea data centers affect ocean heat, noise, and sea life.'
  ];

  var api = {
    START: START, MONTHS: MONTHS, INCOME: INCOME, DRIFT: DRIFT, LOSS_SCALE: LOSS_SCALE, EVENTS: EVENTS, ENDINGS: ENDINGS, REAL: REAL,
    newGame: newGame, nextEvent: nextEvent, canAfford: canAfford, resolve: resolve,
    endMonth: endMonth, score: score, rank: rank, stars: stars
  };

  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.OceanGame = api;

  /* ================= Page code ================= */
  var G = null, current = null, typer = null, muted = false, ac = null;
  var $ = function (id) { return document.getElementById(id); };
  var scene = $('scene'), sceneWrap = $('sceneWrap'), hud = $('hud'), dialog = $('dialog');
  var dlgIcon = $('dlgIcon'), dlgKicker = $('dlgKicker'), dlgTitle = $('dlgTitle'), dlgText = $('dlgText');
  var chipsEl = $('chips'), buttons = $('buttons'), fx = $('fx'), twistHost = $('twistHost');

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---- sound (tiny beeps made with the browser, no files) ---- */
  function tone(freq, start, dur, type, vol) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, ac.currentTime + start);
    g.gain.setValueAtTime(vol || 0.06, ac.currentTime + start);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(ac.currentTime + start); o.stop(ac.currentTime + start + dur + 0.02);
  }
  function sfx(name) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      var seq = {
        click: [[660, 0, 0.08]],
        good: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.18]],
        bad: [[220, 0, 0.14], [165, 0.14, 0.24]],
        win: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.35]],
        lose: [[392, 0, 0.18], [330, 0.18, 0.18], [262, 0.36, 0.18], [196, 0.54, 0.4]]
      }[name] || [];
      seq.forEach(function (n) { tone(n[0], n[1], n[2], name === 'bad' || name === 'lose' ? 'sawtooth' : 'square'); });
    } catch (e) { /* sound is optional */ }
  }
  $('mute').addEventListener('click', function () {
    muted = !muted;
    this.textContent = muted ? '🔇' : '🔊';
    this.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
    if (!muted) sfx('click');
  });

  /* ---- scene helpers ---- */
  function setScene(name) { scene.setAttribute('data-scene', name); }
  function updateLights() {
    var lit = G ? Math.ceil(G.servers / START.servers * 8) : 8;
    var lights = scene.querySelectorAll('.light');
    for (var i = 0; i < lights.length; i++) lights[i].classList.toggle('off', i >= lit);
  }
  function reactScene(kind) {
    sceneWrap.classList.remove('shake', 'sparkle');
    void sceneWrap.offsetWidth;
    if (kind === 'bad') sceneWrap.classList.add('shake');
    if (kind === 'good') sceneWrap.classList.add('sparkle');
  }

  /* ---- HUD ---- */
  var statEls = {};
  function buildHud() {
    hud.innerHTML = '';
    [['servers', '💻', 'Servers'], ['budget', '💰', 'Budget'], ['trust', '😊', 'Boss trust']].forEach(function (s) {
      var box = el('div', 'stat'); box.setAttribute('data-k', s[0]);
      box.appendChild(el('div', 'ic', s[1]));
      var lab = el('div', 'lab', s[2]); var val = el('div', 'val');
      var wrap = el('div'); wrap.appendChild(lab); wrap.appendChild(val);
      var bar = el('div', 'bar'); var fill = el('i'); bar.appendChild(fill);
      box.appendChild(wrap); box.appendChild(bar);
      hud.appendChild(box);
      statEls[s[0]] = { box: box, val: val, fill: fill };
    });
    var track = el('div', 'track'); track.id = 'track';
    track.appendChild(el('span', null, 'MONTH'));
    for (var i = 0; i < MONTHS; i++) track.appendChild(el('i'));
    hud.appendChild(track);
    track.style.gridColumn = '1 / -1';
    track.style.display = 'flex';
  }
  function updateHud() {
    hud.hidden = false;
    if (!statEls.servers) buildHud();
    statEls.servers.val.textContent = G.servers + ' / ' + START.servers;
    statEls.servers.fill.style.width = (G.servers / START.servers * 100) + '%';
    statEls.budget.val.textContent = '$' + G.budget;
    statEls.budget.fill.style.width = clamp(G.budget, 0, 100) + '%';
    statEls.trust.val.textContent = G.trust + '%';
    statEls.trust.fill.style.width = G.trust + '%';
    var ticks = $('track').querySelectorAll('i');
    for (var i = 0; i < ticks.length; i++) {
      ticks[i].className = i < G.month - 1 ? 'on' : (i === G.month - 1 ? 'now' : '');
    }
    updateLights();
  }
  function popAt(key, n) {
    if (!n || !statEls[key]) return;
    var p = el('div', 'pop ' + (n > 0 ? 'good' : 'bad'), (n > 0 ? '+' : '') + n);
    var b = statEls[key].box, hb = hud.getBoundingClientRect(), r = b.getBoundingClientRect();
    p.style.left = (r.left - hb.left + r.width / 2 - 16) + 'px';
    p.style.top = (r.top - hb.top + 4) + 'px';
    hud.appendChild(p);
    setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 1400);
  }

  /* ---- dialog ---- */
  function typeText(text) {
    clearInterval(typer);
    dlgText.textContent = '';
    var i = 0;
    typer = setInterval(function () {
      i++;
      dlgText.textContent = text.slice(0, i);
      if (i >= text.length) clearInterval(typer);
    }, 16);
    dialog.onclick = function () { clearInterval(typer); dlgText.textContent = text; };
  }
  function setDialog(o) {
    dialog.classList.toggle('title-screen', !!o.titleScreen);
    dlgIcon.textContent = o.icon || '🌊';
    dlgIcon.classList.remove('pop-in'); void dlgIcon.offsetWidth; dlgIcon.classList.add('pop-in');
    dlgKicker.textContent = o.kicker || '';
    dlgTitle.textContent = o.title || '';
    chipsEl.innerHTML = '';
    (o.chips || []).forEach(function (c) { chipsEl.appendChild(el('span', 'chip ' + c[1], c[0])); });
    typeText(o.text || '');
  }
  function setButtons(list) {
    buttons.innerHTML = '';
    list.forEach(function (b, i) {
      var btn = el('button', 'btn ' + (b.cls || ('c' + i)));
      btn.type = 'button';
      if (b.icon) btn.appendChild(el('span', 'bi', b.icon));
      btn.appendChild(el('span', 'bl', b.label));
      if (b.cost) btn.appendChild(el('span', 'bc', '$' + b.cost));
      if (b.disabled) btn.disabled = true;
      btn.addEventListener('click', function () { sfx('click'); b.onClick(); });
      buttons.appendChild(btn);
    });
    var first = buttons.querySelector('button:not(:disabled)');
    if (first && list.length === 1) first.focus({ preventScroll: true });
  }

  /* ---- confetti ---- */
  function confetti(n) {
    var bits = ['🎉', '⭐', '🐠', '💙', '🫧', '✨'];
    for (var i = 0; i < n; i++) {
      var c = el('div', 'confetti', bits[i % bits.length]);
      c.style.left = Math.random() * 100 + 'vw';
      c.style.animationDuration = (2.2 + Math.random() * 2) + 's';
      c.style.animationDelay = (Math.random() * 0.8) + 's';
      fx.appendChild(c);
    }
    setTimeout(function () { fx.innerHTML = ''; }, 5200);
  }

  /* ---- screens ---- */
  function showTitle() {
    G = null;
    hud.hidden = true;
    twistHost.innerHTML = '';
    setScene('idle');
    updateLights();
    reactScene('');
    setDialog({
      titleScreen: true, icon: '🌊', kicker: 'A GAME ABOUT MICROSOFT’S PROJECT NATICK',
      title: 'Keep 864 servers alive at the bottom of the sea!',
      text: 'Survive 24 months. Don’t go broke. Keep your boss happy. And remember: the pod is sealed, so nothing down here can be repaired.',
      chips: [['💻 Servers', 'neutral'], ['💰 Budget', 'neutral'], ['😊 Boss trust', 'neutral']]
    });
    setButtons([{ label: '▶  PLAY', cls: 'go', onClick: startGame }]);
  }

  function startGame() {
    G = newGame();
    twistHost.innerHTML = '';
    buildHud();
    showEvent();
  }

  function showEvent() {
    current = nextEvent(G);
    updateHud();
    setScene(current.scene);
    reactScene('');
    setDialog({ icon: current.icon, kicker: 'MONTH ' + G.month + ' OF ' + MONTHS, title: current.title, text: current.text });
    setButtons(current.choices.map(function (c) {
      var ok = canAfford(G, c);
      return { label: ok ? c.label : c.label + ' (can’t afford)', icon: c.icon, cost: c.cost, disabled: !ok, onClick: function () { choose(c); } };
    }));
  }

  function chip(label, n) { return n ? [label + ' ' + (n > 0 ? '+' : '') + n, n > 0 ? 'good' : 'bad'] : null; }

  function choose(c) {
    var before = { s: G.servers, b: G.budget, t: G.trust };
    var out = resolve(G, c);
    var os = (out.s || 0) * LOSS_SCALE, ob = out.b || 0, ot = out.t || 0;
    var mood = (os < 0 || ot < 0 || (ob < 0 && !c.cost)) ? 'bad' : ((ot > 0 || ob > 0) ? 'good' : 'neutral');
    var over = endMonth(G);
    var chips = [chip('💻', G.servers - before.s), chip('💰', G.budget - before.b), chip('😊', G.trust - before.t)].filter(Boolean);
    chips.push(['(includes monthly costs)', 'neutral']);
    updateHud();
    popAt('servers', G.servers - before.s); popAt('budget', G.budget - before.b); popAt('trust', G.trust - before.t);
    reactScene(mood);
    if (mood === 'bad') sfx('bad'); else if (mood === 'good') sfx('good');
    setDialog({
      icon: mood === 'bad' ? '😬' : mood === 'good' ? '🎉' : '😌',
      kicker: 'WHAT HAPPENED', title: mood === 'bad' ? 'Ouch!' : mood === 'good' ? 'Nice!' : 'Phew.',
      text: out.text, chips: chips
    });
    if (over) setButtons([{ label: 'See what happens  ▶', cls: 'go', onClick: showEnd }]);
    else setButtons([{ label: 'Next month  ▶', cls: 'go', onClick: showEvent }]);
  }

  function showEnd() {
    var end = ENDINGS[G.over], sc = score(G), st = stars(sc), won = G.over === 'done';
    updateHud();
    setScene(won ? 'quiet' : 'storm');
    reactScene(won ? 'good' : 'bad');
    var starText = '★'.repeat(st) + '☆'.repeat(3 - st);
    setDialog({
      icon: end.icon, kicker: 'THE END', title: end.title, text: end.text,
      chips: [[starText, 'big'], ['Score ' + sc + ' / 100', 'big'], [rank(sc), 'neutral']]
    });
    sfx(won ? 'win' : 'lose');
    if (won) confetti(sc >= 85 ? 60 : 30);
    var twist = el('div', 'twist');
    twist.appendChild(el('h3', null, '📰 PLOT TWIST: THE REAL STORY'));
    REAL.forEach(function (line) { twist.appendChild(el('p', null, line)); });
    twistHost.innerHTML = '';
    twistHost.appendChild(twist);
    setButtons([{ label: '↺  Play again', cls: 'go', onClick: startGame }]);
  }

  document.addEventListener('keydown', function (e) {
    var n = parseInt(e.key, 10);
    var all = buttons.querySelectorAll('button');
    if (n >= 1 && n <= all.length && all.length > 1 && !all[n - 1].disabled) all[n - 1].click();
  });

  showTitle();
})(typeof self !== 'undefined' ? self : this);

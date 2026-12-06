/* Episode page: judge panel, value-weight sliders + presets, debate.
   Page shell sets <body data-root="../../" data-episode="01-ubi">.
   Reads data/cast.json (judges + presets) and data/episodes/<id>.json. */
(function () {
  'use strict';
  var el = PA.el, rich = PA.richText;
  var app = document.getElementById('app');
  var episodeId = document.body.getAttribute('data-episode');

  /* Value profile: the viewer's slider weights, saved in this browser
     (localStorage) and shared across every episode, since they describe the
     viewer's values, not the policy. No account, nothing leaves the browser. */
  var PROFILE_KEY = 'policyArena.valueProfile.v1';
  function loadProfile() {
    try {
      var p = JSON.parse(localStorage.getItem(PROFILE_KEY));
      return p && typeof p.weights === 'object' ? p : null;
    } catch (e) { return null; }
  }
  function saveProfile(weights, presetId) {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ weights: weights, preset: presetId || null, savedAt: new Date().toISOString() }));
    } catch (e) { /* storage blocked (private mode etc.): sliders still work, just don't persist */ }
  }
  function clearProfile() {
    try { localStorage.removeItem(PROFILE_KEY); } catch (e) {}
  }

  Promise.all([
    PA.getJSON(PA.root() + 'data/cast.json'),
    PA.getJSON(PA.root() + 'data/episodes/' + episodeId + '.json')
  ]).then(function (res) {
    render(res[0], res[1]);
  }).catch(function (err) {
    PA.showError(app, err);
  });

  function render(cast, ep) {
    var byId = {};
    var judges = cast.judges.map(function (j) {
      var s = ep.scores[j.id];
      if (!s) throw new Error('Episode ' + ep.id + ' has no score for judge "' + j.id + '"');
      var merged = Object.assign({}, j, { score: s.score, rationale: s.rationale });
      byId[j.id] = merged;
      return merged;
    });

    var weights = {};
    judges.forEach(function (j) { weights[j.id] = 0; });
    var rows = {};      // judge id -> {slider, value}
    var presetBtns = {};
    var activePreset = null;

    /* ---- header + policy card ---- */
    var h1 = el('h1');
    ep.headline.forEach(function (line, i) {
      if (i) h1.appendChild(el('br'));
      h1.appendChild(document.createTextNode(line));
    });

    var policyP = el('p');
    policyP.appendChild(el('strong', { text: ep.policy.name }));
    policyP.appendChild(document.createTextNode(' — ' + ep.policy.description));

    /* ---- scoreboard ---- */
    var aggNum = el('div', { class: 'num', id: 'aggScore', 'aria-live': 'polite', text: '—' });
    var aggSub = el('div', { class: 'sub' });
    var presetRow = el('div', { class: 'preset-row' });

    cast.presets.forEach(function (p) {
      var b = el('button', { class: 'preset', type: 'button', text: p.label });
      b.addEventListener('click', function () { applyWeights(p.weights, p.id); persist(); });
      presetBtns[p.id] = b;
      presetRow.appendChild(b);
    });
    var resetBtn = el('button', { class: 'preset reset', type: 'button', text: 'Reset sliders' });
    resetBtn.addEventListener('click', function () {
      applyWeights(null, cast.presets[0] && cast.presets[0].id);
      clearProfile();
      saveNote.textContent = 'Reset. Your weights are no longer saved.';
    });
    var saveNote = el('div', { class: 'sub save-note', 'aria-live': 'polite' });
    presetRow.appendChild(resetBtn);

    var scoreboard = el('div', { class: 'scoreboard' }, [
      el('div', { class: 'score-main' }, [el('div', { class: 'lbl', text: 'Your Score' }), aggNum, aggSub]),
      el('div', { class: 'presets' }, [el('div', { class: 'lbl', text: 'Try a values profile' }), presetRow, saveNote])
    ]);

    /* ---- judge panel ---- */
    var panel = el('div', { id: 'judges' });
    judges.forEach(function (j) {
      var bodyId = 'body-' + j.id;
      var top = el('button', { class: 'judge-top', type: 'button', 'aria-expanded': 'false', 'aria-controls': bodyId }, [
        el('span', { class: 'caret', 'aria-hidden': 'true', text: '▶' }),
        el('span', { class: 'judge-avatar', 'aria-hidden': 'true', text: j.animal }),
        el('span', { class: 'judge-name' }, [
          j.animalName + ' ',
          el('span', { class: 'dim', text: '— ' + j.dimension })
        ]),
        el('span', { class: 'judge-bar-track' }, [
          el('span', { class: 'judge-bar-fill', style: 'width:' + (j.score * 10) + '%' })
        ]),
        el('span', { class: 'judge-score', text: j.score.toFixed(1) })
      ]);

      var slider = el('input', {
        type: 'range', min: '-2', max: '2', step: '0.5', value: '0', id: 'w-' + j.id,
        'aria-label': 'How much you care about ' + j.dimension + ' (negative = want it low, positive = want it high)'
      });
      var wval = el('span', { class: 'wval', text: '0.0' });
      slider.addEventListener('input', function () {
        weights[j.id] = parseFloat(slider.value);
        wval.textContent = weights[j.id].toFixed(1);
        setActivePreset(null);
        recompute();
        persist();
      });
      rows[j.id] = { slider: slider, value: wval };

      var row = el('div', { class: 'judge' }, [
        top,
        el('div', { class: 'judge-body', id: bodyId }, [
          el('p', { class: 'judge-rationale', text: j.rationale }),
          el('div', { class: 'slider-row' }, [el('span', { class: 'slabel', text: 'Weight' }), slider, wval])
        ])
      ]);
      top.addEventListener('click', function () {
        var open = row.classList.toggle('open');
        top.setAttribute('aria-expanded', String(open));
      });
      panel.appendChild(row);
    });

    /* ---- debate ---- */
    var debateEl = el('div', { class: 'debate' });
    var pair = ep.debate.pair;
    ep.debate.turns.forEach(function (t) {
      var j = byId[t.judge];
      if (!j) throw new Error('Debate refers to unknown judge "' + t.judge + '"');
      var side = t.judge === pair[1] ? 'right' : 'left';
      debateEl.appendChild(el('div', { class: 'debate-turn ' + side }, [
        el('div', { class: 'debate-avatar', 'aria-hidden': 'true', text: j.animal }),
        el('div', { class: 'debate-bubble' }, [
          el('div', { class: 'debate-who', text: j.animalName + ' · ' + j.dimension }),
          el('div', { text: t.text })
        ])
      ]));
    });
    var a = byId[pair[0]], b = byId[pair[1]];

    /* ---- assemble ---- */
    app.textContent = '';
    [
      PA.topbar(PA.root() + 'index.html#episodes', '← All episodes'),
      el('p', { class: 'kicker', text: ep.kicker }),
      h1,
      el('div', { class: 'policy-card' }, [el('div', { class: 'label', text: 'Policy under review' }), policyP]),
      scoreboard,
      el('div', { class: 'section-lbl', text: 'Judge panel — same species every episode, click a row for its rationale, drag to set how much you care' }),
      panel,
      el('div', { class: 'section-lbl', text: 'This episode’s debate — ' + a.animal + ' ' + a.animalName + ' vs ' + b.animal + ' ' + b.animalName }),
      rich(el('div', { class: 'debate-intro' }), ep.debate.intro),
      debateEl,
      footer()
    ].forEach(function (n) { app.appendChild(n); });

    var saved = loadProfile();
    if (saved) {
      applyWeights(saved.weights, saved.preset);
      saveNote.textContent = 'Loaded your saved weights from this browser.';
    } else {
      applyWeights(null, cast.presets[0] && cast.presets[0].id);
    }

    /* ---- behavior ---- */
    function persist() {
      saveProfile(Object.assign({}, weights), activePreset);
      saveNote.textContent = 'Your weights are saved in this browser and carry over to every episode.';
    }

    function setActivePreset(id) {
      activePreset = id;
      Object.keys(presetBtns).forEach(function (k) {
        presetBtns[k].classList.toggle('active', k === id);
        presetBtns[k].setAttribute('aria-pressed', String(k === id));
      });
    }

    function applyWeights(profile, presetId) {
      judges.forEach(function (j) {
        weights[j.id] = profile && typeof profile[j.id] === 'number' ? profile[j.id] : 0;
        rows[j.id].slider.value = weights[j.id];
        rows[j.id].value.textContent = weights[j.id].toFixed(1);
      });
      setActivePreset(presetId || null);
      recompute();
    }

    /* Positive weight: judge's score counts as-is ("I want this dimension high").
       Negative weight: score is flipped (10 - score) ("I want it low").
       Zero weight: judge ignored. All zero: plain average. */
    function recompute() {
      var num = 0, den = 0;
      judges.forEach(function (j) {
        var w = weights[j.id] || 0;
        if (w === 0) return;
        num += w > 0 ? w * j.score : (-w) * (10 - j.score);
        den += Math.abs(w);
      });
      var scores = judges.map(function (j) { return j.score; });
      var agg = den > 0 ? num / den : scores.reduce(function (s, v) { return s + v; }, 0) / scores.length;
      aggNum.textContent = agg.toFixed(1);
      aggNum.style.color = agg >= 6.5 ? 'var(--good)' : agg <= 3.5 ? 'var(--bad)' : 'var(--accent)';
      var spread = Math.max.apply(null, scores) - Math.min.apply(null, scores);
      aggSub.textContent = den > 0
        ? den.toFixed(1) + ' total weight applied · raw judge spread ' + spread.toFixed(0) + ' pts'
        : 'unweighted raw average across all judges';
    }
  }

  function footer() {
    return el('footer', {}, [
      el('p', { text: 'Each judge scored this policy independently, with no visibility into the other judges’ scores — that’s deliberate, to avoid anchoring. The judges are AI agents; their scores and rationales are generated, not human expert opinion.' }),
      el('p', { text: 'Scores are 0–10 on a neutral spectrum: a low score isn’t “bad,” it’s just where this policy sits on that axis. Move a slider right to say “I want this dimension high,” left of center to say “I want it low” — Institutional Power Concentration is the clearest example: a centralist and a federalist both have a coherent position, they just want opposite ends of the same axis.' })
    ]);
  }
})();

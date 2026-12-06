/* Landing page: season episode list + the recurring cast.
   Reads data/season1.json and data/cast.json. */
(function () {
  'use strict';
  var el = PA.el;
  var list = document.getElementById('episodes-list');
  var castEl = document.getElementById('cast');

  Promise.all([
    PA.getJSON(PA.root() + 'data/season1.json'),
    PA.getJSON(PA.root() + 'data/cast.json')
  ]).then(function (res) {
    renderEpisodes(res[0]);
    renderCast(res[1]);
  }).catch(function (err) {
    PA.showError(document.getElementById('app'), err);
  });

  function renderEpisodes(season) {
    list.textContent = '';
    season.episodes.forEach(function (e) {
      var live = e.status === 'live';
      var body = [
        el('span', { class: 'ep-num', text: String(e.number).padStart(2, '0') }),
        el('span', { class: 'ep-main' }, [
          el('p', { class: 'ep-title', text: e.title }),
          el('p', { class: 'ep-summary', text: e.summary }),
          e.note ? el('span', { class: 'ep-note', text: e.note }) : null
        ]),
        el('span', { class: 'ep-badge', text: live ? 'Watch now' : 'Upcoming' })
      ];
      list.appendChild(live
        ? el('a', { class: 'ep live', href: 'episodes/' + e.id + '/' }, body)
        : el('div', { class: 'ep upcoming' }, body));
    });
  }

  function renderCast(cast) {
    castEl.textContent = '';
    cast.judges.forEach(function (j) {
      castEl.appendChild(el('div', { class: 'cast-card' }, [
        el('div', { class: 'cast-emoji', 'aria-hidden': 'true', text: j.animal }),
        el('div', { class: 'cast-name', text: j.animalName }),
        el('div', { class: 'cast-dim', text: j.dimension })
      ]));
    });
  }
})();

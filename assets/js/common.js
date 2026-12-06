/* Shared helpers for every Policy Arena page. Plain script, no build step.
   Exposes a single global: window.PA */
(function () {
  'use strict';

  /* Create an element. attrs: {class, text, html-free props...}; children: nodes or strings. */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach(function (c) {
      if (c === null || c === undefined) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }

  /* Append text to `parent`, rendering **double-asterisk** spans as <strong>.
     Data files are plain text, so this is the only "markup" they can carry. */
  function richText(parent, text) {
    String(text).split('**').forEach(function (part, i) {
      if (!part) return;
      parent.appendChild(i % 2 ? el('strong', { text: part }) : document.createTextNode(part));
    });
    return parent;
  }

  function getJSON(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error(url + ' → HTTP ' + res.status);
      return res.json();
    });
  }

  /* Site root relative to the current page, set on <body data-root="../../">. */
  function root() {
    return document.body.getAttribute('data-root') || './';
  }

  function showError(app, err) {
    var onFile = location.protocol === 'file:';
    app.textContent = '';
    app.appendChild(el('div', { class: 'load-error', role: 'alert' }, [
      el('strong', { text: 'Couldn’t load this page’s data.' }),
      el('p', { text: onFile
        ? 'Browsers block data files when a page is opened straight from disk. Run a local server from the repo folder instead:'
        : String(err && err.message ? err.message : err) }),
      onFile ? el('code', { text: 'node serve.js   →   http://localhost:8750' }) : null
    ]));
  }

  function topbar(backHref, backLabel) {
    return el('div', { class: 'topbar' }, [
      el('a', { class: 'brand', href: root() + 'index.html', text: 'Policy Arena' }),
      backHref ? el('a', { href: backHref, text: backLabel }) : null
    ]);
  }

  window.PA = { el: el, richText: richText, getJSON: getJSON, root: root, showError: showError, topbar: topbar };
})();

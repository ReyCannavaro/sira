/**
 * Lightweight browser DOM/window mock preamble injected into isolated JS sandboxes
 * so frontend DOM quests can be validated without a real browser DOM.
 */
export const JS_DOM_MOCK_PREAMBLE = `
var __domStore = Object.create(null);
function __makeEl(id) {
  id = id || '';
  var _classes = new Set();
  return {
    id: id,
    style: {},
    innerHTML: '',
    textContent: '',
    value: '',
    children: [],
    childNodes: [],
    classList: {
      toggle: function(c) {
        if (_classes.has(c)) _classes.delete(c);
        else _classes.add(c);
        __domStore[id + '_' + c] = _classes.has(c);
        return _classes.has(c);
      },
      add: function(c) { _classes.add(c); __domStore[id + '_' + c] = true; },
      remove: function(c) { _classes.delete(c); __domStore[id + '_' + c] = false; },
      contains: function(c) { return _classes.has(c); }
    },
    addEventListener: function(ev, fn) { __domStore['_ev_' + id + '_' + ev] = fn; },
    click: function() {
      var fn = __domStore['_ev_' + id + '_click'];
      if (typeof fn === 'function') fn();
    },
    getAttribute: function(a) { return Object.prototype.hasOwnProperty.call(__domStore, id + '_attr_' + a) ? __domStore[id + '_attr_' + a] : null; },
    setAttribute: function(a, v) { __domStore[id + '_attr_' + a] = v; },
    appendChild: function() { return __makeEl(''); }
  };
}
var document = {
  getElementById: function(id) { return __makeEl(id); },
  querySelector: function(sel) { return __makeEl(sel); },
  querySelectorAll: function() { return []; },
  createElement: function(t) { return __makeEl(t); },
  body: { appendChild: function() { return __makeEl(''); }, innerHTML: '', style: {} },
  head: { appendChild: function() { return __makeEl(''); } }
};
var window = {
  document: document,
  location: { href: '' },
  localStorage: { getItem: function() { return null; }, setItem: function() {}, removeItem: function() {} }
};
function setTimeout(fn) {
  try { if (typeof fn === 'function') fn(); } catch (_) {}
  return 0;
}
function clearTimeout() {}
`

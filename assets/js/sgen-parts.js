/* Nova Farms in the standard page structure. The design's own scripts open and close every part, by the classes they always
   used; this only ties the standard's tags and names to them. Nothing is fetched, sent or remembered here. */
(function () {
  'use strict';
  var d = document;
  function all(sel) { return Array.prototype.slice.call(d.querySelectorAll(sel)); }
  function watch(el, name, fn) { new MutationObserver(fn).observe(el, { attributes: true, attributeFilter: [name] }); fn(); }

  // header menu: the toggle hands its press to the design's own menu script, which listens for one on the item. The item is
  // a link now, so a press that comes from the toggle must not follow it
  var handed = null, used = null, back = null;
  window.addEventListener('click', function (e) { if (handed && e.target === handed) e.preventDefault(); }, true);
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !used || used.getAttribute('aria-expanded') !== 'true') return;
    back = used; used = null;
    setTimeout(function () { back = null; }, 300);
  }, true);
  all('.nav [data-mega-toggle]').forEach(function (toggle) {
    var item = toggle.previousElementSibling;
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      handed = item; used = toggle;
      item.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, detail: e.detail }));
      handed = null;
    });
    // Escape gives the keyboard back to the item: to its toggle, when that is what opened the panel
    item.addEventListener('focus', function () { if (back === toggle) { back = null; toggle.focus(); } });
    watch(item, 'aria-expanded', function () { toggle.setAttribute('aria-expanded', item.getAttribute('aria-expanded')); });
  });

  // phone menu: the design's script says on each row whether it is open, one at a time; the <details> follows it
  all('.dr__acc summary.dr__row').forEach(function (row) {
    row.addEventListener('click', function (e) { e.preventDefault(); });
    watch(row, 'aria-expanded', function () { row.parentNode.open = row.getAttribute('aria-expanded') === 'true'; });
  });

  // the phone menu, the windows and the age gate: `hidden` says what the design's own class says
  all('[data-drawer], [data-popup], [data-gate]').forEach(function (box) {
    watch(box, 'class', function () { box.hidden = !box.matches('.open, .show'); });
  });
}());

/* Pacchetto E: applica Chiaro/Scuro/Automatico prima del primo disegno,
   niente lampo del tema sbagliato. Solo lettura delle preferenze salvate. */
(function () {
  var choice = 'auto', textSize = 'normal';
  try {
    var x = JSON.parse(localStorage.getItem('rotta-canonica-extra-v1') || '{}');
    if (['auto', 'light', 'dark'].indexOf(x.colorScheme) >= 0) choice = x.colorScheme;
    else if (x.appearanceStyle === 'night') choice = 'dark';
    if (['normal', 'large', 'xlarge'].indexOf(x.textSize) >= 0) textSize = x.textSize;
  } catch (e) {}
  var effective = choice;
  if (choice === 'auto') {
    try { effective = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
    catch (e) { effective = 'light'; }
  }
  var root = document.documentElement;
  root.dataset.colorScheme = effective;
  root.dataset.colorSchemeChoice = choice;
  root.dataset.textSize = textSize;
  root.style.colorScheme = effective;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = effective === 'dark' ? '#071E2B' : '#0B3A4F';
})();

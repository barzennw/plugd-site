/* ============================================================
   CHECKOUT SETTINGS — prices and the Kelviq product
   ============================================================ */
const PLUGD = {
  price: '$2.99',          // shown everywhere on the site
  regularPrice: '$6.99',   // shown crossed out next to "Launch price"
  kelviq: {
    productId: 'b0b68b00-7b7d-42c2-891b-c6aaf5bb4cc7', // Kelviq → Products → Get Link → the ID after /buy/
    plan: 'plugd',                                     // plan identifier from Kelviq
    sandbox: false,                                    // false = live payments; true = test payments
  },
};

(() => {
  const track = (...args) => { if (typeof gtag === 'function') gtag(...args); };

  // Fill in prices
  document.querySelectorAll('.js-price').forEach(el => el.textContent = PLUGD.price);
  document.querySelectorAll('.js-regular').forEach(el => el.textContent = PLUGD.regularPrice);

  // Kelviq checkout link: buyers come back to /thanks.html after paying
  const k = PLUGD.kelviq;
  const params = new URLSearchParams();
  if (k.plan) { params.set('enabled', k.plan); params.set('plan_identifier', k.plan); }
  params.set('charge_period', 'ONE_TIME');
  if (location.protocol.startsWith('http')) params.set('success_url', new URL('/thanks.html', location.origin).href);
  const checkoutUrl = `https://www.kelviq.com/${k.sandbox ? 'sandbox/' : ''}buy/${k.productId}/?${params}`;
  const price = parseFloat(PLUGD.price.replace(/[^0-9.]/g, ''));

  document.querySelectorAll('.js-buy').forEach(a => {
    a.href = checkoutUrl;
    a.addEventListener('click', () => track('event', 'begin_checkout', {currency: 'USD', value: price, items: [{item_name: 'Plugd', price}]}));
  });

  // Analytics: count app downloads (every link to the DMG)
  document.querySelectorAll('a[href*="Plugd.dmg"]').forEach(a =>
    a.addEventListener('click', () => {
      track('event', 'download_app', {link_text: a.textContent.trim().slice(0, 40), page: location.pathname});
      setTimeout(showInstallHelp, 400); // the download starts; show how to open it
    }));

  // How to install: shown after every download click
  function showInstallHelp() {
    if (document.getElementById('install-help')) return document.getElementById('install-help').showModal();
    const d = document.createElement('dialog');
    d.id = 'install-help';
    d.innerHTML = `
      <button class="ih-x" aria-label="Close">×</button>
      <h3>Your download has started</h3>
      <ol>
        <li>Open <b>Plugd.dmg</b> from your Downloads and drag <b>Plugd</b> into <b>Applications</b>.</li>
        <li>Open Plugd from Applications. Its icon appears in your menu bar.</li>
        <li>If macOS says <i>“Plugd” Not Opened</i>, click <b>Done</b>, then open <b>System Settings → Privacy &amp; Security</b>, scroll down and click <b>Open Anyway</b> next to Plugd. You only do this once.</li>
      </ol>
      <p>Need help? <a href="mailto:support@getplugd.app">support@getplugd.app</a></p>`;
    document.body.appendChild(d);
    d.querySelector('.ih-x').onclick = () => d.close();
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    d.showModal();
  }
})();

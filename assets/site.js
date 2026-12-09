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
    a.addEventListener('click', () => track('event', 'download_app', {link_text: a.textContent.trim().slice(0, 40), page: location.pathname})));
})();

const $ = (q, root = document) => root.querySelector(q);
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paths = {
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
  extinguisher: '<path d="M9 9h6a3 3 0 0 1 3 3v8H6v-8a3 3 0 0 1 3-3ZM10 9V5h4v4M11 5l-2-3m4 3 4-2M15 7h3q3 0 3 4v4M9 13h6M9 16h6"/>',
  hydrant: '<path d="M9 21V9a3 3 0 0 1 6 0v12M7 21h10M8 10h8M5 12h4v5H5zM15 12h4v5h-4M10 4h4M12 2v2"/>',
  tool: '<path d="M14 4a6 6 0 0 0-7 7L3 18a2 2 0 0 0 3 3l7-5a6 6 0 0 0 7-7l-4 4-5-5 3-4Z"/>',
  alarm: '<path d="M5 17h14l-2-3v-4a5 5 0 0 0-10 0v4l-2 3ZM10 20h4M12 2v1M3 6l2 2M21 6l-2 2"/>',
  people: '<circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4M16 4a3 3 0 0 1 0 6M17 13a5 5 0 0 1 4 5v3"/>',
  clipboard: '<path d="M8 4H5v17h14V4h-3M8 2h8v5H8zM8 12h8M8 16h5"/>',
  exit: '<path d="M10 4H3v16h7M10 12h11m-4-4 4 4-4 4M14 7V3h-4"/>',
  building: '<path d="M5 21V4h10v17M15 10h5v11M3 21h19M8 8h4M8 12h4M8 16h4M8 21v-2h4v2"/>',
  office: '<path d="M4 21V3h16v18M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3"/>',
  factory: '<path d="M3 21V10l7 4V9l7 4V3h3v18H3ZM6 17h2M11 17h2M16 17h2"/>',
  hotel: '<path d="M4 21V3h16v18M9 21v-5h6v5M8 7h2M14 7h2M8 11h2M14 11h2"/>',
  health: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3Z"/>',
  phone: '<path d="m5 3 4 1 1 5-3 2a14 14 0 0 0 6 6l2-3 5 1 1 4c-1 5-10 1-14-3S0 4 5 3Z"/>',
  location: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chat: '<path d="M21 11a9 9 0 0 1-9 9c-2 0-3-.5-5-1l-5 2 2-5a9 9 0 1 1 17-5Z"/><path d="M8 10h8M8 14h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>'
};
export const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.shield}</svg>`;
const brand = c => `<img src="/assets/logo.svg" width="42" height="48" alt=""><span class="wordmark">${esc(c.brand.name)}<small>${esc(c.brand.tagline)}</small></span>`;
const heading = (data, extra = '') => `<div class="section-heading ${extra}"><p class="eyebrow">${esc(data.eyebrow)}</p><h2>${esc(data.title)}</h2>${data.description ? `<p class="section-description">${esc(data.description)}</p>` : ''}</div>`;
const dialog = $('#detail-dialog');
let content;
let lastDialogTrigger;
function showDialog(html, trigger) {
  lastDialogTrigger = trigger || document.activeElement;
  $('#detail-body').innerHTML = html; dialog.showModal();
}
dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('.close-dialog')) dialog.close(); });
dialog.addEventListener('close', () => lastDialogTrigger?.focus());
function render(c) {
  content = c;
  document.title = c.seo.title;
  $('meta[name="description"]').content = c.seo.description;
  document.documentElement.style.setProperty('--accent', c.brand.accent);
  const phone = c.contact.phone.replace(/[^+\d]/g, '');
  $('#app').innerHTML = `
  <div class="utility"><div class="container utility-inner"><span>PROTECTING PEOPLE. PROTECTING POSSIBILITIES.</span><div>${c.contact.phone ? `<a href="tel:${esc(phone)}">${icon('phone')}${esc(c.contact.phone)}</a>` : ''}<span class="utility-location">${icon('location')}${esc(c.contact.address)}</span></div></div></div>
  <header class="header"><div class="container nav"><a class="brand" href="#home" aria-label="${esc(c.brand.name)} home">${brand(c)}</a><button class="menu-toggle" aria-label="Open navigation" aria-expanded="false" aria-controls="navigation"><span></span><span></span><span></span></button><nav id="navigation" aria-label="Main navigation"><a href="#about">About us</a><a href="#services">Services</a><a href="#products">Products</a><a href="#industries">Industries</a><a href="#contact" class="button button-small">Let’s talk safety</a></nav></div></header>
  <main id="main">
  <section class="hero" id="home"><div class="container hero-grid"><div class="hero-copy"><p class="eyebrow">${esc(c.hero.eyebrow)}</p><h1>${esc(c.hero.title)}<br><span>${esc(c.hero.highlight)}</span></h1><p class="hero-description">${esc(c.hero.description)}</p><div class="hero-actions"><a href="#contact" class="button">${esc(c.hero.primaryLabel)}</a><a href="#services" class="text-link">${esc(c.hero.secondaryLabel)}</a></div><div class="hero-note">${icon('shield')}<span>${esc(c.hero.note)}</span></div></div><div class="hero-visual"><div class="visual-caption"><span class="caption-line"></span>READY FOR WHAT MATTERS.</div><img class="hero-equipment" src="${esc(c.hero.image || '/assets/protection.svg')}" alt="Illustration of a fire extinguisher with a shield symbol" width="640" height="660" fetchpriority="high"><div class="visual-tag">${icon('shield')}<div>Protection, by design.<small>FIRE & LIFE SAFETY SOLUTIONS</small></div></div><div class="visual-vertical">SAFFRON SHIELD / ALWAYS PREPARED</div></div></div><div class="hero-bottom"><div class="container"><span>Plan with purpose.</span><span>Protect with confidence.</span><span>Stay prepared.</span></div></div></section>
  <section class="section about" id="about"><div class="container about-grid"><div class="about-art reveal"><div class="art-top"><span>THE SAFFRON SHIELD APPROACH</span>${icon('shield')}</div><div class="shield-emblem"><img src="/assets/logo.svg" alt="Saffron Shield flame and shield emblem" width="144" height="162"></div><p>Safety is a commitment.<br><strong>We make it ours.</strong></p><div class="art-bottom"><span>PEOPLE</span><i></i><span>PROPERTY</span><i></i><span>PEACE OF MIND</span></div></div><div class="about-copy reveal">${heading(c.about)}<ul class="benefits">${['point1','point2','point3'].map(k => `<li>${icon('check')}${esc(c.about[k])}</li>`).join('')}</ul><a href="#contact" class="text-link dark-link">Meet your safety partner</a></div></div></section>
  <section class="section services" id="services"><div class="container">${heading(c.servicesIntro, 'reveal')}<div class="service-grid">${c.services.map((s, i) => `<article class="service-card reveal"><div class="service-icon">${icon(s.icon)}</div><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p><div class="card-bottom"><span>${esc(s.tags)}</span><button class="round-button" data-service="${i}" aria-label="Learn about ${esc(s.title)}">${icon('plus')}</button></div></article>`).join('')}</div></div></section>
  <section class="section products" id="products"><div class="container"><div class="split-heading">${heading(c.productsIntro, 'reveal')}<a href="#contact" class="text-link dark-link">Discuss your requirements</a></div><div class="product-grid">${c.products.map((p, i) => `<article class="product-card reveal"><button class="product-image" data-product="${i}" aria-label="Enquire about ${esc(p.title)}">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy" width="300" height="240">` : `<div class="product-illustration ${esc(p.icon)}">${p.icon === 'extinguisher' ? '<img src="/assets/protection.svg" alt="" loading="lazy" width="300" height="240">' : icon(p.icon)}</div>`}<span class="product-add">${icon('plus')}</span></button><p class="product-category">${esc(p.category)}</p><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></article>`).join('')}</div></div></section>
  <section class="section industries" id="industries"><div class="container">${heading(c.industriesIntro, 'reveal')}<div class="industry-grid">${c.industries.map(s => `<div class="industry reveal">${icon(s.icon)}<h3>${esc(s.title)}</h3></div>`).join('')}</div></div></section>
  <section class="section process"><div class="container">${heading(c.processIntro, 'reveal')}<div class="process-grid">${c.process.map((p, i) => `<article class="process-step reveal"><div class="step-mark"><span>${String(i + 1).padStart(2, '0')}</span><div></div></div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p></article>`).join('')}</div></div></section>
  <section class="section faq"><div class="container faq-grid">${heading(c.faqsIntro, 'reveal')}<div class="faq-list reveal">${c.faqs.map(f => `<details><summary>${esc(f.question)}${icon('plus')}</summary><p>${esc(f.answer)}</p></details>`).join('')}</div></div></section>
  <section class="section contact" id="contact"><div class="container contact-grid"><div class="contact-copy reveal">${heading(c.contact)}<div class="contact-details">${c.contact.phone ? `<a href="tel:${esc(phone)}">${icon('phone')}<span><small>CALL US</small>${esc(c.contact.phone)}</span></a>` : ''}${c.contact.email ? `<a href="mailto:${esc(c.contact.email)}">${icon('mail')}<span><small>WRITE TO US</small>${esc(c.contact.email)}</span></a>` : ''}${c.contact.address ? `<div>${icon('location')}<span><small>FIND US</small>${esc(c.contact.address)}</span></div>` : ''}${c.contact.hours ? `<p class="hours">${esc(c.contact.hours)}</p>` : ''}</div>${c.contact.whatsapp ? `<a class="whatsapp-link" href="https://wa.me/${esc(c.contact.whatsapp)}" target="_blank" rel="noopener noreferrer">${icon('chat')}Chat on WhatsApp</a>` : ''}</div><form id="enquiry-form" class="enquiry-form reveal"><h3>Let’s make your space safer.</h3><p>Share a few details and we’ll get in touch.</p><div class="form-row"><label>Your name <span>*</span><input name="name" autocomplete="name" required maxlength="100" placeholder="Full name"></label><label>Phone number <span>*</span><input name="phone" type="tel" autocomplete="tel" required maxlength="30" pattern="[+0-9 \\(\\)\\-]{7,30}" placeholder="Your contact number"></label></div><label>Email address <span class="optional">(optional)</span><input name="email" type="email" autocomplete="email" maxlength="200" placeholder="you@company.com"></label><label>I’m interested in<select name="service"><option value="General enquiry">Select a service</option>${c.services.map(s => `<option>${esc(s.title)}</option>`).join('')}${c.products.map(s => `<option>${esc(s.title)}</option>`).join('')}</select></label><label>Tell us what you need <span>*</span><textarea name="message" rows="3" required minlength="10" maxlength="3000" placeholder="Your location, type of premises and requirements…"></textarea></label><div class="honeypot" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div><label class="consent"><input name="consent" type="checkbox" required><span>I agree to be contacted about my enquiry. <button type="button" class="inline-button" id="privacy-button">Privacy details</button></span></label><button class="button submit-button" type="submit">Send enquiry</button><p class="form-status" id="form-status" role="status" aria-live="polite"></p><p class="emergency-note">${esc(c.contact.emergencyNote)}</p></form></div></section>
  </main>
  <footer class="footer"><div class="container footer-top"><div><a class="brand footer-brand" href="#home">${brand(c)}</a><p>${esc(c.footer.description)}</p></div><div class="footer-links"><a href="#services">Our services</a><a href="#products">Safety products</a><a href="#contact">Get in touch</a><a href="/admin">Admin panel</a></div></div><div class="container footer-bottom"><span>© ${new Date().getFullYear()} ${esc(c.footer.copyright)}</span><span>PREPARED TODAY. PROTECTED TOMORROW.</span></div></footer>
  ${c.contact.whatsapp ? `<a class="floating-chat" href="https://wa.me/${esc(c.contact.whatsapp)}" target="_blank" rel="noopener noreferrer" aria-label="Chat with ${esc(c.brand.name)} on WhatsApp">${icon('chat')}</a>` : ''}`;
  bind();
}
function bind() {
  const nav = $('#navigation'); const toggle = $('.menu-toggle');
  const closeMenu = () => { toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open navigation'); nav.classList.remove('open'); };
  toggle.addEventListener('click', () => { const open = toggle.getAttribute('aria-expanded') !== 'true'; toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation'); nav.classList.toggle('open', open); });
  nav.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('click', e => { if (!e.target.closest('.nav')) closeMenu(); });
  $('[data-service]') && document.querySelectorAll('[data-service]').forEach(btn => btn.addEventListener('click', () => {
    const s = content.services[Number(btn.dataset.service)];
    showDialog(`<div class="dialog-icon">${icon(s.icon)}</div><p class="eyebrow">OUR SERVICES</p><h2>${esc(s.title)}</h2><p>${esc(s.detail)}</p><p class="dialog-tags">${esc(s.tags)}</p><button class="button" id="modal-enquire">Discuss this service</button>`, btn);
    $('#modal-enquire').onclick = () => selectEnquiry(s.title);
  }));
  document.querySelectorAll('[data-product]').forEach(btn => btn.addEventListener('click', () => {
    const p = content.products[Number(btn.dataset.product)];
    showDialog(`<div class="dialog-icon">${icon(p.icon)}</div><p class="eyebrow">${esc(p.category)}</p><h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><p>Contact our team for available models, specifications and a quotation.</p><button class="button" id="modal-enquire">Enquire about this product</button>`, btn);
    $('#modal-enquire').onclick = () => selectEnquiry(p.title);
  }));
  $('#privacy-button').onclick = () => showDialog(`<p class="eyebrow">YOUR INFORMATION</p><h2>Enquiry privacy</h2><p>We collect the name, phone number, optional email and requirements you submit so ${esc(content.brand.name)} can respond to your enquiry. Your message is stored on our server and is accessible to the site administrator.</p><p>We do not use advertising trackers. You can request an enquiry’s deletion by contacting us at ${esc(content.contact.phone || content.contact.email || content.contact.address)}. WhatsApp links open an external service with its own privacy policy.</p>`);
  $('#enquiry-form').addEventListener('submit', submitEnquiry);
  const observed = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } }), { threshold: .08 });
    observed.forEach(el => { el.classList.add('will-reveal'); observer.observe(el); });
  }
  document.querySelectorAll('.product-image img, .hero-equipment').forEach(img => img.addEventListener('error', () => { img.src = '/assets/protection.svg'; }, { once: true }));
}
function selectEnquiry(title) {
  dialog.close(); $('[name="service"]').value = title;
  location.hash = 'contact';
  setTimeout(() => $('[name="name"]').focus({ preventScroll: true }), 100);
}
async function submitEnquiry(e) {
  e.preventDefault(); const form = e.currentTarget; const button = $('button[type="submit"]', form); const status = $('#form-status');
  if (!form.reportValidity()) return;
  button.disabled = true; button.textContent = 'Sending…'; status.textContent = '';
  try {
    const data = Object.fromEntries(new FormData(form)); data.consent = form.elements.consent.checked;
    const res = await fetch('/api/inquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const result = await res.json(); if (!res.ok) throw Error(result.error);
    status.className = 'form-status success'; status.textContent = 'Thank you. Your enquiry has been received. Our team will be in touch.'; form.reset();
  } catch (err) { status.className = 'form-status error'; status.textContent = err.message || 'Unable to send. Please call us or use WhatsApp.'; }
  finally { button.disabled = false; button.textContent = 'Send enquiry'; }
}
try {
  const res = await fetch('/api/content'); if (!res.ok) throw Error('Could not load content.');
  const { content: data } = await res.json(); render(data);
} catch {
  $('#app').innerHTML = '<main class="loading"><img src="/assets/logo.svg" width="56" height="64" alt=""><h1>We’ll be right with you.</h1><p>Content could not be loaded. Please refresh or call <a href="tel:+918169977177">+91 816 997 7177</a>.</p><p>Running locally? Start the site with <code>npm start</code>.</p><button class="button" id="reload">Try again</button></main>';
  $('#reload').onclick = () => location.reload();
}

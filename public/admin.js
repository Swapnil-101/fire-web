import { fields, collections, iconNames, validateContent } from './model.mjs';
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const titles = { overview: 'Overview', brand: 'Brand & theme', seo: 'Search & SEO', hero: 'Homepage hero', about: 'About the business', services: 'Services', products: 'Products', industries: 'Industries', process: 'How we work', faqs: 'Frequently asked questions', contact: 'Contact details', footer: 'Footer', inquiries: 'Enquiries', backups: 'Import & export' };
let content, revision, inquiries = [], dirty = false, tab = 'overview', toastTimer;
const root = $('#admin-root');
async function api(url, options = {}) {
  const res = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  const result = await res.json();
  if (!res.ok) { if (res.status === 401 && content) toast('Your session expired. Export any unsaved edits before reloading and signing in.', true); throw Error(result.error || 'Request failed.'); }
  return result;
}
function toast(message, error = false) { const t = $('#admin-toast'); clearTimeout(toastTimer); t.textContent = message; t.classList.toggle('error', error); toastTimer = setTimeout(() => t.textContent = '', error ? 10000 : 5000); }
function setDirty() { dirty = true; const el = $('.save-indicator'); if (el) { el.textContent = 'Unsaved changes'; el.classList.add('dirty'); } }
window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
function authView(setup, defaultLogin = false) {
  root.innerHTML = `<main class="auth-wrap"><div class="auth-card"><div class="auth-brand"><img src="/assets/logo.svg" width="42" height="48" alt=""><div><strong>Saffron Shield</strong><small>CONTENT MANAGER</small></div></div><h1>${setup ? 'Make it yours.' : 'Welcome back.'}</h1><p>${setup ? 'Set up your administrator account. Find the one-time setup code in the terminal where the server is running.' : 'Sign in to update your website and manage business enquiries.'}</p><form id="auth-form">${setup ? '<label>Setup code<input class="auth-code" name="code" required autocomplete="off" spellcheck="false" maxlength="24" placeholder="Code from the server terminal"></label>' : ''}<label>${setup ? 'Choose a password' : 'Password'}<input name="password" type="password" required ${setup ? 'minlength="12"' : ''} maxlength="200" autocomplete="${setup ? 'new-password' : 'current-password'}"></label>${setup ? '<label>Confirm password<input name="confirm" type="password" required minlength="12" maxlength="200" autocomplete="new-password"></label><p class="help">Use at least 12 characters. Your password is securely hashed and is never included in content exports.</p>' : ''}<button class="button" type="submit">${setup ? 'Create administrator' : 'Sign in'}</button><p class="form-status error" id="auth-status" role="status"></p></form><a class="back-site" href="/">Return to the website</a></div></main>`;
  $('#auth-form').onsubmit = async e => {
    e.preventDefault(); const form = e.currentTarget; const btn = $('button', form); const data = Object.fromEntries(new FormData(form));
    if (setup && data.password !== data.confirm) { $('#auth-status').textContent = 'Passwords do not match.'; return; }
    btn.disabled = true;
    try { const result = await api(setup ? '/api/setup' : '/api/login', { method: 'POST', body: JSON.stringify(data) }); if (result.passwordChangeRequired) passwordChangeView(); else await load(); }
    catch (err) { $('#auth-status').textContent = err.message; }
    finally { btn.disabled = false; }
  };
  if (defaultLogin) {
    const help = document.createElement('p'); help.className = 'help';
    help.textContent = 'First sign-in: use the temporary password provided during setup or shown in the server terminal. You will need to replace it before managing the website.';
    $('#auth-form').before(help);
  }
}
function passwordChangeView() {
  root.innerHTML = `<main class="auth-wrap"><div class="auth-card"><div class="auth-brand"><img src="/assets/logo.svg" width="42" height="48" alt=""><div><strong>Saffron Shield</strong><small>CONTENT MANAGER</small></div></div><h1>Choose your password.</h1><p>Replace the temporary default password to unlock content and enquiry management.</p><form id="first-password-form"><label>Current password<input name="current" type="password" autocomplete="current-password" required maxlength="200"></label><label>New password<input name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="200"></label><label>Confirm new password<input name="confirm" type="password" autocomplete="new-password" required minlength="12" maxlength="200"></label><p class="help">Use at least 12 characters and choose a password different from the temporary default.</p><button class="button" type="submit">Save password and continue</button><p class="form-status error" id="first-password-status" role="status"></p></form><button class="inline-button back-site" id="first-signout">Sign out</button></div></main>`;
  $('#first-password-form').onsubmit = async e => {
    e.preventDefault(); const form = e.currentTarget; const button = $('button[type=submit]', form); const data = Object.fromEntries(new FormData(form));
    if (data.password !== data.confirm) { $('#first-password-status').textContent = 'Passwords do not match.'; return; }
    button.disabled = true;
    try { await api('/api/password', { method: 'POST', body: JSON.stringify(data) }); await load(); }
    catch (err) { $('#first-password-status').textContent = err.message; }
    finally { button.disabled = false; }
  };
  $('#first-signout').onclick = async () => {
    try { await api('/api/logout', { method: 'POST', body: '{}' }); authView(false, true); }
    catch (err) { toast(err.message, true); }
  };
}
async function load() {
  const [data, rows] = await Promise.all([api('/api/content'), api('/api/inquiries')]);
  content = data.content; revision = data.version; inquiries = rows; dirty = false;
  shell();
}
function shell() {
  root.innerHTML = `<div class="admin-shell"><aside class="admin-sidebar" id="admin-sidebar"><div class="auth-brand"><img src="/assets/logo.svg" width="34" height="40" alt=""><div><strong>Saffron Shield</strong><small>CONTENT MANAGER</small></div></div><button class="sidebar-button" data-tab="overview">Overview</button><p class="sidebar-section-label">WEBSITE CONTENT</p>${['brand','hero','about','services','products','industries','process','faqs','contact','footer','seo'].map(k => `<button class="sidebar-button" data-tab="${k}">${titles[k]}${collections.includes(k) ? `<span class="sidebar-count">${content[k].length}</span>` : ''}</button>`).join('')}<p class="sidebar-section-label">BUSINESS</p><button class="sidebar-button" data-tab="inquiries">Enquiries <span class="sidebar-count">${inquiries.filter(i => i.status === 'New').length}</span></button><button class="sidebar-button" data-tab="backups">Import & export</button><div class="sidebar-bottom"><button class="sidebar-button" id="account-button">Change password</button><button class="sidebar-button" id="logout-button">Sign out</button></div></aside><main class="admin-main"><header class="admin-topbar"><button class="admin-mobile-menu" aria-label="Toggle admin navigation" aria-expanded="false" aria-controls="admin-sidebar">☰</button><span class="admin-breadcrumb">Website / <span id="breadcrumb">Overview</span></span><div class="topbar-actions"><span class="save-indicator">All changes saved</span><a class="admin-link" href="/" target="_blank" rel="noopener">View website</a><button class="button" id="save-button">Save changes</button></div></header><div class="admin-content"><p id="content-status" class="error" role="alert"></p><div id="page-content"></div></div></main></div>`;
  root.onclick = async e => {
    const target = e.target.closest('[data-tab]');
    if (target) { tab = target.dataset.tab; renderTab(); $('#admin-sidebar').classList.remove('open'); $('.admin-mobile-menu').setAttribute('aria-expanded', 'false'); window.scrollTo(0, 0); }
  };
  $('.admin-mobile-menu').onclick = () => { const open = $('#admin-sidebar').classList.toggle('open'); $('.admin-mobile-menu').setAttribute('aria-expanded', String(open)); };
  $('#save-button').onclick = save;
  $('#account-button').onclick = () => $('#account-dialog').showModal();
  $('#logout-button').onclick = async () => {
    if (dirty && !confirm('You have unsaved changes. Sign out and discard them?')) return;
    try { await api('/api/logout', { method: 'POST', body: '{}' }); dirty = false; content = null; authView(false); } catch (err) { toast(err.message, true); }
  };
  renderTab();
}
function renderTab() {
  $('#breadcrumb').textContent = titles[tab];
  document.querySelectorAll('[data-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tab));
  const target = $('#page-content');
  const heading = (text, desc) => `<div class="page-heading"><h1>${esc(text)}</h1><p>${esc(desc)}</p></div>`;
  if (tab === 'overview') {
    target.innerHTML = heading('A safer space starts here.', 'Manage your website content and keep track of new enquiries. Save your changes to make them visible to every visitor.') + `<div class="overview-grid"><article class="stat-card"><p>Services</p><strong>${content.services.length}</strong><small>On your website</small></article><article class="stat-card"><p>Products</p><strong>${content.products.length}</strong><small>In your catalogue</small></article><article class="stat-card"><p>New enquiries</p><strong>${inquiries.filter(i => i.status === 'New').length}</strong><small>Waiting for a response</small></article></div><section class="panel"><h2>Your brand. Your words.</h2><p>Update the homepage, add services, change contact details or answer a common question. Your content is stored in one portable JSON file.</p><div class="panel-actions"><button class="secondary-button" data-tab="hero">Edit homepage</button><button class="secondary-button" data-tab="inquiries">View enquiries</button><button class="secondary-button" data-tab="contact">Update contact details</button></div></section><div class="admin-note">Enquiries are stored in this admin panel. No email notifications are configured. Check your inbox here regularly. “View website” displays the last saved content.</div>`;
  } else if (tab === 'inquiries') {
    target.innerHTML = heading('Enquiries', 'Follow up with customers and keep their requests organised. Messages are stored on your server; contact customers by phone or email.') + `<div class="inquiry-toolbar"><input type="search" id="inquiry-search" placeholder="Search name, phone or message" aria-label="Search enquiries"><select id="inquiry-filter" aria-label="Filter by status"><option value="">All statuses</option><option>New</option><option>In progress</option><option>Closed</option></select><button class="secondary-button" id="refresh-inquiries">Refresh</button></div><div id="inquiry-list" class="inquiry-list"></div>`;
    $('#inquiry-search').oninput = renderInquiries; $('#inquiry-filter').onchange = renderInquiries;
    $('#refresh-inquiries').onclick = async () => { try { inquiries = await api('/api/inquiries'); renderInquiries(); toast('Enquiries refreshed.'); } catch (err) { toast(err.message, true); } }; renderInquiries();
  } else if (tab === 'backups') {
    target.innerHTML = heading('Your content, portable.', 'Download your current content or import a previously exported JSON file. A content export includes any unsaved changes. Enquiries are exported separately.') + `<section class="panel"><h2>Website content</h2><p>Exports contain your brand, pages, services and settings. They do not include your administrator password or enquiries.</p><div class="panel-actions"><button class="secondary-button" id="export-content">Export content JSON</button><label class="secondary-button import-label" tabindex="0" role="button" id="import-trigger">Import content JSON<input class="file-input" type="file" accept=".json,application/json" id="import-content"></label></div></section><section class="panel"><h2>Business enquiries</h2><p>Contains customer contact details and messages. Store exported files securely.</p><div class="panel-actions"><button class="secondary-button" id="export-inquiries">Export enquiries JSON</button></div></section><div class="admin-note">Each successful content save keeps a server backup of the previous version. The 10 latest copies are retained in data/backups/. Imported content stays as a draft until you select Save changes.</div>`;
    $('#export-content').onclick = () => download('saffron-shield-content.json', content);
    $('#export-inquiries').onclick = async () => { try { inquiries = await api('/api/inquiries'); download('saffron-shield-enquiries.json', inquiries); } catch (err) { toast(err.message, true); } };
    $('#import-trigger').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#import-content').click(); } };
    $('#import-content').onchange = async e => {
      try {
        const file = e.target.files[0]; if (!file) return; if (file.size > 524288) throw Error('File must be smaller than 512 KB.');
        const imported = validateContent(JSON.parse(await file.text()));
        if (!confirm('Replace your current draft with this JSON content? Changes go live only after saving.')) return;
        content = imported; setDirty(); toast('Content imported as a draft. Review and save when ready.');
      } catch (err) { toast(`Import failed: ${err.message}`, true); }
      finally { e.target.value = ''; }
    };
  } else {
    const desc = collections.includes(tab) ? 'Edit, add or reorder items below. Changes go live when you save.' : 'Edit the fields below, then save your changes to update the website.';
    target.innerHTML = heading(titles[tab], desc) + (collections.includes(tab) ? collectionEditor(tab) : `<section class="panel"><div class="edit-form">${formFields(tab, content[tab])}</div></section>`);
    bindFields();
    if (collections.includes(tab)) bindCollection();
  }
}
function formFields(section, row, index) {
  return Object.entries(fields[section]).map(([key, label]) => {
    const value = row[key];
    const long = ['description','detail','answer','message','emergencyNote'].includes(key);
    const attr = `data-section="${section}" data-key="${key}" ${index !== undefined ? `data-index="${index}"` : ''}`;
    let control;
    if (key === 'icon') control = `<select ${attr}>${iconNames.map(name => `<option ${name === value ? 'selected' : ''}>${name}</option>`).join('')}</select>`;
    else if (long) control = `<textarea ${attr} rows="3" maxlength="5000">${esc(value)}</textarea>`;
    else control = `<input ${attr} type="${key === 'accent' ? 'color' : key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}" value="${esc(value)}" maxlength="5000">`;
    const note = key === 'image' ? 'Leave blank for the original illustration. Use an https:// image URL or place a file in public/assets/ and enter /assets/filename.webp.' : key === 'accent' ? 'Use a strong, readable brand colour. The original saffron colour is #f57832. The SVG logo retains its original colour.' : key === 'email' ? 'Leave blank to hide email links.' : key === 'whatsapp' ? 'Digits only, including country code. Example: 918169977177. Leave blank to hide WhatsApp.' : '';
    return `<label class="${long || key === 'image' ? 'full' : ''}"><span class="edit-field-title">${esc(label)}</span>${control}${note ? `<span class="field-help">${esc(note)}</span>` : ''}</label>`;
  }).join('');
}
function collectionEditor(section) {
  const intro = `${section}Intro`;
  return `${content[intro] ? `<section class="panel" style="margin-top:0"><h2>Section introduction</h2><div class="edit-form">${formFields(intro, content[intro])}</div></section>` : ''}<section class="section-divider"><div class="editor-toolbar"><h2>${titles[section]}</h2><span class="count-hint">${content[section].length} of 40 items</span><button class="secondary-button" id="add-item">Add ${section === 'faqs' ? 'question' : 'item'}</button></div><div class="item-list">${content[section].map((row, i) => `<details class="item-editor" ${i === 0 ? 'open' : ''}><summary><span class="item-summary">${esc(row.title || row.question)}</span></summary><div class="edit-form">${formFields(section, row, i)}</div><div class="item-actions"><button class="secondary-button" data-move="${i}" data-direction="-1" ${i === 0 ? 'disabled' : ''}>Move up</button><button class="secondary-button" data-move="${i}" data-direction="1" ${i === content[section].length - 1 ? 'disabled' : ''}>Move down</button><button class="danger-button" data-remove="${i}" ${content[section].length === 1 ? 'disabled' : ''}>Remove item</button></div></details>`).join('')}</div></section>`;
}
function bindFields() {
  document.querySelectorAll('[data-key]').forEach(input => input.addEventListener('input', () => {
    const { section, key, index } = input.dataset; const row = index !== undefined ? content[section][Number(index)] : content[section]; row[key] = input.value; setDirty();
    if (key === 'title' || key === 'question') { const summary = input.closest('.item-editor')?.querySelector('.item-summary'); if (summary) summary.textContent = input.value; }
  }));
}
function bindCollection() {
  $('#add-item').onclick = () => {
    if (content[tab].length >= 40) { toast('A section can have up to 40 items.', true); return; }
    const row = {}; for (const key of Object.keys(fields[tab])) row[key] = key === 'icon' ? 'shield' : key === 'image' ? '' : key === 'title' ? 'New item' : key === 'question' ? 'New question' : key === 'answer' ? 'Add your answer here.' : 'Add your content here.';
    content[tab].push(row); setDirty(); renderTab(); const last = $('.item-list').lastElementChild; last.open = true; last.scrollIntoView({ behavior: 'smooth', block: 'center' }); $('input,textarea', last)?.focus({ preventScroll: true });
  };
  document.querySelectorAll('[data-move]').forEach(btn => btn.onclick = () => { const i = Number(btn.dataset.move), j = i + Number(btn.dataset.direction); [content[tab][i], content[tab][j]] = [content[tab][j], content[tab][i]]; setDirty(); renderTab(); });
  document.querySelectorAll('[data-remove]').forEach(btn => btn.onclick = () => { if (!confirm('Remove this item from the draft?')) return; content[tab].splice(Number(btn.dataset.remove), 1); setDirty(); renderTab(); });
}
async function save() {
  const btn = $('#save-button'); const status = $('#content-status'); status.textContent = '';
  try {
    validateContent(content); btn.disabled = true; btn.textContent = 'Saving…';
    const sent = JSON.stringify(content);
    const result = await api('/api/content', { method: 'PUT', headers: { 'If-Match': revision }, body: sent });
    revision = result.version;
    if (sent === JSON.stringify(content)) { dirty = false; $('.save-indicator').textContent = 'All changes saved'; $('.save-indicator').classList.remove('dirty'); }
    toast('Changes saved. Your website is up to date.');
    document.querySelectorAll('[data-tab]').forEach(b => { if (collections.includes(b.dataset.tab)) $('.sidebar-count', b).textContent = content[b.dataset.tab].length; });
  } catch (err) { status.textContent = err.message; toast(err.message, true); }
  finally { btn.disabled = false; btn.textContent = 'Save changes'; }
}
function renderInquiries() {
  const search = $('#inquiry-search').value.toLowerCase().trim(); const filter = $('#inquiry-filter').value;
  const rows = inquiries.filter(row => (!filter || row.status === filter) && [row.name,row.phone,row.email,row.message,row.service].some(v => v.toLowerCase().includes(search)));
  $('#inquiry-list').innerHTML = rows.length ? rows.map(row => `<article class="inquiry-card"><div class="inquiry-card-header"><div><h2>${esc(row.name)}</h2><p class="inquiry-meta">${esc(new Date(row.createdAt).toLocaleString())}</p></div><span class="inquiry-badge ${row.status === 'New' ? 'new' : ''}">${esc(row.status)}</span></div><div class="inquiry-contact"><a href="tel:${esc(row.phone.replace(/[^+\d]/g, ''))}">${esc(row.phone)}</a>${row.email ? `<a href="mailto:${esc(row.email)}">${esc(row.email)}</a>` : ''}</div><p class="inquiry-service">${esc(row.service)}</p><p class="inquiry-message">${esc(row.message)}</p><div class="inquiry-actions"><select data-inquiry="${row.id}" aria-label="Status for ${esc(row.name)}">${['New','In progress','Closed'].map(s => `<option ${s === row.status ? 'selected' : ''}>${s}</option>`).join('')}</select><button class="danger-button" data-delete-inquiry="${row.id}">Delete enquiry</button></div></article>`).join('') : '<div class="empty-state"><h2>No enquiries found.</h2><p>New website enquiries will appear here. Try refreshing or changing your filters.</p></div>';
  document.querySelectorAll('[data-inquiry]').forEach(select => select.onchange = async () => {
    const row = inquiries.find(r => r.id === select.dataset.inquiry); const old = row.status; select.disabled = true;
    try { await api(`/api/inquiries/${row.id}`, { method: 'PATCH', body: JSON.stringify({ status: select.value }) }); row.status = select.value; renderInquiries(); toast('Enquiry status updated.'); }
    catch (err) { select.value = old; toast(err.message, true); } finally { select.disabled = false; }
  });
  document.querySelectorAll('[data-delete-inquiry]').forEach(btn => btn.onclick = async () => {
    if (!confirm('Permanently delete this enquiry and its contact details?')) return;
    try { await api(`/api/inquiries/${btn.dataset.deleteInquiry}`, { method: 'DELETE', body: '{}' }); inquiries = inquiries.filter(r => r.id !== btn.dataset.deleteInquiry); renderInquiries(); toast('Enquiry deleted.'); } catch (err) { toast(err.message, true); }
  });
  const badge = $('[data-tab="inquiries"] .sidebar-count'); if (badge) badge.textContent = inquiries.filter(r => r.status === 'New').length;
}
function download(filename, data) { const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
const accountDialog = $('#account-dialog');
$('.close-dialog', accountDialog).onclick = () => accountDialog.close();
accountDialog.addEventListener('click', e => { if (e.target === accountDialog) accountDialog.close(); });
$('#password-form').onsubmit = async e => {
  e.preventDefault(); const form = e.currentTarget; const data = Object.fromEntries(new FormData(form)); const btn = $('button[type=submit]', form);
  if (data.password !== data.confirm) { $('#password-status').textContent = 'Passwords do not match.'; return; }
  btn.disabled = true;
  try { await api('/api/password', { method: 'POST', body: JSON.stringify(data) }); form.reset(); accountDialog.close(); toast('Password updated.'); }
  catch (err) { $('#password-status').textContent = err.message; }
  finally { btn.disabled = false; }
};
try { const auth = await api('/api/auth'); if (auth.passwordChangeRequired) passwordChangeView(); else if (auth.authenticated) await load(); else authView(auth.setupRequired, auth.defaultLoginAvailable); }
catch { root.innerHTML = '<main class="loading"><h1>Unable to connect.</h1><p>Start the server with <code>npm start</code>, then refresh this page.</p><a href="/">Return to website</a></main>'; }

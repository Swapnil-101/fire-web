export const collections = ['services', 'products', 'industries', 'process', 'faqs'];
export const fields = {
  brand: { name: 'Business name', tagline: 'Logo tagline', accent: 'Accent colour' },
  seo: { title: 'Page title', description: 'Search description' },
  hero: { eyebrow: 'Eyebrow', title: 'Headline', highlight: 'Highlighted headline', description: 'Description', primaryLabel: 'Main button', secondaryLabel: 'Secondary button', note: 'Supporting note', image: 'Optional hero image URL' },
  about: { eyebrow: 'Eyebrow', title: 'Heading', description: 'Description', point1: 'Benefit one', point2: 'Benefit two', point3: 'Benefit three' },
  servicesIntro: { eyebrow: 'Eyebrow', title: 'Heading', description: 'Description' },
  services: { title: 'Service name', description: 'Short description', icon: 'Icon', detail: 'Full description', tags: 'Service tags' },
  productsIntro: { eyebrow: 'Eyebrow', title: 'Heading', description: 'Description' },
  products: { title: 'Product name', category: 'Category', description: 'Description', icon: 'Icon', image: 'Optional image URL' },
  industriesIntro: { eyebrow: 'Eyebrow', title: 'Heading' },
  industries: { title: 'Industry name', icon: 'Icon' },
  processIntro: { eyebrow: 'Eyebrow', title: 'Heading' },
  process: { title: 'Step name', description: 'Description' },
  faqsIntro: { eyebrow: 'Eyebrow', title: 'Heading' },
  faqs: { question: 'Question', answer: 'Answer' },
  contact: { eyebrow: 'Eyebrow', title: 'Heading', description: 'Description', phone: 'Phone number', email: 'Email address', whatsapp: 'WhatsApp number (country code + digits)', address: 'Address / service area', hours: 'Business hours (optional)', emergencyNote: 'Emergency guidance' },
  footer: { description: 'Footer description', copyright: 'Copyright text' }
};
export const iconNames = ['extinguisher', 'hydrant', 'tool', 'alarm', 'people', 'clipboard', 'exit', 'building', 'office', 'factory', 'hotel', 'health', 'shield'];
export function imageURL(value) { return !value || /^https?:\/\/[^\s]+$/i.test(value) || /^\/assets\/[a-zA-Z0-9._/-]+$/.test(value) && !value.includes('..'); }
export function validateContent(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Content must be a JSON object.');
  if (Object.keys(data).some(k => !Object.hasOwn(fields, k))) throw Error('Unexpected content section.');
  for (const [section, schema] of Object.entries(fields)) {
    const rows = collections.includes(section) ? data[section] : [data[section]];
    if (!Array.isArray(rows) || rows.length > 40 || (collections.includes(section) && !rows.length)) throw Error(`${section}: include between 1 and 40 items.`);
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw Error(`${section}: invalid item.`);
      if (Object.keys(row).some(k => !Object.hasOwn(schema, k))) throw Error(`${section}: unexpected field.`);
      for (const key of Object.keys(schema)) {
        const value = row[key];
        if (typeof value !== 'string' || value.length > 5000) throw Error(`${section}.${key}: text is missing or too long.`);
        if (['title', 'name', 'question', 'answer', 'description', 'primaryLabel', 'secondaryLabel', 'highlight'].includes(key) && !value.trim()) throw Error(`${section}.${key} cannot be empty.`);
        if (key === 'icon' && !iconNames.includes(value)) throw Error('Choose an available icon.');
        if (key === 'image' && !imageURL(value)) throw Error('Images must use an https/http URL or a local /assets/ path.');
        if (key === 'accent' && !/^#[0-9a-f]{6}$/i.test(value)) throw Error('Accent must be a six-digit hex colour.');
        if (key === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw Error('Enter a valid email address.');
        if (key === 'phone' && value && !/^\+?[\d ()-]{7,25}$/.test(value)) throw Error('Enter a valid phone number.');
        if (key === 'whatsapp' && value && !/^\d{8,15}$/.test(value)) throw Error('WhatsApp needs 8–15 digits, including country code.');
      }
    }
  }
  return data;
}

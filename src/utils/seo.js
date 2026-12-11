function setMeta(selector, attr, value) {
  let el = document.querySelector(selector);
  if (!el) return;
  el.setAttribute(attr, value);
}

export function applySeo({ title, description, image, url, structuredData }) {
  document.title = title;
  setMeta('meta[name="description"]', 'content', description);
  setMeta('meta[property="og:title"]', 'content', title);
  setMeta('meta[property="og:description"]', 'content', description);
  if (image) setMeta('meta[property="og:image"]', 'content', image);
  if (url) setMeta('meta[property="og:url"]', 'content', url);

  let script = document.getElementById('pj-jsonld');
  if (structuredData) {
    if (!script) {
      script = document.createElement('script');
      script.id = 'pj-jsonld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(structuredData);
  } else if (script) {
    script.remove();
  }
}

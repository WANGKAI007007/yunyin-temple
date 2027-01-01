// Keep recovery links in the HTML as well, so even a missing module can be retried.
const panel = document.getElementById('boot');
const status = document.getElementById('boot-state');
const reload = document.getElementById('reload-entry');
reload.href = location.href;
reload.onclick = (event) => {
  event.preventDefault();
  location.reload();
};

async function read(file) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 11000);
  try {
    const response = await fetch(new URL(file, import.meta.url), { signal: controller.signal });
    if (!response.ok) throw new Error(file + ' returned ' + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function openTemple() {
  const [{ start }, { available, settings, errors }] = await Promise.all([
    import('./visit.js'),
    import('./content.js').then(({ loadContent }) => loadContent(read)),
  ]);
  for (const issue of errors) console.warn('Skipping invalid translation', issue);
  start(available, settings);
}
openTemple().catch((error) => {
  console.error(error);
  panel.hidden = false;
  panel.classList.add('problem');
  status.textContent = '未能载入寺院，请检查网络后重试。 Check your connection and try again.';
});

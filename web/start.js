import { loadContent } from './content.js';

async function read(file) {
  const response = await fetch(new URL(file, import.meta.url));
  if (!response.ok) throw new Error(file + ' returned ' + response.status);
  return response.json();
}

try {
  const { available, settings, errors } = await loadContent(read);
  for (const issue of errors) console.warn('Skipping invalid translation', issue);
  const { start } = await import('./visit.js');
  start(available, settings);
} catch (error) {
  console.error(error);
  const panel = document.getElementById('boot');
  const text = document.createElement('p');
  text.textContent = '无法载入配置或语言文件，请检查资源后重试。 Check settings and language files.';
  const retry = document.createElement('button');
  retry.textContent = '重试 · Retry';
  retry.onclick = () => location.reload();
  panel.replaceChildren(text, retry);
}

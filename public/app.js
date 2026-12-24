import { countWords, improve, analyze } from './engine.js';
const $ = id => document.getElementById(id);
let unlocked = false;
const limit = () => unlocked ? 50000 : 1000;
const say = t => $('msg').textContent = t;
function refresh() {
  $('badge').textContent = unlocked ? 'EXTENDED ACCESS UNLOCKED' : 'FREE ACCESS — 1,000 WORD LIMIT';
  $('count').textContent = `${countWords($('input').value).toLocaleString()} / ${limit().toLocaleString()} words, ${$('input').value.length.toLocaleString()} characters`;
}
const api = async body => {
  const r = await fetch('/api/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
};
async function checkToken() {
  const token = sessionStorage.getItem('token');
  unlocked = token ? !!(await api({ token }).catch(() => ({}))).ok : false;
  refresh();
}
$('input').oninput = () => { $('output').value = ''; $('report').innerHTML = ''; say(''); refresh(); };
$('run').onclick = async () => {
  await checkToken();
  const text = $('input').value, n = countWords(text);
  if (!n) return say('Add some text first.');
  if (n > 50000) return say('This document is over 50,000 words. Split it into smaller documents.');
  if (n > limit()) return $('modal').showModal();
  const { out, changes } = improve(text, $('tone').value);
  $('output').value = out;
  const dl = document.createElement('dl');
  const rows = [...Object.entries(analyze(text)), ['Changes made', Object.entries(changes).map(([k, v]) => `${k} ×${v}`).join('; ') || 'No rule matched. The text is unchanged apart from spacing.']];
  for (const [k, v] of rows) for (const [tag, value] of [['dt', k], ['dd', v]]) dl.appendChild(document.createElement(tag)).textContent = value;
  $('report').replaceChildren(dl);
  say('Done. Review the changes before using the text.');
};
async function read(file) {
  if (!file) return;
  try {
    if (file.size > 10e6) throw new Error('The file is larger than 10 MB.');
    say('Reading file…');
    const ext = file.name.split('.').pop().toLowerCase();
    let text;
    if (ext === 'txt') text = await file.text();
    else if (ext === 'docx') {
      await load('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
      text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
    } else if (ext === 'pdf') {
      const base = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
      await load(base + 'pdf.min.js');
      pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
      const pages = [];
      for (let i = 1; i <= pdf.numPages; i++) pages.push((await (await pdf.getPage(i)).getTextContent()).items.map(x => x.str + (x.hasEOL ? '\n' : '')).join(''));
      text = pages.join('\n\n');
    } else throw new Error('Unsupported file. Use TXT, DOCX or PDF.');
    if (!text.trim()) throw new Error('No readable text found. Scanned files are not supported yet.');
    $('input').value = text; $('input').oninput();
    say('Text extracted. Check it, then select Improve text.');
  } catch (e) { say(e.message || 'The file could not be read.'); }
}
const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('A file library could not load.')); document.head.append(s); });
$('file').onchange = e => read(e.target.files[0]);
$('input').ondragover = e => e.preventDefault();
$('input').ondrop = e => { if (e.dataTransfer.files.length) { e.preventDefault(); read(e.dataTransfer.files[0]); } };
$('unlock').onclick = async () => {
  if (!$('followed').checked) return $('codeMsg').textContent = 'Tick the follow confirmation first.';
  $('unlock').disabled = true; $('codeMsg').textContent = 'Checking…';
  try {
    const r = await api({ code: $('code').value });
    if (!r.ok) throw new Error(r.error);
    sessionStorage.setItem('token', r.token); unlocked = true; refresh();
    $('codeMsg').textContent = 'Extended access unlocked successfully. You can now process up to 50,000 words.';
  } catch (e) { $('codeMsg').textContent = e.message || 'Verification is unavailable.'; }
  $('unlock').disabled = false;
};
$('show').onclick = () => { const hidden = $('code').type === 'password'; $('code').type = hidden ? 'text' : 'password'; $('show').textContent = hidden ? 'Hide' : 'Show'; };
$('close').onclick = () => $('modal').close();
const copy = id => navigator.clipboard.writeText($(id).value).then(() => say('Copied.'), () => say('Copy failed.'));
$('copy').onclick = () => copy('output'); $('copyIn').onclick = () => copy('input');
$('download').onclick = () => { if (!$('output').value) return say('Improve some text first.'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('output').value])); a.download = 'improved.txt'; a.click(); };
$('clear').onclick = () => { $('input').value = ''; $('file').value = ''; $('input').oninput(); };
checkToken();

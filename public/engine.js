export const countWords = t => (t.trim().match(/\S+/g) || []).length;
const RULES = [
 ['due to the fact that','because'],['in order to','to'],['at this point in time','now'],
 ['in the event that','if'],['a large number of','many'],['has the ability to','can'],
 ['utilize','use'],['utilizes','uses'],['commence','begin'],['prior to','before'],
 ['it is important to note that ',''],['it is worth noting that ',''],['furthermore','also'],
 ['moreover','also'],['delve into','examine'],['plethora of','range of']];
const SHORT = [["can't",'cannot'],["won't",'will not'],["don't",'do not'],["doesn't",'does not'],["isn't",'is not'],["aren't",'are not']];
const keepCase = (from, to) => /^[A-Z]/.test(from) ? to.charAt(0).toUpperCase() + to.slice(1) : to;
export function improve(text, tone = 'neutral') {
  const changes = {};
  const rules = [...RULES];
  if (tone === 'formal') rules.push(...SHORT);
  if (tone === 'conversational') rules.push(...SHORT.map(([a, b]) => [b, a]));
  // Quoted passages and URLs are left untouched
  const out = text.split(/("[^"\n]*"|“[^”\n]*”|https?:\/\/\S+)/).map((part, i) => {
    if (i % 2) return part;
    for (const [a, b] of rules) {
      const re = new RegExp('\\b' + a.replace("'", "['’]") + (a.endsWith(' ') ? '(\\w?)' : '\\b()'), 'gi');
      part = part.replace(re, (m, next) => {
        const key = `“${a.trim()}” → “${b.trim() || '(removed)'}”`;
        changes[key] = (changes[key] || 0) + 1;
        return b ? keepCase(m, b) + next : (/^[A-Z]/.test(m) ? next.toUpperCase() : next);
      });
    }
    return part.replace(/\b(the|a|an|of|to|and|in) +\1\b/gi, (m, w) => { changes['Repeated word removed'] = (changes['Repeated word removed'] || 0) + 1; return w; })
      .replace(/(\S) {2,}/g, '$1 ').replace(/ +([,;:!?])/g, '$1');
  }).join('');
  return { out, changes };
}
export function analyze(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) || [];
  const sentences = text.split(/(?<=[.!?])\s+|\n+/).filter(s => s.trim());
  const lengths = sentences.map(countWords);
  const phrases = {};
  for (let i = 0; i + 2 < words.length; i++) { const p = words.slice(i, i + 3).join(' '); phrases[p] = (phrases[p] || 0) + 1; }
  return {
    Words: countWords(text), Characters: text.length, Sentences: sentences.length,
    Paragraphs: text.split(/\n\s*\n/).filter(p => p.trim()).length,
    'Average sentence length': sentences.length ? (countWords(text) / sentences.length).toFixed(1) : 0,
    'Sentences over 30 words': lengths.filter(n => n > 30).length,
    'Vocabulary diversity': words.length ? Math.round(new Set(words).size / words.length * 100) + '%' : '0%',
    'Repeated phrases': Object.entries(phrases).filter(e => e[1] > 2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => `${e[0]} (${e[1]})`).join(', ') || 'None found'
  };
}

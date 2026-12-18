// Keyword overlap is a secondary signal for device names and technical phrases.
const stop = new Set(
  "a an and are as at be can did do does for from had has have how i in is it its me of on or our that the them they this to us was were what when where which who will with would you your".split(" "),
);

function keywords(text) {
  const normalized = text.normalize("NFKC").toLowerCase()
    .replace(/\bin[\s-]*car (?:screen|display)\b/g, "automotive instrument cluster display")
    .replace(/\bram\b/g, "memory")
    .replace(/\b(?:processing|compute|inference) time\b/g, "execution time")
    .replace(/\b(?:tools?|technology|tech stack)\b/g, "technologies")
    .replace(/\bscreens?\b/g, "display")
    .replace(/車輛|車載/g, "車用")
    .replace(/儀錶/g, "儀表")
    .replace(/畫面|螢幕/g, "顯示")
    .replace(/畫(?:電路)?板子?/g, "電路圖 pcb 佈局");
  const terms = new Set();
  for (const word of normalized.match(/[a-z0-9]+|\p{Script=Han}+/gu) ?? []) {
    if (/\p{Script=Han}/u.test(word)) {
      for (let index = 1; index < word.length; index += 1) {
        terms.add(word.slice(index - 1, index + 1));
      }
    } else if (word.length > 1 && !stop.has(word)) {
      terms.add(word.length > 4 ? word.replace(/s$/, "") : word);
    }
  }
  return terms;
}

export function prepareRanking(records) {
  const terms = records.map(record => keywords(
    [record.title, record.englishTitle, record.heading, record.text].filter(Boolean).join(" "),
  ));
  const frequency = new Map();
  for (const values of terms) {
    for (const value of values) frequency.set(value, (frequency.get(value) ?? 0) + 1);
  }
  return { terms, frequency };
}

export function rankPassages(index, vector, question, context = "") {
  const { dimensions, records, vectors, ranking } = index;
  const language = /\p{Script=Han}/u.test(question) ? "zh-Hant" : "en";
  const personal = /你.{0,12}(?:負責|參與|會|經驗|攻讀|做過|改善|使用)|你在哪|黃書俊|\b(?:your|shu chun|did you|have you)\b/i.test(question + " " + context);
  const wantsTools = /用了|哪些技術|何種工具|\b(?:tools?|technologies|tech stack)\b/i.test(question);
  const wantsStatus = /進度|何時|什麼時候|\b(?:status|when|dates?)\b/i.test(question);
  const terms = [...keywords(question + " " + context)]
    .filter(term => ranking.frequency.has(term))
    .map(term => [term, Math.log1p(records.length / (1 + ranking.frequency.get(term)))]);
  const termWeight = terms.reduce((sum, [, weight]) => sum + weight, 0) || 1;

  const ranked = records.map((record, row) => {
    let score = 0;
    const start = row * dimensions;
    for (let column = 0; column < dimensions; column += 1) {
      score += vector[column] * vectors[start + column];
    }
    score /= 127;

    const overlap = terms.reduce((sum, [term, weight]) =>
      sum + (ranking.terms[row].has(term) ? weight : 0), 0) / termWeight;
    const rank = score + 0.25 * overlap
      + (record.language === language ? 0.04 : 0)
      + (personal && /^(?:portfolio|resume)\//.test(record.url) ? 0.045 : 0)
      + (wantsTools && /應用技術|technologies/i.test(record.heading) ? 0.065 : 0)
      - (!wantsStatus && record.text.length < 45 ? 0.065 : 0);
    return { record, row, score, rank };
  }).filter(({ score }) => score >= 0.33).sort((a, b) => b.rank - a.rank);

  const results = new Map();
  const seen = new Set();
  const usedUrls = new Set();
  for (const { record, row, rank } of ranked) {
    if (rank < ranked[0].rank - 0.055) break;
    if (seen.has(record.text)) continue;
    seen.add(record.text);
    const url = record.url.replace(/index\.en\.html/g, "index.html");
    const key = url + "\n" + record.title;
    const previous = results.get(key);
    if (!previous) {
      if (usedUrls.has(url)) continue;
      const excerptTerms = keywords(record.text);
      const repeatsAnswer = [...results.values()].some(({ record: existing }) => {
        const other = keywords(existing.text);
        const shorter = Math.min(other.size, excerptTerms.size);
        if (shorter < 8) return false;
        const common = [...excerptTerms].filter(term => other.has(term)).length;
        return common / shorter >= 0.78;
      });
      if (repeatsAnswer) continue;
      usedUrls.add(url);
      results.set(key, { record: { ...record }, row });
    } else if (previous.record.heading === record.heading && previous.record.language === record.language
      && previous.record.text.length + record.text.length <= 650) {
      previous.record.text = row < previous.row
        ? record.text + "\n\n" + previous.record.text : previous.record.text + "\n\n" + record.text;
      previous.row = Math.min(row, previous.row);
    }
    if (results.size === 2) break;
  }
  return [...results.values()].map(({ record }) => record);
}

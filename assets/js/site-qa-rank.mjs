// Keyword overlap is a secondary signal for device names and technical phrases.
const stop = new Set(
  "a an and are as at be can did do does for from had has have how i in is it its me of on or our that the them they this to us was were what when where which who will with would you your 這個 那個 什麼 哪些 如何 怎麼 你的 你有 能否".split(" "),
);

const topicAliases = [
  [/養蜂|蜂農|\b(?:beekeeping|honey bees?|bee colony)\b/i, "IoT beehive", "智慧蜂箱"],
  [/倉庫|倉儲|庫房|揀貨|撿貨|\b(?:store[\s-]*room|stock[\s-]*room|warehouse|picker|shelves)\b/i, "IoT inventory picking shelves", "物料盤點 智慧貨架 揀貨"],
  [/車載|車用|汽車儀[錶表]|\b(?:in[\s-]*car (?:screen|display)|dashboard|gauges?|indicator lights)\b/i, "automotive instrument cluster", "車用數位儀表"],
  [/畫板|板層|電路板|\bcircuit board\b/i, "PCB layout", "電路圖 PCB 佈局"],
  [/微控制器|單晶片|\bmicrocontrollers?\b/i, "MCU ARM Cortex-M", "MCU ARM Cortex-M"],
  [/模型縮小|模型壓縮|模型輕量|\b(?:smaller model|model compression|lightweight model)\b/i, "lightweight model quantization", "輕量模型 量化"],
  [/佇列|隊列|\bqueues?\b/i, "queue", "佇列 queue"],
  [/指令|命令|\bcommands?\b/i, "command", "命令 command"],
  [/計時器|定時器|\btimers?\b/i, "timer", "定時器 timer"],
];

export function expandQuestion(question, context = "") {
  const query = [context, question].filter(Boolean).join("\n");
  const chinese = /\p{Script=Han}/u.test(question);
  const aliases = topicAliases
    .filter(([pattern]) => pattern.test(query))
    .map(([, en, zh]) => chinese ? zh : en);
  return aliases.length ? query + "\n" + aliases.join("; ") : query;
}

function keywords(text) {
  const normalized = text.normalize("NFKC").toLowerCase()
    .replace(/\bin[\s-]*car (?:screen|display)\b/g, "automotive instrument cluster display")
    .replace(/\bram\b/g, "memory")
    .replace(/\b(?:processing|compute|inference) time\b/g, "execution time")
    .replace(/\b(?:tools?|technology|tech stack)\b/g, "technologies")
    .replace(/\bscreens?\b/g, "display")
    .replace(/\bwsl\s+2\b/g, "wsl2")
    .replace(/車輛|車載/g, "車用")
    .replace(/儀錶/g, "儀表")
    .replace(/畫面|螢幕/g, "顯示")
    .replace(/畫(?:電路)?板子?/g, "電路圖 pcb 佈局")
    .replace(/佇列|隊列/g, " queue ")
    .replace(/指令|命令/g, " command ")
    .replace(/計時器|定時器/g, " timer ");
  const terms = new Set();
  for (const word of normalized.match(/[a-z0-9]+|\p{Script=Han}+/gu) ?? []) {
    if (/\p{Script=Han}/u.test(word)) {
      for (let index = 1; index < word.length; index += 1) {
        const term = word.slice(index - 1, index + 1);
        if (!stop.has(term)) terms.add(term);
      }
    } else if (word.length > 1 && !stop.has(word)) {
      terms.add(word.length > 4 ? word.replace(/s$/, "") : word);
    }
  }
  return terms;
}

export function prepareRanking(records) {
  const terms = records.map(record => {
    const heading = keywords([record.title, record.englishTitle, record.heading].filter(Boolean).join(" "));
    const text = keywords(record.text);
    return { heading, text, all: new Set([...heading, ...text]) };
  });
  const frequency = new Map();
  for (const values of terms) {
    for (const value of values.all) frequency.set(value, (frequency.get(value) ?? 0) + 1);
  }
  return { terms, frequency };
}

function questionIntent(question, context) {
  const explicitSection = [
    ["education-title", /就讀|在哪.{0,5}(?:念|讀)|哪所學校|學歷|\b(?:graduate studies|where.{0,25}(?:study|studies|degree)|education)\b/i],
    ["awards-title", /獎項|得過.{0,8}獎|拿過.{0,8}獎|獲獎|\b(?:which awards|any awards|medals|what did you win)\b/i],
    ["publications-title", /論文|研討會|研究發表|\b(?:conference|publications?|papers?)\b/i],
    ["main", /自我介紹|獨立.{0,14}(?:開發|完成)|自己.{0,24}(?:硬體|電路|韌體|軟體)|\b(?:introduce yourself|who are you|independently|end.to.end experience)\b/i],
  ].find(([, pattern]) => pattern.test(question))?.[0];
  const role = /負責|分工|貢獻|團隊.{0,7}做什麼|\b(?:role|responsibilit(?:y|ies)|responsible for|your contribution|what did you handle)\b/i.test(question);
  const results = /成果|效能|改善|快多少|省多少|測到|測試結果|\b(?:results?|benchmarks?|how much faster|improvements?|reduce runtime|memory traffic|performance)\b/i.test(question);
  const project = Boolean(context) || /專題|產學|專案|案子|原型|專案名稱|車載|車用|養蜂|蜂箱|指示燈|\b(?:projects?|prototype|dashboard|indicator lights|beehive|inventory|warehouse|storeroom)\b/i.test(question) || role;
  const skills = !project && /你.{0,24}(?:常用|會|做過|寫過|用過|擅長|熟悉|包含|幾個系列|經驗)|\b(?:your (?:.{0,35} )?experience|your skills|your expertise|familiar with|do you know|which .{0,20} do you use)\b/i.test(question);
  const guide = !project && /筆記|教學|怎麼設定|如何安裝|哪一篇|\b(?:notes?|tutorial|documentation|how (?:can|do) i (?:build|use|install|configure|set up))\b/i.test(question);
  const price = /多少錢|售價|賣多少|買.{0,10}價格|\b(?:price|pricing|cost to buy|purchase cost|how much does .{0,40} cost)\b/i.test(question);
  const phone = /電話號碼|手機號碼|\b(?:phone number|telephone)\b/i.test(question);
  return { explicitSection, role, results, project, skills, guide, price, phone };
}

export function rankPassages(index, vector, question, context = "", expandedVector = vector) {
  const { dimensions, records, vectors, ranking } = index;
  const language = /\p{Script=Han}/u.test(question) ? "zh-Hant" : "en";
  const intent = questionIntent(question, context);
  const wantsTools = /用了|哪些技術|何種工具|哪.{0,4}平台|\b(?:tools?|technologies|tech stack|which platform)\b/i.test(question);
  const wantsMeasurement = /如何量測|怎麼量測|怎樣量測|\b(?:measured|measurements?|calibrated)\b/i.test(question);
  const wantsStatus = /進度|何時|什麼時候|\b(?:status|when|dates?)\b/i.test(question);
  const asksQueue = /哪.{0,3}(?:佇列|隊列)|\b(?:which|what) queue\b/i.test(question);
  const terms = [...keywords(expandQuestion(question, context))]
    .filter(term => ranking.frequency.has(term))
    .map(term => [term, Math.min(5, Math.log1p(records.length / (1 + ranking.frequency.get(term))))]);
  const termWeight = terms.reduce((sum, [, weight]) => sum + weight, 0) || 1;
  const identifiers = [...(question.replace(/\bwsl\s+2\b/gi, "WSL2").match(/\b(?:[a-z]+\d[a-z0-9]*|ANFIS|RTOS)\b/gi) ?? [])]
    .map(term => term.toLowerCase());
  const guideIdentifiers = intent.guide ? identifiers.filter(term => /\d/.test(term) && ranking.frequency.has(term)) : [];

  const ranked = [];
  for (const [row, record] of records.entries()) {
    const isResume = record.url.startsWith("resume/");
    const isSkills = record.url.endsWith("#skills-title");
    const isProject = record.url.startsWith("portfolio/") || record.url.endsWith("#research-title");
    const isNote = /^https:|^notes\//.test(record.url);
    if (intent.explicitSection && (!isResume || !record.url.endsWith("#" + intent.explicitSection))) continue;
    if (intent.skills && !intent.explicitSection && !isSkills) continue;

    const text = record.text;
    const hasPrice = /(?:NT\$|US\$|TWD|USD|\$)\s*\d|\d[\d,.]*\s*(?:元|萬元|萬|美元|dollars?\b)/i.test(text);
    const hasPhone = /(?:\+886[\s-]*9|09)(?:[\s-]*\d){8}(?!\d)/.test(text);
    if (intent.price && !hasPrice) continue;
    if (intent.phone && (!isResume || !hasPhone)) continue;

    let score = 0;
    let expandedScore = 0;
    const start = row * dimensions;
    for (let column = 0; column < dimensions; column += 1) {
      const weight = vectors[start + column];
      score += vector[column] * weight;
      expandedScore += expandedVector[column] * weight;
    }
    score = Math.max(score / 127, expandedScore / 127 - 0.016);

    const { heading, text: body, all } = ranking.terms[row];
    if (guideIdentifiers.length && !guideIdentifiers.every(term => all.has(term))) continue;
    let overlap = 0;
    let headingOverlap = 0;
    let bodyOverlap = 0;
    for (const [term, weight] of terms) {
      if (all.has(term)) overlap += weight;
      if (heading.has(term)) headingOverlap += weight;
      if (body.has(term)) bodyOverlap += weight;
    }
    overlap /= termWeight;
    headingOverlap /= termWeight;
    bodyOverlap /= termWeight;
    const exact = identifiers.filter(identifier => all.has(identifier)).length / (identifiers.length || 1);
    if (intent.price && (bodyOverlap < 0.4 || (identifiers.length && exact < 1))) continue;

    const minimum = intent.explicitSection ? 0.235
      : (intent.skills || (intent.project && isProject)) && overlap >= 0.19 ? 0.18
      : 0.33;
    if (score < minimum) continue;

    const hasRole = /個人負責|負責|my contributions?|responsib|I (?:built|developed|integrated|designed|handle)/i.test(text);
    const hasResults = /\d+(?:\.\d+)?\s*%|原型驗證|測試顯示|validated|project tests|prototype demonstration/i.test(text);
    const hasMeasurements = /量測|measur(?:ed|ement|ing)/i.test(text);
    const hasInstrument = /色彩分析儀|光學量測|(?:photo|color)meter|analy[sz]er|\b[a-z]{2,6}-\d{2,5}\b/i.test(text);
    const rank = score + 0.19 * overlap + 0.105 * headingOverlap + 0.08 * bodyOverlap + 0.10 * exact
      + (record.language === language ? 0.04 : 0)
      + (intent.project && isProject ? 0.12 : 0)
      + (intent.guide && isNote ? 0.09 : 0)
      + (intent.role && isProject && hasRole ? 0.13 : 0)
      + (intent.results && isProject && hasResults ? 0.11 : 0)
      + (wantsMeasurement && isProject && hasMeasurements && hasInstrument ? 0.13 : 0)
      + (asksQueue && body.has("queue") ? 0.15 : 0)
      + (wantsTools && /應用技術|technologies/i.test(record.heading) ? 0.065 : 0)
      - (!wantsStatus && text.length < 45 ? 0.065 : 0);
    ranked.push({ record, row, rank });
  }
  ranked.sort((a, b) => b.rank - a.rank);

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

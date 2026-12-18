import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { load } from "cheerio";
import GithubSlugger from "github-slugger";
import { marked } from "marked";
import { env, pipeline } from "@huggingface/transformers";
import { model, modelOptions, embeddingOptions } from "../assets/js/site-qa-model.mjs";

const root = new URL("../", import.meta.url);
const destination = new URL("assets/data/site-qa-index.json", root);
const pages = ["index.html", "index.en.html"];
const rows = [];
const trees = new Map();

env.cacheDir = fileURLToPath(new URL(".cache/", import.meta.url));

function clean(text) {
  return text.replace(/\r/g, "").replace(/[ \t]+/g, " ").replace(/ *\n +/g, "\n").replace(/\n{2,}/g, "\n").trim();
}

function plain(html) {
  const $ = load(html, null, false);
  $("script, style, noscript, img, svg, iframe, button").remove();
  $("br").replaceWith("\n");
  $("p, li, tr, dt, dd, pre, h4").after("\n");
  $("td, th").after(" ");
  return clean($.root().text());
}

function add(document, text) {
  const pieces = clean(text).split(/(?<=[。！？!?])|(?<=[.!?])\s+|\n+/).map(piece => piece.trim()).filter(Boolean);
  let chunk = "";
  for (const piece of pieces) {
    if (chunk && chunk.length + piece.length > 380) {
      rows.push({ ...document, text: chunk });
      chunk = "";
    }
    let rest = piece;
    while (rest.length > 440) {
      const boundary = rest.lastIndexOf(" ", 430);
      const end = boundary >= 280 ? boundary : 420;
      rows.push({ ...document, text: rest.slice(0, end).trim() });
      rest = rest.slice(end).trim();
    }
    if (rest) chunk = chunk ? chunk + "\n" + rest : rest;
  }
  if (chunk) rows.push({ ...document, text: chunk });
}

async function fetchSource(url, format = "text") {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(response.status + " " + url);
  return format === "json" ? response.json() : response.text();
}

async function indexPage(path, language) {
  const $ = load(await readFile(new URL(path, root), "utf8"));
  const pageTitle = $("title").text().split(/[｜|]/)[0]?.trim() || path;
  const header = $("main .page-intro").first();
  if (path.startsWith("resume/")) {
    const paragraphText = header.children("p").map((_, paragraph) => $(paragraph).text()).get().join("\n");
    add({ title: pageTitle, heading: header.find("h2").text().trim(), url: path + "#main", language }, paragraphText);
  }

  $("main > section").each((_, section) => {
    const group = $(section);
    const heading = group.children("h2").first();
    const sectionTitle = heading.text().trim();
    const anchor = heading.attr("id") || group.attr("id");
    const url = path + (anchor ? "#" + anchor : "");
    const articles = group.find("article");
    if (!articles.length) {
      const body = group.clone();
      body.children("h2").remove();
      add({ title: pageTitle, heading: sectionTitle, url, language }, plain(body.html() || ""));
      return;
    }
    articles.each((_, article) => {
      const body = $(article).clone();
      const title = body.find("h3").first().text().trim() || sectionTitle;
      body.find("h3").first().remove();
      if (body.hasClass("industry-project")) {
        body.find("dl > div").each((_, field) => {
          const label = $(field).children("dt").text().trim();
          const detail = plain($(field).children("dd").html() || "");
          const heading = sectionTitle + " · " + label;
          add({ title, heading, url, language }, detail);
        });
        const status = clean(body.find(".industry-meta").text());
        add({ title, heading: sectionTitle, url, language }, status);
        return;
      }
      add({ title, heading: sectionTitle, url, language }, plain(body.html() || ""));
    });
  });

  if (path.startsWith("resume/")) {
    const email = $("footer a[href^='mailto:']").first().text().trim();
    const heading = language === "en" ? "Email and contact information" : "電子郵件與聯絡方式";
    add({ title: pageTitle, heading, url: path, language }, heading + "\n" + email);
  }
}

function noteLinks(html) {
  const $ = load(html);
  return $("a.note-link").toArray().map(link => [
    $(link).attr("href"), $(link).find(".note-title").text().trim(),
  ]);
}

function indexMarkdown(document, markdown, useAnchors) {
  let headings = [];
  let hash = "";
  let blocks = [];
  const slugger = new GithubSlugger();
  function flush() {
    add({ ...document, heading: headings.filter(Boolean).join(" · "), url: document.url + hash }, blocks.join("\n"));
    blocks = [];
  }

  for (const token of marked.lexer(markdown)) {
    if (token.type === "heading") {
      flush();
      const heading = plain(marked.parseInline(token.text));
      headings = headings.slice(0, token.depth - 1);
      headings[token.depth - 1] = heading;
      hash = useAnchors ? "#" + encodeURIComponent(slugger.slug(heading)) : "";
    } else if (token.type === "code") {
      blocks.push(token.text);
    } else if (token.type !== "space") {
      blocks.push(plain(marked.parser([token])));
    }
  }
  flush();
}

async function indexGitHub(document, source) {
  const [, owner, repo, type, ref, ...segments] = source.pathname.split("/");
  if (type !== "tree" || segments.length === 0) throw new Error("Expected a GitHub notes directory: " + document.url);
  const prefix = segments.join("/") + "/";
  const repository = owner + "/" + repo;
  const key = repository + "/" + ref;
  if (!trees.has(key)) {
    const api = "https://api.github.com/repos/" + repository + "/git/trees/" + ref + "?recursive=1";
    trees.set(key, fetchSource(api, "json"));
  }
  const tree = await trees.get(key);
  if (tree.truncated) throw new Error("Incomplete GitHub tree: " + repository);
  const files = tree.tree.filter(entry => entry.type === "blob"
    && entry.path.startsWith(prefix) && /\.(md|markdown)$/i.test(entry.path));
  if (!files.length) throw new Error("No Markdown articles in " + document.url);
  await Promise.all(files.map(async ({ path }) => {
    const encoded = path.split("/").map(encodeURIComponent).join("/");
    const markdown = await fetchSource("https://raw.githubusercontent.com/" + repository + "/" + ref + "/" + encoded);
    const url = "https://github.com/" + repository + "/blob/" + ref + "/" + encoded;
    indexMarkdown({ ...document, url }, markdown, true);
  }));
  return files.length;
}

for (const page of pages) {
  const language = page.includes(".en.") ? "en" : "zh-Hant";
  for (const folder of ["resume/", "portfolio/", "notes/"]) {
    await indexPage(folder + page, language);
  }
}

const chineseLinks = noteLinks(await readFile(new URL("notes/index.html", root), "utf8"));
const englishLinks = new Map(noteLinks(await readFile(new URL("notes/index.en.html", root), "utf8")));
let externalFiles = 0;
for (const [url, title] of chineseLinks) {
  const source = new URL(url);
  const document = { title, englishTitle: englishLinks.get(url) || title, url, language: "zh-Hant" };
  if (source.hostname === "github.com") {
    externalFiles += await indexGitHub(document, source);
  } else if (source.hostname === "hackmd.io") {
    indexMarkdown(document, await fetchSource(new URL(source.pathname + "/download", source.origin)), false);
    externalFiles += 1;
  } else {
    throw new Error("Unsupported note source: " + url);
  }
}

// Keep the same output order regardless of which source responded first.
rows.sort((a, b) => (a.url + a.heading).localeCompare(b.url + b.heading));
const searchRows = [...new Map(rows.map(row => [row.url + "\n" + row.heading + "\n" + row.text, row])).values()];
console.log("Indexed " + searchRows.length + " passages from the bilingual site and " + externalFiles + " external articles.");

const embed = await pipeline("feature-extraction", model, modelOptions);
const vectors = [];
let dimensions;
for (let offset = 0; offset < searchRows.length; offset += 12) {
  const batch = searchRows.slice(offset, offset + 12);
  const output = await embed(batch.map(row =>
    [row.title, row.englishTitle, row.heading, row.text].filter(Boolean).join("\n")), embeddingOptions);
  dimensions = output.dims[1];
  vectors.push(Buffer.from(Int8Array.from(output.data, value => Math.round(value * 127)).buffer));
  if (offset % 120 === 0) console.log("Embedded " + Math.min(offset + batch.length, searchRows.length) + " / " + searchRows.length);
}
await embed.dispose();

await mkdir(new URL(".", destination), { recursive: true });
const temporary = new URL(destination.href + ".tmp");
await writeFile(temporary, JSON.stringify({
  revision: modelOptions.revision,
  dimensions,
  externalFiles,
  records: searchRows,
  vectors: Buffer.concat(vectors).toString("base64"),
}) + "\n");
await rename(temporary, destination);
console.log("Wrote " + destination.pathname);

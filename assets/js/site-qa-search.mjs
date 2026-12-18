import { env, pipeline } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/+esm";
import { model, modelOptions, embeddingOptions } from "./site-qa-model.mjs";
import { expandQuestion, prepareRanking, rankPassages } from "./site-qa-rank.mjs?v=2";

const indexUrl = new URL("../data/site-qa-index.json", import.meta.url);
env.backends.onnx.wasm.numThreads = 1;

let resources;
async function loadIndex() {
  const response = await fetch(indexUrl, { cache: "no-cache" });
  if (!response.ok) throw new Error("Search index unavailable");
  const index = await response.json();
  const bytes = Uint8Array.from(atob(index.vectors), character => character.charCodeAt(0));
  const vectors = new Int8Array(bytes.buffer);
  if (index.revision !== modelOptions.revision || index.records.length * index.dimensions !== vectors.length) {
    throw new Error("Search index does not match the query model");
  }
  return { ...index, vectors, ranking: prepareRanking(index.records) };
}

function prepare() {
  resources ??= Promise.all([loadIndex(), pipeline("feature-extraction", model, {
    ...modelOptions,
    device: "wasm",
  })]).catch(error => {
    resources = undefined;
    throw error;
  });
  return resources;
}

async function search(question, context) {
  const [index, embed] = await prepare();
  const query = context ? context + "\n" + question : question;
  const expanded = expandQuestion(question, context);
  const output = await embed(expanded === query ? query : [query, expanded], embeddingOptions);
  const originalVector = output.data.subarray(0, index.dimensions);
  const expandedVector = expanded === query ? originalVector : output.data.subarray(index.dimensions);
  return rankPassages(index, originalVector, question, context, expandedVector);
}

self.addEventListener("message", async ({ data }) => {
  if (data.type === "warm") {
    try {
      await prepare();
      self.postMessage({ type: "ready" });
    } catch {
      self.postMessage({ type: "unavailable" });
    }
    return;
  }
  if (data.type !== "query") return;

  try {
    const results = await search(data.question, data.context);
    self.postMessage({ type: "results", id: data.id, results });
  } catch {
    self.postMessage({ type: "error", id: data.id });
  }
});

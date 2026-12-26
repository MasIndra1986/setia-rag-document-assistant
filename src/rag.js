'use strict';
const crypto = require('node:crypto');

const STOPWORDS = new Set(['apa','berapa','yang','dan','di','ke','dari','untuk','adalah','bila','siapa','ini','itu','dalam','dengan','pada','atau','the','a','an','is','of','to']);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

function chunkDocument(doc, maxChars = 220) {
  if (!doc || !doc.id || !doc.text) throw new Error('document requires id and text');
  const protectedText = String(doc.text).replace(/\b([A-Za-z0-9]+)\.([A-Za-z0-9]+)\b/g, '$1\u0001$2');
  const sentences = (protectedText.match(/[^.!?]+[.!?]+/g) || [protectedText]).map((s) => s.replace(/\u0001/g, '.'));
  const chunks = [];
  let current = '';
  const push = () => {
    const text = current.trim();
    if (!text) return;
    const index = chunks.length;
    chunks.push({
      chunkId: `${doc.id}#${index}`,
      docId: doc.id,
      title: doc.title || doc.id,
      source: doc.source || 'unknown',
      owner: doc.owner || 'unknown',
      updatedAt: doc.updatedAt || null,
      index,
      text,
      tokens: tokenize(text),
    });
    current = '';
  };
  for (const sentence of sentences) {
    if ((current + sentence).length > maxChars && current) push();
    current += sentence;
  }
  push();
  return chunks;
}

function buildIndex(documents) {
  const chunks = documents.flatMap((d) => chunkDocument(d));
  const docFreq = new Map();
  for (const chunk of chunks) {
    for (const token of new Set(chunk.tokens)) docFreq.set(token, (docFreq.get(token) || 0) + 1);
  }
  return { chunks, docFreq, totalChunks: chunks.length };
}

function retrieve(index, question, topK = 3) {
  const qTokens = tokenize(question);
  const qSet = new Set(qTokens);
  const scored = index.chunks.map((chunk) => {
    const tf = new Map();
    for (const t of chunk.tokens) tf.set(t, (tf.get(t) || 0) + 1);
    let keywordScore = 0;
    let tfidfScore = 0;
    for (const token of qSet) {
      const count = tf.get(token) || 0;
      if (count > 0) {
        keywordScore += 1;
        const idf = Math.log(1 + index.totalChunks / (1 + (index.docFreq.get(token) || 0)));
        tfidfScore += (1 + Math.log(count)) * idf;
      }
    }
    // Hybrid: exact keyword coverage + TF-IDF style relevance.
    const coverage = qSet.size ? keywordScore / qSet.size : 0;
    const score = coverage * 2 + tfidfScore;
    return { chunk, score, coverage, matchedTerms: [...qSet].filter((t) => tf.has(t)) };
  });
  return scored.filter((r) => r.score > 0).sort((a, b) => b.score - a.score).slice(0, topK);
}

function answerQuestion(index, question, options = {}) {
  const minCoverage = options.minCoverage ?? 0.25;
  const results = retrieve(index, question, options.topK ?? 3);
  const best = results[0];
  const timestamp = new Date().toISOString();
  if (!best || best.coverage < minCoverage) {
    return {
      question,
      answer: 'Pertanyaan itu di luar ruang lingkup dokumen contoh yang tersedia. Saya teruskan ke manusia agar tidak mengarang jawaban.',
      inScope: false,
      citations: [],
      confidence: 0,
      timestamp,
    };
  }
  const citations = results
    .filter((r) => r.coverage >= minCoverage)
    .map((r) => ({
      chunkId: r.chunk.chunkId,
      docId: r.chunk.docId,
      title: r.chunk.title,
      source: r.chunk.source,
      owner: r.chunk.owner,
      updatedAt: r.chunk.updatedAt,
      excerpt: r.chunk.text,
      score: Number(r.score.toFixed(4)),
    }));
  const answerText = citations.filter((c) => c.docId === best.chunk.docId).slice(0, 2).map((c) => c.excerpt).join(' ');
  return {
    question,
    answer: answerText,
    inScope: true,
    citations,
    confidence: Number(Math.min(1, best.coverage).toFixed(4)),
    timestamp,
  };
}

function recordFeedback(feedbackLog, entry) {
  if (!entry || !entry.question || typeof entry.correct !== 'boolean') {
    throw new Error('feedback requires question and boolean correct');
  }
  const record = {
    id: crypto.createHash('sha256').update(JSON.stringify(entry) + Date.now()).digest('hex').slice(0, 16),
    question: entry.question,
    correct: entry.correct,
    note: entry.note || '',
    markedWrong: entry.correct === false,
    timestamp: new Date().toISOString(),
  };
  feedbackLog.push(record);
  return record;
}

function evaluateGolden(index, golden) {
  const rows = golden.map((item) => {
    const result = answerQuestion(index, item.question);
    const topDoc = result.citations[0]?.docId ?? null;
    const docOk = item.expectedDocId === null ? result.inScope === false : topDoc === item.expectedDocId;
    const textOk = result.answer.toLowerCase().includes(String(item.expectedContains).toLowerCase());
    return { question: item.question, expectedDocId: item.expectedDocId, topDoc, inScope: result.inScope, pass: docOk && textOk };
  });
  const passed = rows.filter((r) => r.pass).length;
  return { total: rows.length, passed, accuracy: rows.length ? passed / rows.length : 0, rows };
}

module.exports = { tokenize, chunkDocument, buildIndex, retrieve, answerQuestion, recordFeedback, evaluateGolden };

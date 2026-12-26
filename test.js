'use strict';
const assert = require('node:assert/strict');
const documents = require('./data/documents.json');
const golden = require('./eval/golden.json');
const { chunkDocument, buildIndex, retrieve, answerQuestion, recordFeedback, evaluateGolden } = require('./src/rag');

const index = buildIndex(documents);

// 1 chunking carries source metadata
const chunks = chunkDocument(documents[0], 90);
assert.ok(chunks.length >= 2);
assert.equal(chunks[0].source, 'sample/katalog-layanan.md');
assert.ok(chunks[0].chunkId.startsWith('katalog-layanan#'));

// 2 retrieval finds price document
const hits = retrieve(index, 'harga paket Standard video');
assert.equal(hits[0].chunk.docId, 'katalog-layanan');

// 3 answer includes citations
const ans = answerQuestion(index, 'Berapa harga paket Standard video reels?');
assert.equal(ans.inScope, true);
assert.ok(ans.answer.includes('75'));
assert.ok(ans.citations.length >= 1);
assert.equal(ans.citations[0].docId, 'katalog-layanan');

// 4 guardrail refuses out of scope
const out = answerQuestion(index, 'Siapa presiden negara lain tahun ini?');
assert.equal(out.inScope, false);
assert.equal(out.citations.length, 0);
assert.ok(out.answer.includes('di luar ruang lingkup'));

// 5 feedback marks wrong answers
const log = [];
const fb = recordFeedback(log, { question: 'harga?', correct: false, note: 'angka salah' });
assert.equal(fb.markedWrong, true);
assert.equal(log.length, 1);

// 6 golden evaluation passes fully on sample data
const report = evaluateGolden(index, golden);
assert.equal(report.passed, report.total, JSON.stringify(report.rows));
assert.equal(report.accuracy, 1);

console.log(`All 6 RAG assistant tests passed. Golden accuracy ${report.passed}/${report.total}.`);

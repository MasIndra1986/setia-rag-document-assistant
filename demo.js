'use strict';
const documents = require('./data/documents.json');
const golden = require('./eval/golden.json');
const { buildIndex, answerQuestion, recordFeedback, evaluateGolden } = require('./src/rag');

const index = buildIndex(documents);
const questions = [
  'Berapa harga paket Standard video reels?',
  'Apa yang dilakukan WhatsApp automation bila pertanyaan di luar dokumen?',
  'Siapa presiden negara lain tahun ini?',
];
for (const q of questions) console.log(JSON.stringify(answerQuestion(index, q), null, 2));

const feedbackLog = [];
recordFeedback(feedbackLog, { question: questions[0], correct: true, note: 'sesuai katalog contoh' });
console.log('Feedback log:', JSON.stringify(feedbackLog, null, 2));
console.log('Golden evaluation:', JSON.stringify(evaluateGolden(index, golden), null, 2));

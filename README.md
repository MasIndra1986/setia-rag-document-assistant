# Setia RAG Document Assistant

Sample jual portofolio Setia Digital: asisten tanya jawab dokumen bisnis lokal, nol modal, tanpa API key berbayar, tanpa data klien.

## Fitur

- Ingest dokumen contoh bisnis dari `data/documents.json`.
- Chunking per kalimat dengan metadata sumber, pemilik, tanggal update, dan chunk ID.
- Hybrid retrieval sederhana: cakupan kata kunci persis + skor TF-IDF.
- Jawaban selalu membawa citations berisi dokumen, sumber, dan kutipan chunk.
- Guardrail luar ruang lingkup: pertanyaan tanpa dukungan dokumen ditolak dan diteruskan ke manusia, tidak mengarang.
- Feedback penanda salah melalui `recordFeedback` untuk antrean perbaikan.
- Log evaluasi pertanyaan emas di `eval/golden.json` dengan akurasi terukur.

## Cara jalan

```bash
npm test
npm run demo
```

Node 18+, nol dependensi.

## Batas demo yang jujur

Ini sample portofolio lokal, bukan sistem produksi. Retrieval memakai kata kunci dan TF-IDF, belum embedding vektor, belum LLM, belum access control multi-tenant, belum database. Versi pelanggan nyata menambahkan embedding, LLM gateway dengan batas biaya, kontrol akses per tenant, observability, dan evaluasi pertanyaan emas dari dokumen pelanggan yang disetujui.

Data yang dipakai seluruhnya contoh fiktif Setia Digital. Tidak ada data klien, kredensial, atau API key.

## Disclosure

Dibangun dengan bantuan AI untuk portofolio Setia Digital. Angka harga pada dokumen contoh mengikuti paket sample dan bukan janji hasil penjualan.
---
Built AI-assisted, then reviewed and tested by Indra Setiawan, Setia Digital, Banyuwangi, Indonesia. Portfolio sample with fictional data only, not client work. 6 of 6 tests passed, golden accuracy 5 of 5.

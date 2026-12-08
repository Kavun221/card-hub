/*
 * lb-data.js – the third-party code libraries Cardex ships (self-hosted, never loaded from a CDN).
 * sha256 = the fingerprint of the official npm file, so 📦 Library updates can tell if a copy changed.
 * When you update a library: copy the new file, then change version + sha256 here (and the SRI
 * integrity="sha384-…" in the pages that load it).
 */
window.LIBS = [
  { name: 'JSZip', npm: 'jszip', version: '3.10.1', used: 'Converter, Library', files: [['cards/converter/vendor/jszip.min.js', 'acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e'], ['cards/library/vendor/jszip.min.js', 'acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e']] },
  { name: 'pdf-lib', npm: 'pdf-lib', version: '1.17.1', used: 'Converter, Security check (PDF report)', files: [['cards/converter/vendor/pdf-lib.min.js', '2d8e83696f30f47709d9185b83772c1cbfb269d9127a5f2f079de117554cd72c']] },
  { name: 'marked', npm: 'marked', version: '18.0.10', used: 'Converter (Markdown)', files: [['cards/converter/vendor/marked.umd.js', '91ef919a8523f12cebaea16463a180da6bb1768dce3cf96599976cfd5a573e37']] },
  { name: 'PDF.js', npm: 'pdfjs-dist', version: '6.2.108', used: 'Converter, Library (reading PDFs)', files: [['cards/converter/vendor/pdf.min.mjs', 'e0be3863c23c8af2305b16548febd58e7f8874a460253317d7771cddbc1c0f6d'], ['cards/converter/vendor/pdf.worker.min.mjs', '0613f41490dd6aaceed7a93fbbd38c85e6d6aa60474b6588c6e7709cfbe18cb3'], ['cards/library/vendor/pdf.min.mjs', 'e0be3863c23c8af2305b16548febd58e7f8874a460253317d7771cddbc1c0f6d'], ['cards/library/vendor/pdf.worker.min.mjs', '0613f41490dd6aaceed7a93fbbd38c85e6d6aa60474b6588c6e7709cfbe18cb3']] }
];

const PdfPrinter = require('./node_modules/pdfmake/js/Printer');
console.log('--- DEBUG PDFMAKE PRINTER ---');
console.log('Type:', typeof PdfPrinter);
console.log('Keys:', Object.keys(PdfPrinter));
if (PdfPrinter.default) {
  console.log('Default type:', typeof PdfPrinter.default);
  console.log('Default is constructor:', typeof PdfPrinter.default === 'function');
}

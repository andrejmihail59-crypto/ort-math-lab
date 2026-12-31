'use strict';

module.exports = function examplePdf() {
  const stream = [
    'BT /F1 16 Tf 30 300 Td (1. A square is cut along one diagonal.) Tj',
    '0 -22 Td (A. A triangle) Tj 0 -22 Td (B. A circle) Tj',
    '0 -22 Td (C. A hexagon) Tj 0 -22 Td (D. A pentagon) Tj',
    '0 -22 Td (E. A point) Tj ET',
    '30 35 m 110 35 l 110 115 l 30 115 l h S 30 35 m 110 115 l S'
  ].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 340] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream'
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((value,index)=>{
    const offset=Buffer.byteLength(pdf);
    pdf+=(index+1)+' 0 obj\n'+value+'\nendobj\n';
    return String(offset).padStart(10,'0')+' 00000 n \n';
  });
  const xref=Buffer.byteLength(pdf);
  pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.join('')+
    'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return Buffer.from(pdf);
};

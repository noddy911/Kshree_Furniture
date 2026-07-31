import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { computeProject, fmtINR } from './calc';

export function generateQuotationPDF(project, company) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const compiled = computeProject(project);
  const pageW = doc.internal.pageSize.getWidth();

  // Header bar
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 90, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22).setFont('helvetica', 'bold');
  doc.text(company?.name || 'Interior Studio', 40, 40);
  doc.setFontSize(10).setFont('helvetica', 'normal');
  doc.text(company?.tagline || 'Premium Interior Design & Estimation', 40, 58);
  doc.text(company?.address || 'Mumbai • Bengaluru • Delhi', 40, 72);
  doc.setFontSize(20).setFont('helvetica', 'bold');
  doc.text('QUOTATION', pageW - 40, 40, { align: 'right' });
  doc.setFontSize(9).setFont('helvetica', 'normal');
  doc.text('Date: ' + new Date().toLocaleDateString('en-IN'), pageW - 40, 58, { align: 'right' });
  doc.text('Quote #: Q-' + Date.now().toString().slice(-6), pageW - 40, 72, { align: 'right' });

  // Client + Project block
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11).setFont('helvetica', 'bold');
  doc.text('CLIENT DETAILS', 40, 120);
  doc.setFontSize(10).setFont('helvetica', 'normal');
  doc.text(project.clientName || '', 40, 138);
  doc.text(project.siteAddress || '', 40, 152, { maxWidth: 240 });

  doc.setFontSize(11).setFont('helvetica', 'bold');
  doc.text('PROJECT', 320, 120);
  doc.setFontSize(10).setFont('helvetica', 'normal');
  doc.text(project.name || '', 320, 138, { maxWidth: 240 });
  doc.text('Designer: ' + (project.designer || '—'), 320, 152);
  doc.text('Timeline: ' + (project.timeline || '—'), 320, 166);

  // Items table (grouped by room)
  const rows = [];
  compiled.itemsBreakdown.forEach((it) => {
    rows.push([
      it.roomName,
      it.furniture.name,
      `${it.furniture.width}×${it.furniture.height}×${it.furniture.depth} mm`,
      it.furniture.material?.split(' ').slice(0, 3).join(' ') || '—',
      it.furniture.finish?.split(' ').slice(0, 2).join(' ') || '—',
      '1',
      fmtINR(it.calc.costs.subtotal + it.calc.costs.profit),
    ]);
  });

  autoTable(doc, {
    startY: 200,
    head: [['Room', 'Item', 'Dimensions', 'Material', 'Finish', 'Qty', 'Amount']],
    body: rows,
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    columnStyles: { 6: { halign: 'right', fontStyle: 'bold' } },
  });

  // Totals
  const t = compiled.totals;
  let y = doc.lastAutoTable.finalY + 20;
  const rightX = pageW - 40;
  const labelX = pageW - 200;
  const line = (label, val, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 11 : 10);
    doc.text(label, labelX, y);
    doc.text(fmtINR(val), rightX, y, { align: 'right' });
    y += 16;
  };
  line('Material Cost', t.material);
  line('Manufacturing & Labour', t.manufacturing);
  line('Sub Total', t.subtotal);
  line('Design & Profit', t.profit);
  if (t.discount) line('Discount', -t.discount);
  line('GST (18%)', t.gst);
  doc.setDrawColor(15, 23, 42);
  doc.line(labelX, y - 8, rightX, y - 8);
  line('GRAND TOTAL', t.final, true);

  // Terms
  y += 20;
  doc.setFontSize(10).setFont('helvetica', 'bold');
  doc.text('Terms & Conditions', 40, y);
  y += 14;
  doc.setFontSize(9).setFont('helvetica', 'normal');
  const terms = [
    '1. 50% advance payment upon acceptance of quotation, 30% on material delivery, 20% on installation.',
    '2. Timeline: ' + (project.timeline || '60-90 days') + ' from advance receipt.',
    '3. Warranty: 1 year against manufacturing defects. Hardware warranty as per brand.',
    '4. Site should be handed over free of any construction/plumbing work before installation.',
    '5. Quotation valid for 15 days. Prices subject to material availability.',
  ];
  terms.forEach((t) => { doc.text(t, 40, y, { maxWidth: pageW - 80 }); y += 14; });

  y += 20;
  doc.setFont('helvetica', 'bold');
  doc.text('_______________________', 40, y);
  doc.text('_______________________', pageW - 200, y);
  y += 14;
  doc.setFont('helvetica', 'normal').setFontSize(9);
  doc.text('Authorised Signatory', 40, y);
  doc.text('Client Signature', pageW - 200, y);

  return doc;
}

export function generateBOQExcel(project) {
  const compiled = computeProject(project);
  const rows = [];
  let boqIdx = 1;
  compiled.itemsBreakdown.forEach((it) => {
    const q = it.calc.quantities;
    const c = it.calc.costs;
    rows.push({
      Sl: boqIdx++,
      Room: it.roomName,
      Item: it.furniture.name,
      Type: it.furniture.type,
      'W (mm)': it.furniture.width,
      'H (mm)': it.furniture.height,
      'D (mm)': it.furniture.depth,
      Material: it.furniture.material,
      Finish: it.furniture.finish,
      'Sheets Used': q.sheetCount,
      'Wastage %': q.wastagePct,
      'Laminate (sqm)': q.laminateAreaSqm,
      'Edge Band (m)': q.edgeBandLengthM,
      Hinges: q.hinges,
      Channels: q.channels,
      Handles: q.handles,
      'Material Cost (₹)': c.material,
      'Labour Cost (₹)': c.manufacturing,
      'Sub Total (₹)': c.subtotal,
      'Profit (₹)': c.profit,
      'GST (₹)': c.gst,
      'Total (₹)': c.final,
    });
  });
  const totalsRow = {
    Sl: '', Room: 'GRAND TOTAL', Item: '', Type: '',
    'W (mm)': '', 'H (mm)': '', 'D (mm)': '',
    Material: '', Finish: '',
    'Sheets Used': '', 'Wastage %': '', 'Laminate (sqm)': '', 'Edge Band (m)': '',
    Hinges: '', Channels: '', Handles: '',
    'Material Cost (₹)': compiled.totals.material,
    'Labour Cost (₹)': compiled.totals.manufacturing,
    'Sub Total (₹)': compiled.totals.subtotal,
    'Profit (₹)': compiled.totals.profit,
    'GST (₹)': compiled.totals.gst,
    'Total (₹)': compiled.totals.final,
  };
  rows.push(totalsRow);

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'BOQ');

  // Panel-level cutting sheet
  const panelRows = [];
  compiled.itemsBreakdown.forEach((it) => {
    it.calc.panels.forEach((p) => {
      panelRows.push({
        Room: it.roomName,
        Item: it.furniture.name,
        Panel: p.name,
        'W (mm)': p.w,
        'H (mm)': p.h,
        'Thickness (mm)': p.thk || 18,
        'Area (sqm)': +p.area.toFixed(3),
        'Edge Band (mm)': p.edges || 0,
        Exposed: p.exposed ? 'Yes' : 'No',
      });
    });
  });
  const ws2 = XLSX.utils.json_to_sheet(panelRows);
  XLSX.utils.book_append_sheet(wb, ws2, 'Cutting List');
  return wb;
}

export function downloadPDF(doc, filename) {
  doc.save(filename || 'quotation.pdf');
}
export function downloadXLSX(wb, filename) {
  XLSX.writeFile(wb, filename || 'BOQ.xlsx');
}

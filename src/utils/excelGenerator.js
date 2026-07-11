import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

const numberToWords = (num) => {
  if (num === 0) return 'Zero';
  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const toWords = (n) => {
    if (n === 0) return 'Zero';
    const arr = x => Array.from(x);
    const num = x => Number(x) || 0;
    const isEmpty = xs => xs.length === 0;
    const take = n => xs => xs.slice(0, n);
    const drop = n => xs => xs.slice(n);
    const reverse = xs => xs.slice(0).reverse();
    const chunk = n => xs => isEmpty(xs) ? [] : [take(n)(xs), ...chunk(n)(drop(n)(xs))];

    let numStr = String(n);
    if (numStr.includes('.')) numStr = numStr.split('.')[0];

    let chunks = chunk(3)(reverse(arr(numStr))).map(reverse).map(x => x.join(''));
    chunks = chunks.map(x => parseInt(x, 10));

    const words = [];
    const scales = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];

    for (let i = 0; i < chunks.length; i++) {
      if (chunks[i] === 0) continue;
      let chunkStr = '';
      let c = chunks[i];
      if (c > 99) {
        chunkStr += a[Math.floor(c / 100)] + 'Hundred ';
        c = c % 100;
      }
      if (c > 0) {
        if (c < 20) {
          chunkStr += a[c];
        } else {
          chunkStr += b[Math.floor(c / 10)] + ' ';
          if (c % 10 > 0) chunkStr += a[c % 10];
        }
      }
      words.unshift(chunkStr + scales[i] + ' ');
    }
    return words.join('').trim();
  };
  return toWords(num);
};

const getTemplateBuffer = async () => {
  try {
    const response = await fetch('./template.xlsx');
    if (response.ok) {
      return await response.arrayBuffer();
    }
  } catch (e) {
    console.error('Failed to load template:', e);
  }
  return null;
};

const generateSingleExcel = async (pvNo, items, bankObj, staffName, verifierName) => {
  const templateBuffer = await getTemplateBuffer();
  if (!templateBuffer) {
    throw new Error('Template excel.xlsx not found in public folder');
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(templateBuffer);
  const sheet = workbook.worksheets[0];

  const firstItem = items[0];
  const bankName = bankObj ? bankObj.bank : '-';
  const accountNo = bankObj ? bankObj.account : '-';
  const preparedBy = staffName || '';

  let dateStr = firstItem.date;
  if (typeof dateStr === 'number') {
    const d = new Date((dateStr - 25569) * 86400 * 1000);
    dateStr = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  } else if (!dateStr) {
    dateStr = '-';
  }

  // Widen column D slightly so 'Project Card :' fits
  sheet.getColumn('D').width = 16;
  sheet.getColumn('G').width = 16; // ensure invoice text also fits
  // Replace logo with text
  sheet.getCell('F1').value = 'nandechio';
  sheet.getCell('F1').font = { name: 'Calibri', size: 28, bold: true, color: { argb: 'FF808080' } };
  sheet.getCell('F1').alignment = { horizontal: 'right', vertical: 'middle' };
  try { sheet.mergeCells('F1:H2'); } catch(e) {}

  // Header
  sheet.getCell('C3').value = firstItem.payToVendor || '-';
  sheet.getCell('F3').value = 'PV No. :';
  sheet.getCell('H3').value = firstItem.pvNo || '-';
  sheet.getCell('H3').alignment = { horizontal: 'right', vertical: 'middle' };
  sheet.getCell('H5').value = dateStr;
  sheet.getCell('H5').alignment = { horizontal: 'right', vertical: 'middle' };

  // We will build an array of row objects to insert dynamically
  const insertRows = [];
  let rowCounter = 1;
  let totalAmount = 0;

  items.forEach(item => {
    let baseAmount = item.sumTotalInvoice > 0 ? item.sumTotalInvoice : (item.dr - item.vat);
    if (baseAmount <= 0 && item.dr > 0) baseAmount = item.dr;

    if (baseAmount > 0) {
      insertRows.push({ type: 'main', no: rowCounter++, ac: item.account || '-', coa: item.coa || '-', desc: item.descriptions || '-', amt: baseAmount });
      totalAmount += baseAmount;

      if (item.invoiceNumber || item.poNumber || item.projectCard || item.location || item.eFaktur) {
        if (item.invoiceNumber) {
          insertRows.push({ type: 'invoice', invoice: item.invoiceNumber, paymentType: item.paymentType || '' });
        }
        if (item.poNumber) insertRows.push({ type: 'po', po: item.poNumber });
        if (item.projectCard) insertRows.push({ type: 'project', project: item.projectCard });
        if (item.location) insertRows.push({ type: 'location', loc: item.location });
        if (item.eFaktur) insertRows.push({ type: 'eFaktur', eFaktur: item.eFaktur });
      }
    }

    if (item.vat > 0) {
      let vatDesc = 'Value Added Tax';
      if (item.dpp) {
        vatDesc += `\nDPP = ${item.dpp}`;
      }
      insertRows.push({ type: 'main', no: rowCounter++, ac: '1100.20', coa: 'VAT', desc: vatDesc, amt: item.vat });
      totalAmount += item.vat;
    }

    let whtAmt = item.wht23 > 0 ? item.wht23 : (item.coa && item.coa.toLowerCase().includes('tax') ? item.cr : 0);
    if (whtAmt > 0) {
      let ac = item.account || '2200.30';
      let coa = item.coa && item.coa.toLowerCase().includes('tax') ? item.coa : 'Tax Payable';
      let desc = item.descriptions && item.coa && item.coa.toLowerCase().includes('tax') ? item.descriptions : 'WHT 23';

      insertRows.push({ type: 'main', no: rowCounter++, ac: ac, coa: coa, desc: desc, amt: -Math.abs(whtAmt) });
      totalAmount -= Math.abs(whtAmt);
    }
  });

  // Remove template merges below row 7 to prevent exceljs spliceRows bugs
  if (sheet.model.merges) {
    const merges = [...sheet.model.merges];
    merges.forEach(m => {
      const rowNum = parseInt(m.match(/\d+/)[0]);
      if (rowNum >= 8) {
        try { sheet.unMergeCells(m); } catch (e) { }
      }
    });
  }

  // Remove template placeholder data (rows 8 to 13)
  sheet.spliceRows(8, 6);

  // Insert the required number of rows at row 8
  if (insertRows.length > 0) {
    sheet.spliceRows(8, 0, ...new Array(insertRows.length).fill([]));
  }

  // Now format and populate each inserted row
  insertRows.forEach((rowData, idx) => {
    const row = sheet.getRow(8 + idx);
    row.height = 20;

    // Apply borders to A:H
    for (let c = 1; c <= 8; c++) {
      if (c >= 5 && c <= 7) continue; // we merge D:G internally where appropriate
      let topBorder = rowData.type === 'main' ? 'thin' : undefined;
      let bottomBorder = (idx === insertRows.length - 1 || insertRows[idx + 1].type === 'main') ? 'thin' : undefined;

      let rightBorder = 'thin';
      if (c === 4) rightBorder = undefined; // D has no right border to keep the description box open
      if (c === 8) rightBorder = 'medium'; // H has a medium right border to match Total Amount

      row.getCell(c).border = {
        top: topBorder ? { style: topBorder, color: { argb: 'FF000000' } } : undefined,
        bottom: bottomBorder ? { style: bottomBorder, color: { argb: 'FF000000' } } : undefined,
        left: { style: 'thin', color: { argb: 'FF000000' } },
        right: rightBorder ? { style: rightBorder, color: { argb: 'FF000000' } } : undefined,
      };
      row.getCell(c).font = { name: 'Calibri', size: 11 };
    }

    if (rowData.type === 'main') {
      row.getCell('A').value = rowData.no;
      row.getCell('B').value = rowData.ac;
      row.getCell('C').value = rowData.coa;
      row.getCell('D').value = rowData.desc;
      row.getCell('H').value = rowData.amt;
      row.getCell('H').numFmt = '#,##0.00;(#,##0.00)';

      row.getCell('A').alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell('B').alignment = { horizontal: 'center', vertical: 'middle' };
      row.getCell('C').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      row.getCell('D').alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      row.getCell('H').alignment = { horizontal: 'right', vertical: 'middle' };

      try { sheet.mergeCells(`D${8 + idx}:G${8 + idx}`); } catch (e) { }

      const lineBreaks = (rowData.desc.match(/\n/g) || []).length + 1;
      row.height = 15 * lineBreaks;
      if (row.height < 25) row.height = 25;

    } else {
      // Sub item (invoice, po, etc)
      if (rowData.type === 'invoice') {
        row.getCell('D').value = 'Invoice :';
        row.getCell('E').value = rowData.invoice;
        row.getCell('G').value = rowData.paymentType;
        row.getCell('G').alignment = { horizontal: 'left', vertical: 'middle' };
      } else if (rowData.type === 'po') {
        row.getCell('D').value = 'PO No. :';
        row.getCell('E').value = rowData.po;
      } else if (rowData.type === 'project') {
        row.getCell('D').value = 'Project Card :';
        row.getCell('E').value = rowData.project;
      } else if (rowData.type === 'location') {
        row.getCell('D').value = 'Location :';
        row.getCell('E').value = rowData.loc;
      } else if (rowData.type === 'eFaktur') {
        row.getCell('D').value = 'E-Faktur :';
        row.getCell('E').value = rowData.eFaktur;
      }

      row.getCell('D').alignment = { horizontal: 'right', vertical: 'middle' };
      row.getCell('E').alignment = { horizontal: 'left', vertical: 'middle' };
      try { sheet.mergeCells(`E${8 + idx}:F${8 + idx}`); } catch (e) { }
    }
  });

  // Footer is now at row 8 + insertRows.length
  const totalRowIndex = 8 + insertRows.length;
  sheet.getCell(`H${totalRowIndex}`).value = totalAmount;

  // Re-apply Total Amount merge and clean up duplicates
  sheet.getCell(`D${totalRowIndex}`).value = 'Total Amount :';
  sheet.getCell(`D${totalRowIndex}`).alignment = { horizontal: 'right', vertical: 'middle' };
  sheet.getCell(`E${totalRowIndex}`).value = '';
  sheet.getCell(`F${totalRowIndex}`).value = '';
  sheet.getCell(`G${totalRowIndex}`).value = '';
  try { sheet.mergeCells(`D${totalRowIndex}:G${totalRowIndex}`); } catch (e) { }

  // Amt in words is 2 rows below Total
  const wordsRowIndex = totalRowIndex + 2;
  const words = numberToWords(totalAmount) + ' Rupiah';
  sheet.getCell(`B${wordsRowIndex}`).value = 'Amt in words : ' + words;
  sheet.getCell(`C${wordsRowIndex}`).value = ''; // clear C to prevent overlap
  // Merge B to H so long text doesn't get cut
  try { sheet.mergeCells(`B${wordsRowIndex}:H${wordsRowIndex}`); } catch (e) { }

  // Bank, A/C, Prepared By & Verified By
  sheet.getCell(`C${totalRowIndex + 4}`).value = bankName;
  sheet.getCell(`C${totalRowIndex + 5}`).value = accountNo;
  sheet.getCell(`C${totalRowIndex + 7}`).value = preparedBy;
  sheet.getCell(`C${totalRowIndex + 7}`).alignment = { horizontal: 'left', vertical: 'middle' };
  sheet.getCell(`F${totalRowIndex + 7}`).value = verifierName ? `Verified By MyC` : '';
  sheet.getCell(`F${totalRowIndex + 7}`).alignment = { horizontal: 'left', vertical: 'middle' };
  sheet.getCell(`H${totalRowIndex + 7}`).value = `${verifierName}`;
  sheet.getCell(`H${totalRowIndex + 7}`).alignment = { horizontal: 'right', vertical: 'middle' };

  return workbook;
};

export const downloadSingleExcel = async (pvNo, items, bankObj, staffName = '', verifierName = '') => {
  try {
    const workbook = await generateSingleExcel(pvNo, items, bankObj, staffName, verifierName);
    const buffer = await workbook.xlsx.writeBuffer();
    saveAs(new Blob([buffer]), `PV_${pvNo}.xlsx`);
  } catch (error) {
    console.error("Error generating Excel:", error);
    alert("Failed to generate Excel: " + error.message);
  }
};

export const downloadAllExcelZip = async (groupedData, masterData, selectedBankMap, selectedStaffMap, selectedVerifierMap) => {
  try {
    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();

    for (const [pvNo, items] of Object.entries(groupedData)) {
      const bankId = selectedBankMap[pvNo];
      const bankObj = masterData.find(m => m.id.toString() === bankId?.toString());
      const staffName = selectedStaffMap[pvNo] || '';
      const verifierName = selectedVerifierMap ? (selectedVerifierMap[pvNo] || '') : '';

      const workbook = await generateSingleExcel(pvNo, items, bankObj, staffName, verifierName);
      const buffer = await workbook.xlsx.writeBuffer();
      zip.file(`PV_${pvNo}.xlsx`, buffer);
    }

    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, 'Payment_Vouchers_Excel.zip');
  } catch (error) {
    console.error("Error generating Excel ZIP:", error);
    alert("Failed to generate Excel ZIP: " + error.message);
  }
};

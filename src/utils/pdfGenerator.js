import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency } from './excelParser';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

const numberToWords = (num) => {
  if (num === 0) return 'Zero';
  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  
  const inWords = (n) => {
      if ((n = n.toString()).length > 9) return 'overflow';
      let string = '';
      n = ('000000000' + n).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
      if (!n) return; 
      string += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
      string += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
      string += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
      string += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
      string += (n[5] != 0) ? ((string != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
      return string.trim();
  }
  
  // A simple standard western converter
  const toWords = (n) => {
    if (n === 0) return 'Zero';
    const arr = x => Array.from(x);
    const num = x => Number(x) || 0;
    const isEmpty = xs => xs.length === 0;
    const take = n => xs => xs.slice(0,n);
    const drop = n => xs => xs.slice(n);
    const reverse = xs => xs.slice(0).reverse();
    const comp = f => g => x => f(g(x));
    const not = x => !x;
    const chunk = n => xs => isEmpty(xs) ? [] : [take(n)(xs), ...chunk(n)(drop(n)(xs))];
    
    let numStr = String(n);
    if (numStr.includes('.')) numStr = numStr.split('.')[0]; // ignore decimals
    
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

const formatNumber = (num) => {
  if (num === null || num === undefined) return '';
  return new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);
};

const generateSinglePDF = async (pvNo, items, bankObj, staffName, verifierName = '') => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const firstItem = items[0];
  
  const bankName = bankObj ? bankObj.bank : '-';
  const accountNo = bankObj ? bankObj.account : '-';
  const preparedBy = staffName || '';

  doc.setFont('helvetica');

  const logoDataUrl = await getLogoDataUrl();

  // --- HEADER SECTION ---
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  // Left align text without box
  doc.text('PAYMENT VOUCHER', 14, 20);

  if (logoDataUrl) {
    // Add image at the top right.
    // pageWidth = 210. 196 is the right margin.
    // Image width 40, height 10.
    doc.addImage(logoDataUrl, 'JPEG', 156, 12, 40, 10);
  }

  // --- INFO SECTION ---
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  
  let dateStr = firstItem.date;
  if (typeof dateStr === 'number') {
    const d = new Date((dateStr - 25569) * 86400 * 1000);
    dateStr = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  } else if (!dateStr) {
    dateStr = '-';
  }

  // Left column info
  doc.setFont('helvetica', 'bold');
  doc.text('Paid To', 14, 40);
  doc.text(':', 35, 40);
  doc.setFont('helvetica', 'normal');
  doc.text(firstItem.payToVendor || '-', 38, 40);

  // Right column info
  doc.setFont('helvetica', 'bold');
  doc.text('PV No.', 125, 40);
  doc.text(':', 145, 40);
  doc.setFont('helvetica', 'normal');
  doc.text(firstItem.pvNo || '-', 148, 40);

  doc.setFont('helvetica', 'bold');
  doc.text('Date', 125, 46);
  doc.text(':', 145, 46);
  doc.setFont('helvetica', 'normal');
  doc.text(dateStr, 148, 46);

  // --- TABLE SECTION ---
  const tableData = [];
  let rowCounter = 1;
  let totalAmount = 0;

  items.forEach(item => {
    let descriptionText = item.descriptions || '-';
    if (item.invoiceNumber) {
      let invLine = `Invoice : ${item.invoiceNumber}`;
      if (item.paymentType) {
        invLine += `        ${item.paymentType}`;
      }
      descriptionText += `\n${invLine}`;
    }
    if (item.poNumber) descriptionText += `\nPO No. : ${item.poNumber}`;
    if (item.projectCard) descriptionText += `\nProject Card : ${item.projectCard}`;
    if (item.location) descriptionText += `\nLocation : ${item.location}`;

    let baseAmount = item.sumTotalInvoice > 0 ? item.sumTotalInvoice : (item.dr - item.vat);
    if (baseAmount <= 0 && item.dr > 0) baseAmount = item.dr; 

    if (baseAmount > 0) {
      tableData.push([
        rowCounter++,
        item.account || '-',
        item.coa || '-',
        descriptionText,
        formatNumber(baseAmount)
      ]);
      totalAmount += baseAmount;
    }

    if (item.vat > 0) {
      tableData.push([
        rowCounter++,
        '1100.20', 
        'VAT', 
        'Value Added Tax',
        formatNumber(item.vat)
      ]);
      totalAmount += item.vat;
    }

    const whtAmt = item.wht23 > 0 ? item.wht23 : item.cr;
    if (whtAmt > 0) {
      tableData.push([
        rowCounter++,
        '2200.30', 
        'Tax Payable', 
        'WHT 23',
        `(${formatNumber(whtAmt)})`
      ]);
      totalAmount -= whtAmt;
    }
  });

  autoTable(doc, {
    startY: 55,
    head: [['NO', 'A/C NO.', 'COA', 'DESCRIPTIONS', 'AMOUNT (IDR)']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [255, 255, 255], // White
      textColor: [0, 0, 0],       // Black
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
      lineWidth: 0.1,
      lineColor: [0, 0, 0]        // Black
    },
    bodyStyles: {
      textColor: [0, 0, 0],       // Black
      lineWidth: 0.1,
      lineColor: [0, 0, 0],       // Black
      valign: 'top'
    },
    alternateRowStyles: {
      fillColor: [255, 255, 255]  // White
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { halign: 'center', cellWidth: 32 },
      2: { halign: 'center', cellWidth: 42 },
      3: { cellWidth: 'auto' },
      4: { halign: 'right', cellWidth: 38, fontStyle: 'bold' }
    },
    margin: { left: 14, right: 14 },
    foot: [['', '', '', 'Total Amount :', formatNumber(totalAmount)]],
    footStyles: {
      fillColor: [255, 255, 255], // White
      textColor: [0, 0, 0],       // Black
      fontStyle: 'bold',
      halign: 'right',
      lineWidth: 0.1,
      lineColor: [0, 0, 0]        // Black
    },
    didDrawCell: function(data) {
      if (data.section === 'foot' && data.column.index === 4) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
      }
    }
  });

  // --- FOOTER SECTION ---
  const bottomY = doc.lastAutoTable.finalY + 15;
  const words = numberToWords(totalAmount) + " Rupiah";

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 0, 0);

  // Layout for Bank Details
  doc.text('Amt in words', 14, bottomY);
  doc.text(':', 35, bottomY);
  doc.setFont('helvetica', 'bold');
  
  // Wrap text for words if it's too long
  const splitWords = doc.splitTextToSize(words, 140);
  doc.text(splitWords, 38, bottomY);
  
  const bankYOffset = bottomY + (splitWords.length * 5) + 3;

  doc.setFont('helvetica', 'normal');
  doc.text('Bank', 14, bankYOffset);
  doc.text(':', 35, bankYOffset);
  doc.text(bankName, 38, bankYOffset);

  doc.text('A/C No.', 14, bankYOffset + 6);
  doc.text(':', 35, bankYOffset + 6);
  doc.text(accountNo, 38, bankYOffset + 6);

  const sigYOffset = bankYOffset + 18;

  doc.text('Prepared By :', 14, sigYOffset);
  doc.text(preparedBy || '', 40, sigYOffset);

  if (verifierName) {
    doc.text('Verified By MyC', 120, sigYOffset);
    doc.text(verifierName, 196, sigYOffset, { align: 'right' });
  }

  // --- PAGE FOOTER SECTION ---
  const pageHeight = doc.internal.pageSize.getHeight();
  const footerY = pageHeight - 15;

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(180, 155, 87); // Gold color
  doc.setFontSize(8);
  doc.text('PT SPACElogic International Indonesia ', 14, footerY);
  
  const logicWidth = doc.getTextWidth('PT SPACElogic International Indonesia ');
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100); // Grey color
  doc.text('Kirana Boutique Office, Blok A2, No. 6,', 14 + logicWidth, footerY);
  
  doc.text('Jalan Boulevard Raya, Kelapa Gading Timur, Kelapa Gading, Jakarta Utara 14240, Indonesia', 14, footerY + 4);

  // Right side text
  doc.text('Singapore l Cambodia l China l Indonesia l Taiwan', 196, footerY, { align: 'right' });
  doc.text('T : +62 21 2245 7222    F : +62 21 2245 7111', 196, footerY + 4, { align: 'right' });

  return doc;
};

const getLogoDataUrl = async () => {
  try {
    const response = await fetch('./logo.jpg');
    if (response.ok) {
      const blob = await response.blob();
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
    }
  } catch (e) {
    console.error('Failed to load logo:', e);
  }
  return null;
};

export const downloadSinglePDF = async (pvNo, items, bankObj, staffName = '', verifierName = '') => {
  try {
    const doc = await generateSinglePDF(pvNo, items, bankObj, staffName, verifierName);
    doc.save(`PV_${pvNo}.pdf`);
  } catch (error) {
    console.error("Error generating PDF:", error);
    alert("Failed to generate PDF: " + error.message);
  }
};

export const downloadAllPDFsZip = async (groupedData, masterData = [], bankMap = {}, staffMap = {}, verifierMap = {}) => {
  const zip = new JSZip();
  
  for (const pvNo of Object.keys(groupedData)) {
    const items = groupedData[pvNo];
    const staffName = staffMap[pvNo] || '';
    const verifierName = verifierMap[pvNo] || '';
    const bankId = bankMap[pvNo];
    const bankObj = masterData.find(m => m.id?.toString() === bankId?.toString());
    const doc = await generateSinglePDF(pvNo, items, bankObj, staffName, verifierName);
    const pdfBlob = doc.output('blob');
    zip.file(`PV_${pvNo}.pdf`, pdfBlob);
  }

  const content = await zip.generateAsync({ type: 'blob' });
  saveAs(content, 'Payment_Vouchers.zip');
};

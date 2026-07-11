import * as XLSX from 'xlsx';

export const parseExcelFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        
        let rawData = [];
        let headerRowIndex = -1;
        
        // Cari sheet yang memiliki header yang valid
        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];
          const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
          
          for (let i = 0; i < data.length; i++) {
            const row = data[i];
            if (row.some(cell => String(cell).toLowerCase().includes('pv no') || String(cell).toLowerCase().includes('tanggal'))) {
              rawData = data;
              headerRowIndex = i;
              break;
            }
          }
          if (headerRowIndex !== -1) break;
        }

        if (headerRowIndex === -1) {
          resolve({ raw: [], grouped: {} });
          return;
        }

        const headers = rawData[headerRowIndex].map(h => String(h).toLowerCase().trim());
        const dataRows = rawData.slice(headerRowIndex + 1);
        
        // Normalize keys and format data
        const normalizedData = dataRows.map((row) => {
          const getVal = (possibleKeys) => {
            const index = headers.findIndex(h => possibleKeys.some(pk => h.includes(pk.toLowerCase())));
            return index !== -1 ? row[index] : "";
          };

            let rawDesc = getVal(['description', 'deskripsi', 'keterangan']);
            let invoiceNumber = '';
            let paymentType = '';
            let eFaktur = '';
            let dpp = '';
            let cleanDescription = String(rawDesc);

            const dppRegex = /DPP\s*[:=]?\s*([^\(]+?)\s*\(([^)]+)\)/i;
            const dppMatch = cleanDescription.match(dppRegex);
            if (dppMatch) {
              dpp = dppMatch[1].trim();
              eFaktur = dppMatch[2].trim();
              cleanDescription = cleanDescription.replace(dppRegex, '').trim();
            }

            const match = cleanDescription.match(/^(?:Inv(?:oice)?\s*no\s*:\s*)?(.*?)\s*\((DP|FP)\)\s*(?:-|\u2013)?\s*(.*)$/i);
            if (match) {
              invoiceNumber = match[1].trim();
              paymentType = match[2].toUpperCase() === 'DP' ? 'Down Payment' : 'Final Payment';
              cleanDescription = match[3].trim();
            }

            return {
              date: getVal(['date', 'tanggal']),
              pvNo: getVal(['pv no', 'voucher', 'pv_no']),
              payToVendor: getVal(['pay to', 'vendor']),
              coa: getVal(['coa']),
              account: getVal(['account', 'akun']),
              descriptions: cleanDescription,
              invoiceNumber: invoiceNumber,
              paymentType: paymentType,
              eFaktur: eFaktur,
              dpp: dpp,
            sumTotalInvoice: parseFloat(getVal(['sum total', 'invoice'])) || 0,
            vat: parseFloat(getVal(['vat', 'ppn'])) || 0,
            wht23: parseFloat(getVal(['wht', '23'])) || 0,
            dr: parseFloat(getVal(['dr', 'debit'])) || 0,
            cr: parseFloat(getVal(['cr', 'credit'])) || 0,
            balance: parseFloat(getVal(['balance', 'saldo'])) || 0,
            projectCard: getVal(['project card', 'project']),
            location: getVal(['location', 'lokasi']),
            poNumber: getVal(['po number', 'po no'])
          };
        }).filter(row => row.pvNo); // Filter baris yang tidak punya PV No

        // Group by PV No
        const groupedData = normalizedData.reduce((acc, row) => {
          if (!acc[row.pvNo]) {
            acc[row.pvNo] = [];
          }
          acc[row.pvNo].push(row);
          return acc;
        }, {});

        resolve({
          raw: normalizedData,
          grouped: groupedData
        });
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = (error) => reject(error);
    reader.readAsBinaryString(file);
  });
};

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(amount);
};

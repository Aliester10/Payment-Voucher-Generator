import { useState, useEffect } from 'react';
import { formatCurrency } from '../utils/excelParser';
import { downloadSinglePDF, downloadAllPDFsZip } from '../utils/pdfGenerator';
import { downloadSingleExcel, downloadAllExcelZip } from '../utils/excelGenerator';
import { FileText, Download, Archive, FileSpreadsheet } from 'lucide-react';

const DataTable = ({ data, groupedData, masterData = [], staffData = [], verifierData = [] }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedStaffMap, setSelectedStaffMap] = useState({}); // { pvNo: 'Staff Name' }
  const [selectedVerifierMap, setSelectedVerifierMap] = useState({}); // { pvNo: 'Verifier Name' }
  const [selectedBankMap, setSelectedBankMap] = useState({}); // { pvNo: 'masterDataId' }

  // Auto-select bank if there's only 1 match, auto-select staff/verifier if only 1 option
  useEffect(() => {
    if (!groupedData) return;

    const newBankMap = { ...selectedBankMap };
    const newStaffMap = { ...selectedStaffMap };
    const newVerifierMap = { ...selectedVerifierMap };

    Object.keys(groupedData).forEach(pvNo => {
      const firstItem = groupedData[pvNo][0];
      if (masterData && masterData.length > 0) {
        const matches = masterData.filter(m =>
          (firstItem.payToVendor && firstItem.payToVendor.toLowerCase().includes(m.identifier.toLowerCase())) ||
          (pvNo && pvNo.toLowerCase().includes(m.identifier.toLowerCase()))
        );
        if (matches.length === 1 && !newBankMap[pvNo]) {
          newBankMap[pvNo] = matches[0].id;
        }
      }

      if (staffData && staffData.length === 1 && !newStaffMap[pvNo]) {
        newStaffMap[pvNo] = staffData[0].name;
      }

      if (verifierData && verifierData.length === 1 && !newVerifierMap[pvNo]) {
        newVerifierMap[pvNo] = verifierData[0].name;
      }
    });

    setSelectedBankMap(newBankMap);
    setSelectedStaffMap(newStaffMap);
    setSelectedVerifierMap(newVerifierMap);
  }, [groupedData, masterData, staffData, verifierData]);

  if (!data || data.length === 0) return null;

  const handleStaffChange = (pvNo, value) => {
    setSelectedStaffMap(prev => ({ ...prev, [pvNo]: value }));
  };

  const handleVerifierChange = (pvNo, value) => {
    setSelectedVerifierMap(prev => ({ ...prev, [pvNo]: value }));
  };

  const handleBankChange = (pvNo, value) => {
    setSelectedBankMap(prev => ({ ...prev, [pvNo]: value }));
  };

  const getMatchedBanks = (pvNo, firstItem) => {
    return masterData.filter(m =>
      (firstItem.payToVendor && firstItem.payToVendor.toLowerCase().includes(m.identifier.toLowerCase())) ||
      (pvNo && pvNo.toLowerCase().includes(m.identifier.toLowerCase()))
    );
  };

  const handleGenerateAll = async () => {
    setIsGenerating(true);
    try {
      await downloadAllPDFsZip(groupedData, masterData, selectedBankMap, selectedStaffMap, selectedVerifierMap);
    } catch (error) {
      console.error("Error generating ZIP:", error);
      alert("Failed to generate ZIP file: " + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateAllExcel = async () => {
    setIsGenerating(true);
    try {
      await downloadAllExcelZip(groupedData, masterData, selectedBankMap, selectedStaffMap, selectedVerifierMap);
    } catch (error) {
      console.error("Error generating Excel ZIP:", error);
      alert("Failed to generate Excel ZIP: " + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateSingle = (pvNo) => {
    const staffName = selectedStaffMap[pvNo] || '';
    const verifierName = selectedVerifierMap[pvNo] || '';
    const bankId = selectedBankMap[pvNo];
    const bankObj = masterData.find(m => m.id.toString() === bankId?.toString());

    downloadSinglePDF(pvNo, groupedData[pvNo], bankObj, staffName, verifierName);
  };

  const handleGenerateSingleExcel = (pvNo) => {
    const staffName = selectedStaffMap[pvNo] || '';
    const verifierName = selectedVerifierMap[pvNo] || '';
    const bankId = selectedBankMap[pvNo];
    const bankObj = masterData.find(m => m.id.toString() === bankId?.toString());

    downloadSingleExcel(pvNo, groupedData[pvNo], bankObj, staffName, verifierName);
  };

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>Preview Data (Grouped by PV No)</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={handleGenerateAll}
            disabled={isGenerating}
            className="btn btn-primary"
          >
            {isGenerating ? 'Generating...' : <><Archive size={16} /> PDF ZIP</>}
          </button>
          <button
            onClick={handleGenerateAllExcel}
            disabled={isGenerating}
            className="btn btn-secondary"
            style={{ backgroundColor: '#10b981', color: 'white' }}
          >
            {isGenerating ? 'Generating...' : <><Archive size={16} /> Excel ZIP</>}
          </button>
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>PV No</th>
              <th>Date</th>
              <th>Paid To</th>
              <th>Total Item(s)</th>
              <th>Total Amount</th>
              <th>Bank (Target)</th>
              <th>Prepared By & Verified By</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {Object.keys(groupedData).map(pvNo => {
              const groupItems = groupedData[pvNo];
              const firstItem = groupItems[0];

              // Sum total for this group
              const totalAmount = groupItems.reduce((sum, item) => {
                let baseAmount = item.sumTotalInvoice > 0 ? item.sumTotalInvoice : (item.dr - item.vat);
                if (baseAmount <= 0 && item.dr > 0) baseAmount = item.dr;

                const whtAmt = item.wht23 > 0 ? item.wht23 : item.cr;
                return sum + baseAmount + item.vat - whtAmt;
              }, 0);

              let dateStr = firstItem.date;
              if (typeof dateStr === 'number') {
                const d = new Date((dateStr - 25569) * 86400 * 1000);
                dateStr = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
              }

              const matchedBanks = getMatchedBanks(pvNo, firstItem);

              return (
                <tr key={pvNo}>
                  <td style={{ fontWeight: '500' }}>{pvNo || '-'}</td>
                  <td>{dateStr || '-'}</td>
                  <td>{firstItem.payToVendor || '-'}</td>
                  <td>{groupItems.length}</td>
                  <td>{formatCurrency(totalAmount)}</td>
                  <td>
                    {matchedBanks.length > 0 ? (
                      <select
                        value={selectedBankMap[pvNo] || ''}
                        onChange={(e) => handleBankChange(pvNo, e.target.value)}
                        style={{ padding: '0.25rem', borderRadius: '0.25rem', border: '1px solid var(--border)', width: '100%', minWidth: '100px' }}
                      >
                        <option value="">- Bank -</option>
                        {matchedBanks.map(bank => (
                          <option key={bank.id} value={bank.id}>{bank.bank}</option>
                        ))}
                      </select>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No Data</span>
                    )}
                  </td>
                  <td style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <select
                      value={selectedStaffMap[pvNo] || ''}
                      onChange={(e) => handleStaffChange(pvNo, e.target.value)}
                      style={{ padding: '0.25rem', borderRadius: '0.25rem', border: '1px solid var(--border)' }}
                    >
                      <option value="">-- Prepared By --</option>
                      {staffData && staffData.map(s => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>

                    <select
                      value={selectedVerifierMap[pvNo] || ''}
                      onChange={(e) => handleVerifierChange(pvNo, e.target.value)}
                      style={{ padding: '0.25rem', borderRadius: '0.25rem', border: '1px solid var(--border)' }}
                    >
                      <option value="">-- Verified By MyC --</option>
                      {verifierData && verifierData.map(s => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleGenerateSingle(pvNo)}
                        className="btn btn-secondary"
                        style={{ padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        title="Download PDF"
                      >
                        <Download size={16} />
                      </button>
                      <button
                        onClick={() => handleGenerateSingleExcel(pvNo)}
                        className="btn btn-secondary"
                        style={{ padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981', borderColor: '#10b981' }}
                        title="Download Excel"
                      >
                        <FileSpreadsheet size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataTable;

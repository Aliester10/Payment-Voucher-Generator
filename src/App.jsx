import { useState, useEffect } from 'react';
import ExcelUploader from './components/ExcelUploader';
import DataTable from './components/DataTable';
import SettingsModal from './components/SettingsModal';
import { parseExcelFile } from './utils/excelParser';
import { Trash2, Settings } from 'lucide-react';
import './index.css';

function App() {
  const [data, setData] = useState([]);
  const [groupedData, setGroupedData] = useState({});
  const [error, setError] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [masterData, setMasterData] = useState([]);
  const [staffData, setStaffData] = useState([]);
  const [verifierData, setVerifierData] = useState([]);

  useEffect(() => {
    const savedMaster = localStorage.getItem('pvMasterData');
    if (savedMaster) {
      try {
        setMasterData(JSON.parse(savedMaster));
      } catch (e) {
        console.error("Failed to parse master data");
      }
    }
    
    const savedStaff = localStorage.getItem('pvStaffData');
    if (savedStaff) {
      try {
        setStaffData(JSON.parse(savedStaff));
      } catch (e) {
        console.error("Failed to parse staff data");
      }
    }
    
    const savedVerifier = localStorage.getItem('pvVerifierData');
    if (savedVerifier) {
      try {
        setVerifierData(JSON.parse(savedVerifier));
      } catch (e) {
        console.error("Failed to parse verifier data");
      }
    }
  }, []);

  const handleSaveMasterData = (newMaster, newStaff, newVerifier) => {
    setMasterData(newMaster);
    setStaffData(newStaff);
    if (newVerifier) setVerifierData(newVerifier);
    
    localStorage.setItem('pvMasterData', JSON.stringify(newMaster));
    localStorage.setItem('pvStaffData', JSON.stringify(newStaff));
    if (newVerifier) localStorage.setItem('pvVerifierData', JSON.stringify(newVerifier));
  };

  const handleFileUpload = async (file) => {
    try {
      setError(null);
      const parsed = await parseExcelFile(file);
      
      if (parsed.raw.length === 0) {
        setError("No valid data found in the Excel file. Please ensure it has the correct columns.");
        return;
      }
      
      setData(parsed.raw);
      setGroupedData(parsed.grouped);
    } catch (err) {
      console.error(err);
      setError("Failed to parse the Excel file. Please make sure the format is correct.");
    }
  };

  const handleClear = () => {
    setData([]);
    setGroupedData({});
    setError(null);
  };

  return (
    <div className="app-container">
      <header className="header" style={{ position: 'relative' }}>
        <button 
          onClick={() => setIsSettingsOpen(true)}
          style={{ position: 'absolute', right: 0, top: 0 }}
          className="btn btn-secondary"
        >
          <Settings size={16} /> Master Data Settings
        </button>
        <h1>Payment Voucher Generator</h1>
        <p>Transform your Excel data into professional PDF vouchers in seconds.</p>
      </header>

      <main>
        {data.length === 0 ? (
          <div>
            <ExcelUploader onFileUpload={handleFileUpload} />
            {error && (
              <div style={{ color: 'var(--danger)', textAlign: 'center', marginTop: '1rem', fontWeight: '500' }}>
                {error}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
              <button className="btn btn-danger" onClick={handleClear}>
                <Trash2 size={16} /> Clear Data
              </button>
            </div>
            <DataTable data={data} groupedData={groupedData} masterData={masterData} staffData={staffData} verifierData={verifierData} />
          </div>
        )}
      </main>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        onSave={handleSaveMasterData}
        initialData={masterData}
        initialStaff={staffData}
        initialVerifier={verifierData}
      />
    </div>
  );
}

export default App;

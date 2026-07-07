import { useState, useEffect } from 'react';
import { X, Plus, Trash2, Save, Users, Building, CheckSquare } from 'lucide-react';

const SettingsModal = ({ isOpen, onClose, onSave, initialData = [], initialStaff = [], initialVerifier = [] }) => {
  const [data, setData] = useState([]);
  const [staffData, setStaffData] = useState([]);
  const [verifierData, setVerifierData] = useState([]);
  const [activeTab, setActiveTab] = useState('vendor'); // 'vendor', 'staff', 'verifier'

  useEffect(() => {
    if (isOpen) {
      setData(initialData.length > 0 ? [...initialData] : [{ id: Date.now(), identifier: '', bank: '', account: '' }]);
      setStaffData(initialStaff.length > 0 ? [...initialStaff] : [{ id: Date.now(), name: '' }]);
      setVerifierData(initialVerifier.length > 0 ? [...initialVerifier] : [{ id: Date.now(), name: '' }]);
    }
  }, [isOpen, initialData, initialStaff, initialVerifier]);

  if (!isOpen) return null;

  // Handlers for Vendor/Bank
  const handleAdd = () => {
    setData([...data, { id: Date.now(), identifier: '', bank: '', account: '' }]);
  };
  const handleRemove = (id) => {
    setData(data.filter(item => item.id !== id));
  };
  const handleChange = (id, field, value) => {
    setData(data.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  // Handlers for Staff (Prepared By)
  const handleAddStaff = () => {
    setStaffData([...staffData, { id: Date.now(), name: '' }]);
  };
  const handleRemoveStaff = (id) => {
    setStaffData(staffData.filter(item => item.id !== id));
  };
  const handleChangeStaff = (id, value) => {
    setStaffData(staffData.map(item => item.id === id ? { ...item, name: value } : item));
  };

  // Handlers for Verifier (Verified By)
  const handleAddVerifier = () => {
    setVerifierData([...verifierData, { id: Date.now(), name: '' }]);
  };
  const handleRemoveVerifier = (id) => {
    setVerifierData(verifierData.filter(item => item.id !== id));
  };
  const handleChangeVerifier = (id, value) => {
    setVerifierData(verifierData.map(item => item.id === id ? { ...item, name: value } : item));
  };

  const handleSave = () => {
    const cleanedData = data.filter(item => item.identifier.trim() !== '');
    const cleanedStaff = staffData.filter(item => item.name.trim() !== '');
    const cleanedVerifier = verifierData.filter(item => item.name.trim() !== '');
    onSave(cleanedData, cleanedStaff, cleanedVerifier);
    onClose();
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
      backgroundColor: 'rgba(15, 23, 42, 0.5)', zIndex: 100,
      display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '1rem'
    }}>
      <div style={{
        background: 'white', borderRadius: '1rem', width: '100%', maxWidth: '900px',
        maxHeight: '90vh', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)'
      }}>
        <div style={{
          padding: '1.5rem 1.5rem 0', borderBottom: '1px solid var(--border)', 
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem' }}>Master Data Settings</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={24} />
          </button>
        </div>

        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 1.5rem', overflowX: 'auto' }}>
          <button 
            onClick={() => setActiveTab('vendor')}
            style={{ 
              padding: '1rem 1.5rem', background: 'none', border: 'none', cursor: 'pointer',
              borderBottom: activeTab === 'vendor' ? '2px solid var(--primary)' : '2px solid transparent',
              color: activeTab === 'vendor' ? 'var(--primary)' : 'var(--text-muted)',
              fontWeight: activeTab === 'vendor' ? '600' : '400',
              display: 'flex', alignItems: 'center', gap: '0.5rem', whiteSpace: 'nowrap'
            }}
          >
            <Building size={16} /> Vendor / PT Bank Info
          </button>
          <button 
            onClick={() => setActiveTab('staff')}
            style={{ 
              padding: '1rem 1.5rem', background: 'none', border: 'none', cursor: 'pointer',
              borderBottom: activeTab === 'staff' ? '2px solid var(--primary)' : '2px solid transparent',
              color: activeTab === 'staff' ? 'var(--primary)' : 'var(--text-muted)',
              fontWeight: activeTab === 'staff' ? '600' : '400',
              display: 'flex', alignItems: 'center', gap: '0.5rem', whiteSpace: 'nowrap'
            }}
          >
            <Users size={16} /> Staff List (Prepared By)
          </button>
          <button 
            onClick={() => setActiveTab('verifier')}
            style={{ 
              padding: '1rem 1.5rem', background: 'none', border: 'none', cursor: 'pointer',
              borderBottom: activeTab === 'verifier' ? '2px solid var(--primary)' : '2px solid transparent',
              color: activeTab === 'verifier' ? 'var(--primary)' : 'var(--text-muted)',
              fontWeight: activeTab === 'verifier' ? '600' : '400',
              display: 'flex', alignItems: 'center', gap: '0.5rem', whiteSpace: 'nowrap'
            }}
          >
            <CheckSquare size={16} /> Verifier List (Verified By)
          </button>
        </div>
        
        <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
          
          {activeTab === 'vendor' && (
            <>
              <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Tambahkan identifier (misal: "PTSL" atau nama Vendor) agar aplikasi dapat mengisi Bank & Rekening secara otomatis.
              </p>
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1rem' }}>
                <thead>
                  <tr>
                    <th style={{ width: '30%' }}>Identifier (PT/Vendor)</th>
                    <th style={{ width: '20%' }}>Bank</th>
                    <th style={{ width: '40%' }}>Account No.</th>
                    <th style={{ width: '10%' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => (
                    <tr key={item.id} style={{ borderBottom: 'none' }}>
                      <td style={{ padding: '0.5rem 0.5rem 0.5rem 0' }}>
                        <input 
                          type="text" 
                          value={item.identifier || ''}
                          onChange={(e) => handleChange(item.id, 'identifier', e.target.value)}
                          placeholder="e.g. PTSL"
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--border)' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem' }}>
                        <input 
                          type="text" 
                          value={item.bank || ''}
                          onChange={(e) => handleChange(item.id, 'bank', e.target.value)}
                          placeholder="Bank"
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--border)' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem' }}>
                        <input 
                          type="text" 
                          value={item.account || ''}
                          onChange={(e) => handleChange(item.id, 'account', e.target.value)}
                          placeholder="Account No."
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--border)' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem 0 0.5rem 0.5rem', textAlign: 'center' }}>
                        <button 
                          onClick={() => handleRemove(item.id)}
                          style={{ 
                            background: '#FEF2F2', color: '#EF4444', border: 'none', 
                            padding: '0.5rem', borderRadius: '0.375rem', cursor: 'pointer' 
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button 
                onClick={handleAdd}
                style={{ 
                  display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)',
                  background: '#EEF2FF', border: 'none', padding: '0.5rem 1rem', 
                  borderRadius: '0.375rem', cursor: 'pointer', fontWeight: '600', fontSize: '0.875rem'
                }}
              >
                <Plus size={16} /> Add Row
              </button>
            </>
          )}

          {activeTab === 'staff' && (
            <>
              <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Daftarkan nama karyawan (Prepared By) Anda di sini. Nanti Anda bisa memilih nama karyawan untuk setiap invoice sebelum PDF di-generate.
              </p>
              <table style={{ width: '100%', maxWidth: '500px', borderCollapse: 'collapse', marginBottom: '1rem' }}>
                <thead>
                  <tr>
                    <th style={{ width: '80%' }}>Staff Name (Prepared By)</th>
                    <th style={{ width: '20%' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {staffData.map((item) => (
                    <tr key={item.id} style={{ borderBottom: 'none' }}>
                      <td style={{ padding: '0.5rem 0.5rem 0.5rem 0' }}>
                        <input 
                          type="text" 
                          value={item.name}
                          onChange={(e) => handleChangeStaff(item.id, e.target.value)}
                          placeholder="Staff Name"
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--border)' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem 0 0.5rem 0.5rem', textAlign: 'center' }}>
                        <button 
                          onClick={() => handleRemoveStaff(item.id)}
                          style={{ 
                            background: '#FEF2F2', color: '#EF4444', border: 'none', 
                            padding: '0.5rem', borderRadius: '0.375rem', cursor: 'pointer' 
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button 
                onClick={handleAddStaff}
                style={{ 
                  display: 'flex', alignItems: 'center', gap: '0.5rem', 
                  color: 'var(--primary)', background: 'none', border: 'none', 
                  cursor: 'pointer', fontWeight: '500'
                }}
              >
                <Plus size={16} /> Add Staff
              </button>
            </>
          )}

          {activeTab === 'verifier' && (
            <>
              <p style={{ marginBottom: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Tambahkan daftar nama untuk kolom "Verified By".
              </p>
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1rem' }}>
                <thead>
                  <tr>
                    <th style={{ width: '90%' }}>Name</th>
                    <th style={{ width: '10%' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {verifierData.map((item) => (
                    <tr key={item.id} style={{ borderBottom: 'none' }}>
                      <td style={{ padding: '0.5rem 0.5rem 0.5rem 0' }}>
                        <input 
                          type="text" 
                          value={item.name || ''}
                          onChange={(e) => handleChangeVerifier(item.id, e.target.value)}
                          placeholder="e.g. MyC"
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--border)' }}
                        />
                      </td>
                      <td style={{ padding: '0.5rem 0 0.5rem 0.5rem', textAlign: 'center' }}>
                        <button 
                          onClick={() => handleRemoveVerifier(item.id)}
                          style={{ 
                            background: '#FEF2F2', color: '#EF4444', border: 'none', 
                            padding: '0.5rem', borderRadius: '0.375rem', cursor: 'pointer' 
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button 
                onClick={handleAddVerifier}
                style={{ 
                  display: 'flex', alignItems: 'center', gap: '0.5rem', 
                  color: 'var(--primary)', background: 'none', border: 'none', 
                  cursor: 'pointer', fontWeight: '500'
                }}
              >
                <Plus size={16} /> Add Verifier
              </button>
            </>
          )}

        </div>

        <div style={{
          padding: '1.5rem', borderTop: '1px solid var(--border)', 
          display: 'flex', justifyContent: 'flex-end', gap: '1rem',
          background: 'var(--bg-color)', borderBottomLeftRadius: '1rem', borderBottomRightRadius: '1rem'
        }}>
          <button onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button onClick={handleSave} className="btn btn-primary">
            <Save size={16} /> Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;

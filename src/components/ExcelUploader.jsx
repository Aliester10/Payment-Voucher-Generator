import { useState } from 'react';
import { UploadCloud, FileSpreadsheet } from 'lucide-react';

const ExcelUploader = ({ onFileUpload }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragging(true);
    } else if (e.type === 'dragleave') {
      setIsDragging(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      processFile(file);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      processFile(file);
    }
  };

  const processFile = (file) => {
    if (
      file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.type === 'application/vnd.ms-excel' ||
      file.name.endsWith('.xlsx') ||
      file.name.endsWith('.xls')
    ) {
      setFileName(file.name);
      onFileUpload(file);
    } else {
      alert('Please upload a valid Excel file (.xlsx or .xls)');
    }
  };

  return (
    <div
      className={`upload-zone ${isDragging ? 'drag-active' : ''}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => document.getElementById('file-upload').click()}
    >
      <input
        type="file"
        id="file-upload"
        style={{ display: 'none' }}
        accept=".xlsx, .xls"
        onChange={handleChange}
      />
      
      {fileName ? (
        <>
          <FileSpreadsheet className="upload-icon" style={{ color: '#10B981', animation: 'none' }} />
          <div className="upload-text">
            <h3 style={{ color: '#10B981' }}>File Selected</h3>
            <p>{fileName}</p>
          </div>
        </>
      ) : (
        <>
          <UploadCloud className="upload-icon" />
          <div className="upload-text">
            <h3>Upload Excel Data</h3>
            <p>Drag and drop your .xlsx file here, or click to browse</p>
          </div>
        </>
      )}
    </div>
  );
};

export default ExcelUploader;

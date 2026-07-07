const XLSX = require('xlsx'); 
const workbook = XLSX.readFile('PV_Tracking_Sample.xlsx'); 
const sheetName = workbook.SheetNames[0]; 
const sheet = workbook.Sheets[sheetName]; 
const json = XLSX.utils.sheet_to_json(sheet, {defval: ''}); 
console.log('Headers:', Object.keys(json[0])); 
console.log('Row 1:', json[0]);

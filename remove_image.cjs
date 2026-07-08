const ExcelJS = require('exceljs');

async function run() {
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile('./public/template.xlsx');
    
    const sheet = workbook.worksheets[0];
    
    // Attempt to remove images
    if (sheet.getImages && typeof sheet.getImages === 'function') {
      const images = sheet.getImages();
      // Exceljs doesn't have removeImage, but we can hack the internal array if needed
      // Actually, when saving, exceljs uses the worksheet's media array
    }
    
    // Clear the internal media arrays
    if (workbook.media) {
      workbook.media = [];
    }
    if (sheet.model && sheet.model.media) {
      sheet.model.media = [];
    }
    
    // Some versions of exceljs store it in a different property
    workbook.worksheets.forEach(ws => {
      // access the private media property
      if (ws._media) {
         ws._media = [];
      }
    });

    await workbook.xlsx.writeFile('./public/template.xlsx');
    console.log("Successfully removed images and saved template.xlsx");
  } catch (error) {
    console.error("Error:", error);
  }
}

run();

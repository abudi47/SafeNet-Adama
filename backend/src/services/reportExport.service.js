const PDFDocument = require('pdfkit');
const { stringify } = require('csv-stringify/sync');
const fs = require('fs');
const path = require('path');

/**
 * Report Export Service
 * Generates PDF and CSV exports for various reports
 */

/**
 * Generate PDF report
 * @param {Object} reportData - Report data to export
 * @param {String} reportType - Type of report (cases, crimes, patrols, etc.)
 * @returns {Buffer} PDF buffer
 */
async function generatePDF(reportData, reportType) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(buffers);
        resolve(pdfBuffer);
      });
      doc.on('error', reject);

      // Header
      doc.fontSize(20).font('Helvetica-Bold').text('SafeNet UPIIS Report', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(14).font('Helvetica').text(getReportTitle(reportType), { align: 'center' });
      doc.moveDown(0.3);
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.moveDown(1);

      // Draw line
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown(1);

      // Content based on report type
      switch (reportType) {
        case 'case-statistics':
          renderCaseStatisticsPDF(doc, reportData);
          break;
        case 'crime-trends':
          renderCrimeTrendsPDF(doc, reportData);
          break;
        case 'patrol-summary':
          renderPatrolSummaryPDF(doc, reportData);
          break;
        case 'alert-summary':
          renderAlertSummaryPDF(doc, reportData);
          break;
        case 'officer-performance':
          renderOfficerPerformancePDF(doc, reportData);
          break;
        default:
          renderGenericPDF(doc, reportData);
      }

      // Footer
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        doc.fontSize(8).text(
          `Page ${i + 1} of ${pages.count} | SafeNet Adama UPIIS`,
          50,
          doc.page.height - 50,
          { align: 'center' }
        );
      }

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Generate CSV report
 * @param {Object} reportData - Report data to export
 * @param {String} reportType - Type of report
 * @returns {String} CSV string
 */
function generateCSV(reportData, reportType) {
  try {
    let data = [];
    let columns = [];

    switch (reportType) {
      case 'case-statistics':
        columns = ['Status', 'Count', 'Percentage'];
        data = reportData.byStatus?.map(item => [
          item._id || 'Unknown',
          item.count,
          `${((item.count / reportData.total) * 100).toFixed(1)}%`
        ]) || [];
        break;

      case 'crime-trends':
        columns = ['Crime Type', 'Count', 'Trend'];
        data = reportData.byCrimeType?.map(item => [
          item._id || 'Unknown',
          item.count,
          item.trend || 'N/A'
        ]) || [];
        break;

      case 'patrol-summary':
        columns = ['Officer', 'Badge Number', 'Total Patrols', 'Total Hours', 'Avg Duration (min)'];
        data = reportData.patrols?.map(item => [
          item.officerName || 'Unknown',
          item.badgeNumber || 'N/A',
          item.totalPatrols || 0,
          (item.totalMinutes / 60).toFixed(1),
          item.avgDuration || 0
        ]) || [];
        break;

      case 'alert-summary':
        columns = ['Alert Type', 'Priority', 'Total', 'Acknowledged', 'Ack Rate'];
        data = reportData.alerts?.map(item => [
          item.type || 'Unknown',
          item.priority || 'N/A',
          item.total || 0,
          item.acknowledged || 0,
          `${((item.acknowledged / item.total) * 100).toFixed(1)}%`
        ]) || [];
        break;

      case 'officer-performance':
        columns = ['Officer', 'Badge', 'Cases Assigned', 'Cases Closed', 'Closure Rate', 'Avg Days'];
        data = reportData.officers?.map(item => [
          item.fullName || 'Unknown',
          item.badgeNumber || 'N/A',
          item.casesAssigned || 0,
          item.casesClosed || 0,
          `${((item.casesClosed / (item.casesAssigned || 1)) * 100).toFixed(1)}%`,
          item.avgDaysToClose?.toFixed(1) || 'N/A'
        ]) || [];
        break;

      default:
        // Generic export - try to flatten the data
        if (Array.isArray(reportData)) {
          if (reportData.length > 0) {
            columns = Object.keys(reportData[0]);
            data = reportData.map(item => columns.map(col => item[col]));
          }
        } else {
          columns = ['Key', 'Value'];
          data = Object.entries(reportData).map(([key, value]) => [
            key,
            typeof value === 'object' ? JSON.stringify(value) : value
          ]);
        }
    }

    // Add header row
    const csvData = [columns, ...data];

    return stringify(csvData, {
      header: false,
      quoted: true,
    });
  } catch (error) {
    console.error('[Report Export] Error generating CSV:', error);
    throw error;
  }
}

// PDF Rendering Functions

function getReportTitle(reportType) {
  const titles = {
    'case-statistics': 'Case Statistics Report',
    'crime-trends': 'Crime Trends Analysis',
    'patrol-summary': 'Patrol Activity Summary',
    'alert-summary': 'Alert Response Summary',
    'officer-performance': 'Officer Performance Report',
  };
  return titles[reportType] || 'System Report';
}

function renderCaseStatisticsPDF(doc, data) {
  doc.fontSize(12).font('Helvetica-Bold').text('Summary', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(10).font('Helvetica');
  doc.text(`Total Cases: ${data.total || 0}`);
  doc.text(`Date Range: ${data.dateRange?.start || 'N/A'} to ${data.dateRange?.end || 'N/A'}`);
  doc.moveDown(1);

  doc.fontSize(12).font('Helvetica-Bold').text('Cases by Status', { underline: true });
  doc.moveDown(0.5);

  if (data.byStatus && data.byStatus.length > 0) {
    const tableTop = doc.y;
    const colWidths = [200, 100, 100];
    const headers = ['Status', 'Count', 'Percentage'];

    // Table header
    doc.fontSize(10).font('Helvetica-Bold');
    headers.forEach((header, i) => {
      const x = 50 + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
      doc.text(header, x, tableTop, { width: colWidths[i] });
    });

    doc.moveDown(0.5);
    doc.moveTo(50, doc.y).lineTo(450, doc.y).stroke();
    doc.moveDown(0.5);

    // Table rows
    doc.font('Helvetica');
    data.byStatus.forEach((item) => {
      const y = doc.y;
      const percentage = ((item.count / data.total) * 100).toFixed(1);
      
      doc.text(item._id || 'Unknown', 50, y, { width: colWidths[0] });
      doc.text(item.count.toString(), 250, y, { width: colWidths[1] });
      doc.text(`${percentage}%`, 350, y, { width: colWidths[2] });
      
      doc.moveDown(0.8);
    });
  } else {
    doc.text('No data available');
  }

  doc.moveDown(1);

  if (data.byCrimeType && data.byCrimeType.length > 0) {
    doc.fontSize(12).font('Helvetica-Bold').text('Cases by Crime Type', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');

    data.byCrimeType.slice(0, 10).forEach((item) => {
      doc.text(`• ${item._id || 'Unknown'}: ${item.count} cases`);
    });
  }
}

function renderCrimeTrendsPDF(doc, data) {
  doc.fontSize(12).font('Helvetica-Bold').text('Crime Trends Overview', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(10).font('Helvetica');

  if (data.summary) {
    doc.text(`Total Incidents: ${data.summary.totalIncidents || 0}`);
    doc.text(`Period: ${data.summary.period || 'N/A'}`);
    doc.text(`Most Common Crime: ${data.summary.mostCommon || 'N/A'}`);
    doc.moveDown(1);
  }

  if (data.byCrimeType && data.byCrimeType.length > 0) {
    doc.fontSize(12).font('Helvetica-Bold').text('Crime Type Breakdown', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');

    data.byCrimeType.forEach((item, index) => {
      if (index < 15) { // Limit to prevent overflow
        doc.text(`${index + 1}. ${item._id || 'Unknown'}: ${item.count} incidents`);
      }
    });
  }

  if (data.byMonth && data.byMonth.length > 0) {
    doc.moveDown(1);
    doc.fontSize(12).font('Helvetica-Bold').text('Monthly Trend', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');

    data.byMonth.forEach((item) => {
      doc.text(`${item.month || 'Unknown'}: ${item.count} incidents`);
    });
  }
}

function renderPatrolSummaryPDF(doc, data) {
  doc.fontSize(12).font('Helvetica-Bold').text('Patrol Activity Summary', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(10).font('Helvetica');

  if (data.summary) {
    doc.text(`Total Patrols: ${data.summary.totalPatrols || 0}`);
    doc.text(`Active Patrols: ${data.summary.activePatrols || 0}`);
    doc.text(`Total Hours: ${(data.summary.totalMinutes / 60).toFixed(1) || 0}`);
    doc.moveDown(1);
  }

  if (data.patrols && data.patrols.length > 0) {
    doc.fontSize(12).font('Helvetica-Bold').text('Officer Patrol Details', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(9).font('Helvetica');

    data.patrols.slice(0, 20).forEach((patrol) => {
      doc.text(`• ${patrol.officerName || 'Unknown'} (${patrol.badgeNumber || 'N/A'}): ${patrol.totalPatrols || 0} patrols, ${(patrol.totalMinutes / 60).toFixed(1)} hours`);
    });
  }
}

function renderAlertSummaryPDF(doc, data) {
  doc.fontSize(12).font('Helvetica-Bold').text('Alert Response Summary', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(10).font('Helvetica');

  if (data.summary) {
    doc.text(`Total Alerts: ${data.summary.totalAlerts || 0}`);
    doc.text(`Acknowledged: ${data.summary.acknowledged || 0}`);
    doc.text(`Acknowledgment Rate: ${data.summary.ackRate || 0}%`);
    doc.text(`Average Response Time: ${data.summary.avgResponseTime || 'N/A'}`);
    doc.moveDown(1);
  }

  if (data.byPriority && data.byPriority.length > 0) {
    doc.fontSize(12).font('Helvetica-Bold').text('Alerts by Priority', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica');

    data.byPriority.forEach((item) => {
      doc.text(`• ${item._id || 'Unknown'}: ${item.count} alerts (${item.ackRate || 0}% acknowledged)`);
    });
  }
}

function renderOfficerPerformancePDF(doc, data) {
  doc.fontSize(12).font('Helvetica-Bold').text('Officer Performance Report', { underline: true });
  doc.moveDown(0.5);
  doc.fontSize(9).font('Helvetica');

  if (data.officers && data.officers.length > 0) {
    data.officers.slice(0, 25).forEach((officer) => {
      const closureRate = ((officer.casesClosed / (officer.casesAssigned || 1)) * 100).toFixed(1);
      doc.text(`• ${officer.fullName || 'Unknown'} (${officer.badgeNumber || 'N/A'})`);
      doc.text(`  Cases: ${officer.casesAssigned || 0} assigned, ${officer.casesClosed || 0} closed (${closureRate}%)`);
      doc.text(`  Avg Days to Close: ${officer.avgDaysToClose?.toFixed(1) || 'N/A'}`);
      doc.moveDown(0.3);
    });
  } else {
    doc.text('No officer performance data available');
  }
}

function renderGenericPDF(doc, data) {
  doc.fontSize(10).font('Helvetica');
  doc.text(JSON.stringify(data, null, 2), {
    width: 500,
    align: 'left',
  });
}

module.exports = {
  generatePDF,
  generateCSV,
};

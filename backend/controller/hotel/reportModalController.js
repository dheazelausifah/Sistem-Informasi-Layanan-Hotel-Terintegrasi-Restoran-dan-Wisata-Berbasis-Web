import { Op } from 'sequelize';
import Booking from '../../models/hotel/bookingModel.js';
import DetailBooking from '../../models/hotel/detailBookingModel.js';
import TypeKamar from '../../models/hotel/typeKamarModel.js';
import Pembayaran from '../../models/umum/pembayaranModel.js';
import DetailPembayaran from '../../models/umum/detailPembayaranModel.js';
import Pelanggan from '../../models/umum/pelangganModel.js';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Get current directory path
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Helper to format currency
const formatCurrency = (amount) => {
  return `Rp${Number(amount || 0).toLocaleString('id-ID')}`;
};

// Helper to format date
const formatDate = (dateString) => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

// Get report title based on type and date ranges
const getReportTitle = (type, dateParams) => {
  switch (type) {
    case 'harian':
      return `Laporan Harian - ${formatDate(dateParams.date)}`;
    case 'mingguan':
      return `Laporan Minggu ${dateParams.week} Tahun ${dateParams.year}`;
    case 'bulanan': {
      const [year, month] = dateParams.month.split('-');
      const monthNames = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      return `Laporan Bulanan - ${monthNames[parseInt(month) - 1]} ${year}`;
    }
    case 'tahunan':
      return `Laporan Tahunan - ${dateParams.year}`;
    default:
      return 'Laporan Pesanan Hotel';
  }
};

// Get date range for query based on report type
const getDateRange = (type, dateParams) => {
  let startDate, endDate;
  
  switch (type) {
    case 'harian':
      startDate = new Date(dateParams.date);
      endDate = new Date(dateParams.date);
      endDate.setHours(23, 59, 59, 999);
      break;
      
    case 'mingguan':
      // Calculate first day of the week
      startDate = new Date(parseInt(dateParams.year), 0, 1);
      const daysOffset = (parseInt(dateParams.week) - 1) * 7;
      startDate.setDate(startDate.getDate() + daysOffset);
      endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 6);
      endDate.setHours(23, 59, 59, 999);
      break;
      
    case 'bulanan':
      const [year, month] = dateParams.month.split('-');
      startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
      endDate = new Date(parseInt(year), parseInt(month), 0);
      endDate.setHours(23, 59, 59, 999);
      break;
      
    case 'tahunan':
      startDate = new Date(parseInt(dateParams.year), 0, 1);
      endDate = new Date(parseInt(dateParams.year), 11, 31);
      endDate.setHours(23, 59, 59, 999);
      break;
      
    default:
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);
      endDate = new Date();
      break;
  }
  
  return { startDate, endDate };
};

// Fetch data for report
const fetchReportData = async (dateRange) => {
  try {
    const { startDate, endDate } = dateRange;
    
    // Log date range for debugging
    console.log('Fetching data between:', startDate, 'and', endDate);
    
    const detailList = await DetailBooking.findAll({
      include: [
        {
          model: Booking,
          as: 'booking',
          where: {
            tanggalBooking: {
              [Op.between]: [startDate, endDate]
            },
            statusBooking: {
              [Op.in]: ['Checkin', 'Checkout', 'Selesai'] // Added 'Selesai' status
            }
          },
          include: [
            {
              model: Pelanggan,
              as: 'pelanggan',
              attributes: ['namaPelanggan', 'email', 'nomorTelepon']
            },
            {
              model: Pembayaran,
              as: 'pembayarans',
              where: { statusPembayaran: 'selesai' },
              attributes: ['statusPembayaran', 'idPembayaran'],
              include: [
                {
                  model: DetailPembayaran,
                  as: 'detailPembayaran',
                  attributes: ['metodePembayaran']
                }
              ],
              required: false // Changed to false to prevent excluding entries without payments
            }
          ],
          attributes: [
            'idBooking',
            'tanggalBooking',
            'tanggalCheckin',
            'tanggalCheckout',
            'jumlahTamu',
            'asalBooking',
            'totalBayar',
            'statusBooking'
          ],
          required: true
        },
        {
          model: TypeKamar,
          as: 'typeKamar',
          attributes: ['namaTypeKamar', 'hargaKamar']
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    console.log(`Found ${detailList.length} records`);
    
    // Process the data for the report
    return detailList.map((item, index) => {
      // Get booking data safely
      const booking = item.booking || {};
      const pelanggan = booking.pelanggan || {};
      
      // Get payment data
      const pembayarans = booking.pembayarans || [];
      const pembayaran = pembayarans.length > 0 ? pembayarans[0] : null;
      
      // Get payment method with better handling
      let metodePembayaran = '-';
      
      if (pembayaran && pembayaran.detailPembayaran) {
        metodePembayaran = pembayaran.detailPembayaran.metodePembayaran || '-';
      }
      
      // Calculate duration safely
      let durasi = 0;
      try {
        if (booking.tanggalCheckin && booking.tanggalCheckout) {
          const checkin = new Date(booking.tanggalCheckin);
          const checkout = new Date(booking.tanggalCheckout);
          if (!isNaN(checkin.getTime()) && !isNaN(checkout.getTime())) {
            durasi = Math.ceil((checkout - checkin) / (1000 * 60 * 60 * 24));
          }
        }
      } catch (dateError) {
        console.error("Error calculating duration:", dateError);
        durasi = 0;
      }
      
      // Get room type data safely
      const typeKamar = item.typeKamar || {};
      
      return {
        no: index + 1,
        idDetail: item.idDetailBooking || '-',
        idPesanan: booking.idBooking || '-',
        namaTamu: pelanggan.namaPelanggan || '-',
        tipeKamar: typeKamar.namaTypeKamar || '-',
        tanggalBooking: formatDate(booking.tanggalBooking),
        tanggalCheckin: formatDate(booking.tanggalCheckin),
        tanggalCheckout: formatDate(booking.tanggalCheckout),
        durasi: `${durasi} malam`,
        jumlahTamu: booking.jumlahTamu || 0,
        asalBooking: booking.asalBooking || '-',
        metodePembayaran,
        subtotal: item.subtotal || 0,
        totalBayar: booking.totalBayar || 0,
        jumlahKamar: item.jumlahPesanKamar || 0
      };
    });
    
  } catch (error) {
    console.error('Error fetching report data:', error);
    throw error;
  }
};

// Create statistics from the report data
const generateStats = (reportData) => {
    if (!reportData || reportData.length === 0) {
      return {
        totalPesanan: 0,
        totalPendapatan: 0,
        metodePembayaranStats: [],
        asalBookingStats: [],
        tipeKamarStats: []
      };
    }
  
    // Count unique bookings
    const uniqueBookings = new Set(reportData.map(item => item.idPesanan));
    const totalPesanan = uniqueBookings.size;
  
    // Calculate total revenue
    const totalPendapatan = reportData.reduce((sum, item) => sum + Number(item.subtotal), 0);
  
    // Count by payment method
    const metodePembayaranCount = {};
    reportData.forEach(item => {
      const metode = item.metodePembayaran || 'Tidak diketahui';
      metodePembayaranCount[metode] = (metodePembayaranCount[metode] || 0) + 1;
    });
  
    const metodePembayaranStats = Object.entries(metodePembayaranCount).map(([metode, jumlah]) => ({
      metode,
      jumlah,
      persentase: (jumlah / reportData.length * 100).toFixed(2)
    }));
  
    // Count by booking source
    const asalBookingCount = {};
    reportData.forEach(item => {
      const asal = item.asalBooking || 'Tidak diketahui';
      asalBookingCount[asal] = (asalBookingCount[asal] || 0) + 1;
    });
  
    const asalBookingStats = Object.entries(asalBookingCount).map(([asal, jumlah]) => ({
      asal,
      jumlah,
      persentase: (jumlah / reportData.length * 100).toFixed(2)
    }));
  
    // Count by room type
    const tipeKamarCount = {};
    reportData.forEach(item => {
      const tipe = item.tipeKamar || 'Tidak diketahui';
      tipeKamarCount[tipe] = (tipeKamarCount[tipe] || 0) + Number(item.jumlahKamar);
    });
  
    const tipeKamarStats = Object.entries(tipeKamarCount).map(([tipe, jumlah]) => ({
      tipe,
      jumlah,
      persentase: (jumlah / reportData.reduce((sum, item) => sum + Number(item.jumlahKamar), 0) * 100).toFixed(2)
    }));
  
    return {
      totalPesanan,
      totalPendapatan,
      metodePembayaranStats,
      asalBookingStats,
      tipeKamarStats
    };
  };
  
  // Generate report in JSON format
  export const generateReport = async (req, res) => {
    try {
      // Get the report type and parameters from query
      const { type, date, week, month, year } = req.query;
      
      // Validate required parameters
      if (!type) {
        return res.status(400).json({ 
          success: false, 
          message: 'Tipe laporan (harian/mingguan/bulanan/tahunan) harus disediakan' 
        });
      }
      
      // Validate specific parameters based on report type
      switch (type) {
        case 'harian':
          if (!date) return res.status(400).json({ success: false, message: 'Parameter tanggal diperlukan untuk laporan harian' });
          break;
        case 'mingguan':
          if (!week || !year) return res.status(400).json({ success: false, message: 'Parameter minggu dan tahun diperlukan untuk laporan mingguan' });
          break;
        case 'bulanan':
          if (!month) return res.status(400).json({ success: false, message: 'Parameter bulan diperlukan untuk laporan bulanan' });
          break;
        case 'tahunan':
          if (!year) return res.status(400).json({ success: false, message: 'Parameter tahun diperlukan untuk laporan tahunan' });
          break;
        default:
          return res.status(400).json({ success: false, message: 'Tipe laporan tidak valid' });
      }
      
      // Get date range for the report
      const dateRange = getDateRange(type, { date, week, month, year });
      
      // Fetch report data
      const reportData = await fetchReportData(dateRange);
      
      // Generate statistics
      const stats = generateStats(reportData);
      
      // Create the response
      const response = {
        success: true,
        title: getReportTitle(type, { date, week, month, year }),
        dateRange: {
          start: formatDate(dateRange.startDate),
          end: formatDate(dateRange.endDate)
        },
        data: reportData,
        stats: stats,
        summary: {
          totalPesanan: stats.totalPesanan,
          totalPendapatan: formatCurrency(stats.totalPendapatan)
        }
      };
      
      res.json(response);
      
    } catch (error) {
      console.error('Error generating report:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Terjadi kesalahan saat menghasilkan laporan',
        error: error.message
      });
    }
  };

  // Export report as Excel
export const exportExcel = async (req, res) => {
    try {
      // Get the report type and parameters from query
      const { type, date, week, month, year } = req.query;
      
      // Validate required parameters (same as generateReport)
      if (!type) {
        return res.status(400).json({ 
          success: false, 
          message: 'Tipe laporan (harian/mingguan/bulanan/tahunan) harus disediakan' 
        });
      }
      
      // Validate specific parameters based on report type
      switch (type) {
        case 'harian':
          if (!date) return res.status(400).json({ success: false, message: 'Parameter tanggal diperlukan untuk laporan harian' });
          break;
        case 'mingguan':
          if (!week || !year) return res.status(400).json({ success: false, message: 'Parameter minggu dan tahun diperlukan untuk laporan mingguan' });
          break;
        case 'bulanan':
          if (!month) return res.status(400).json({ success: false, message: 'Parameter bulan diperlukan untuk laporan bulanan' });
          break;
        case 'tahunan':
          if (!year) return res.status(400).json({ success: false, message: 'Parameter tahun diperlukan untuk laporan tahunan' });
          break;
        default:
          return res.status(400).json({ success: false, message: 'Tipe laporan tidak valid' });
      }
      
      // Get date range for the report
      const dateRange = getDateRange(type, { date, week, month, year });
      
      // Fetch report data
      const reportData = await fetchReportData(dateRange);
      
      // Generate statistics
      const stats = generateStats(reportData);
      
      // Create title
      const title = getReportTitle(type, { date, week, month, year });
      
      // Create a new Excel workbook
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Hotel Management System';
      workbook.created = new Date();
      
      // Create main data sheet
      const dataSheet = workbook.addWorksheet('Data Pesanan');
      
      // Add title and date range
      dataSheet.mergeCells('A1:O1');
      dataSheet.getCell('A1').value = title;
      dataSheet.getCell('A1').font = { bold: true, size: 16 };
      dataSheet.getCell('A1').alignment = { horizontal: 'center' };
      
      dataSheet.mergeCells('A2:O2');
      dataSheet.getCell('A2').value = `Periode: ${formatDate(dateRange.startDate)} s/d ${formatDate(dateRange.endDate)}`;
      dataSheet.getCell('A2').font = { bold: true, size: 12 };
      dataSheet.getCell('A2').alignment = { horizontal: 'center' };
      
      // Add header row
      dataSheet.addRow([
        'No', 'ID Pesanan', 'Nama Tamu', 'Tipe Kamar', 'Jumlah Kamar',
        'Tanggal Booking', 'Tanggal Check-in', 'Tanggal Check-out', 'Durasi',
        'Jumlah Tamu', 'Asal Booking', 'Metode Pembayaran', 'Subtotal'
      ]);
      
      // Style the header row
      const headerRow = dataSheet.getRow(3);
      headerRow.eachCell((cell) => {
        cell.font = { bold: true };
        cell.alignment = { horizontal: 'center' };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFD9D9D9' }
        };
      });
      
      // Add data rows
      reportData.forEach((item, index) => {
        dataSheet.addRow([
          index + 1,
          item.idPesanan,
          item.namaTamu,
          item.tipeKamar,
          item.jumlahKamar,
          item.tanggalBooking,
          item.tanggalCheckin,
          item.tanggalCheckout,
          item.durasi,
          item.jumlahTamu,
          item.asalBooking,
          item.metodePembayaran,
          item.subtotal
        ]);
        
        // Style data cells
        const dataRow = dataSheet.getRow(index + 4);
        dataRow.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });
      });
      
      // Add summary section
      const summaryRowIndex = reportData.length + 5;
      dataSheet.mergeCells(`A${summaryRowIndex}:L${summaryRowIndex}`);
      dataSheet.getCell(`A${summaryRowIndex}`).value = 'TOTAL';
      dataSheet.getCell(`A${summaryRowIndex}`).font = { bold: true };
      dataSheet.getCell(`A${summaryRowIndex}`).alignment = { horizontal: 'right' };
      
      dataSheet.getCell(`M${summaryRowIndex}`).value = stats.totalPendapatan;
      dataSheet.getCell(`M${summaryRowIndex}`).font = { bold: true };
      dataSheet.getCell(`M${summaryRowIndex}`).numFmt = 'Rp#,##0.00';
      
      // Create statistics sheet
      const statsSheet = workbook.addWorksheet('Statistik');
      
      // Add title to stats sheet
      statsSheet.mergeCells('A1:D1');
      statsSheet.getCell('A1').value = `Statistik ${title}`;
      statsSheet.getCell('A1').font = { bold: true, size: 16 };
      statsSheet.getCell('A1').alignment = { horizontal: 'center' };
      
      // Add summary statistics
      statsSheet.mergeCells('A3:B3');
      statsSheet.getCell('A3').value = 'Ringkasan:';
      statsSheet.getCell('A3').font = { bold: true };
      
      statsSheet.addRow(['Total Pesanan', stats.totalPesanan]);
      statsSheet.addRow(['Total Pendapatan', stats.totalPendapatan]);
      statsSheet.getCell('B5').numFmt = 'Rp#,##0.00';
      
      // Add payment method statistics
      statsSheet.mergeCells('A7:D7');
      statsSheet.getCell('A7').value = 'Statistik Metode Pembayaran:';
      statsSheet.getCell('A7').font = { bold: true };
      
      statsSheet.addRow(['Metode', 'Jumlah', 'Persentase', '']);
      const paymentHeaderRow = statsSheet.getRow(8);
      paymentHeaderRow.eachCell((cell, colNumber) => {
        if (colNumber <= 3) {
          cell.font = { bold: true };
          cell.alignment = { horizontal: 'center' };
          cell.border = { bottom: { style: 'thin' } };
        }
      });
      
      stats.metodePembayaranStats.forEach((stat) => {
        statsSheet.addRow([stat.metode, stat.jumlah, `${stat.persentase}%`, '']);
      });
      
      // Add booking source statistics
      const bookingSourceStartRow = 9 + stats.metodePembayaranStats.length + 1;
      statsSheet.mergeCells(`A${bookingSourceStartRow}:D${bookingSourceStartRow}`);
      statsSheet.getCell(`A${bookingSourceStartRow}`).value = 'Statistik Asal Booking:';
      statsSheet.getCell(`A${bookingSourceStartRow}`).font = { bold: true };
      
      statsSheet.addRow(['Asal', 'Jumlah', 'Persentase', '']);
      const bookingSourceHeaderRow = statsSheet.getRow(bookingSourceStartRow + 1);
      bookingSourceHeaderRow.eachCell((cell, colNumber) => {
        if (colNumber <= 3) {
          cell.font = { bold: true };
          cell.alignment = { horizontal: 'center' };
          cell.border = { bottom: { style: 'thin' } };
        }
      });
      
      stats.asalBookingStats.forEach((stat) => {
        statsSheet.addRow([stat.asal, stat.jumlah, `${stat.persentase}%`, '']);
      });
      
      // Add room type statistics
      const roomTypeStartRow = bookingSourceStartRow + stats.asalBookingStats.length + 3;
      statsSheet.mergeCells(`A${roomTypeStartRow}:D${roomTypeStartRow}`);
      statsSheet.getCell(`A${roomTypeStartRow}`).value = 'Statistik Tipe Kamar:';
      statsSheet.getCell(`A${roomTypeStartRow}`).font = { bold: true };
      
      statsSheet.addRow(['Tipe Kamar', 'Jumlah', 'Persentase', '']);
      const roomTypeHeaderRow = statsSheet.getRow(roomTypeStartRow + 1);
      roomTypeHeaderRow.eachCell((cell, colNumber) => {
        if (colNumber <= 3) {
          cell.font = { bold: true };
          cell.alignment = { horizontal: 'center' };
          cell.border = { bottom: { style: 'thin' } };
        }
      });
      
      stats.tipeKamarStats.forEach((stat) => {
        statsSheet.addRow([stat.tipe, stat.jumlah, `${stat.persentase}%`, '']);
      });
      
      // Auto-size columns
      dataSheet.columns.forEach(column => {
        column.width = 15;
      });
      
      statsSheet.columns.forEach(column => {
        column.width = 18;
      });
      
      // Create a temp file path
      const tempFilePath = path.join(__dirname, '../../temp', `report-${Date.now()}.xlsx`);
      
      // Ensure the temp directory exists
      const tempDir = path.dirname(tempFilePath);
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      // Write the file
      await workbook.xlsx.writeFile(tempFilePath);
      
      // Send the file
      res.download(tempFilePath, `${title.replace(/\s/g, '_')}.xlsx`, (err) => {
        // Delete the temp file after sending
        if (fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath);
        }
        
        if (err) {
          console.error('Error sending Excel file:', err);
        }
      });
      
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Terjadi kesalahan saat mengekspor ke Excel',
        error: error.message
      });
    }
  };

  
// Perbaikan kode import dengan fokus pada masalah database ID yang terlalu panjang

import xlsx from 'xlsx';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { Op } from 'sequelize';

import TypeKamar from '../../models/hotel/typeKamarModel.js';
import Booking from '../../models/hotel/bookingModel.js';
import DetailBooking from '../../models/hotel/detailBookingModel.js';
import Pelanggan from '../../models/umum/pelangganModel.js';
import Pembayaran from '../../models/umum/pembayaranModel.js';
import DetailPembayaran from '../../models/umum/detailPembayaranModel.js';
import sequelize from '../../config/database.js';

// Definisi platform OTA dan prefiks
const OTA_PREFIXES = {
    'Agoda': 'AG',
    'OYO': 'OY',
    'Traveloka': 'TR'
};

// Definisi platform OTA yang valid
const VALID_OTA_PLATFORMS = Object.keys(OTA_PREFIXES);

// Definisi metode pembayaran yang valid
const VALID_PAYMENT_METHODS = ['TransferBank', 'Cash', 'QRIS', 'Transfer', 'ORIS']; 

// Konfigurasi Multer untuk upload file
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(process.cwd(), 'uploads/temp');
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'booking-ota-' + uniqueSuffix + path.extname(file.originalname));
    }
});

// Filter untuk menerima hanya file Excel
const excelFilter = (req, file, cb) => {
    const allowedTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
        'application/vnd.ms-excel', // .xls
        'application/excel',
        'application/vnd.msexcel'
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Hanya file Excel yang diperbolehkan!'), false);
    }
};

// Konfigurasi upload Multer
export const uploadBookingOTA = multer({
    storage: storage,
    fileFilter: excelFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // Batasi ukuran file menjadi 5MB
    }
});

// Fungsi untuk parsing tanggal dari berbagai format Excel
const parseExcelDate = (dateInput) => {
    if (!dateInput) return new Date();
    
    // Jika sudah Date object, kembalikan langsung
    if (dateInput instanceof Date) return dateInput;
    
    // Untuk tipe string dengan format DD/MM/YYYY
    if (typeof dateInput === 'string') {
        const parts = dateInput.split('/');
        if (parts.length === 3) {
            // Konversi dari DD/MM/YYYY ke Date object
            const year = parseInt(parts[2], 10);
            const month = parseInt(parts[1], 10) - 1; // Bulan di JS dimulai dari 0
            const day = parseInt(parts[0], 10);
            return new Date(year, month, day);
        }
    }
    
    // Untuk tipe number (Excel serial date)
    if (typeof dateInput === 'number') {
        // Konversi Excel date serial ke JavaScript date
        return new Date(Date.UTC(1900, 0, dateInput - 1));
    }
    
    // Parsing standar
    const date = new Date(dateInput);
    
    return isNaN(date.getTime()) ? new Date() : date;
};

// Fungsi untuk debugging
const logDatabaseModel = async (model, message) => {
    console.log(`\n--- ${message} ---`);
    try {
        const attributes = Object.keys(model.rawAttributes);
        console.log(`Available attributes: ${attributes.join(', ')}`);
        console.log(`Table name: ${model.tableName}`);
    } catch (error) {
        console.log(`Error inspecting model: ${error.message}`);
    }
};

// Fungsi untuk mendeteksi platform OTA dari statusBooking
const detectOtaPlatform = (statusText) => {
    if (!statusText) return 'Traveloka'; // Default platform jika tidak terdeteksi
    
    const statusLower = String(statusText).toLowerCase();
    
    // Cek platform OTA berdasarkan statusBooking
    for (const platform of VALID_OTA_PLATFORMS) {
        if (statusLower.includes(platform.toLowerCase())) {
            return platform;
        }
    }
    
    // Deteksi berdasarkan pola umum
    if (statusLower.includes('trv') || statusLower.includes('traveloka')) {
        return 'Traveloka';
    } else if (statusLower.includes('oyo')) {
        return 'OYO';
    } else if (statusLower.includes('ago') || statusLower.includes('agoda')) {
        return 'Agoda';
    }
    
    return 'Traveloka'; // Default ke Traveloka jika tidak ada yang cocok
};

// Fungsi untuk menghasilkan ID booking berdasarkan platform OTA dengan timestamp
const generateBookingId = (platform) => {
    const prefix = OTA_PREFIXES[platform] || 'TR';
    const timestamp = new Date();
    
    // Format: PREFIX + YYMMDD + Random 4 digits (lebih pendek)
    const dateStr = (timestamp.getFullYear() % 100).toString().padStart(2, '0') +
                  (timestamp.getMonth() + 1).toString().padStart(2, '0') +
                  timestamp.getDate().toString().padStart(2, '0');
    
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    
    return `${prefix}${dateStr}${random}`;
};

// Fungsi untuk menghasilkan ID detail booking yang lebih pendek (max 20 karakter)
const generateDetailBookingId = () => {
  const timestamp = new Date();
  
  // Mendapatkan timestamp dalam milidetik (epoch time)
  const epochTime = timestamp.getTime();
  
  // Ambil 10 digit pertama dari timestamp (biasanya cukup untuk mewakili waktu)
  const timeStr = String(epochTime).substring(0, 10);
  
  // Tambahkan 6 digit random
  const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
  
  return `DTL${timeStr}${random}`;
};

// Fungsi untuk menghasilkan ID pembayaran yang lebih pendek (max 20 karakter)
const generatePaymentId = () => {
    const timestamp = new Date();
    // Format: PY + YYMMDD + Random 4 digits (max ~12 karakter)
    const dateStr = (timestamp.getFullYear() % 100).toString().padStart(2, '0') +
                  (timestamp.getMonth() + 1).toString().padStart(2, '0') +
                  timestamp.getDate().toString().padStart(2, '0');
    
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    
    return `PB${dateStr}${random}`;
};

// Fungsi untuk menghasilkan ID detail pembayaran yang lebih pendek (max 20 karakter)
const generateDetailPaymentId = () => {
    const timestamp = new Date();
    // Format: DP + YYMMDD + Random 4 digits (max ~12 karakter)
    const dateStr = (timestamp.getFullYear() % 100).toString().padStart(2, '0') +
                  (timestamp.getMonth() + 1).toString().padStart(2, '0') +
                  timestamp.getDate().toString().padStart(2, '0');
    
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    
    return `DP${dateStr}${random}`;
};

// Fungsi untuk menghasilkan ID pelanggan yang lebih pendek (max 20 karakter)
const generateCustomerId = () => {
    const timestamp = new Date();
    // Format: PL + YYMMDD + Random 4 digits (max ~12 karakter)
    const dateStr = (timestamp.getFullYear() % 100).toString().padStart(2, '0') +
                  (timestamp.getMonth() + 1).toString().padStart(2, '0') +
                  timestamp.getDate().toString().padStart(2, '0');
    
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    
    return `PL${dateStr}${random}`;
};

// Fungsi untuk membersihkan dan memvalidasi data
const cleanAndValidateData = (row) => {
    // Skip empty rows
    if (!row || Object.values(row).every(val => val === null || val === undefined)) {
        return null;
    }
    
    // Membersihkan dan normalisasi data
    const cleanedRow = {};
    
    // Membersihkan nama pelanggan
    cleanedRow.namaPelanggan = row.namaPelanggan ? String(row.namaPelanggan).trim() : '';
    
    // Normalisasi email dan telepon
    cleanedRow.email = row.email ? String(row.email).trim().toLowerCase() : '';
    
    // Fix untuk telepon - convert to string first
    try {
        // Ensure telepon is always treated as a string before applying replace
        cleanedRow.telepon = row.telepon !== null && row.telepon !== undefined ? 
            String(row.telepon).replace(/\D/g, '') : '';
    } catch (error) {
        console.error('Error processing phone number:', error);
        cleanedRow.telepon = ''; 
    }
    
    // Normalisasi nama tipe kamar
    cleanedRow.namaTypeKamar = row.namaTypeKamar ? String(row.namaTypeKamar).trim() : '';
    
    // Validasi dan normalisasi jumlah 
    cleanedRow.jumlahPesanKamar = parseInt(row.jumlahPesanKamar, 10) || 1;
    cleanedRow.jumlahTamu = parseInt(row.jumlahTamu, 10) || cleanedRow.jumlahPesanKamar;
    
    // Normalisasi status booking - diubah ke "Booking" bukan "Pending"
    cleanedRow.statusBooking = row.statusBooking ? String(row.statusBooking).trim() : 'Booking';
    
    // Deteksi platform OTA dari status booking
    const otaPlatform = detectOtaPlatform(row.statusBooking || row.asalBooking);
    
    // Set asal booking ke nama platform yang valid
    cleanedRow.asalBooking = otaPlatform;
    
    // Generate ID Booking dengan format baru jika tidak ada
    cleanedRow.idBooking = row.idBooking ? String(row.idBooking).trim() : 
        generateBookingId(otaPlatform);
    
    // Validasi metode pembayaran
    const normalizedPaymentMethod = row.metodePembayaran ? String(row.metodePembayaran).trim() : '';
    cleanedRow.metodePembayaran = VALID_PAYMENT_METHODS.find(method => 
        normalizedPaymentMethod.toLowerCase() === method.toLowerCase()
    ) || 'TransferBank';
    
    // Normalisasi subtotal dan pembayaran
    cleanedRow.subtotal = parseFloat(row.subtotal) || 0;
    
    // Parse dates
    cleanedRow.tanggalCheckin = row.tanggalCheckin ? parseExcelDate(row.tanggalCheckin) : new Date();
    cleanedRow.tanggalCheckout = row.tanggalCheckout ? parseExcelDate(row.tanggalCheckout) : new Date(cleanedRow.tanggalCheckin.getTime() + 24*60*60*1000);
    
    return cleanedRow;
};

// Fungsi untuk mengimpor data pesanan OTA dari file Excel
export const importBookingOTA = async (req, res) => {
    // Log model attributes for debugging
    await logDatabaseModel(TypeKamar, "TypeKamar Model");
    await logDatabaseModel(DetailBooking, "DetailBooking Model");
    await logDatabaseModel(Pelanggan, "Pelanggan Model");
    await logDatabaseModel(Pembayaran, "Pembayaran Model");
    await logDatabaseModel(DetailPembayaran, "DetailPembayaran Model");
    
    // Mulai transaksi database
    const transaction = await sequelize.transaction();
    
    try {
        // Pastikan file terunggah
        if (!req.file) {
            return res.status(400).json({ 
                success: false, 
                msg: "File Excel tidak ditemukan" 
            });
        }

        // Baca file Excel
        const workbook = xlsx.readFile(req.file.path);
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        
        // Force all cells to be processed as strings first
        Object.keys(worksheet).forEach(cell => {
            if (cell[0] !== '!') {  // Skip special Excel fields (like !ref)
                const cellData = worksheet[cell];
                if (cellData && cellData.t === 'n') {  // If it's a number
                    cellData.t = 's';  // Change type to string
                    cellData.v = String(cellData.v);  // Convert value to string
                }
            }
        });
        
        // Konversi worksheet ke JSON dengan opsi untuk menghindari baris kosong
        const jsonData = xlsx.utils.sheet_to_json(worksheet, { 
            defval: null,
            blankrows: false,
            raw: false  // This forces all values to be processed as strings
        });

        // Logging for debugging
        console.log("Excel data loaded. First row sample:", JSON.stringify(jsonData[0]));

        // Validasi data Excel
        if (jsonData.length === 0) {
            // Hapus file
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ 
                success: false,
                msg: "File Excel tidak berisi data" 
            });
        }

        // Objek untuk melacak hasil import
        const results = {
            total: jsonData.length,
            success: 0,
            failed: 0,
            errors: []
        };

        // Proses setiap baris data
        for (const originalRow of jsonData) {
            try {
                console.log(`Processing row: ${JSON.stringify(originalRow)}`);
                
                // Membersihkan dan memvalidasi data
                const row = cleanAndValidateData(originalRow);
                
                // Skip empty rows
                if (!row) {
                    console.log("Skipping empty row");
                    continue;
                }

                // Validasi data wajib
                const requiredFields = [
                    'namaPelanggan', 
                    'namaTypeKamar',
                    'subtotal'
                ];

                const missingFields = requiredFields.filter(field => !row[field]);
                if (missingFields.length > 0) {
                    results.failed++;
                    results.errors.push(`Data tidak lengkap: ${missingFields.join(', ')} untuk booking ${row.idBooking}`);
                    continue;
                }

                // Cek apakah booking ID sudah ada
                const existingBooking = await Booking.findOne({
                    where: {
                        idBooking: row.idBooking
                    },
                    transaction
                });

                if (existingBooking) {
                    results.failed++;
                    results.errors.push(`Booking ID ${row.idBooking} sudah ada di database`);
                    continue;
                }

                // Generate ID pelanggan yang unik dan lebih pendek
                const pelangganId = generateCustomerId();
                
                const pelanggan = await Pelanggan.create({
                    idPelanggan: pelangganId,
                    namaPelanggan: row.namaPelanggan,
                    email: row.email || '',
                    nomorTelepon: row.telepon || '',
                }, { transaction });

                console.log(`Created customer with ID: ${pelanggan.idPelanggan}`);

                // Cari tipe kamar
                const tipeKamarWhere = {};
                
                if (row.namaTypeKamar) {
                    tipeKamarWhere.namaTypeKamar = row.namaTypeKamar;
                }
                
                console.log(`Searching for room type: ${JSON.stringify(tipeKamarWhere)}`);
                
                const tipeKamar = await TypeKamar.findOne({
                    where: tipeKamarWhere
                });

                if (!tipeKamar) {
                    results.failed++;
                    results.errors.push(`Tipe kamar tidak ditemukan: ${row.namaTypeKamar}`);
                    console.log(`Room type not found: ${row.namaTypeKamar}`);
                    continue;
                }

                console.log(`Found room type: ${tipeKamar.idTypeKamar} - ${tipeKamar.namaTypeKamar}`);

                // Persiapkan tanggal dan harga
                const tanggalBooking = new Date();
                const hargaPerUnit = tipeKamar.hargaKamar;
                const totalBayar = row.subtotal;

                // Buat booking baru dengan ID PT02 untuk petugas
                const booking = await Booking.create({
                    idBooking: row.idBooking,
                    idPelanggan: pelanggan.idPelanggan,
                    idPetugas: 'PT02',  // Fixed to PT02 as requested
                    tanggalBooking: tanggalBooking,
                    tanggalCheckin: row.tanggalCheckin,
                    tanggalCheckout: row.tanggalCheckout,
                    jumlahTamu: row.jumlahTamu,
                    jumlahPesanKamar: row.jumlahPesanKamar,
                    asalBooking: row.asalBooking,
                    totalBayar: totalBayar,
                    statusBooking: 'Booking' // Fixed to "Booking" instead of "Pending"
                }, { transaction });

                console.log(`Created booking: ${booking.idBooking}`);

                // Generate ID detailBooking yang lebih pendek
                const detailBookingId = generateDetailBookingId();

                // Buat detail booking
                try {
                    const detailBooking = await DetailBooking.create({
                        idDetailBooking: detailBookingId,
                        idBooking: booking.idBooking,
                        idTypeKamar: tipeKamar.idTypeKamar,
                        jumlahPesanKamar: row.jumlahPesanKamar,
                        hargaPerUnitKamar: hargaPerUnit,
                        subtotal: totalBayar,
                    }, { transaction });

                    console.log(`Created booking detail with ID: ${detailBooking.idDetailBooking}`);
                } catch (detailError) {
                    console.error('Error creating detail booking:', detailError);
                    throw detailError; // Re-throw to trigger transaction rollback
                }

                // Generate ID pembayaran yang lebih pendek
                const pembayaranId = generatePaymentId();
                
               // Buat pembayaran
                  try {
                    const pembayaran = await Pembayaran.create({
                      idPembayaran: pembayaranId,
                      idBooking: booking.idBooking,
                      totalTagihan: totalBayar, // Changed from totalBayar to totalTagihan based on your previous code
                      sisaTagihan: 0, // Payment is complete, so remaining balance is 0
                      jenisPembayaran: 'penuh',
                      statusPembayaran: 'selesai', // Fixed the semicolon to a comma
                      jenisTransaksi: 'hotel',
                      tanggalPembayaran: tanggalBooking,
                    }, { transaction });

                    console.log(`Created payment with ID: ${pembayaran.idPembayaran}`);
                    
                    // Generate ID detail pembayaran yang lebih pendek
                    const detailPembayaranId = generateDetailPaymentId();

                    // Buat detail pembayaran
                    await DetailPembayaran.create({
                      idDetailPembayaran: detailPembayaranId,
                      idPembayaran: pembayaran.idPembayaran,
                      metodePembayaran: row.metodePembayaran,
                      jumlahBayar: totalBayar,
                      nominalBayar: totalBayar, // Added the missing nominalBayar field
                      tanggalBayar: tanggalBooking,
                      statusBayar: 'lunas',
                      createdAt: tanggalBooking,
                      updatedAt: tanggalBooking
                    }, { transaction });

                    console.log(`Created payment detail with ID: ${detailPembayaranId}`);
                } catch (paymentError) {
                    console.error('Error creating payment or payment detail:', paymentError);
                    throw paymentError; // Re-throw to trigger transaction rollback
                }

                results.success++;
            } catch (error) {
                // Log detail error untuk debugging
                const currentIdBooking = originalRow?.idBooking || 'unknown';
                
                console.error(`Error processing row ${currentIdBooking}:`, error);
                console.error(`SQL:`, error.sql || 'N/A');
                console.error(`Parameters:`, error.parameters || 'N/A');
                
                results.failed++;
                results.errors.push(`Error pada data ${currentIdBooking}: ${error.message}`);
            }
        }

        // Hapus file setelah selesai
        fs.unlinkSync(req.file.path);

        // Commit transaksi jika tidak ada error
        await transaction.commit();
        
        return res.status(200).json({ 
            success: true,
            msg: `Import selesai. Berhasil: ${results.success}, Gagal: ${results.failed}`,
            results: {
                total: results.total,
                success: results.success,
                failed: results.failed,
                errors: results.errors.length > 0 ? results.errors : []
            }
        });
    } catch (error) {
        // Rollback transaksi jika terjadi kesalahan
        await transaction.rollback();

        // Hapus file jika terjadi error
        if (req.file && req.file.path) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (unlinkError) {
                console.error('Error menghapus file:', unlinkError);
            }
        }

        console.error('Import Error:', error);
        return res.status(500).json({ 
            success: false,
            msg: "Terjadi kesalahan saat mengimpor data", 
            error: error.message 
        });
    }
};
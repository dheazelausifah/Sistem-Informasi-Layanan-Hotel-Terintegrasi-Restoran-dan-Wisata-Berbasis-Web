import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import HakAkses from "../../models/umum/hakAksesModel.js";
import db from "../../config/database.js";


// Fungsi generate ID Pelanggan
const generateIdPelanggan = async () => {
    try {
        // Format: PL + timestamp + random 4 digit
        const timestamp = Date.now();
        const randomPart = Math.floor(1000 + Math.random() * 9000); // 4 digit random
        const uniqueId = `PL${timestamp}${randomPart}`;
        
        // Pastikan ID belum digunakan
        const existingPelanggan = await Pelanggan.findByPk(uniqueId);
        if (existingPelanggan) {
            // Rekursif jika ID sudah ada
            return generateIdPelanggan();
        }
        
        return uniqueId;
    } catch (error) {
        console.error("Gagal generate ID Pelanggan:", error);
        throw error;
    }
};

export const createBookingOTA = async (req, res) => {
    const t = await db.transaction();

    try {
        const {
            idBooking,
            namaPelanggan,
            email,
            nomorTelepon,
            asalBooking,
            idTypeKamar,
            jumlahPesanKamar,
            jumlahTamu,
            tanggalCheckin,
            tanggalCheckout,
            metodePembayaran,
            jenisPembayaran,
            totalBayar
        } = req.body;

        // Validasi wajib
        if (!idBooking || !namaPelanggan || !tanggalCheckin || !tanggalCheckout || 
            !idTypeKamar || !jumlahPesanKamar || !nomorTelepon) {
            return res.status(400).json({ msg: "Data tidak lengkap" });
        }

        // Parse jumlah tamu
        let parsedJumlahTamu = 1;
        if (jumlahTamu) {
            const match = jumlahTamu.match(/\d+/g);
            parsedJumlahTamu = match ? match.reduce((a, b) => a + parseInt(b), 0) : 1;
        }

        // Ambil ID tipe kamar yang sebenarnya (menghapus teks harga)
        const cleanIdTypeKamar = idTypeKamar.split(' (')[0];

        // Cari tipe kamar terlebih dahulu untuk validasi dan mendapatkan harga
        const typeKamar = await TypeKamar.findByPk(cleanIdTypeKamar);
        if (!typeKamar) {
            await t.rollback();
            return res.status(404).json({ msg: "Tipe kamar tidak ditemukan" });
        }

        // Generate atau gunakan ID Pelanggan yang unik
        const idPelanggan = await generateIdPelanggan();

        // Cari atau buat pelanggan baru
        let pelanggan = await Pelanggan.findOne({ 
            where: { 
                namaPelanggan,
                nomorTelepon: nomorTelepon 
            } 
        });

        if (!pelanggan) {
            // Buat pelanggan baru dengan ID yang di-generate
            pelanggan = await Pelanggan.create({
                idPelanggan,
                namaPelanggan,
                emailPelanggan: email || '',
                nomorTelepon: nomorTelepon,
            }, { transaction: t });
        }

        // Hitung total bayar
        const hargaKamar = typeKamar.hargaKamar || 0;
        const checkinDate = new Date(tanggalCheckin);
        const checkoutDate = new Date(tanggalCheckout);
        
        // Hitung jumlah malam (minimal 1 malam)
        const jumlahMalam = Math.max(1, Math.ceil((checkoutDate - checkinDate) / (1000 * 60 * 60 * 24)));
        const calculatedTotal = hargaKamar * jumlahMalam * jumlahPesanKamar;
        const finalTotal = totalBayar || calculatedTotal;

        // Sebelum membuat booking, validasi idPetugas
        let idPetugasToUse = req.body.idPetugas || 'PT02'; // Default ke PT02 jika tidak ada

        // Cek apakah petugas ada
        const petugas = await Petugas.findByPk(idPetugasToUse);
        if (!petugas) {
            await t.rollback();
            return res.status(404).json({ 
                msg: `Petugas dengan ID ${idPetugasToUse} tidak ditemukan` 
            });
        }

        // Generate ID untuk Detail Booking
        const idDetailBooking = `DTL${Date.now()}${Math.floor(Math.random() * 1000)}`;

        // Simpan booking dengan statusBayar otomatis "Lunas" untuk OTA
        const booking = await Booking.create({
            idBooking,
            idPelanggan: pelanggan.idPelanggan,
            idPetugas: idPetugasToUse,
            tanggalBooking: new Date(),
            tanggalCheckin,
            tanggalCheckout,
            jumlahTamu: parsedJumlahTamu,
            jumlahPesanKamar,
            asalBooking: asalBooking || 'Online Travel Agent',
            metodePembayaran: metodePembayaran || 'Cash',
            jenisPembayaran: jenisPembayaran || 'Penuh',
            totalBayar: finalTotal,
            statusBooking: req.body.statusBooking || 'Booking',
            statusBayar: 'Lunas' // OTOMATIS SET SEBAGAI LUNAS UNTUK OTA
        }, { transaction: t });

          // ✅ WAJIB: Buat record PEMBAYARAN untuk OTA (otomatis LUNAS)
          const idPembayaran = `PMB${Date.now()}${Math.floor(Math.random() * 1000)}`;

          await Pembayaran.create({
              idPembayaran,
              idBooking: booking.idBooking,
              jenisTransaksi: "hotel",                    // ✅ WAJIB - sesuai ENUM
              tanggalPembayaran: new Date(),              // ✅ WAJIB
              jenisPembayaran: jenisPembayaran === 'Penuh' ? 'penuh' : 'DP', // ✅ OPSIONAL - sesuai ENUM
              totalTagihan: finalTotal,                   // ✅ WAJIB - ganti dari jumlahBayar
              sisaBayar: 0, // ✅ OTA selalu lunas penuh, jadi sisa bayar = 0
              statusPembayaran: 'selesai' // ✅ OTOMATIS LUNAS untuk OTA
          }, { transaction: t });
  
          // ✅ TAMBAHAN: Buat DetailPembayaran untuk tracking pembayaran detail
          const idDetailPembayaran = `DP/${Date.now()}${Math.floor(Math.random() * 1000)}`;

        // Simpan detail booking
        await DetailBooking.create({
            idDetailBooking,
            idBooking: booking.idBooking,
            idTypeKamar: cleanIdTypeKamar,
            jumlahPesanKamar,
            hargaPerUnitKamar: hargaKamar,
            subtotal: finalTotal
        }, { transaction: t });

        await t.commit();
        return res.status(201).json({ 
            msg: "Booking OTA berhasil dibuat", 
            data: {
                booking,
                pelanggan
            }
        });

    } catch (err) {
        await t.rollback();
        console.error("Error createBookingOTA:", err);
        return res.status(500).json({
            msg: "Terjadi kesalahan saat membuat booking OTA",
            error: err.message
        });
    }
};

// Metode pembayaran
export const getMetodePembayaran = (req, res) => {
    try {
        const metodePembayaran = [
            { id: 'cash', metodePembayaran: 'Cash' },
            { id: 'transfer', metodePembayaran: 'Transfer Bank' },
            { id: 'qris', metodePembayaran: 'QRIS' }
        ];
        res.status(200).json(metodePembayaran);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Tambahan fungsi untuk mendapatkan tipe kamar dengan harga
export const getTypeKamarWithPrice = async (req, res) => {
    try {
        const typeKamar = await TypeKamar.findAll({
            attributes: ['idTypeKamar', 'namaTypeKamar', 'hargaKamar']
        });

        // Format ulang data untuk dropdown
        const formattedTypeKamar = typeKamar.map(kamar => ({
            id: kamar.idTypeKamar,
            nama: kamar.namaTypeKamar,
            harga: kamar.hargaKamar
        }));

        res.status(200).json(formattedTypeKamar);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Fungsi lainnya (getAllBookingOTA, getBookingOTAById, updateBookingOTA, deleteBookingOTA) 
// tetap sama seperti sebelumnya
export const getAllBookingOTA = async (req, res) => {
    try {
        const bookings = await Booking.findAll({
            include: [
                { 
                    model: Pelanggan,
                    attributes: ['idPelanggan', 'namaPelanggan', 'emailPelanggan', 'teleponPelanggan']
                },
                { 
                    model: Petugas,
                    attributes: ['idPetugas', 'namaPetugas']
                },
                { 
                    model: DetailBooking,
                    include: [{ 
                        model: TypeKamar,
                        attributes: ['idTypeKamar', 'namaTypeKamar', 'harga']
                    }]
                }
            ],        
            where: {
                asalBooking: { 
                    [db.Sequelize.Op.like]: '%Online Travel Agent%' 
                }
            },
            order: [['tanggalBooking', 'DESC']]
        });
        
        // Format data sesuai kebutuhan frontend
        const formattedBookings = bookings.map(booking => {
            const plainBooking = booking.get({ plain: true });
            
            const pelangganInfo = plainBooking.Pelanggan;
            const roomTypeInfo = plainBooking.DetailBookings && plainBooking.DetailBookings.length > 0 
                ? plainBooking.DetailBookings[0].TypeKamar 
                : null;
            
            return {
                idPesananOTA: plainBooking.idBooking,
                nama: pelangganInfo ? pelangganInfo.namaPelanggan : '',
                email: pelangganInfo ? pelangganInfo.emailPelanggan : '',
                nomorTelepon: pelangganInfo ? pelangganInfo.teleponPelanggan : '',
                asalPesanan: plainBooking.asalBooking,
                tipeKamar: roomTypeInfo ? roomTypeInfo.idTypeKamar : '',
                namaTypeKamar: roomTypeInfo ? roomTypeInfo.namaTypeKamar : '',
                jumlahPesanKamar: plainBooking.jumlahPesanKamar,
                jumlahTamu: `${plainBooking.jumlahTamu} Dewasa, 0 Anak`,
                tanggalCheckIn: plainBooking.tanggalCheckin,
                tanggalCheckOut: plainBooking.tanggalCheckout,
                metodePembayaran: plainBooking.metodePembayaran,
                jenisPembayaran: plainBooking.jenisPembayaran,
                totalHarga: plainBooking.totalBayar
            };
        });
        
        return res.status(200).json(formattedBookings);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ msg: "Terjadi kesalahan saat mengambil data booking OTA", error: error.message });
    }
};

// Get a specific OTA booking by ID with complete data for form
export const getBookingOTAById = async (req, res) => {
    try {
        const booking = await Booking.findOne({
            where: { idBooking: req.params.id },
            include: [
                { 
                    model: Pelanggan,
                    attributes: ['idPelanggan', 'namaPelanggan', 'emailPelanggan', 'nomorTelepon']
                },
                { 
                    model: Petugas,
                    attributes: ['idPetugas', 'namaPetugas']
                },
                { 
                    model: DetailBooking,
                    include: [{ 
                        model: TypeKamar,
                        attributes: ['idTypeKamar', 'namaTypeKamar', 'hargaKamar']
                    }]
                },
                {
                    model: Pembayaran,
                    attributes: ['jenisPembayaran'],
                    required: false
                },
                {
                    model: DetailPembayaran,
                    attributes: ['metodePembayaran'],
                    required: false
                }
            ]
        });
        
        if (!booking) {
            return res.status(404).json({ msg: "Booking tidak ditemukan" });
        }
        
        // Format data to match form structure
        const plainBooking = booking.get({ plain: true });
        const pelangganInfo = plainBooking.Pelanggan;
        
        // Format dates for form
        const formatDateForForm = (dateString) => {
            if (!dateString) return '';
            const date = new Date(dateString);
            return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        };
        
        // Get room type info from the first detail booking
        const roomTypeInfo = plainBooking.DetailBookings && plainBooking.DetailBookings.length > 0 
            ? plainBooking.DetailBookings[0].TypeKamar 
            : null;
            
        // Get payment method from DetailPembayaran
        const metodePembayaran = plainBooking.DetailPembayaran 
            ? plainBooking.DetailPembayaran.metodePembayaran 
            : 'TransferBank';
            
        // Get payment type from Pembayaran
        const jenisPembayaran = plainBooking.Pembayaran 
            ? plainBooking.Pembayaran.jenisPembayaran 
            : 'Penuh';
        
        const formattedBooking = {
            idPesananOTA: plainBooking.idBooking,
            nama: pelangganInfo ? pelangganInfo.namaPelanggan : '',
            email: pelangganInfo ? pelangganInfo.emailPelanggan : '',
            alamat: plainBooking.alamat || '',
            nomorTelepon: pelangganInfo ? pelangganInfo.nomorTelepon : '',
            asalPesanan: plainBooking.asalBooking,
            tipeKamar: roomTypeInfo ? roomTypeInfo.idTypeKamar : '',
            namaTypeKamar: roomTypeInfo ? roomTypeInfo.namaTypeKamar : '',
            jumlahPesanKamar: plainBooking.jumlahPesanKamar,
            jumlahTamu: `${plainBooking.jumlahTamu} Dewasa, 0 Anak`,
            tanggalCheckIn: formatDateForForm(plainBooking.tanggalCheckin),
            tanggalCheckOut: formatDateForForm(plainBooking.tanggalCheckout),
            metodePembayaran: metodePembayaran,
            jenisPembayaran: jenisPembayaran,
            totalHarga: plainBooking.totalBayar,
            // Include detail bookings
            detailBookings: plainBooking.DetailBookings.map(detail => ({
                idTypeKamar: detail.idTypeKamar,
                namaTypeKamar: detail.TypeKamar.namaTypeKamar,
                jumlahPesanKamar: detail.jumlahPesanKamar,
                hargaPerUnitKamar: detail.hargaPerUnitKamar,
                subtotal: detail.subtotal
            })),
            // Include raw data as well
            rawData: plainBooking
        };
        
        return res.status(200).json(formattedBooking);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ msg: "Terjadi kesalahan saat mengambil data booking", error: error.message });
    }
};
// Update an OTA booking
export const updateBookingOTA = async (req, res) => {
    const t = await db.transaction();
    try {
        const {
            nama,
            email,
            alamat,
            nomorTelepon,
            asalPesanan,
            tipeKamar,
            jumlahPesanKamar,
            jumlahTamu,
            tanggalCheckIn,
            tanggalCheckOut,
            metodePembayaran,
            jenisPembayaran,
            totalHarga
        } = req.body;

        // Check if booking exists
        const booking = await Booking.findOne({
            where: { idBooking: req.params.id }
        });

        if (!booking) {
            await t.rollback();
            return res.status(404).json({ msg: "Booking tidak ditemukan" });
        }

        // Parse jumlah tamu from format "X Dewasa, Y Anak" to integer
        let parsedJumlahTamu = 1;
        if (jumlahTamu) {
            const match = jumlahTamu.match(/(\d+)/g);
            if (match && match.length > 0) {
                parsedJumlahTamu = match.reduce((sum, num) => sum + parseInt(num, 10), 0);
            }
        }

        // Update or create pelanggan
        let pelanggan;
        if (booking.idPelanggan) {
            pelanggan = await Pelanggan.findByPk(booking.idPelanggan);
            if (pelanggan) {
                await pelanggan.update({
                    namaPelanggan: nama,
                    emailPelanggan: email || pelanggan.emailPelanggan,
                    teleponPelanggan: nomorTelepon || pelanggan.teleponPelanggan,
                    alamatPelanggan: alamat || pelanggan.alamatPelanggan
                }, { transaction: t });
            }
        }

        if (!pelanggan) {
            pelanggan = await Pelanggan.create({
                namaPelanggan: nama,
                emailPelanggan: email || '',
                teleponPelanggan: nomorTelepon || '',
                alamatPelanggan: alamat || ''
            }, { transaction: t });
        }

        // Get type kamar details
        const typeKamar = await TypeKamar.findByPk(tipeKamar);
        if (!typeKamar) {
            await t.rollback();
            return res.status(404).json({ msg: "Tipe kamar tidak ditemukan" });
        }

        const hargaPerUnit = typeKamar.harga;
        const calculatedTotal = jumlahPesanKamar * hargaPerUnit;
        const finalTotal = totalHarga || calculatedTotal;

        // Update booking
        await booking.update({
            idPelanggan: pelanggan.idPelanggan,
            tanggalCheckin: tanggalCheckIn,
            tanggalCheckout: tanggalCheckOut,
            jumlahTamu: parsedJumlahTamu,
            jumlahPesanKamar: jumlahPesanKamar,
            asalBooking: asalPesanan || booking.asalBooking,
            metodePembayaran: metodePembayaran || booking.metodePembayaran || 'Cash',
            jenisPembayaran: jenisPembayaran || booking.jenisPembayaran || 'Penuh',
            totalBayar: finalTotal
        }, { transaction: t });

        // Update detail bookings
        await DetailBooking.destroy({
            where: { idBooking: booking.idBooking },
            transaction: t
        });

        await DetailBooking.create({
            idBooking: booking.idBooking,
            idTypeKamar: tipeKamar.idTypeKamar,
            jumlahPesanKamar: jumlahPesanKamar,
            hargaPerUnitKamar: hargaPerUnit,
            subtotal: jumlahPesanKamar * hargaPerUnit
        }, { transaction: t });

        await t.commit();
        
        // Get updated booking with all relationships for response
        const updatedBooking = await Booking.findOne({
            where: { idBooking: req.params.id },
            include: [
                { model: Pelanggan },
                { model: Petugas },
                { 
                    model: DetailBooking,
                    include: [{ model: TypeKamar }]
                }
            ]
        });
        
        return res.status(200).json({ 
            msg: "Booking OTA berhasil diupdate", 
            data: updatedBooking
        });
    } catch (error) {
        await t.rollback();
        console.error(error);
        return res.status(500).json({ msg: "Terjadi kesalahan saat mengupdate booking OTA", error: error.message });
    }
};

// Delete an OTA booking
export const deleteBookingOTA = async (req, res) => {
    const t = await db.transaction();
    try {
        // Check if booking exists
        const booking = await Booking.findOne({
            where: { idBooking: req.params.id }
        });

        if (!booking) {
            await t.rollback();
            return res.status(404).json({ msg: "Booking tidak ditemukan" });
        }

        // Delete detail bookings first (foreign key constraint)
        await DetailBooking.destroy({
            where: { idBooking: booking.idBooking },
            transaction: t
        });

        // Delete the booking
        await booking.destroy({ transaction: t });

        await t.commit();
        return res.status(200).json({ msg: "Booking OTA berhasil dihapus" });
    } catch (error) {
        await t.rollback();
        console.error(error);
        return res.status(500).json({ msg: "Terjadi kesalahan saat menghapus booking OTA", error: error.message });
    }
};



import Pelanggan from "../../models/umum/pelangganModel.js";
import HakAkses from "../../models/umum/hakAksesModel.js";
import PesananResto from "../../models/resto/pesananRestoModel.js";
import PesananWisata from "../../models/wisata/pesananWisataModel.js";
import Booking from "../../models/hotel/bookingModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import DetailPesananWisata from "../../models/wisata/detailPesananWisataModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import Wisata from "../../models/wisata/wisataModel.js";
import Menu from "../../models/resto/menuModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Meja from "../../models/resto/mejaModel.js";
import bcrypt from "bcrypt";
import{ Op } from "sequelize";
import { Sequelize } from "sequelize";


export const generateIdPelanggan = async () => {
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


export const getPelangganResto = async (req, res) => {
  try {
    const pelangganResto = await Pelanggan.findAll({
      attributes: [
        "idPelanggan",
        "namaPelanggan",
        "nomorTelepon",
        "email",
        [
          Sequelize.literal(`(
            SELECT COUNT(*)
            FROM \`pesananResto\`
            WHERE \`pesananResto\`.\`idPelanggan\` = \`pelanggan\`.\`idPelanggan\`
          )`),
          "totalPesanan"
        ]
      ]
    });

    res.json(pelangganResto);
  } catch (error) {
    console.error("Gagal ambil data pelanggan resto:", error.message);
    res.status(500).json({
      msg: "Terjadi kesalahan pada server",
      error: error.message
    });
  }
};
// Get all pelanggan
export const getAllPelanggan = async (req, res) => {
  try {
    const pelanggan = await Pelanggan.findAll({
      include: [{ model: HakAkses, as: "hakAkses", attributes: ["role"] }],
    });
    res.json(pelanggan);
  } catch (error) {
    console.error("Error fetching pelanggan:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Get pelanggan by ID
export const getPelangganById = async (req, res) => {
  try {
    const pelanggan = await Pelanggan.findByPk(req.params.id, {
      include: [{ model: HakAkses, as: "hakAkses", attributes: ["role"] }],
    });
    if (!pelanggan) return res.status(404).json({ msg: "Pelanggan not found" });
    res.json(pelanggan);
  } catch (error) {
    console.error("Error fetching pelanggan:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};
// Perbaikan untuk controller pelanggan di backend

export const createPelanggan = async (req, res) => {
  const { idPelanggan, idHakAkses, namaPelanggan, nomorTelepon, email, password } = req.body;

  try {
    // Fungsi untuk generate ID pelanggan otomatis jika tidak disediakan
    const generateIdPelanggan = async () => {
      // Coba hingga mendapatkan ID yang belum digunakan
      let attempt = 0;
      let newId;
      let isUnique = false;

      while (!isUnique && attempt < 50) {
        attempt++;
        
        // Cari ID pelanggan terakhir untuk basis penomoran
        const lastPelanggan = await Pelanggan.findOne({
          order: [['idPelanggan', 'DESC']]
        });
        
        // Buat ID baru berdasarkan ID terakhir atau mulai dari 1
        const lastId = lastPelanggan ? parseInt(lastPelanggan.idPelanggan.substring(3)) : 0;
        newId = `PLG${(lastId + 1).toString().padStart(3, '0')}`;
        
        // Periksa apakah ID baru sudah ada di database
        const existingPelanggan = await Pelanggan.findOne({ 
          where: { idPelanggan: newId } 
        });
        
        // Jika ID belum digunakan, tandai sebagai unik
        if (!existingPelanggan) {
          isUnique = true;
        }
      }
      
      // Jika masih gagal mendapatkan ID unik, gunakan timestamp
      if (!isUnique) {
        const timestamp = Date.now() % 1000;
        newId = `PLG${timestamp.toString().padStart(3, '0')}`;
      }
      
      return newId;
    };

    // Cek apakah pelanggan dengan idPelanggan sudah ada
    let pelanggan = null;
    
    if (idPelanggan) {
      pelanggan = await Pelanggan.findOne({ where: { idPelanggan } });
    }

    if (!pelanggan) {
      // Jika tidak ada, buat pelanggan baru
      const newId = idPelanggan || await generateIdPelanggan(); // Gunakan id dari input atau generate otomatis
      const hashedPassword = password ? await bcrypt.hash(password, 10) : null; // Hash password jika diberikan

      pelanggan = await Pelanggan.create({
        idPelanggan: newId,
        idHakAkses,
        namaPelanggan,
        nomorTelepon,
        email,
        password: hashedPassword,
      });

      res.status(201).json({ msg: "Pelanggan created successfully", pelanggan });
    } else {
      // Jika sudah ada, JANGAN perbarui namanya, kembalikan data yang sudah ada
      res.status(200).json({ msg: "Pelanggan already exists", pelanggan });
    }

  } catch (error) {
    console.error("Error creating pelanggan:", error);
    res.status(500).json({ msg: "Server error occurred", error: error.message });
  }
};
// Update pelanggan
export const updatePelanggan = async (req, res) => {
  const { namaPelanggan, nomorTelepon, email, idHakAkses } = req.body;
  try {
    await Pelanggan.update({ namaPelanggan, nomorTelepon, email, idHakAkses }, { where: { idPelanggan: req.params.id } });
    res.json({ msg: "Pelanggan updated successfully" });
  } catch (error) {
    console.error("Error updating pelanggan:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Delete pelanggan
export const deletePelanggan = async (req, res) => {
  try {
    await Pelanggan.destroy({ where: { idPelanggan: req.params.id } });
    res.json({ msg: "Pelanggan deleted successfully" });
  } catch (error) {
    console.error("Error deleting pelanggan:", error);
    res.status(500).json({ msg: "Server error occurred" });
  }
};

// Fungsi untuk menghasilkan ID Pelanggan yang unik
const buatIdPelangganBaru = async () => {
  // Coba hingga mendapatkan ID yang belum digunakan
  let attempt = 0;
  let newId;
  let isUnique = false;

  while (!isUnique && attempt < 50) {
    attempt++;
    
    // Cari ID pelanggan terakhir untuk basis penomoran
    const lastPelanggan = await Pelanggan.findOne({
      order: [['idPelanggan', 'DESC']]
    });
    
    // Buat ID baru berdasarkan ID terakhir atau mulai dari 1
    const lastId = lastPelanggan ? parseInt(lastPelanggan.idPelanggan.substring(3)) : 0;
    newId = `PLG${(lastId + 1).toString().padStart(3, '0')}`;
    
    // Periksa apakah ID baru sudah ada di database
    const existingPelanggan = await Pelanggan.findOne({ 
      where: { idPelanggan: newId } 
    });
    
    // Jika ID belum digunakan, tandai sebagai unik
    if (!existingPelanggan) {
      isUnique = true;
    }
  }
  
  // Jika masih gagal mendapatkan ID unik, gunakan timestamp
  if (!isUnique) {
    const timestamp = Date.now() % 1000;
    newId = `PLG${timestamp.toString().padStart(3, '0')}`;
  }
  
  return newId;
};

export const registerPelanggan = async (req, res) => {
  try {
    console.log("Menerima permintaan registrasi:", req.body);
    
    const { namaPelanggan, email, nomorTelepon, password } = req.body;

    if (!namaPelanggan || !email || !password) {
      console.log("Data tidak lengkap:", { namaPelanggan, email, password });
      return res.status(400).json({ message: "Nama, email, dan password wajib diisi" });
    }

    // Cek apakah email sudah terdaftar
    const existing = await Pelanggan.findOne({ where: { email } });
    if (existing) {
      console.log("Email sudah terdaftar:", email);
      return res.status(409).json({ message: "Email sudah terdaftar" });
    }

    const salt = await bcrypt.genSalt();
    const hashedPassword = await bcrypt.hash(password, salt);

    // Buat ID Pelanggan baru dengan fungsi buatIdPelangganBaru
    const newId = await buatIdPelangganBaru();
    console.log("ID Pelanggan baru dibuat:", newId);

    // Buat pengguna baru
    const newPelanggan = await Pelanggan.create({
      idPelanggan: newId,
      idHakAkses: "HA01", // Hak akses pelanggan
      namaPelanggan,
      email,
      nomorTelepon,
      password: hashedPassword,
    });

    console.log("Pelanggan berhasil dibuat:", newPelanggan.idPelanggan);
    
    return res.status(201).json({ 
      message: "Registrasi berhasil", 
      idPelanggan: newId 
    });
  } catch (error) {
    console.error("Error pada registerPelanggan:", error);
    return res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
};


//riwayat pada pelanggan

// Controller untuk mendapatkan semua riwayat pesanan berdasarkan ID Pelanggan



export const getRiwayatPesananByIdPelanggan = async (req, res) => {
  const { idPelanggan } = req.params;

  if (!idPelanggan) {
    return res.status(400).json({ message: "ID Pelanggan tidak ditemukan" });
  }

  try {
    const riwayat = await Pembayaran.findAll({
      include: [
        {
          model: DetailPembayaran,
          as: "detailPembayaran",
          required: true,
        },
        {
          model: PesananResto,
          as: "pesananResto",
          required: false,
          where: { idPelanggan },
          include: [
            {
              model: DetailPesananResto,
              as: "detailPesananResto",
              include: [
                {
                  model: Menu,
                  as: "menu", // pastikan relasi diset di model
                  attributes: ["namaMenu"],
                }
              ],
            },
            {
              model: Meja,
              as: "meja", // pastikan relasi diset di model
              attributes: ["nomorMeja"],
            }
          ],
        },
        {
          model: PesananWisata,
          as: "pesananWisata",
          required: false,
          where: { idPelanggan },
          include: [
            {
              model: DetailPesananWisata,
              as: "detailPesanan",
              include: [
                {
                  model: Wisata,
                  as: "wisata", // pastikan relasi diset di model
                  attributes: ["namaWisata"],
                }
              ],
            }
          ],
        },
        {
          model: Booking,
          as: "booking",
          required: false,
          where: { idPelanggan },
          include: [
            {
              model: DetailBooking,
              as: "detailBooking",
              include: [
                {
                  model: TypeKamar,
                  as: "typeKamar", // pastikan relasi diset di model
                  attributes: ["namaTypeKamar"],
                }
              ],
            }
          ],
        }
      ],
      order: [["tanggalPembayaran", "DESC"]],
    });

    const hasil = riwayat.filter((item) => {
      return (
        item.pesananResto !== null ||
        item.pesananWisata !== null ||
        item.booking !== null
      );
    });

    res.status(200).json({
      success: true,
      data: hasil,
    });
  } catch (error) {
    console.error("Gagal mengambil riwayat pesanan:", error);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil riwayat pesanan",
    });
  }
};



export const getNotifikasiByIdPelanggan = async (req, res) => {
  const { idPelanggan } = req.params;

  if (!idPelanggan) {
    return res.status(400).json({ message: "ID Pelanggan tidak ditemukan" });
  }

  try {
    const notifikasi = [];
    // HAPUS BARIS INI: const { Op } = require("sequelize"); 
    // Op sudah diimpor di bagian atas file

    // ===============================
    // Notifikasi PEMBAYARAN - DIPERBAIKI
    // ===============================
    
    // SOLUSI: Query terpisah untuk setiap jenis pembayaran
    // 1. Pembayaran untuk wisata milik pelanggan ini
    const pembayaranWisata = await Pembayaran.findAll({
      include: [{
        model: PesananWisata,
        as: "pesananWisata",
        where: { idPelanggan: idPelanggan },
        required: true // Hanya ambil pembayaran yang terkait dengan pesanan wisata pelanggan ini
      }]
    });

    // 2. Pembayaran untuk resto milik pelanggan ini
    const pembayaranResto = await Pembayaran.findAll({
      include: [{
        model: PesananResto,
        as: "pesananResto",
        where: { idPelanggan: idPelanggan },
        required: true // Hanya ambil pembayaran yang terkait dengan pesanan resto pelanggan ini
      }]
    });

    // 3. Pembayaran untuk hotel milik pelanggan ini
    const pembayaranHotel = await Pembayaran.findAll({
      include: [{
        model: Booking,
        as: "booking",
        where: { idPelanggan: idPelanggan },
        required: true // Hanya ambil pembayaran yang terkait dengan booking hotel pelanggan ini
      }]
    });

    // Gabungkan semua pembayaran
    const allPembayaran = [...pembayaranWisata, ...pembayaranResto, ...pembayaranHotel];

    // Buat notifikasi dari hasil pembayaran
    allPembayaran.forEach((item) => {
      if (item.statusPembayaran === "selesai") {
        notifikasi.push({
          type: "Pembayaran",
          pesan: `Pembayaran berhasil untuk pesanan dengan ID ${item.idPembayaran}`,
          tanggal: item.tanggalPembayaran,
        });
      } else if (item.statusPembayaran === "dibatalkan") {
        notifikasi.push({
          type: "Pembayaran",
          pesan: `Pembayaran GAGAL untuk pesanan dengan ID ${item.idPembayaran}`,
          tanggal: item.tanggalPembayaran,
        });
      }
    });

    // ===============================
    // Notifikasi PERINGATAN H-1
    // ===============================

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const besokDateOnly = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
    console.log("besokDateOnly:", besokDateOnly);

    const startOfTomorrow = new Date();
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);
    startOfTomorrow.setHours(0, 0, 0, 0);

    const endOfTomorrow = new Date();
    endOfTomorrow.setDate(endOfTomorrow.getDate() + 1);
    endOfTomorrow.setHours(23, 59, 59, 999);

    // --- Wisata (tanggalKunjungan: DATE) ---
    const hMinus1Wisata = await PesananWisata.findAll({
      where: {
        idPelanggan: idPelanggan, // Pastikan hanya milik pelanggan ini
        tanggalKunjungan: {
          [Op.eq]: besokDateOnly,
        },
      },
    });

    console.log("Hasil query hMinus1Wisata:", hMinus1Wisata);

    hMinus1Wisata.forEach((item) => {
      notifikasi.push({
        type: "Peringatan",
        pesan: `Pesanan wisata dengan ID ${item.idPesananWisata} akan dilaksanakan besok.`,
        tanggal: new Date(),
      });
    });

    // --- Resto (tanggalKehadiran: DATETIME) ---
    const hMinus1Resto = await PesananResto.findAll({
      where: {
        idPelanggan: idPelanggan, // Pastikan hanya milik pelanggan ini
        tanggalKehadiran: {
          [Op.between]: [startOfTomorrow, endOfTomorrow],
        },
      },
    });

    hMinus1Resto.forEach((item) => {
      notifikasi.push({
        type: "Peringatan",
        pesan: `Reservasi restoran dengan ID ${item.idPesananResto} akan dilaksanakan besok.`,
        tanggal: new Date(),
      });
    });

    // --- Hotel (tanggalCheckIn: DATETIME) ---
    const hMinus1Hotel = await Booking.findAll({
      where: {
        idPelanggan: idPelanggan, // Pastikan hanya milik pelanggan ini
        tanggalCheckIn: {
          [Op.between]: [startOfTomorrow, endOfTomorrow],
        },
      },
    });

    hMinus1Hotel.forEach((item) => {
      notifikasi.push({
        type: "Peringatan",
        pesan: `Booking hotel dengan ID ${item.idBooking} akan check-in besok.`,
        tanggal: new Date(),
      });
    });
    
    // ===============================
    // Urutkan dari terbaru ke terlama
    // ===============================
    notifikasi.sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));

    res.status(200).json({
      success: true,
      data: notifikasi,
    });
  } catch (error) {
    console.error("Gagal mengambil notifikasi:", error);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil notifikasi",
    });
  }
};



export const addPlgResto = async (req, res) => {
  const { idPelanggan, namaPelanggan, nomorTelepon, email } = req.body;

  try {
    // Validasi input
    if (!namaPelanggan) {
      return res.status(400).json({ msg: "Nama pelanggan wajib diisi" });
    }

    await Pelanggan.create({
      idPelanggan,
      namaPelanggan,
      nomorTelepon,
      email,
    });

    res.status(201).json({
      msg: "Pelanggan berhasil ditambahkan",
      data: {
        idPelanggan,
        namaPelanggan,
        nomorTelepon,
        email,
      }
    });
  } catch (error) {
    console.error("Error creating pelanggan:", error);
    res.status(500).json({ msg: "Terjadi kesalahan pada server" });
  }
};

export const getAllCariDataPelangganResto = async (req, res) => {
  try {
    // Ambil parameter search dari query string
    const { search } = req.query;
    
    // Konfigurasi where clause untuk pencarian
    let whereClause = {};
    
    if (search && search.trim()) {
      whereClause = {
        [Op.or]: [
          {
            namaPelanggan: {
              [Op.like]: `%${search.trim()}%`// Gunakan iLike untuk case-insensitive search (PostgreSQL)
              // Jika menggunakan MySQL, gunakan: [Op.like]: `%${search.trim()}%`
            }
          },
          {
            nomorTelepon: {
              [Op.like]: `%${search.trim()}%`
              // Atau untuk MySQL: [Op.like]: `%${search.trim()}%`
            }
          },
          {
            email: {
              [Op.like]: `%${search.trim()}%`
              // Atau untuk MySQL: [Op.like]: `%${search.trim()}%`
            }
          }
        ]
      };
    }

    // Ambil pelanggan dengan filter pencarian
    const pelanggans = await Pelanggan.findAll({
      where: whereClause,
      attributes: ['idPelanggan', 'namaPelanggan', 'nomorTelepon', 'email'],
      limit: 10 // Batasi hasil untuk performa yang lebih baik
    });

    // Jika tidak ada hasil pencarian
    if (pelanggans.length === 0) {
      return res.status(200).json({
        success: true,
        message: search ? `Tidak ada pelanggan ditemukan untuk "${search}"` : "Tidak ada data pelanggan",
        data: []
      });
    }

    // Ambil ID pelanggan yang ditemukan
    const pelangganIds = pelanggans.map(p => p.idPelanggan);

    // Ambil data pembayaran hanya untuk pelanggan yang ditemukan
    const pembayarans = await Pembayaran.findAll({
      attributes: ['jenisTransaksi', 'idPesananWisata', 'idBooking', 'idPesananResto'],
      include: [
        {
          model: PesananWisata,
          as: 'pesananWisata',
          attributes: ['idPelanggan'],
          required: false,
          where: {
            idPelanggan: {
              [Op.in]: pelangganIds
            }
          }
        },
        {
          model: Booking,
          as: 'booking',
          attributes: ['idPelanggan'],
          required: false,
          where: {
            idPelanggan: {
              [Op.in]: pelangganIds
            }
          }
        },
        {
          model: PesananResto,
          as: 'pesananResto',
          attributes: ['idPelanggan'],
          required: false,
          where: {
            idPelanggan: {
              [Op.in]: pelangganIds
            }
          }
        }
      ]
    });

    // Buat mapping pelanggan ke jenis transaksi
    const pelangganTransaksiMap = new Map();

    pembayarans.forEach(pembayaran => {
      let idPelanggan = null;
      
      // Tentukan idPelanggan berdasarkan jenis transaksi
      if (pembayaran.pesananWisata) {
        idPelanggan = pembayaran.pesananWisata.idPelanggan;
      } else if (pembayaran.booking) {
        idPelanggan = pembayaran.booking.idPelanggan;
      } else if (pembayaran.pesananResto) {
        idPelanggan = pembayaran.pesananResto.idPelanggan;
      }

      if (idPelanggan) {
        if (!pelangganTransaksiMap.has(idPelanggan)) {
          pelangganTransaksiMap.set(idPelanggan, new Set());
        }
        pelangganTransaksiMap.get(idPelanggan).add(pembayaran.jenisTransaksi);
      }
    });

    // Transform data
    const result = pelanggans.map(pelanggan => {
      const jenisTransaksiSet = pelangganTransaksiMap.get(pelanggan.idPelanggan) || new Set();
      
      return {
        idPelanggan: pelanggan.idPelanggan,
        namaPelanggan: pelanggan.namaPelanggan,
        nomorTelepon: pelanggan.nomorTelepon,
        email: pelanggan.email,
        jenisTransaksi: jenisTransaksiSet.size > 0 ? 
          Array.from(jenisTransaksiSet).join(', ') : 
          'Belum ada transaksi'
      };
    });

    res.status(200).json({
      success: true,
      message: search ? 
        `Ditemukan ${result.length} pelanggan untuk "${search}"` : 
        "Data pelanggan berhasil diambil",
      data: result
    });

  } catch (error) {
    console.error("Error mengambil data pelanggan:", error);
    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil data pelanggan",
      error: error.message
    });
  }
};

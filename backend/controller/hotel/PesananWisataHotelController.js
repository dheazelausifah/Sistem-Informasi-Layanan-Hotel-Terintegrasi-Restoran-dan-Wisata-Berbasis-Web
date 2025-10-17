import PesananWisata from "../../models/wisata/pesananWisataModel.js";
import DetailPesananWisata from "../../models/wisata/detailPesananWisataModel.js";
import Wisata from "../../models/wisata/wisataModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import db from "../../config/database.js";

// Generate ID for Pelanggan automatically (PLGxxx)
const membuatIdPelanggan = async () => {
  const lastPelanggan = await Pelanggan.findOne({
    order: [['idPelanggan', 'DESC']],
  });
  const lastId = lastPelanggan ? parseInt(lastPelanggan.idPelanggan.substring(3)) : 0;
  const newId = `PLG${(lastId + 1).toString().padStart(3, '0')}`;
  return newId;
};

// Generate ID for Petugas automatically (PTGxxx)
const generateIdPetugas = async () => {
  const lastPetugas = await Petugas.findOne({
    order: [['idPetugas', 'DESC']],
  });
  const lastId = lastPetugas ? parseInt(lastPetugas.idPetugas.substring(3)) : 0;
  const newId = `PTG${(lastId + 1).toString().padStart(3, '0')}`;
  return newId;
};

// Generate unique ID for DetailPesananWisata with DWLH-TAHUNBULANTANGGALJAM format
const membuatIdDetailPesanan = (index = 0) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const day = now.getDate().toString().padStart(2, '0');
  const hour = now.getHours().toString().padStart(2, '0');
  const minute = now.getMinutes().toString().padStart(2, '0');
  const second = now.getSeconds().toString().padStart(2, '0');
  
  // Format: DWLH-TAHUNBULANTANGGALJAM + index untuk multiple items
  const baseId = `DWLH-${year}${month}${day}${hour}${minute}${second}`;
  
  // Jika ada multiple items, tambahkan suffix
  if (index > 0) {
    return `${baseId}-${(index + 1).toString().padStart(2, '0')}`;
  }
  
  return baseId;
};

// Create Pesanan Wisata (Order with details)
export const createPesananWisatabyHotel = async (req, res) => {
  const t = await db.transaction(); // Start transaction

  try {
    const {
      idPesananWisata, // ID sudah dibuat di frontend
      namaPelanggan, // Nama pelanggan dari frontend
      idPetugas,
      detailPesanan,
      tanggalPesan,
      tanggalKunjungan,
      jamMulaiKunjungan,
      jamSelesaiKunjungan,
      totalTiketKeseluruhan,
      totalBayar,
      jenisPesanan // Ini akan selalu 'hotel' dari frontend
    } = req.body;

    // Validate jenisPesanan - ensure it matches ENUM values exactly
    const validJenisPesanan = ['loket', 'reservasi', 'hotel'];
    const normalizedJenisPesanan = jenisPesanan ? jenisPesanan.toLowerCase().trim() : 'hotel';
   
    if (!validJenisPesanan.includes(normalizedJenisPesanan)) {
      return res.status(400).json({
        msg: `Invalid jenisPesanan. Must be one of: ${validJenisPesanan.join(', ')}`,
        received: jenisPesanan
      });
    }

    // Validate required fields
    if (!idPesananWisata || !tanggalPesan || !tanggalKunjungan || !namaPelanggan) {
      return res.status(400).json({
        msg: "Missing required fields: idPesananWisata, tanggalPesan, tanggalKunjungan, namaPelanggan"
      });
    }

    // Generate new pelanggan ID and create pelanggan first
    const newPelangganId = await membuatIdPelanggan();
   
    // Create pelanggan with just nama (other fields can be null/default)
    await Pelanggan.create({
      idPelanggan: newPelangganId,
      namaPelanggan: namaPelanggan,
      emailPelanggan: null, // Allow null
      noTelpPelanggan: null, // Allow null
      alamatPelanggan: null // Allow null
    }, { transaction: t });

    // Generate petugas ID if not provided (or use existing one)
    const petugasId = idPetugas || 'PTG001'; // Use default petugas ID or generate new one

    // Verify petugas exists, if not create default one
    let existingPetugas = await Petugas.findByPk(petugasId);
    if (!existingPetugas) {
      // Create default petugas if doesn't exist
      await Petugas.create({
        idPetugas: petugasId,
        namaPetugas: 'Petugas Default',
        emailPetugas: 'petugas@default.com',
        noTelpPetugas: '0000000000',
        alamatPetugas: 'Alamat Default'
      }, { transaction: t });
    }

    // Format time fields properly (ensure they are in HH:mm:ss format)
    const formatTime = (time) => {
      if (!time) return null;
      // If time is in HH:mm format, add :00 for seconds
      if (time.length === 5 && time.includes(':')) {
        return `${time}:00`;
      }
      return time;
    };

    // Create Pesanan Wisata dengan jenis pesanan yang benar
    const pesanan = await PesananWisata.create({
      idPesananWisata,
      idPelanggan: newPelangganId, // Use the newly created pelanggan ID
      idPetugas: petugasId,
      tanggalPesan,
      tanggalKunjungan,
      jamMulaiKunjungan: formatTime(jamMulaiKunjungan),
      jamSelesaiKunjungan: formatTime(jamSelesaiKunjungan),
      totalTiketKeseluruhan: parseInt(totalTiketKeseluruhan) || 0,
      totalBayar: parseInt(totalBayar) || 0,
      jenisPesanan: normalizedJenisPesanan, // Simpan sebagai 'hotel'
    }, { transaction: t });

    // Validate and create detail pesanan
    if (!detailPesanan || !Array.isArray(detailPesanan) || detailPesanan.length === 0) {
      await t.rollback();
      return res.status(400).json({ msg: "detailPesanan is required and must be a non-empty array" });
    }

    // Store created detail pesanan for response
    const createdDetailPesanan = [];

    // Tambah detail pesanan dengan ID unik per item berdasarkan format DWLH
    for (let i = 0; i < detailPesanan.length; i++) {
      const item = detailPesanan[i];
      const uniqueDetailId = membuatIdDetailPesanan(i);

      // Validate required fields for detail
      if (!item.idWisata || !item.hargaPertiket || !item.jumlahTiket) {
        await t.rollback();
        return res.status(400).json({
          msg: `Missing required fields in detailPesanan[${i}]: idWisata, hargaPertiket, jumlahTiket`
        });
      }

      // Get wisata data to include nama wisata in response
      const wisataData = await Wisata.findByPk(item.idWisata);
      
      const detailData = {
        idDetailPesanan: uniqueDetailId,
        idPesananWisata: pesanan.idPesananWisata,
        idWisata: item.idWisata,
        hargaPertiket: parseInt(item.hargaPertiket) || 0,
        VerifyTiket: item.VerifyTiket || false,
        jumlahTiket: parseInt(item.jumlahTiket) || 0,
        subtotalBayar: parseInt(item.subtotalBayar) || 0,
      };

      await DetailPesananWisata.create(detailData, { transaction: t });

      // Add to response data with wisata info
      createdDetailPesanan.push({
        ...detailData,
        namaWisata: wisataData ? wisataData.namaWisata : item.namaWisata || `Wisata ${item.idWisata}`,
        jenisWisata: wisataData ? wisataData.jenisWisata : item.jenisWisata || 'Wisata'
      });
    }

    await t.commit();
    res.status(201).json({
      msg: "Pelanggan dan Pesanan Wisata berhasil dibuat",
      data: {
        pelanggan: { idPelanggan: newPelangganId, namaPelanggan },
        pesanan,
        detailPesanan: createdDetailPesanan // Return detail with wisata info
      },
    });
  } catch (error) {
    await t.rollback();
    console.error('Error in createPesananWisatabyHotel:', error);
    res.status(500).json({
      msg: "Terjadi kesalahan saat membuat pesanan wisata",
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Mengambil Semua PesananWisata
export const getAllPesananWisatabyHotel = async (req, res) => {
  try {
    const pesananWisatas = await PesananWisata.findAll({
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
        },
        {
          model: Petugas,
          as: "petugas",
        },
        {
          model: DetailPesananWisata,
          as: "detailPesanan",
          include: [
            {
              model: Wisata,
              as: "wisata",
            },
          ],
        },
      ],
    });
    res.json(pesananWisatas);
  } catch (error) {
    console.error('Error in getAllPesananWisatabyHotel:', error);
    res.status(500).json({ msg: error.message });
  }
};

// Mengambil PesananWisata berdasarkan ID
export const getPesananWisataByIdHotel = async (req, res) => {
  try {
    const { id } = req.params;
    console.log("Fetching pesanan wisata with ID:", id);
    
    const pesananWisata = await PesananWisata.findOne({
      where: { idPesananWisata: id },
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ['idPelanggan', 'namaPelanggan', 'emailPelanggan', 'noTelpPelanggan']
        },
        {
          model: Petugas,
          as: "petugas",
          attributes: ['idPetugas', 'namaPetugas']
        },
        {
          model: DetailPesananWisata,
          as: "detailPesanan",
          attributes: ['idDetailPesanan', 'idWisata', 'hargaPertiket', 'VerifyTiket', 'jumlahTiket', 'subtotalBayar'],
          include: [
            {
              model: Wisata,
              as: "wisata",
              attributes: ['idWisata', 'namaWisata', 'jenisWisata', 'deskripsiWisata', 'hargaWisata']
            },
          ],
        },
      ],
    });

    if (!pesananWisata) {
      return res.status(404).json({ 
        msg: "Pesanan wisata tidak ditemukan",
        requestedId: id
      });
    }

    console.log("Pesanan wisata found:", JSON.stringify(pesananWisata, null, 2));

    res.json({
      msg: "Data pesanan wisata berhasil diambil",
      data: pesananWisata
    });
  } catch (error) {
    console.error('Error in getPesananWisataById:', error);
    res.status(500).json({ 
      msg: "Terjadi kesalahan saat mengambil data pesanan wisata",
      error: error.message 
    });
  }
};

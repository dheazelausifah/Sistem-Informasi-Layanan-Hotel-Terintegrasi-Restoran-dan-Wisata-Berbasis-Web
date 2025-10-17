import PesananWisata from "../../models/wisata/pesananWisataModel.js";
import DetailPesananWisata from "../../models/wisata/detailPesananWisataModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Wisata from "../../models/wisata/wisataModel.js";
import { Op, Sequelize } from "sequelize";

// Mendapatkan semua detail pesanan berdasarkan idPesananWisata
export const getDetailPesananByIdPesanan = async (req, res) => {
  try {
    const { idPesananWisata } = req.params;

    // Cek dulu apakah pesanan wisata ada
    const pesanan = await PesananWisata.findOne({
      where: { idPesananWisata: idPesananWisata },
      include: [
        {
          model: DetailPesananWisata,
          as: "detailPesanan",
          include: [
            {
              model: Wisata,
              as: "wisata",
              attributes: ["namaWisata", "hargaWisata", "jenisWisata"]
            }
          ]
        }
      ]
    });

    if (!pesanan) {
      return res.status(404).json({
        success: false,
        message: "Pesanan wisata tidak ditemukan"
      });
    }

    return res.status(200).json({
      success: true,
      data: pesanan
    });

  } catch (error) {
    console.error("Error getting detail pesanan by idPesananWisata:", error);
    return res.status(500).json({
      success: false,
      message: "Gagal mendapatkan data detail pesanan",
      error: error.message
    });
  }
};

// Mendapatkan detail pesanan berdasarkan kode tiket
export const getDetailPesananByKode = async (req, res) => {
  try {
    const { kode } = req.params;
    
    // First try to find by ID (if kode is actually an ID)
    let detail = await DetailPesananWisata.findOne({
      where: { idDetailPesanan: kode }
    });

    // If not found by ID, try to find by last digits of idDetailPesanan
    if (!detail) {
      // Find all detail pesanan
      const allDetails = await DetailPesananWisata.findAll();
      
      // Filter for any that end with the provided kode
      detail = allDetails.find(item => {
        // Convert ID to string and check if it ends with kode
        const idStr = String(item.idDetailPesanan);
        return idStr.endsWith(kode);
      });
    }

    if (!detail) {
      return res.status(404).json({
        success: false,
        message: "Kode tidak ditemukan"
      });
    }

    // Fetch the complete record with relationships
    const detailWithRelations = await DetailPesananWisata.findOne({
      where: { idDetailPesanan: detail.idDetailPesanan },
      include: [
        {
          model: Wisata,
          as: "wisata",
          attributes: ["namaWisata", "hargaWisata", "jenisWisata"] 
        },
        {
          model: PesananWisata,
          as: "pesananWisata",
          attributes: ["tanggalPesan"],
          include: [
            {
              model: Pelanggan,
              as: "pelanggan",
              attributes: ["namaPelanggan"] // 
            }
          ]
        }
      ]
    });

    return res.status(200).json({
      success: true,
      data: detailWithRelations
    });

  } catch (error) {
    console.error("Error getting detail pesanan by kode:", error);
    return res.status(500).json({
      success: false,
      message: "Gagal mendapatkan data detail pesanan",
      error: error.message
    });
  }
};

// Mendapatkan detail pesanan berdasarkan ID
export const getDetailPesananById = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Coba cari dengan ID yang persis sama terlebih dahulu
    let detailPesanan = await DetailPesananWisata.findOne({
      where: { idDetailPesanan: id },
      include: [
        {
          model: Wisata,
          as: "wisata",
          attributes: ["namaWisata", "hargaWisata", "jenisWisata"]
        },
        {
          model: PesananWisata,
          as: "pesananWisata",
          attributes: ["tanggalPesan"],
          include: [
            {
              model: Pelanggan,
              as: "pelanggan",
              attributes: ["namaPelanggan"]
            }
          ]
        }
      ]
    });
    
    // Jika tidak ditemukan, coba cari dengan ID parsial
    if (!detailPesanan) {
      detailPesanan = await DetailPesananWisata.findOne({
        where: {
          idDetailPesanan: { [Op.like]: `%${id}%` }
        },
        include: [
          {
            model: Wisata,
            as: "wisata",
            attributes: ["namaWisata", "hargaWisata", "jenisWisata"]
          },
          {
            model: PesananWisata,
            as: "pesananWisata",
            attributes: ["tanggalPesan"],
            include: [
              {
                model: Pelanggan,
                as: "pelanggan",
                attributes: ["namaPelanggan"]
              }
            ]
          }
        ]
      });
    }

    if (!detailPesanan) {
      return res.status(404).json({
        success: false,
        message: "Detail pesanan tidak ditemukan"
      });
    }

    return res.status(200).json({
      success: true,
      data: detailPesanan
    });

  } catch (error) {
    console.error("Error getting detail pesanan by id:", error);
    return res.status(500).json({
      success: false,
      message: "Gagal mendapatkan data detail pesanan",
      error: error.message
    });
  }
};

// Memperbarui jumlah VerifyTiket (verifikasi masuk wisata)
export const updateVerifyTiket = async (req, res) => {
  try {
    const { id } = req.params; // idDetailPesanan
    const { jumlahMasuk, tanggalVerifikasi } = req.body;

    // Validasi input jumlahMasuk
    const jumlahMasukInt = parseInt(jumlahMasuk);
    if (!jumlahMasukInt || isNaN(jumlahMasukInt) || jumlahMasukInt <= 0) {
      return res.status(400).json({
        success: false,
        message: "Jumlah pengunjung harus berupa angka positif",
      });
    }

    // Cari detail pesanan berdasarkan ID
    const detailPesanan = await DetailPesananWisata.findOne({
      where: { idDetailPesanan: id }
    });

    if (!detailPesanan) {
      return res.status(404).json({
        success: false,
        message: "Detail pesanan tidak ditemukan",
      });
    }

    const jumlahTiket = detailPesanan.jumlahTiket || 0;
    const currentVerifyTiket = detailPesanan.verifyTiket || 0;
    const sisaTiket = jumlahTiket - currentVerifyTiket;

    if (jumlahMasukInt > sisaTiket) {
      return res.status(400).json({
        success: false,
        message: `Jumlah pengunjung melebihi batas. Sisa tiket yang belum diverifikasi: ${sisaTiket}`,
      });
    }

    const newVerifyTiket = currentVerifyTiket + jumlahMasukInt;
    const newStatus = newVerifyTiket >= jumlahTiket ? "Selesai" : "Sebagian";

    // Update data verifikasi
    await DetailPesananWisata.update(
      {
        verifyTiket: newVerifyTiket,
        tanggalVerifikasi: tanggalVerifikasi || new Date(),
        status: newStatus,
        terakhirDiupdate: new Date(),
      },
      {
        where: { idDetailPesanan: id }
      }
    );

    // Ambil data terbaru untuk dikirim ke frontend
    const updatedDetail = await DetailPesananWisata.findOne({
      where: { idDetailPesanan: id },
      include: [
        {
          model: Wisata,
          as: "wisata",
          attributes: ["namaWisata", "hargaWisata", "jenisWisata"]
        },
        {
          model: PesananWisata,
          as: "pesananWisata",
          attributes: ["tanggalPesan"],
          include: [
            {
              model: Pelanggan,
              as: "pelanggan",
              attributes: ["namaPelanggan"]
            }
          ]
        }
      ]
    });

    return res.status(200).json({
      success: true,
      message: "Berhasil memperbarui data pengunjung",
      data: updatedDetail,
    });

  } catch (error) {
    console.error("Error updating verify tiket:", error);
    return res.status(500).json({
      success: false,
      message: "Gagal memperbarui data pengunjung",
      error: error.message,
    });
  }
};
// Mendapatkan semua pesanan wisata yang belum selesai diverifikasi (dengan filter tanggal)
export const getUnverifiedOrders = async (req, res) => {
  try {
    // Get date filter from query parameters
    const { date, wisata } = req.query;
    
    // Prepare the where clause for the PesananWisata model
    const pesananWisataWhere = {};
    
    // If date is provided, filter by date
    if (date) {
      // Create start and end date for the selected date
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      
      pesananWisataWhere.tanggalPesan = {
        [Op.between]: [startDate, endDate]
      };
    }
    
    const unverifiedOrders = await DetailPesananWisata.findAll({
      where: {
        [Op.or]: [
          { verifyTiket: null },
          {
            [Op.and]: [
              { jumlahTiket: { [Op.gt]: 0 } },
              { verifyTiket: { [Op.lt]: Sequelize.col("jumlahTiket") } }
            ]
          }
        ]
      },
      include: [
        {
          model: Wisata,
          as: "wisata",
          attributes: ["namaWisata", "hargaWisata", "jenisWisata"],
          where: wisata ? {
            namaWisata: {
              [Op.like]: `%${wisata}%`
            }
          } : undefined
        },
        {
          model: PesananWisata,
          as: "pesananWisata",
          where: Object.keys(pesananWisataWhere).length > 0 ? pesananWisataWhere : undefined,
          required: !!date, // Only require this join if date filter is applied
          attributes: ["tanggalPesan"],
          include: [
            {
              model: Pelanggan,
              as: "pelanggan",
              attributes: ["namaPelanggan"]
            }
          ]
        }
      ],
      order: [["createdAt", "DESC"]]
    });

    return res.status(200).json({
      success: true,
      count: unverifiedOrders.length,
      data: unverifiedOrders
    });
  } catch (error) {
    console.error("Error getting unverified orders:", error);
    return res.status(500).json({
      success: false,
      message: "Gagal mendapatkan data pesanan yang belum diverifikasi",
      error: error.message
    });
  }
};

// Menambahkan endpoint baru untuk pesanan yang sudah diverifikasi (sebagian/penuh)
export const getVerifiedOrders = async (req, res) => {
  try {
    console.log('Query params received:', req.query);
    const { date, verifiedDate, wisata } = req.query;

    // Base where condition for DetailPesananWisata
    const detailWhere = { verifyTiket: { [Op.gt]: 0 } };
    
    // Apply verifiedDate filter if it exists (untuk filter tanggal verifikasi)
    if (verifiedDate) {
      console.log('Filtering by verification date:', verifiedDate);
      const startVerified = new Date(verifiedDate);
      startVerified.setHours(0, 0, 0, 0);
      
      const endVerified = new Date(verifiedDate);
      endVerified.setHours(23, 59, 59, 999);
      
      detailWhere.tanggalVerifikasi = { 
        [Op.between]: [startVerified, endVerified] 
      };
    }

    // Create the basic query options
    const queryOptions = {
      where: detailWhere,
      include: [
        {
          model: Wisata,
          as: "wisata",
          attributes: ["namaWisata", "hargaWisata", "jenisWisata"],
          where: wisata ? {
            namaWisata: {
              [Op.like]: `%${wisata}%`
            }
          } : undefined
        },
        {
          model: PesananWisata,
          as: 'pesananWisata',
          attributes: ['idPesananWisata', 'tanggalPesan'],
          include: [
            {
              model: Pelanggan,
              as: 'pelanggan',
              attributes: ['namaPelanggan']
            }
          ]
        }
      ],
      order: [['tanggalVerifikasi', 'DESC']]
    };

    // If date filter exists, add it to the PesananWisata include
    if (date) {
      console.log('Filtering by order date:', date);
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      
      // Add where condition to PesananWisata include
      queryOptions.include[1].where = {
        tanggalPesan: { [Op.between]: [startDate, endDate] }
      };
      queryOptions.include[1].required = true; // Force INNER JOIN
    }

    console.log('Final query options:', JSON.stringify(queryOptions, null, 2));
    const verifiedOrders = await DetailPesananWisata.findAll(queryOptions);
    console.log(`Found ${verifiedOrders.length} verified orders`);

    return res.status(200).json({
      success: true,
      count: verifiedOrders.length,
      data: verifiedOrders
    });
  } catch (error) {
    console.error("Error getting verified orders:", error);
    return res.status(500).json({
      success: false,
      message: "Gagal mendapatkan data pesanan yang sudah diverifikasi",
      error: error.message
    });
  }
};
import { Op } from "sequelize";
import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import Meja from "../../models/resto/mejaModel.js";
import Menu from "../../models/resto/menuModel.js";
import HakAkses from "../../models/umum/hakAksesModel.js";
// get list order

export const getListOrderResto = async (req, res) => {
  try {
    const daftarPesanan = await PesananResto.findAll({
      where: {
        jenisPesanan: {
          [Op.in]: ['Dine in', 'Take away', 'Prasmanan']
        }
      },
      include: [
        { 
          model: Pelanggan, 
          as: "pelanggan",
          attributes: ["namaPelanggan", "nomorTelepon"]
        },
        { 
          model: Meja, 
          as: "meja",
          attributes: ["nomorMeja"]
        },
        {
          model: Pembayaran,
          // Ambil SEMUA pembayaran untuk filtering di JavaScript
          where: { 
            [Op.or]: [
              { jenisTransaksi: { [Op.is]: null } }, // Pesanan yang belum ada pembayaran
              { jenisTransaksi: "resto" }, // Pembayaran resto
              { jenisTransaksi: "layanan tambahan" } // Pembayaran layanan tambahan
            ]
          },
          required: false, // LEFT JOIN
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              attributes: ["nominalBayar"]
            }
          ]
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          where: { 
            statusMakanan: { [Op.ne]: "selesai" } 
          },
          attributes: ["jumlahItemPesan", "hargaPermenu", "catatanPesanan"]
        }
      ],
      order: [["tanggalPesanResto", "DESC"]],
    });

    // 🔧 PERBAIKAN: Filter yang lebih ketat untuk exclude pesanan yang sudah selesai
    const pesananPending = daftarPesanan.filter(pesanan => {
      const pembayaran = pesanan.pembayarans?.[0];
      
      // Jika tidak ada pembayaran, berarti pesanan baru (pending) - TAMPILKAN
      if (!pembayaran) {
        return true;
      }
      
      const statusPembayaran = pembayaran.statusPembayaran?.toLowerCase();
      const jenisTransaksi = pembayaran.jenisTransaksi?.toLowerCase();
      
      // 🔧 LOGIKA BARU: Exclude pesanan berdasarkan kombinasi jenisTransaksi dan statusPembayaran
      
      // 1. Jika jenisTransaksi = "layanan tambahan" DAN statusPembayaran = "selesai" → JANGAN TAMPILKAN
      if (jenisTransaksi === "layanan tambahan" && statusPembayaran === "selesai") {
        return false;
      }
      
      // 2. Jika jenisPesanan = "Dine in" atau "Take away" DAN statusPembayaran = "selesai" → JANGAN TAMPILKAN
      const jenisPesanan = pesanan.jenisPesanan?.toLowerCase();
      if ((jenisPesanan === "dine in" || jenisPesanan === "take away") && statusPembayaran === "selesai") {
        return false;
      }
      
      // 3. Jika jenisTransaksi = "resto" DAN statusPembayaran = "selesai" → JANGAN TAMPILKAN
      if (jenisTransaksi === "resto" && statusPembayaran === "selesai") {
        return false;
      }
      
      // 4. HANYA tampilkan yang status "pending" atau "proses"
      return statusPembayaran === "pending";
    });

    const hasil = pesananPending.map((pesanan, index) => {
      const pembayaran = pesanan.pembayarans?.[0];
      const detailBayar = pembayaran?.detailPembayaran?.[0];
      
      return {
        no: index + 1,
        idPesanan: pesanan.idPesananResto,
        tanggal: pesanan.tanggalPesanResto,
        tanggalKehadiran: pesanan.tanggalKehadiran,
        namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
        nomorTelepon: pesanan.pelanggan?.nomorTelepon || "-",
        jenisPesanan: pesanan.jenisPesanan,
        nomorMeja: pesanan.meja?.nomorMeja || "-",
        qty: pesanan.jumlahPesan,
        totalHarga: pesanan.totalBayar,
        statusPembayaran: pembayaran?.statusPembayaran || "pending",
        jenisTransaksi: pembayaran?.jenisTransaksi || "resto", // Tambahkan info jenisTransaksi
        nominalBayar: parseFloat(detailBayar?.nominalBayar || 0),
        detailMenu: pesanan.detailPesananResto?.map(detail => ({
          namaMenu: detail.namaMenu,
          jumlahItemPesan: detail.jumlahItemPesan,
          hargaPermenu: detail.hargaPermenu,
          catatanPesanan: detail.catatanPesanan || ""
        })) || []
      };
    });

    res.json(hasil);
  } catch (error) {
    console.error("Error in getListOrderResto:", error);
    res.status(500).json({
      message: "Gagal mengambil daftar pesanan",
      error: error.message
    });
  }
};
  // by id get lis

  export const getListOrderRestoById = async (req, res) => {
    const { id } = req.params;
    try {
      const pesanan = await PesananResto.findOne({
        where: { idPesananResto: id },
        include: [
          { model: Pelanggan, as: "pelanggan" },
          { model: Meja, as: "meja" },
          {
            model: Pembayaran,
            where: { jenisTransaksi: "resto" },
            required: false
          },
          {
            model: DetailPesananResto,
            as: "detailPesananResto",
            include: ["menu"]
          }
        ]
      });
  
      if (!pesanan) {
        return res.status(404).json({ message: "Pesanan tidak ditemukan" });
      }
  
      const pembayaran = pesanan.pembayarans[0];
  
      const detail = pesanan.detailPesananResto.map((item) => ({
        namaMenu: item.menu?.namaMenu || "-",
        jumlahItemPesan: item.jumlahItemPesan,
        hargaPermenu: item.hargaPermenu,
        subtotalBayar: item.subtotalBayar,
        catatanPesanan: item.catatanPesanan,
        statusMakanan: item.statusMakanan
      }));
  
      const result = {
        idPesanan: pesanan.idPesananResto,
        tanggal: pesanan.tanggalPesanResto,
        tanggalKehadiran: pesanan.tanggalKehadiran,
        namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
        nomorTelepon: pesanan.pelanggan?.nomorTelepon || "-",
        jenisPesanan: pesanan.jenisPesanan,
        nomorMeja: pesanan.meja?.nomorMeja || "-",
        jumlahPesanan: pesanan.jumlahPesan,
        totalHarga: pesanan.totalBayar,
        statusPembayaran: pembayaran?.statusPembayaran || "pending",
        detailMenu: detail
      };
  
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Gagal mengambil detail pesanan", error: error.message });
    }
  };

export const getListPaidTourismHotelOrders = async (req, res) => {
  try {
    // Define the allowed service types
    const allowedJenisPesanan = [
      'layanan wisata (Take away)',
      'layanan wisata (Dine in)',
      'layanan hotel (Room service)',
      'layanan hotel (Dine in)'
    ];

    // Create the where clause
    const whereClause = {
      jenisPesanan: {
        [Op.in]: allowedJenisPesanan
      }
    };

    // Find all orders with specified conditions
    const pesanan = await PesananResto.findAll({
      where: whereClause,
      include: [
        { model: Pelanggan, as: "pelanggan" },
        { model: Meja, as: "meja" },
        {
          model: Pembayaran,
          where: { 
            jenisTransaksi: "resto",
            statusPembayaran: "selesai" // Only include paid orders
          },
          required: true // Ensure only paid orders are returned
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: ["menu"]
        }
      ],
      order: [['tanggalPesanResto', 'ASC']] // Sort by order date
    });

    // Map the results to format the response
    const result = pesanan.map(order => {
      const detail = order.detailPesananResto.map((item) => ({
        namaMenu: item.menu?.namaMenu || "-",
        jumlahItemPesan: item.jumlahItemPesan,
        hargaPermenu: item.hargaPermenu,
        subtotalBayar: item.subtotalBayar,
        catatanPesanan: item.catatanPesanan,
        statusMakanan: item.statusMakanan
      }));

      return {
        idPesanan: order.idPesananResto,
        tanggal: order.tanggalPesanResto,
        tanggalKehadiran: order.tanggalKehadiran,
        namaPelanggan: order.pelanggan?.namaPelanggan || "-",
        nomorTelepon: order.pelanggan?.nomorTelepon || "-",
        jenisPesanan: order.jenisPesanan,
        nomorMeja: order.meja?.nomorMeja || "-",
        jumlahPesanan: order.jumlahPesan,
        totalHarga: order.totalBayar,
        statusPembayaran: order.pembayarans[0]?.statusPembayaran || "pending",
        detailMenu: detail
      };
    });

    res.json({
      status: "success",
      message: "Data pesanan berhasil diambil",
      data: result
    });
  } catch (error) {
    res.status(500).json({ 
      status: "error", 
      message: "Gagal mengambil data pesanan", 
      error: error.message 
    });
  }
};

// Controller to get specific order by ID (only tourism and hotel services that are paid)
export const getPaidTourismHotelOrderById = async (req, res) => {
  const { idPesanan } = req.params;
  
  // Validate if ID is provided
  if (!idPesanan) {
    return res.status(400).json({ 
      status: "error", 
      message: "ID Pesanan tidak diberikan" 
    });
  }
  
  try {
    // Define the allowed service types
    const allowedJenisPesanan = [
      'layanan wisata (Take away)',
      'layanan wisata (Dine in)',
      'layanan hotel (Room service)',
      'layanan hotel (Dine in)'
    ];

    // Log the ID for debugging
    console.log("Searching for order with ID:", idPesanan);

    const pesanan = await PesananResto.findOne({
      where: { 
        idPesananResto: idPesanan,
        jenisPesanan: {
          [Op.in]: allowedJenisPesanan
        }
      },
      include: [
        { model: Pelanggan, as: "pelanggan" },
        { model: Meja, as: "meja" },
        {
          model: Pembayaran,
          where: { 
            jenisTransaksi: "resto",
            statusPembayaran: "selesai" // Only include paid orders
          },
          required: true // Ensure only paid orders are returned
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: ["menu"]
        }
      ]
    });

    if (!pesanan) {
      return res.status(404).json({ 
        status: "error", 
        message: "Pesanan tidak ditemukan atau belum dibayar" 
      });
    }

    const detail = pesanan.detailPesananResto.map((item) => ({
      namaMenu: item.menu?.namaMenu || "-",
      jumlahItemPesan: item.jumlahItemPesan,
      hargaPermenu: item.hargaPermenu,
      subtotalBayar: item.subtotalBayar,
      catatanPesanan: item.catatanPesanan,
      statusMakanan: item.statusMakanan
    }));

    const result = {
      idPesanan: pesanan.idPesananResto,
      tanggal: pesanan.tanggalPesanResto,
      tanggalKehadiran: pesanan.tanggalKehadiran,
      namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
      nomorTelepon: pesanan.pelanggan?.nomorTelepon || "-",
      jenisPesanan: pesanan.jenisPesanan,
      nomorMeja: pesanan.meja?.nomorMeja || "-",
      jumlahPesanan: pesanan.jumlahPesan,
      totalHarga: pesanan.totalBayar,
      statusPembayaran: pesanan.pembayarans[0]?.statusPembayaran || "pending",
      detailMenu: detail
    };

    res.json({
      status: "success",
      message: "Data pesanan berhasil diambil",
      data: result
    });
  } catch (error) {
    res.status(500).json({ 
      status: "error", 
      message: "Gagal mengambil detail pesanan", 
      error: error.message 
    });
  }
};
  // Controller to fetch receipt data for restaurant orders
export const getStrukPembayaranResto = async (req, res) => {
  try {
    const { idPesanan } = req.params;
    
    // Find the main order with all necessary relations
    const pesanan = await PesananResto.findOne({
      where: { idPesananResto: idPesanan },
      include: [
        {
          model: Pelanggan,
          as: 'pelanggan',
          attributes: ['idPelanggan', 'namaPelanggan']
        },
        {
          model: Petugas,
          as: 'petugas',
          attributes: ['idPetugas', 'namaPetugas', 'idHakAkses'],
          where: { idHakAkses: 'HA07' }
        },
        {
          model: Meja,
          as: 'meja',
          attributes: ['idMeja', 'nomorMeja']
        },
        {
          model: DetailPesananResto,
          as: 'detailPesananResto',
          include: [
            {
              model: Menu,
              as: 'menu',
              attributes: ['idMenu', 'namaMenu', 'hargaMenu']
            }
          ]
        },
        {
          model: Pembayaran,
          as: 'pembayarans',
          include: [
            {
              model: DetailPembayaran,
              as: 'detailPembayaran'
            }
          ]
        }
      ]
    });

    if (!pesanan) {
      return res.status(404).json({ msg: "Pesanan tidak ditemukan" });
    }

    // Get payment information if exists
    const pembayaran = await Pembayaran.findOne({
      where: { idPesananResto: idPesanan },
      include: [
        {
          model: DetailPembayaran,
          as: 'detailPembayaran'
        }
      ]
    });

    // Format the response according to the expected structure in the React component
    const detailMenu = pesanan.detailPesananResto.map(detail => {
      return {
        namaMenu: detail.menu.namaMenu,
        jumlahItemPesan: detail.jumlahItemPesan,
        hargaPermenu: detail.hargaPermenu,
        subtotalBayar: detail.subtotalBayar
      };
    });

    // Prepare payment details
    let metodePembayaran = 'Tunai'; // Default
    let nominalBayar = null;
    let tanggalPembayaran = null;

    if (pembayaran && pembayaran.detailPembayaran.length > 0) {
      metodePembayaran = pembayaran.detailPembayaran[0].metodePembayaran;
      nominalBayar = pembayaran.detailPembayaran[0].nominalBayar;
      tanggalPembayaran = pembayaran.tanggalPembayaran;
    }

    // Build the response object
    const strukData = {
      idPesanan: pesanan.idPesananResto,
      tanggalPembayaran: pesanan.tanggalPesanResto,
      tanggalKehadiran: pesanan.tanggalKehadiran,
      namaPelanggan: pesanan.pelanggan?.namaPelanggan || 'Tamu',
      jenisPesanan: pesanan.jenisPesanan,
      nomorMeja: pesanan.meja?.nomorMeja || '-',
      namaKasir: pesanan.petugas?.namaPetugas || 'Admin',
      detailMenu: detailMenu,
      jumlahPesan: pesanan.jumlahPesan,
      totalBayar: pesanan.totalBayar,
      metodePembayaran: metodePembayaran,
      nominalBayar: nominalBayar || pesanan.totalBayar
    };

    return res.status(200).json(strukData);
    
  } catch (error) {
    console.error('Error fetching struk data:', error);
    return res.status(500).json({ msg: 'Terjadi kesalahan saat mengambil data struk', error: error.message });
  }
};

// GET STRUK PELUNASAN
export const getStrukPelunasanResto = async (req, res) => {
  try {
    const { idPesanan } = req.params;

    // Ambil data pesanan beserta relasi
    const pesanan = await PesananResto.findOne({
      where: { idPesananResto: idPesanan },
      include: [
        { model: Pelanggan, as: 'pelanggan', attributes: ['idPelanggan', 'namaPelanggan'] },
        { model: Petugas, as: 'petugas', attributes: ['idPetugas', 'namaPetugas', 'idHakAkses'], where: { idHakAkses: 'HA07' } },
        { model: Meja, as: 'meja', attributes: ['idMeja', 'nomorMeja'] },
        {
          model: DetailPesananResto,
          as: 'detailPesananResto',
          include: [{ model: Menu, as: 'menu', attributes: ['idMenu', 'namaMenu', 'hargaMenu'] }]
        },
        {
          model: Pembayaran,
          as: 'pembayarans',
          include: [{ model: DetailPembayaran, as: 'detailPembayaran' }]
        }
      ]
    });

    if (!pesanan) {
      return res.status(404).json({ msg: "Pesanan tidak ditemukan" });
    }

    // Ambil semua detail pembayaran dari semua pembayaran
    const semuaPembayaran = pesanan.pembayarans.flatMap(p => p.detailPembayaran);

    // DP adalah pembayaran pertama (index 0), pelunasan adalah pembayaran kedua (index 1)
    const dp = semuaPembayaran[0];
    const pelunasan = semuaPembayaran[1];

    if (!dp || !pelunasan) {
      return res.status(400).json({ msg: "Data pembayaran DP atau pelunasan tidak lengkap" });
    }

    // Hitung kembalian secara runtime (misal nominal bayar pelunasan lebih besar dari sisa pembayaran)
    // Asumsi: sisaPembayaran = totalBayar - dp.nominalBayar
    const totalBayar = Number(pesanan.totalBayar);
    const nominalDP = Number(dp.nominalBayar);
    const nominalPelunasan = Number(pelunasan.nominalBayar);

    const sisaPembayaran = totalBayar - nominalDP;
    const kembalian = nominalPelunasan > sisaPembayaran ? nominalPelunasan - sisaPembayaran : 0;

    // Format menu
    const detailMenu = pesanan.detailPesananResto.map(detail => ({
      namaMenu: detail.menu.namaMenu,
      jumlahItemPesan: detail.jumlahItemPesan,
      hargaPermenu: Number(detail.hargaPermenu).toFixed(2),
      subtotalBayar: Number(detail.subtotalBayar).toFixed(2)
    }));

    // Response akhir
    const strukPelunasan = {
      idPesanan: pesanan.idPesananResto,
      namaPelanggan: pesanan.pelanggan?.namaPelanggan || 'Tamu',
      tanggalPelunasan: pelunasan?.createdAt || null,  // tanggal pelunasan dari createdAt detail pembayaran kedua
      namaKasir: pesanan.petugas?.namaPetugas || 'Admin',
      jenisPesanan: pesanan.jenisPesanan,
      nomorMeja: pesanan.meja?.nomorMeja || '-',
      totalHarga: totalBayar.toFixed(2),
      totalDP: nominalDP.toFixed(2),
      sisaPembayaran: sisaPembayaran.toFixed(2),
      jumlahPesan: pesanan.jumlahPesan,
      kembalian: kembalian.toFixed(2),
      metodePembayaran: pelunasan.metodePembayaran || 'Tunai',
      detailMenu: detailMenu
    };

    return res.status(200).json(strukPelunasan);
  } catch (error) {
    console.error('Error fetching struk pelunasan:', error);
    return res.status(500).json({ msg: 'Terjadi kesalahan saat mengambil data struk pelunasan', error: error.message });
  }
};


// get list daftarpesanan

export const getDaftarPesananKasir = async (req, res) => {
  try {
    let { tanggal } = req.query;

    let filterTanggal;

    if (tanggal) {
      filterTanggal = new Date(tanggal);
    } else {
      filterTanggal = new Date();
    }

    filterTanggal.setHours(0, 0, 0, 0);

    const hariBerikutnya = new Date(filterTanggal);
    hariBerikutnya.setDate(hariBerikutnya.getDate() + 1);

    const daftarPesanan = await PesananResto.findAll({
  where: {
    tanggalPesanResto: {
      [Op.gte]: filterTanggal,
      [Op.lt]: hariBerikutnya
    }
  },
  include: [
    { model: Pelanggan, as: "pelanggan" },
    { model: Meja, as: "meja" },
    {
      model: Pembayaran,
      required: false // Ambil semua, filter di JS
    },
    {
      model: DetailPesananResto,
      as: "detailPesananResto"
    }
  ],
  order: [["tanggalPesanResto", "DESC"]]
});

const result = daftarPesanan.map(pesanan => {
  const pembayaran = pesanan.pembayarans?.find(
    p => ["resto", "layanan tambahan"].includes(p.jenisTransaksi) && p.statusPembayaran
  );

  const totalItem = pesanan.detailPesananResto.reduce(
    (sum, item) => sum + item.jumlahItemPesan,
    0
  );

  return {
    idPesanan: pesanan.idPesananResto,
    tanggal: pesanan.tanggalPesanResto,
    tanggalKehadiran: pesanan.tanggalKehadiran,
    namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
    nomorTelepon: pesanan.pelanggan?.nomorTelepon || "-",
    jenisPesanan: pesanan.jenisPesanan,
    jenisPembayaran: pembayaran?.jenisPembayaran || "-",
    noMeja: pesanan.meja?.nomorMeja || "-",
    qty: totalItem,
    totalBayar: pesanan.totalBayar,
    statusPembayaran: pembayaran?.statusPembayaran || "pending"
  };
});
    res.json(result);
  } catch (error) {
    res.status(500).json({
      message: "Gagal mengambil daftar pesanan",
      error: error.message
    });
  }
};



// get data belum lunas

export const getListOrderBelumLunas = async (req, res) => {
  try {
    const daftarPesanan = await PesananResto.findAll({
      include: [
        { model: Pelanggan, as: "pelanggan" },
        { model: Meja, as: "meja" },
        {
          model: Pembayaran,
          where: { 
            jenisTransaksi: { [Op.in]: ["resto", "layanan_tambahan"] }, // Filter jenis transaksi resto atau layanan tambahan
            jenisPembayaran: "dp" // Filter untuk jenis pembayaran DP
          },
          required: true, // Pastikan hanya pesanan dengan pembayaran DP yang muncul
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              where: { statusBayar: "belum lunas" }, // Filter status bayar belum lunas
              required: true // Pastikan hanya yang statusnya belum lunas
            }
          ]
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto"
        }
      ],
      order: [["tanggalPesanResto", "DESC"]],
    });

    const hasil = daftarPesanan.map((pesanan, index) => {
      const pembayaran = pesanan.pembayarans?.[0];
      const detailBayar = pembayaran?.detailPembayaran?.[0];
      
      // Hitung sisa pembayaran
      const totalBayar = parseFloat(pesanan.totalBayar || 0);
      const nominalBayar = parseFloat(detailBayar?.nominalBayar || 0);
      const sisaPembayaran = totalBayar - nominalBayar;

      return {
        no: index + 1,
        idPembayaran: pembayaran?.idPembayaran,
        idPesanan: pesanan.idPesananResto,
        tanggal: pesanan.tanggalPesanResto,
        tanggalKehadiran: pesanan.tanggalKehadiran,
        namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
        jenisPesanan: pesanan.jenisPesanan,
        noMeja: pesanan.meja?.nomorMeja || "-",
        qty: pesanan.jumlahPesan,
        total: totalBayar,
        nominalBayar: nominalBayar,
        sisaPembayaran: sisaPembayaran,
        statusPembayaran: "belum lunas", // Karena kita sudah filter yang belum lunas saja
        jenisPembayaran: "dp", // Karena kita sudah filter jenis pembayaran dp saja
        jenisTransaksi: pembayaran?.jenisTransaksi || "resto" // Menampilkan jenis transaksi
      };
    });

    res.json(hasil);
  } catch (error) {
    res.status(500).json({
      message: "Gagal mengambil daftar pesanan belum lunas",
      error: error.message
    });
  }
};


// Controller untuk melunasi pembayaran
export const lunaskanPembayaran = async (req, res) => {
  const { idPembayaran, nominalBayar, metodePembayaran } = req.body;
  
  try {
    const pembayaran = await Pembayaran.findOne({
      where: {
        idPembayaran,
        jenisPembayaran: "DP",
        jenisTransaksi: { [Op.in]: ["resto", "layanan_tambahan"] }
      }
    });
    
    if (!pembayaran) {
      return res.status(404).json({ message: "Pembayaran tidak ditemukan atau bukan DP" });
    }
    
    const belumLunas = await DetailPembayaran.findOne({
      where: { idPembayaran, statusBayar: "belum lunas" }
    });
    
    if (!belumLunas) {
      return res.status(400).json({ message: "Semua pembayaran sudah lunas" });
    }
    
    // Format ID: DPBR-12052025231710
    const pad = (n) => String(n).padStart(2, "0");
    const now = new Date();
    const idDetailPembayaran = `DPBR-${pad(now.getDate())}${pad(now.getMonth() + 1)}${now.getFullYear()}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    
    // Tambah detail pelunasan
    await DetailPembayaran.create({
      idDetailPembayaran,
      idPembayaran,
      nominalBayar,
      metodePembayaran: metodePembayaran,
      statusBayar: "lunas"
    });
    
    // Update status pembayaran detail yang belum lunas menjadi lunas
    await DetailPembayaran.update(
      { statusBayar: "lunas" },
      { where: { idPembayaran, statusBayar: "belum lunas" } }
    );
    
    // Update sisa bayar dan status
    await Pembayaran.update(
      {
        statusPembayaran: "selesai",
        sisaBayar: 0
      },
      { where: { idPembayaran } }
    );
    
    res.json({
      message: "Pembayaran berhasil dilunasi",
      idPembayaran,
      idDetailPembayaran,
      jenisTransaksi: pembayaran.jenisTransaksi
    });
  } catch (error) {
    console.error("ERROR PELUNASAN:", error);
    res.status(500).json({
      message: "Gagal melunasi pembayaran",
      error: error.message
    });
  }
};


//get data belum lunas 

// Controller untuk mendapatkan detail pembayaran untuk pelunasan
export const getDetailPembayaranUntukPelunasan = async (req, res) => {
  const { idPembayaran } = req.params;
  
  try {
    // Cari pembayaran berdasarkan ID pembayaran
    const pembayaran = await Pembayaran.findOne({
      where: { 
        idPembayaran: idPembayaran,
        jenisPembayaran: "dp",
        jenisTransaksi: { [Op.in]: ["resto", "layanan_tambahan"] } // Cek jenis transaksi resto atau layanan tambahan
      },
      include: [
        {
          model: DetailPembayaran,
          as: "detailPembayaran",
          where: { statusBayar: "belum lunas" }
        },
        {
          model: PesananResto,
            as: "pesananResto", 
          include: [
            { model: Pelanggan, as: "pelanggan" },
            { model: Meja, as: "meja" },
            {
              model: DetailPesananResto,
              as: "detailPesananResto",
              include: ["menu"]
            }
          ]
        }
      ]
    });

    if (!pembayaran) {
      return res.status(404).json({ message: "Pembayaran tidak ditemukan atau sudah lunas" });
    }

    const pesanan = pembayaran.pesananResto;
    const detailBayar = pembayaran.detailPembayaran[0];
    
    // Hitung sisa pembayaran
    const totalBayar = parseFloat(pesanan.totalBayar || 0);
    const nominalBayar = parseFloat(detailBayar.nominalBayar || 0);
    const sisaPembayaran = totalBayar - nominalBayar;

    const detailMenu = pesanan.detailPesananResto.map((item) => ({
      namaMenu: item.menu?.namaMenu || "-",
      jumlahItemPesan: item.jumlahItemPesan,
      hargaPermenu: item.hargaPermenu,
      subtotalBayar: item.subtotalBayar,
      catatanPesanan: item.catatanPesanan
    }));

    const result = {
      idPembayaran: pembayaran.idPembayaran,
      idPesanan: pesanan.idPesananResto,
      tanggal: pesanan.tanggalPesanResto,
      tanggalKehadiran: pesanan.tanggalKehadiran,
      namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
      nomorTelepon: pesanan.pelanggan?.nomorTelepon || "-",
      jenisPesanan: pesanan.jenisPesanan,
      nomorMeja: pesanan.meja?.nomorMeja || "-",
      jumlahPesanan: pesanan.jumlahPesan,
      totalHarga: totalBayar,
      nominalDP: nominalBayar,
      sisaPembayaran: sisaPembayaran,
      statusPembayaran: "belum lunas",
      jenisPembayaran: "dp",
      jenisTransaksi: pembayaran.jenisTransaksi, // Tambahkan jenis transaksi pada response
      detailMenu: detailMenu
    };

    res.json(result);
  } catch (error) {
    res.status(500).json({ 
      message: "Gagal mengambil detail pembayaran untuk pelunasan", 
      error: error.message 
    });
  }
};

// Controller untuk menampilkan riwayat transaksi kasir
export const getKasirRiwayatTransaksi = async (req, res) => {
  try {
    const {
      tanggalMulai,
      tanggalSelesai,
      page = 1,
      limit = 20,
      search,
      statusPembayaran // Tambahkan parameter statusPembayaran
    } = req.query;

    let whereCondition = {};

    if (tanggalMulai && tanggalSelesai) {
      const startDate = new Date(tanggalMulai);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(tanggalSelesai);
      endDate.setHours(23, 59, 59, 999);
      whereCondition.tanggalPesanResto = { [Op.between]: [startDate, endDate] };
    } else if (tanggalMulai) {
      const startDate = new Date(tanggalMulai);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(tanggalMulai);
      endDate.setHours(23, 59, 59, 999);
      whereCondition.tanggalPesanResto = { [Op.between]: [startDate, endDate] };
    }

    if (search) {
      whereCondition[Op.or] = [
        { idPesananResto: { [Op.like]: `%${search}%` } },
        { '$pelanggan.namaPelanggan$': { [Op.like]: `%${search}%` } }
      ];
    }

    // Filter pembayaran berdasarkan status
    let pembayaranWhere = {
      jenisTransaksi: { [Op.in]: ["resto", "layanan tambahan"] }
    };

    // Jika statusPembayaran diset dan bukan "Semua", tambahkan filter status
    if (statusPembayaran && statusPembayaran !== 'Semua') {
      pembayaranWhere.statusPembayaran = statusPembayaran;
    } else {
      // Jika tidak difilter atau "Semua", tampilkan semua status yang valid
      pembayaranWhere.statusPembayaran = { [Op.in]: ["selesai", "berjalan", "dibatalkan"] };
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: daftarTransaksi } = await PesananResto.findAndCountAll({
      where: whereCondition,
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "nomorTelepon"]
        },
        {
          model: Meja,
          as: "meja",
          attributes: ["nomorMeja"]
        },
        {
          model: Pembayaran,
          as: "pembayarans",
          where: pembayaranWhere,
          required: true, // Wajib ada pembayaran dengan status yang sesuai
          attributes: ["idPembayaran", "statusPembayaran", "totalTagihan", "tanggalPembayaran", "jenisPembayaran"],
          include: [{
            model: DetailPembayaran,
            as: "detailPembayaran",
            attributes: ["metodePembayaran", "nominalBayar"]
          }]
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: [{
            model: Menu,
            as: "menu",
            attributes: ["namaMenu", "kategoriMenu"]
          }],
          attributes: ["jumlahItemPesan", "hargaPermenu", "subtotalBayar", "catatanPesanan"]
        }
      ],
      order: [["tanggalPesanResto", "DESC"]],
      limit: parseInt(limit),
      offset: offset,
      distinct: true
    });

    const hasil = daftarTransaksi.map((transaksi, index) => {
      let detailPembayaranArr = [];

      if (transaksi.pembayarans && transaksi.pembayarans.length > 0) {
        if (transaksi.jenisPesanan.toLowerCase() === "prasmanan") {
          transaksi.pembayarans.forEach(pembayaran => {
            if (pembayaran.detailPembayaran && pembayaran.detailPembayaran.length > 0) {
              pembayaran.detailPembayaran.forEach(dp => {
                detailPembayaranArr.push({
                  metodePembayaran: dp.metodePembayaran,
                  nominalBayar: dp.nominalBayar
                });
              });
            }
          });
        } else {
          const pembayaran = transaksi.pembayarans[0];
          if (pembayaran && pembayaran.detailPembayaran && pembayaran.detailPembayaran.length > 0) {
            detailPembayaranArr = pembayaran.detailPembayaran.map(dp => ({
              metodePembayaran: dp.metodePembayaran,
              nominalBayar: dp.nominalBayar
            }));
          }
        }
      }

      const detailMenu = transaksi.detailPesananResto.map(item => ({
        namaMenu: item.menu?.namaMenu || "-",
        kategoriMenu: item.menu?.kategoriMenu || "-",
        jumlahItemPesan: item.jumlahItemPesan,
        hargaPermenu: item.hargaPermenu,
        subtotalBayar: item.subtotalBayar,
        catatanPesanan: item.catatanPesanan || "-"
      }));

      const totalItem = transaksi.detailPesananResto.reduce(
        (sum, item) => sum + item.jumlahItemPesan,
        0
      );

      const pembayaranUtama = transaksi.pembayarans && transaksi.pembayarans.length > 0
        ? transaksi.pembayarans[0]
        : null;

      return {
        no: offset + index + 1,
        idPesanan: transaksi.idPesananResto,
        tanggalPesan: transaksi.tanggalPesanResto,
        tanggalKehadiran: transaksi.tanggalKehadiran,
        namaPelanggan: transaksi.pelanggan?.namaPelanggan || "-",
        nomorTelepon: transaksi.pelanggan?.nomorTelepon || "-",
        jenisPesanan: transaksi.jenisPesanan,
        noMeja: transaksi.meja?.nomorMeja || "-",
        totalItem: totalItem,
        totalBayar: transaksi.totalBayar,
        statusPesananResto: transaksi.statusPesananResto,
        jenisPembayaran: pembayaranUtama?.jenisPembayaran || "-",
        statusPembayaran: pembayaranUtama?.statusPembayaran || "-",
        tanggalPembayaran: pembayaranUtama?.tanggalPembayaran || null,
        idPembayaran: pembayaranUtama?.idPembayaran || null,
        detailMenu: detailMenu,
        detailPembayaran: detailPembayaranArr
      };
    });

    res.json({
      success: true,
      data: hasil,
      message: "Riwayat transaksi berhasil diambil"
    });

  } catch (error) {
    console.error("Error mengambil riwayat transaksi kasir:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil riwayat transaksi kasir",
      error: error.message
    });
  }
};

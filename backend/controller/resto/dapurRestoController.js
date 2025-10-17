import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import HakAkses from "../../models/umum/hakAksesModel.js";
import Meja from "../../models/resto/mejaModel.js";
import Menu from "../../models/resto/menuModel.js";
import { broadcastPesananSiap } from './sseDapurController.js';
import { Op, Sequelize } from "sequelize";

// Get pesanan untuk operator dapur (sudah dibayar dan hari ini)
export const getDaftarPesananDapur = async (req, res) => {
  try {
    // Set tanggal hari ini
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Set tanggal besok
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    console.log('Date range:', { today, tomorrow });

    // Fungsi untuk normalisasi jenis pesanan (case insensitive)
    const normalizeJenisPesanan = (jenis) => {
      if (!jenis) return '';
      return jenis.toLowerCase().trim();
    };

    // Definisi jenis pesanan berdasarkan requirements (dalam lowercase)
    const dineInTakeAwayTypes = ['dine in', 'take away'];
    const wisataTypes = ['layanan wisata (take away)', 'layanan wisata (dine in)'];
    const hotelTypes = ['layanan hotel (room service)', 'layanan hotel (dine in)'];
    const prasmanacTypes = ['prasmanan'];

    // Status yang perlu ditampilkan di dapur
    const validStatusDapur = ['dijadwalkan', 'menunggu', 'sedang dibuat'];

    // Ambil semua pesanan yang perlu diproses
    const allPesanan = await PesananResto.findAll({
      attributes: [
        "idPesananResto", 
        "jenisPesanan", 
        "tanggalPesanResto", 
        "tanggalKehadiran", 
        "jumlahPesan", 
        "totalBayar", 
        "statusPesananResto"
      ],
      include: [
        {
          model: Pembayaran,
          as: "pembayarans",
          required: false,
          attributes: ["idPembayaran", "tanggalPembayaran", "statusPembayaran", "jenisTransaksi"],
          where: {
            jenisTransaksi: {
              [Op.in]: ["resto", "layanan tambahan", "hotel"]
            }
          },
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              required: false,
              attributes: ["metodePembayaran", "nominalBayar", "statusBayar"]
            }
          ]
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          attributes: [
            "idDetailPesanan", 
            "jumlahItemPesan", 
            "subtotalBayar", 
            "statusMakanan", 
            "catatanPesanan"
          ],
          include: [
            {
              model: Menu,
              as: "menu",
              attributes: ["namaMenu", "kategoriMenu", "hargaMenu", "fotoMenu", "deskripsiMenu"]
            }
          ]
        },
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "nomorTelepon"]
        },
        {
          model: Petugas,
          as: "petugas",
          required: false,
          attributes: ["namaPetugas"],
          include: {
            model: HakAkses,
            as: "hakAkses",
            required: false,
            attributes: ["role"]
          }
        },
        {
          model: Meja,
          as: "meja",
          attributes: ["nomorMeja"]
        }
      ],
      where: {
        // Filter hanya status yang diizinkan untuk dapur
        statusPesananResto: { [Op.in]: validStatusDapur },
        [Op.or]: [
          // Dine in dan Take away dengan status "menunggu" (menggunakan tanggalPesanResto)
          {
            [Op.or]: [
              { jenisPesanan: { [Op.like]: '%dine in%' } },
              { jenisPesanan: { [Op.like]: '%take away%' } }
            ],
            statusPesananResto: "menunggu",
            tanggalPesanResto: { [Op.gte]: today, [Op.lt]: tomorrow }
          },
          // Dine in dan Take away dengan status "dijadwalkan" atau "sedang dibuat" (menggunakan tanggalKehadiran)
          {
            [Op.or]: [
              { jenisPesanan: { [Op.like]: '%dine in%' } },
              { jenisPesanan: { [Op.like]: '%take away%' } }
            ],
            statusPesananResto: { [Op.in]: ["dijadwalkan", "menunggu", "sedang dibuat"] },
            tanggalKehadiran: { [Op.gte]: today, [Op.lt]: tomorrow }
          },
          // Prasmanan dengan status yang valid untuk dapur
          {
            jenisPesanan: { [Op.like]: '%prasmanan%' },
            statusPesananResto: { [Op.in]: ["dijadwalkan", "menunggu", "sedang dibuat"] },
            [Op.or]: [
              { tanggalKehadiran: { [Op.gte]: today, [Op.lt]: tomorrow } },
              { tanggalPesanResto: { [Op.gte]: today, [Op.lt]: tomorrow } }
            ]
          },
          // Layanan wisata dengan status yang valid untuk dapur
          {
            jenisPesanan: { [Op.like]: '%layanan wisata%' },
            statusPesananResto: { [Op.in]: ["dijadwalkan", "menunggu", "sedang dibuat"] },
            [Op.or]: [
              { tanggalKehadiran: { [Op.gte]: today, [Op.lt]: tomorrow } },
              { tanggalPesanResto: { [Op.gte]: today, [Op.lt]: tomorrow } }
            ]
          },
          // Layanan hotel dengan status yang valid untuk dapur
          {
            jenisPesanan: { [Op.like]: '%layanan hotel%' },
            statusPesananResto: { [Op.in]: ["dijadwalkan", "menunggu", "sedang dibuat"] },
            [Op.or]: [
              { tanggalKehadiran: { [Op.gte]: today, [Op.lt]: tomorrow } },
              { tanggalPesanResto: { [Op.gte]: today, [Op.lt]: tomorrow } }
            ]
          }
        ]
      }
    });

    console.log('Raw pesanan found:', allPesanan.length);

    // Filter pesanan berdasarkan kondisi pembayaran yang baru
    const filteredPesanan = allPesanan.filter(pesanan => {
      const pembayaranList = pesanan.pembayarans || [];
      
      // Normalisasi jenis pesanan untuk perbandingan
      const jenisPesanan = normalizeJenisPesanan(pesanan.jenisPesanan);
      const statusPesananResto = pesanan.statusPesananResto;
      
      console.log('🔍 Debug pesanan:', {
        idPesanan: pesanan.idPesananResto,
        originalJenisPesanan: pesanan.jenisPesanan,
        normalizedJenisPesanan: jenisPesanan,
        statusPesananResto,
        pembayaranCount: pembayaranList.length,
        pembayaranTypes: pembayaranList.map(p => ({
          jenisTransaksi: p.jenisTransaksi,
          statusPembayaran: p.statusPembayaran
        }))
      });
      
      // Pastikan status pesanan termasuk dalam status yang valid untuk dapur
      if (!validStatusDapur.includes(statusPesananResto)) {
        console.log('❌ Status tidak valid:', statusPesananResto);
        return false;
      }
      
      if (pembayaranList.length === 0) {
        console.log('❌ Tidak ada pembayaran');
        return false;
      }

      // Kasus 1: jenisTransaksi "resto" dengan jenisPesanan "dine in" dan "take away"
      // statusPembayaran: harus "selesai", statusBayar: harus "lunas", statusPesananResto: "menunggu" atau "sedang dibuat"
      if (dineInTakeAwayTypes.includes(jenisPesanan) && ['menunggu', 'sedang dibuat'].includes(statusPesananResto)) {
        const hasValidResto = pembayaranList.some(pembayaran => {
          if (pembayaran.jenisTransaksi === 'resto') {
            const isStatusSelesai = pembayaran.statusPembayaran === 'selesai';
            const hasLunasDetail = pembayaran.detailPembayaran && 
              pembayaran.detailPembayaran.some(detail => detail.statusBayar === 'lunas');
            
            console.log('🔍 Kasus 1 - Resto payment check:', {
              jenisTransaksi: pembayaran.jenisTransaksi,
              statusPembayaran: pembayaran.statusPembayaran,
              isStatusSelesai,
              hasLunasDetail,
              detailCount: pembayaran.detailPembayaran?.length || 0
            });
            
            return isStatusSelesai && hasLunasDetail;
          }
          return false;
        });
        
        if (hasValidResto) {
          console.log('✅ Kasus 1 - Valid resto payment found');
          return true;
        }
      }

      // Kasus 2: jenisTransaksi "resto" dengan jenisPesanan "prasmanan"
      // statusPembayaran: bisa "selesai" dan "berjalan", statusBayar: bisa "lunas" dan "belum lunas", statusPesananResto: "dijadwalkan", "menunggu", atau "sedang dibuat"
      if (prasmanacTypes.includes(jenisPesanan) && ['dijadwalkan', 'menunggu', 'sedang dibuat'].includes(statusPesananResto)) {
        const hasValidResto = pembayaranList.some(pembayaran => {
          if (pembayaran.jenisTransaksi === 'resto') {
            const isValidStatus = ['selesai', 'berjalan'].includes(pembayaran.statusPembayaran);
            
            console.log('🔍 Kasus 2 - Prasmanan payment check:', {
              jenisTransaksi: pembayaran.jenisTransaksi,
              statusPembayaran: pembayaran.statusPembayaran,
              isValidStatus
            });
            
            return isValidStatus;
          }
          return false;
        });
        
        if (hasValidResto) {
          console.log('✅ Kasus 2 - Valid prasmanan payment found');
          return true;
        }
      }

      // Kasus 3: jenisTransaksi "layanan tambahan" dengan jenisPesanan "dine in" dan "take away"
      // statusPembayaran: bisa "selesai" dan "pending", statusBayar: bisa "lunas" dan "belum lunas", statusPesananResto: "dijadwalkan", "menunggu", atau "sedang dibuat"
      if (dineInTakeAwayTypes.includes(jenisPesanan) && ['dijadwalkan', 'menunggu', 'sedang dibuat'].includes(statusPesananResto)) {
        const hasValidLayananTambahan = pembayaranList.some(pembayaran => {
          if (pembayaran.jenisTransaksi === 'layanan tambahan') {
            const isValidStatus = ['selesai', 'pending'].includes(pembayaran.statusPembayaran);
            
            console.log('🔍 Kasus 3 - Layanan tambahan payment check:', {
              jenisTransaksi: pembayaran.jenisTransaksi,
              statusPembayaran: pembayaran.statusPembayaran,
              isValidStatus
            });
            
            return isValidStatus;
          }
          return false;
        });
        
        if (hasValidLayananTambahan) {
          console.log('✅ Kasus 3 - Valid layanan tambahan payment found');
          return true;
        }
      }

      // Kasus 4: jenisTransaksi "layanan tambahan" dengan jenisPesanan "layanan wisata"
      // statusPembayaran: harus "selesai", statusBayar: "lunas", statusPesananResto: "dijadwalkan", "menunggu", atau "sedang dibuat"
      if (wisataTypes.includes(jenisPesanan) && ['dijadwalkan', 'menunggu', 'sedang dibuat'].includes(statusPesananResto)) {
        const hasValidWisata = pembayaranList.some(pembayaran => {
          if (pembayaran.jenisTransaksi === 'layanan tambahan') {
            const isStatusSelesai = pembayaran.statusPembayaran === 'selesai';
            const hasLunasDetail = pembayaran.detailPembayaran && 
              pembayaran.detailPembayaran.some(detail => detail.statusBayar === 'lunas');
            
            console.log('🔍 Kasus 4 - Wisata payment check:', {
              jenisTransaksi: pembayaran.jenisTransaksi,
              statusPembayaran: pembayaran.statusPembayaran,
              isStatusSelesai,
              hasLunasDetail,
              detailCount: pembayaran.detailPembayaran?.length || 0
            });
            
            return isStatusSelesai && hasLunasDetail;
          }
          return false;
        });
        
        if (hasValidWisata) {
          console.log('✅ Kasus 4 - Valid wisata payment found');
          return true;
        }
      }

      // Kasus 5: jenisTransaksi "hotel" dengan jenisPesanan "layanan hotel"
      // statusPembayaran: bisa "selesai" dan "pending", statusBayar: bisa "lunas" dan "belum lunas", statusPesananResto: "dijadwalkan", "menunggu", atau "sedang dibuat"
      if (hotelTypes.includes(jenisPesanan) && ['dijadwalkan', 'menunggu', 'sedang dibuat'].includes(statusPesananResto)) {
        const hasValidHotel = pembayaranList.some(pembayaran => {
          if (pembayaran.jenisTransaksi === 'hotel') {
            const isValidStatus = ['selesai', 'pending'].includes(pembayaran.statusPembayaran);
            
            console.log('🔍 Kasus 5 - Hotel payment check:', {
              jenisTransaksi: pembayaran.jenisTransaksi,
              statusPembayaran: pembayaran.statusPembayaran,
              isValidStatus
            });
            
            return isValidStatus;
          }
          return false;
        });
        
        if (hasValidHotel) {
          console.log('✅ Kasus 5 - Valid hotel payment found');
          return true;
        }
      }

      console.log('❌ Tidak ada kasus yang cocok untuk pesanan ini');
      return false;
    });

    console.log('Filtered pesanan:', filteredPesanan.length);

    // Urutkan berdasarkan tanggalKehadiran kemudian tanggalPesanResto
    const sortedPesanan = filteredPesanan.sort((a, b) => {
      const dateA = new Date(a.tanggalKehadiran || a.tanggalPesanResto);
      const dateB = new Date(b.tanggalKehadiran || b.tanggalPesanResto);
      return dateA - dateB;
    });

    console.log('Final sorted pesanan:', sortedPesanan.length);

    // Format data pesanan sesuai struktur yang diinginkan
    const formattedData = sortedPesanan.map(pesanan => {
      const pembayaran = pesanan.pembayarans && pesanan.pembayarans.length > 0 
        ? pesanan.pembayarans[0] 
        : null;

      return {
        idPesanan: pesanan.idPesananResto,
        namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
        namaPetugas: pesanan.petugas?.namaPetugas || "-",
        hakAksesPetugas: pesanan.petugas?.hakAkses?.role || "-",
        tanggalPesan: pesanan.tanggalPesanResto || pesanan.tanggalKehadiran,
        tanggalKehadiran: pesanan.tanggalKehadiran,
        jenisPesanan: pesanan.jenisPesanan,
        statusPembayaran: pembayaran?.statusPembayaran || "pending",
        jenisTransaksi: pembayaran?.jenisTransaksi || "-",
        noMeja: pesanan.meja?.nomorMeja || "-",
        qty: pesanan.jumlahPesan,
        total: pesanan.totalBayar,
        statusPesananResto: pesanan.statusPesananResto || "menunggu",
        detailMenu: pesanan.detailPesananResto?.map(detail => ({
          idDetailPesanan: detail.idDetailPesanan,
          namaMenu: detail.menu?.namaMenu,
          jumlahItemPesan: detail.jumlahItemPesan,
          hargaPermenu: detail.menu?.hargaMenu,
          deskripsiMenu: detail.menu?.deskripsiMenu,
          subtotalBayar: detail.subtotalBayar,
          statusMakanan: detail.statusMakanan || "menunggu",
          catatanPesanan: detail.catatanPesanan
        })) || []
      };
    });

    console.log('Final formatted data length:', formattedData.length);

    // Log summary untuk debugging
    const summary = {
      totalRawPesanan: allPesanan.length,
      totalFilteredPesanan: filteredPesanan.length,
      totalFormattedData: formattedData.length,
      jenisPesananBreakdown: formattedData.reduce((acc, pesanan) => {
        const jenis = normalizeJenisPesanan(pesanan.jenisPesanan);
        acc[jenis] = (acc[jenis] || 0) + 1;
        return acc;
      }, {}),
      statusPesananBreakdown: formattedData.reduce((acc, pesanan) => {
        acc[pesanan.statusPesananResto] = (acc[pesanan.statusPesananResto] || 0) + 1;
        return acc;
      }, {}),
      jenisTransaksiBreakdown: formattedData.reduce((acc, pesanan) => {
        acc[pesanan.jenisTransaksi] = (acc[pesanan.jenisTransaksi] || 0) + 1;
        return acc;
      }, {})
    };

    console.log('📊 Summary:', summary);

    return res.status(200).json({
      status: true,
      message: "Daftar pesanan yang belum komplit dan perlu diproses",
      data: formattedData,
      debug: {
        summary,
        dateRange: { today, tomorrow }
      }
    });
  } catch (error) {
    console.error("❌ Error fetching pesanan:", error);
    return res.status(500).json({
      status: false,
      message: "Terjadi kesalahan saat mengambil data pesanan",
      error: error.message
    });
  }
};;

export const getDaftarPesananKomplit = async (req, res) => {
  try {
    // Set tanggal hari ini
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Set tanggal besok
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Definisi jenis pesanan yang ditampilkan
    const dineInTakeAwayTypes = ['Dine in', 'Take away'];
    const wisataTypes = ['layanan wisata (Take away)', 'layanan wisata (Dine in)'];
    const hotelTypes = ['layanan hotel (Room service)', 'layanan hotel (Dine in)'];
    const prasmanacTypes = ['Prasmanan'];

    // Ambil semua pesanan yang sudah komplit
    const pesanan = await PesananResto.findAll({
      attributes: [
        "idPesananResto", 
        "jenisPesanan", 
        "tanggalPesanResto", 
        "tanggalKehadiran", 
        "jumlahPesan", 
        "totalBayar", 
        "statusPesananResto"
      ],
      include: [
        {
          model: Pembayaran,
          as: "pembayarans",
          required: false, // Tidak wajib ada pembayaran (untuk status pending/berjalan)
          where: { 
            statusPembayaran: { 
              [Op.in]: ["pending", "berjalan", "selesai"] 
            },
            jenisTransaksi: {
              [Op.in]: ["resto", "layanan tambahan"]
            }
          },
          attributes: ["idPembayaran", "tanggalPembayaran", "statusPembayaran", "jenisTransaksi"],
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              required: false,
              where: { 
                statusBayar: { 
                  [Op.in]: ["belum lunas", "lunas"] 
                } 
              },
              attributes: ["metodePembayaran", "nominalBayar", "statusBayar"]
            }
          ]
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          attributes: [
            "idDetailPesanan", 
            "jumlahItemPesan", 
            "subtotalBayar", 
            "statusMakanan", 
            "catatanPesanan"
          ],
          include: [
            {
              model: Menu,
              as: "menu",
              attributes: ["namaMenu", "kategoriMenu", "hargaMenu", "fotoMenu", "deskripsiMenu"]
            }
          ]
        },
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "nomorTelepon"]
        },
        {
          model: Petugas,
          as: "petugas",
          required: false,
          attributes: ["namaPetugas"],
          include: {
            model: HakAkses,
            as: "hakAkses",
            required: false,
            attributes: ["role"]
          }
        },
        {
          model: Meja,
          as: "meja",
          attributes: ["nomorMeja"]
        }
      ],
      where: {
        // Filter untuk hanya menampilkan pesanan yang sudah diantar
        statusPesananResto: "diantar",
        [Op.or]: [
          {
            // Dine in dan Take away berdasarkan tanggal pesanan
            jenisPesanan: { [Op.in]: dineInTakeAwayTypes },
            tanggalPesanResto: { [Op.gte]: today, [Op.lt]: tomorrow }
          },
          {
            // Prasmanan berdasarkan tanggal kehadiran
            jenisPesanan: { [Op.in]: prasmanacTypes },
            tanggalKehadiran: { [Op.gte]: today, [Op.lt]: tomorrow }
          },
          {
            // Layanan wisata berdasarkan tanggal kehadiran
            jenisPesanan: { [Op.in]: wisataTypes },
            tanggalKehadiran: { [Op.gte]: today, [Op.lt]: tomorrow }
          },
          {
            // Layanan hotel berdasarkan tanggal kehadiran
            jenisPesanan: { [Op.in]: hotelTypes },
            tanggalKehadiran: { [Op.gte]: today, [Op.lt]: tomorrow }
          }
        ]
      },
      order: [
        // Prioritas urutan berdasarkan tanggalKehadiran, fallback ke tanggalPesanResto
        [Sequelize.literal('COALESCE(tanggalKehadiran, tanggalPesanResto)'), 'DESC']
      ]
    });

    console.log('Pesanan komplit found:', pesanan.length);

    // Format data pesanan sesuai struktur yang diinginkan
    const formattedData = pesanan.map(pesanan => {
      const pembayaran = pesanan.pembayarans && pesanan.pembayarans.length > 0 
        ? pesanan.pembayarans[0] 
        : null;

      const detailPembayaran = pembayaran?.detailPembayaran && pembayaran.detailPembayaran.length > 0
        ? pembayaran.detailPembayaran[0]
        : null;

      return {
        idPesanan: pesanan.idPesananResto,
        namaPelanggan: pesanan.pelanggan?.namaPelanggan || "-",
        namaPetugas: pesanan.petugas?.namaPetugas || "-",
        hakAksesPetugas: pesanan.petugas?.hakAkses?.role || "-",
        tanggalPesan: pesanan.tanggalPesanResto || pesanan.tanggalKehadiran,
        tanggalKehadiran: pesanan.tanggalKehadiran,
        jenisPesanan: pesanan.jenisPesanan,
        statusPembayaran: pembayaran?.statusPembayaran || "-",
        statusBayar: detailPembayaran?.statusBayar || "belum lunas",
        jenisTransaksi: pembayaran?.jenisTransaksi || "-",
        metodePembayaran: detailPembayaran?.metodePembayaran || "-",
        noMeja: pesanan.meja?.nomorMeja || "-",
        qty: pesanan.jumlahPesan,
        total: pesanan.totalBayar,
        statusPesananResto: pesanan.statusPesananResto,
        detailMenu: pesanan.detailPesananResto?.map(detail => ({
          idDetailPesanan: detail.idDetailPesanan,
          namaMenu: detail.menu?.namaMenu,
          jumlahItemPesan: detail.jumlahItemPesan,
          hargaPermenu: detail.menu?.hargaMenu,
          deskripsiMenu: detail.menu?.deskripsiMenu,
          subtotalBayar: detail.subtotalBayar,
          statusMakanan: detail.statusMakanan || "selesai",
          catatanPesanan: detail.catatanPesanan
        }))
      };
    });

    console.log('Final formatted data length:', formattedData.length);

    return res.status(200).json({
      status: true,
      message: "Daftar pesanan yang sudah komplit dan diantar",
      data: formattedData
    });
  } catch (error) {
    console.error("Error fetching pesanan komplit:", error);
    return res.status(500).json({
      status: false,
      message: "Terjadi kesalahan saat mengambil data pesanan komplit",
      error: error.message
    });
  }
};

// Update status makanan
// Update status makanan
export const updateStatusMakanan = async (req, res) => {
  const { idDetailPesanan } = req.params;
  const { statusMakanan } = req.body;

  // Validasi status
  if (!["menunggu", "di proses", "selesai"].includes(statusMakanan)) {
    return res.status(400).json({ status: false, message: "Status makanan tidak valid." });
  }

  // Cari detail pesanan dan pastikan ambil idPesananResto
  const detail = await DetailPesananResto.findOne({
    where: { idDetailPesanan },
    attributes: ['idDetailPesanan', 'statusMakanan', 'idPesananResto'] // pastikan ambil idPesanan
  });

  if (!detail) {
    return res.status(404).json({ status: false, message: "Detail tidak ditemukan." });
  }

  if (!detail.idPesananResto) {
    return res.status(400).json({ status: false, message: "idPesanan tidak ditemukan di detail." });
  }

  // Update status item makanan
  await DetailPesananResto.update({ statusMakanan }, { where: { idDetailPesanan } });

  // Ambil semua item pesanan
  const allItems = await DetailPesananResto.findAll({
    where: { idPesananResto: detail.idPesananResto }
  });

  // Tentukan status pesanan berdasarkan status makanan yang baru diupdate
  let newStatusPesanan = "menunggu";  // Default status

  // Jika ada item yang statusnya "di proses", update pesanan menjadi "sedang dibuat"
  if (statusMakanan === "di proses" || allItems.some(item => item.statusMakanan === "di proses")) {
    newStatusPesanan = "sedang dibuat";
  }

  // Update statusPesanan di tabel PesananResto
  await PesananResto.update(
    { statusPesananResto: newStatusPesanan }, // Gunakan statusPesananResto untuk konsistensi
    { where: { idPesananResto: detail.idPesananResto } }
  );

  return res.status(200).json({ 
    status: true, 
    message: "Status makanan dan pesanan diperbarui.",
    newStatusPesanan: newStatusPesanan
  });
};

// Konfirmasi pesanan selesai
export const confirmOrderComplete = async (req, res) => {
  const { idPesananResto } = req.params;

  if (!idPesananResto) {
    return res.status(400).json({ status: false, message: 'idPesananResto tidak ditemukan' });
  }

  try {
    const detailList = await DetailPesananResto.findAll({ where: { idPesananResto } });

    if (detailList.length === 0) {
      return res.status(404).json({ status: false, message: 'Pesanan tidak ditemukan' });
    }

    const semuaSelesai = detailList.every(item => item.statusMakanan.toLowerCase() === 'selesai');

    if (!semuaSelesai) {
      return res.status(400).json({ status: false, message: 'Masih ada item yang belum selesai' });
    }

    // Dapatkan data lengkap pesanan
    const pesanan = await PesananResto.findOne({
      where: { idPesananResto },
      include: [
        {
          model: Pelanggan,
          as: 'pelanggan',
          attributes: ['namaPelanggan']
        },
        // Include model lain jika diperlukan
      ]
    });

    if (!pesanan) {
      return res.status(404).json({ status: false, message: 'Data pesanan tidak ditemukan' });
    }

    // Update status pesanan
    const updatedPesanan = await PesananResto.update(
      { statusPesananResto: 'komplit' },
      { where: { idPesananResto } }
    );

    if (updatedPesanan[0] === 0) {
      return res.status(500).json({ status: false, message: 'Terjadi kesalahan saat memperbarui status pesanan' });
    }

    // ✅ Kirim notifikasi SSE ke kasir dengan data yang lebih lengkap
    broadcastPesananSiap({
      idPesanan: idPesananResto,
      id: Date.now().toString(), // Unique ID untuk notifikasi
      status: 'komplit',
      namaPelanggan: pesanan.pelanggan?.namaPelanggan || 'Pelanggan',
      jenisPesanan: pesanan.jenisPesanan || 'dine-in',
      nomorMeja: pesanan.nomorMeja || null,
      read: false,
      timestamp: new Date().toISOString()
    });

    return res.status(200).json({ 
      status: true, 
      message: 'Status pesanan diperbarui menjadi komplit' 
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ status: false, message: 'Terjadi kesalahan pada server' });
  }
};



// Get riwayat pesanan (untuk 7 hari terakhir)
export const getRiwayatPesanan = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    // Cari semua pesanan resto yang sudah dibayar dan selesai dalam 7 hari terakhir
    const riwayatPesanan = await PesananResto.findAll({
      attributes: [
        "idPesananResto", 
        "jenisPesanan", 
        "tanggalPesanResto", 
        "tanggalKehadiran", 
        "jumlahPesan", 
        "totalBayar"
      ],
      include: [
        {
          model: Pembayaran,
          as: "pesananResto",
          where: {
            statusPembayaran: "selesai",
            tanggalPembayaran: {
              [Op.gte]: weekAgo,
              [Op.lte]: today
            }
          },
          attributes: ["idPembayaran", "tanggalPembayaran"]
        },
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          where: {
            statusMakanan: "selesai"
          },
          attributes: [
            "idDetailPesanan", 
            "jumlahItemPesan", 
            "subtotalBayar", 
            "statusMakanan"
          ],
          include: [
            {
              model: Menu,
              as: "menu",
              attributes: ["namaMenu", "kategoriMenu"]
            }
          ]
        },
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan"]
        }
      ],
      order: [
        ["tanggalPesanResto", "DESC"]
      ]
    });

    return res.status(200).json({
      status: true,
      message: "Riwayat pesanan berhasil diambil",
      data: riwayatPesanan
    });
  } catch (error) {
    console.error("Error fetching riwayat pesanan:", error);
    return res.status(500).json({
      status: false,
      message: "Terjadi kesalahan saat mengambil riwayat pesanan",
      error: error.message
    });
  }
};

// Get detail pesanan
// export const getDetailPesananById = async (req, res) => {
//   try {
//     const { idPesananResto } = req.params;

//     const detailPesanan = await PesananResto.findOne({
//       where: { idPesananResto },
//       attributes: [
//         "idPesananResto", 
//         "jenisPesanan", 
//         "tanggalPesanResto", 
//         "tanggalKehadiran", 
//         "jumlahPesan", 
//         "totalBayar"
//       ],
//       include: [
//         {
//           model: DetailPesananResto,
//           as: "detailPesananResto",
//           attributes: [
//             "idDetailPesanan", 
//             "jumlahItemPesan", 
//             "subtotalBayar", 
//             "statusMakanan", 
//             "catatanPesanan"
//           ],
//           include: [
//             {
//               model: Menu,
//               as: "menu",
//               attributes: ["namaMenu", "kategoriMenu", "hargaMenu", "gambarMenu"]
//             }
//           ]
//         },
//         {
//           model: Pelanggan,
//           as: "pelanggan",
//           attributes: ["namaPelanggan", "noTelepon"]
//         },
//         {
//           model: Meja,
//           as: "meja",
//           attributes: ["namaMeja", "kapasitasMeja"]
//         },
//         {
//           model: Pembayaran,
//           as: "pesananResto",
//           attributes: ["idPembayaran", "tanggalPembayaran", "statusPembayaran"]
//         }
//       ]
//     });

//     if (!detailPesanan) {
//       return res.status(404).json({
//         status: false,
//         message: "Pesanan tidak ditemukan"
//       });
//     }

//     return res.status(200).json({
//       status: true,
//       message: "Detail pesanan berhasil diambil",
//       data: detailPesanan
//     });
//   } catch (error) {
//     console.error("Error fetching detail pesanan:", error);
//     return res.status(500).json({
//       status: false,
//       message: "Terjadi kesalahan saat mengambil detail pesanan",
//       error: error.message
//     });
//   }
// };

// Get statistik pesanan hari ini
// export const getStatistikPesananHariIni = async (req, res) => {
//   try {
//     const today = new Date();
//     today.setHours(0, 0, 0, 0);
    
//     const tomorrow = new Date(today);
//     tomorrow.setDate(tomorrow.getDate() + 1);

//     // Hitung total pesanan hari ini
//     const totalPesanan = await PesananResto.count({
//       include: [
//         {
//           model: Pembayaran,
//           as: "pesananResto",
//           where: {
//             statusPembayaran: "selesai"
//           }
//         }
//       ],
//       where: {
//         [Op.or]: [
//           // Untuk pesanan dine in dan take away
//           {
//             jenisPesanan: {
//               [Op.in]: ["dine in", "take away"]
//             },
//             tanggalPesanResto: {
//               [Op.gte]: today,
//               [Op.lt]: tomorrow
//             }
//           },
//           // Untuk pesanan prasmanan
//           {
//             jenisPesanan: "prasmanan",
//             tanggalKehadiran: {
//               [Op.gte]: today,
//               [Op.lt]: tomorrow
//             }
//           }
//         ]
//       }
//     });

//     // Hitung makanan yang sedang diproses
//     const makananDiproses = await DetailPesananResto.count({
//       where: {
//         statusMakanan: "di proses"
//       },
//       include: [
//         {
//           model: PesananResto,
//           as: "pesananResto",
//           where: {
//             [Op.or]: [
//               {
//                 jenisPesanan: {
//                   [Op.in]: ["dine in", "take away"]
//                 },
//                 tanggalPesanResto: {
//                   [Op.gte]: today,
//                   [Op.lt]: tomorrow
//                 }
//               },
//               {
//                 jenisPesanan: "prasmanan",
//                 tanggalKehadiran: {
//                   [Op.gte]: today,
//                   [Op.lt]: tomorrow
//                 }
//               }
//             ]
//           },
//           include: [
//             {
//               model: Pembayaran,
//               as: "pesananResto",
//               where: {
//                 statusPembayaran: "selesai"
//               }
//             }
//           ]
//         }
//       ]
//     });

//     // Hitung makanan yang selesai
//     const makananSelesai = await DetailPesananResto.count({
//       where: {
//         statusMakanan: "selesai"
//       },
//       include: [
//         {
//           model: PesananResto,
//           as: "pesananResto",
//           where: {
//             [Op.or]: [
//               {
//                 jenisPesanan: {
//                   [Op.in]: ["dine in", "take away"]
//                 },
//                 tanggalPesanResto: {
//                   [Op.gte]: today,
//                   [Op.lt]: tomorrow
//                 }
//               },
//               {
//                 jenisPesanan: "prasmanan",
//                 tanggalKehadiran: {
//                   [Op.gte]: today,
//                   [Op.lt]: tomorrow
//                 }
//               }
//             ]
//           },
//           include: [
//             {
//               model: Pembayaran,
//               as: "pesananResto",
//               where: {
//                 statusPembayaran: "selesai"
//               }
//             }
//           ]
//         }
//       ]
//     });

//     // Hitung makanan yang menunggu
//     const makananMenunggu = await DetailPesananResto.count({
//       where: {
//         statusMakanan: "menunggu"
//       },
//       include: [
//         {
//           model: PesananResto,
//           as: "pesananResto",
//           where: {
//             [Op.or]: [
//               {
//                 jenisPesanan: {
//                   [Op.in]: ["dine in", "take away"]
//                 },
//                 tanggalPesanResto: {
//                   [Op.gte]: today,
//                   [Op.lt]: tomorrow
//                 }
//               },
//               {
//                 jenisPesanan: "prasmanan",
//                 tanggalKehadiran: {
//                   [Op.gte]: today,
//                   [Op.lt]: tomorrow
//                 }
//               }
//             ]
//           },
//           include: [
//             {
//               model: Pembayaran,
//               as: "pesananResto",
//               where: {
//                 statusPembayaran: "selesai"
//               }
//             }
//           ]
//         }
//       ]
//     });

//     return res.status(200).json({
//       status: true,
//       message: "Statistik pesanan hari ini",
//       data: {
//         totalPesanan,
//         makananMenunggu,
//         makananDiproses,
//         makananSelesai
//       }
//     });
//   } catch (error) {
//     console.error("Error fetching statistik pesanan:", error);
//     return res.status(500).json({
//       status: false,
//       message: "Terjadi kesalahan saat mengambil statistik pesanan",
//       error: error.message
//     });
//   }
// };
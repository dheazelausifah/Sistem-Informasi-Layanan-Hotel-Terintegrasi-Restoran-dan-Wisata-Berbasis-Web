import Sequelize from "sequelize"; // Pastikan Sequelize diimpor
import Wisata from "../../models/wisata/wisataModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import PesananWisata from "../../models/wisata/pesananWisataModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import DetailPesananWisata from "../../models/wisata/detailPesananWisataModel.js";

import { Op } from "sequelize";

export const getDataCardWisata = async (req, res) => {
  try {
    const totalWisata = await Wisata.count();
    const totalPelanggan = await Pelanggan.count();
    const totalPesanan = await PesananWisata.count();

    // Join dengan pembayaran, filter hanya yang selesai
    const selesaiPembayaran = await Pembayaran.findAll({
      where: { statusPembayaran: "selesai" },
      attributes: ["idPesananWisata"],
    });

    const idPesananSelesai = selesaiPembayaran.map((item) => item.idPesananWisata);

    const totalPendapatan = await PesananWisata.sum("totalBayar", {
      where: {
        idPesananWisata: idPesananSelesai,
      },
    });

    res.status(200).json({
      totalWisata,
      totalPelanggan,
      totalPesanan,
      totalPendapatan: totalPendapatan || 0,
    });
  } catch (error) {
    console.error("Error fetching data card:", error);
    res.status(500).json({ message: "Terjadi kesalahan server" });
  }
};


export const getDataGrafikWisata = async (req, res) => {
  try {
    const { filter, minggu, bulan, tahun, tanggal } = req.query;
    const now = new Date();

    const mingguKe = parseInt(minggu, 10) || 1;
    const bulanKe = parseInt(bulan, 10) - 1 || now.getMonth();
    const tahunKe = parseInt(tahun, 10) || now.getFullYear();

    let pelangganData = [];

    /** === FILTER HARIAN === **/
    if (filter === "harian") {
      const targetDate = tanggal ? new Date(tanggal) : new Date(tahunKe, bulanKe, mingguKe * 7 - 6);
      const formattedDate = targetDate.toISOString().split("T")[0];

      const formattedStart = `${formattedDate} 00:00:00`;
      const formattedEnd = `${formattedDate} 23:59:59`;

      console.log(`📅 Query Harian: ${formattedDate} | ${formattedStart} - ${formattedEnd}`);

      pelangganData = await Pembayaran.findAll({
        attributes: [
          [Sequelize.literal("HOUR(tanggalPembayaran)"), "jam"],
          [Sequelize.fn("COUNT", Sequelize.col("idPesananWisata")), "jumlahPelanggan"],
        ],
        where: {
          statusPembayaran: "selesai",
          tanggalPembayaran: { [Op.between]: [formattedStart, formattedEnd] },
        },
        group: [Sequelize.literal("HOUR(tanggalPembayaran)")],
        raw: true,
      });

      // Format output jam 08:00 - 18:00
      const formattedData = Array.from({ length: 11 }, (_, i) => ({
        jam: `${i + 8}:00`,
        jumlahPelanggan: 0,
      }));

      pelangganData.forEach((item) => {
        const hour = parseInt(item.jam, 10);
        if (hour >= 8 && hour <= 18) {
          formattedData[hour - 8].jumlahPelanggan = parseInt(item.jumlahPelanggan, 10);
        }
      });

      console.log("✅ Data Final Harian:", formattedData);
      return res.status(200).json({ pelangganData: formattedData });
    }

    
    // WEEKLY VIEW - data by day of week
    else if (filter === "mingguan") {
      // FIXED: Improved calculation for week dates
      // Get the first day of the month
      const firstDayOfMonth = new Date(tahunKe, bulanKe, 1);
      
      // Define standard week ranges for consistency
      const weekRanges = [
        { start: 1, end: 7 },    // Week 1: 1-7
        { start: 8, end: 14 },   // Week 2: 8-14
        { start: 15, end: 21 },  // Week 3: 15-21
        { start: 22, end: 31 }   // Week 4: 22-end of month
      ];
      
      // Get the selected week range
      const selectedWeek = weekRanges[mingguKe - 1] || weekRanges[0];
      
      // Calculate start and end dates for the selected week
      let startOfWeek = new Date(tahunKe, bulanKe, selectedWeek.start);
      startOfWeek.setHours(0, 0, 0, 0);
      
      let endOfWeek = new Date(tahunKe, bulanKe, selectedWeek.end);
      endOfWeek.setHours(23, 59, 59, 999);
      
      // Ensure we don't go beyond month end
      const lastDayOfMonth = new Date(tahunKe, bulanKe + 1, 0);
      if (endOfWeek > lastDayOfMonth) {
        endOfWeek = new Date(lastDayOfMonth);
        endOfWeek.setHours(23, 59, 59, 999);
      }
      
      // Format for MySQL
      const formattedStart = startOfWeek.toISOString().slice(0, 19).replace("T", " ");
      const formattedEnd = endOfWeek.toISOString().slice(0, 19).replace("T", " ");
      
      console.log(`📅 Tanggal Query Mingguan (Minggu ke-${mingguKe}, Bulan ${bulanKe + 1}, Tahun ${tahunKe}):`);
      console.log("Start:", formattedStart, "(" + startOfWeek.getDate() + ")");
      console.log("End  :", formattedEnd, "(" + endOfWeek.getDate() + ")");
      
      // Query to database - group by day name
      pelangganData = await Pembayaran.findAll({
        attributes: [
          [Sequelize.fn("DAYNAME", Sequelize.col("tanggalPembayaran")), "hari"],
          [Sequelize.fn("COUNT", Sequelize.col("idPesananWisata")), "jumlahPelanggan"],
        ],
        where: {
          statusPembayaran: "selesai",
          tanggalPembayaran: {
            [Op.between]: [formattedStart, formattedEnd],
          },
        },
        group: [Sequelize.fn("DAYNAME", Sequelize.col("tanggalPembayaran"))],
        raw: true,
      });
      
      console.log("📊 Data Pelanggan Mingguan dari Database:", pelangganData);
      
      // Default data for all days of the week
      const formattedData = [
        { hari: "Monday", jumlahPelanggan: 0 },
        { hari: "Tuesday", jumlahPelanggan: 0 },
        { hari: "Wednesday", jumlahPelanggan: 0 },
        { hari: "Thursday", jumlahPelanggan: 0 },
        { hari: "Friday", jumlahPelanggan: 0 },
        { hari: "Saturday", jumlahPelanggan: 0 },
        { hari: "Sunday", jumlahPelanggan: 0 },
      ];
      
      // Map query results to days
      pelangganData.forEach((item) => {
        const index = formattedData.findIndex((d) => d.hari === item.hari);
        if (index !== -1) {
          formattedData[index].jumlahPelanggan = parseInt(item.jumlahPelanggan, 10);
        }
      });
      
      console.log("✅ Data Final Mingguan yang Dikirim:", formattedData);
      return res.status(200).json({ pelangganData: formattedData });
    }
    
    // MONTHLY VIEW - data by week of month
    else if (filter === "bulanan") {
      // Get first and last day of selected month
      const firstDayOfMonth = new Date(tahunKe, bulanKe, 1);
      const lastDayOfMonth = new Date(tahunKe, bulanKe + 1, 0);
      
      // Format for MySQL
      const formattedStart = firstDayOfMonth.toISOString().slice(0, 19).replace("T", " ");
      const formattedEnd = lastDayOfMonth.toISOString().slice(0, 19).replace("T", " ");
      
      console.log(`📅 Tanggal Query Bulanan (Bulan ${bulanKe + 1}, Tahun ${tahunKe}):`);
      console.log("Start:", formattedStart);
      console.log("End  :", formattedEnd);
      
      // Query to database - get all data for the month
      const monthData = await Pembayaran.findAll({
        attributes: [
          "tanggalPembayaran",
          "idPesananWisata",
        ],
        where: {
          statusPembayaran: "selesai",
          tanggalPembayaran: {
            [Op.between]: [formattedStart, formattedEnd],
          },
        },
        raw: true,
      });
      
      // FIXED: Use consistent week definitions
      const weeklyData = [
        { minggu: 1, jumlahPelanggan: 0 },
        { minggu: 2, jumlahPelanggan: 0 },
        { minggu: 3, jumlahPelanggan: 0 },
        { minggu: 4, jumlahPelanggan: 0 },
      ];
      
      // Define week ranges
      const weekRanges = [
        { start: 1, end: 7 },    // Week 1: 1-7
        { start: 8, end: 14 },   // Week 2: 8-14
        { start: 15, end: 21 },  // Week 3: 15-21
        { start: 22, end: 31 }   // Week 4: 22-end of month
      ];
      
      // Group data by week of month using the same definition
      monthData.forEach(item => {
        const date = new Date(item.tanggalPembayaran);
        const dayOfMonth = date.getDate();
        
        // Determine which week the day falls into
        const weekIndex = weekRanges.findIndex(range => 
          dayOfMonth >= range.start && dayOfMonth <= range.end
        );
        
        if (weekIndex !== -1) {
          weeklyData[weekIndex].jumlahPelanggan++;
        }
      });
      
      // Format for response
      const formattedData = weeklyData.map(week => ({
        minggu: `Minggu ke-${week.minggu}`,
        jumlahPelanggan: week.jumlahPelanggan
      }));
      
      console.log("✅ Data Final Bulanan yang Dikirim:", formattedData);
      return res.status(200).json({ pelangganData: formattedData });
    }
    
    // Default response if no valid filter specified
    return res.status(400).json({ 
      message: "Invalid filter parameter. Use 'harian', 'mingguan', or 'bulanan'.",
      pelangganData: [] 
    });
    
  } catch (error) {
    console.error("❌ Error fetching grafik data:", error);
    res.status(500).json({ message: "Terjadi kesalahan server", error: error.message });
  }
};

export const getDataGrafikPemasukan = async (req, res) => {
  try {
    const { filter, minggu, bulan, tahun } = req.query;
    const now = new Date();

    const mingguKe = parseInt(minggu, 10) || 1;
    const bulanKe = parseInt(bulan, 10) || now.getMonth() + 1;
    const tahunKe = parseInt(tahun, 10) || now.getFullYear();

    let pemasukanData = [];

    /** === FILTER MINGGUAN === **/
    if (filter === "mingguan") {
      const firstDayOfMonth = new Date(tahunKe, bulanKe - 1, 1);
      const weekRanges = [
        { start: 1, end: 7 },
        { start: 8, end: 14 },
        { start: 15, end: 21 },
        { start: 22, end: 31 },
      ];

      const selectedWeek = weekRanges[mingguKe - 1] || weekRanges[0];

      let startOfWeek = new Date(tahunKe, bulanKe - 1, selectedWeek.start);
      startOfWeek.setHours(0, 0, 0, 0);

      let endOfWeek = new Date(tahunKe, bulanKe - 1, selectedWeek.end);
      endOfWeek.setHours(23, 59, 59, 999);

      const lastDayOfMonth = new Date(tahunKe, bulanKe, 0);
      if (endOfWeek > lastDayOfMonth) {
        endOfWeek = new Date(lastDayOfMonth);
        endOfWeek.setHours(23, 59, 59, 999);
      }

      const formattedStart = startOfWeek.toISOString().slice(0, 19).replace("T", " ");
      const formattedEnd = endOfWeek.toISOString().slice(0, 19).replace("T", " ");

      console.log(`📅 Query Mingguan: ${formattedStart} - ${formattedEnd}`);

      pemasukanData = await Pembayaran.findAll({
        attributes: [
          [Sequelize.fn("DAYNAME", Sequelize.col("tanggalPembayaran")), "hari"],
          [Sequelize.fn("SUM", Sequelize.col("detailPembayaran.nominalBayar")), "totalPemasukan"],
        ],
        include: [
          {
            model: DetailPembayaran,
            as: "detailPembayaran",
            attributes: [],
          },
        ],
        where: {
          jenisTransaksi: "wisata",
          statusPembayaran: "selesai",
          tanggalPembayaran: {
            [Sequelize.Op.between]: [formattedStart, formattedEnd],
          },
        },
        group: [Sequelize.fn("DAYNAME", Sequelize.col("tanggalPembayaran"))],
        raw: true,
      });

      const formattedData = [
        { hari: "Monday", totalPemasukan: 0 },
        { hari: "Tuesday", totalPemasukan: 0 },
        { hari: "Wednesday", totalPemasukan: 0 },
        { hari: "Thursday", totalPemasukan: 0 },
        { hari: "Friday", totalPemasukan: 0 },
        { hari: "Saturday", totalPemasukan: 0 },
        { hari: "Sunday", totalPemasukan: 0 },
      ];

      pemasukanData.forEach((item) => {
        const index = formattedData.findIndex((d) => d.hari === item.hari);
        if (index !== -1) {
          formattedData[index].totalPemasukan = parseInt(item.totalPemasukan, 10);
        }
      });

      return res.status(200).json({ pemasukanData: formattedData });
    }

    if (filter === "bulanan") {
      console.log("🔥 bulanKe dari frontend:", bulanKe);
    
      const firstDayOfMonth = new Date(Date.UTC(tahunKe, bulanKe - 1, 1, 0, 0, 0));  
const lastDayOfMonth = new Date(Date.UTC(tahunKe, bulanKe, 0, 23, 59, 59));  
            
      const formattedStart = firstDayOfMonth.toISOString().slice(0, 19).replace("T", " ");
      const formattedEnd = lastDayOfMonth.toISOString().slice(0, 19).replace("T", " ");
    
      console.log(`📅 Query Bulanan (FIXED): ${formattedStart} - ${formattedEnd}`);
    
      // 🚀 Query ke database dengan filter langsung di Pembayaran
      pemasukanData = await Pembayaran.findAll({
        attributes: [
          [Sequelize.literal(
            `CASE 
              WHEN DAY(tanggalPembayaran) BETWEEN 1 AND 7 THEN 1 
              WHEN DAY(tanggalPembayaran) BETWEEN 8 AND 14 THEN 2 
              WHEN DAY(tanggalPembayaran) BETWEEN 15 AND 21 THEN 3 
              ELSE 4 
            END`
          ), "minggu"],
          [Sequelize.fn("SUM", Sequelize.col("detailPembayaran.nominalBayar")), "totalPemasukan"],
        ],
        include: [
          {
            model: DetailPembayaran,
            as: "detailPembayaran",
            attributes: [],
          },
        ],
        where: {
          jenisTransaksi: "wisata", // ✅ Filter langsung di Pembayaran
          statusPembayaran: "selesai",
          tanggalPembayaran: {
            [Sequelize.Op.between]: [formattedStart, formattedEnd],
          },
        },
        group: ["minggu"],
        raw: true,
      });
    
      // ✅ Pastikan semua minggu ada (default 0)
      const totalMinggu = 4;
      const mingguLengkap = Array.from({ length: totalMinggu }, (_, i) => ({
        minggu: i + 1,
        totalPemasukan: 0,
      }));
    
      pemasukanData.forEach((item) => {
        const weekIndex = item.minggu - 1;
        if (weekIndex >= 0 && weekIndex < mingguLengkap.length) {
          mingguLengkap[weekIndex].totalPemasukan = parseInt(item.totalPemasukan, 10);
        }
      });
    
      console.log("🔥 Data yang dikirim ke frontend (FIXED):", JSON.stringify(mingguLengkap, null, 2));
    
      return res.status(200).json({ pemasukanData: mingguLengkap });
    }
    
  
    /** === FILTER TAHUNAN === **/
    else if (filter === "tahunan") {
      const startOfYear = new Date(tahunKe, 0, 1);
      const endOfYear = new Date(tahunKe, 11, 31, 23, 59, 59, 999);
    
      const formattedStart = startOfYear.toISOString().slice(0, 19).replace("T", " ");
      const formattedEnd = endOfYear.toISOString().slice(0, 19).replace("T", " ");
    
      console.log(`📅 Query Tahunan: ${formattedStart} - ${formattedEnd}`);
    
      pemasukanData = await Pembayaran.findAll({
        attributes: [
          [Sequelize.fn("MONTH", Sequelize.col("tanggalPembayaran")), "bulanIndex"],
          [Sequelize.fn("SUM", Sequelize.col("detailPembayaran.nominalBayar")), "totalPemasukan"],
        ],
        include: [
          {
            model: DetailPembayaran,
            as: "detailPembayaran",
            attributes: [],
          },
        ],
        where: {
          jenisTransaksi: "wisata",
          statusPembayaran: "selesai",
          tanggalPembayaran: {
            [Sequelize.Op.between]: [formattedStart, formattedEnd],
          },
        },
        group: ["bulanIndex"],
        raw: true,
      });
    
      // 🚀 Tambahkan semua bulan supaya sumbu X tetap ada!
      const bulanLengkap = Array.from({ length: 12 }, (_, i) => ({
        bulanIndex: i + 1,
        totalPemasukan: 0,
      }));
    
      pemasukanData.forEach((item) => {
        bulanLengkap[item.bulanIndex - 1].totalPemasukan = parseInt(item.totalPemasukan, 10);
      });
    
      console.log("🔥 Data yang dikirim ke frontend:", JSON.stringify(pemasukanData, null, 2));
return res.status(200).json({ pemasukanData: bulanLengkap });
    }
    
    

    return res.status(400).json({ message: "Invalid filter parameter.", pemasukanData: [] });
  } catch (error) {
    console.error("❌ Error fetching grafik pemasukan:", error);
    res.status(500).json({ message: "Terjadi kesalahan server", error: error.message });
  }
};

export const getDataPieWisataTerlaris = async (req, res) => {
  try {
    const { filter, minggu, bulan, tahun } = req.query;
    const now = new Date();

    const mingguKe = parseInt(minggu, 10) || 1;
    const bulanKe = parseInt(bulan, 10) || now.getMonth() + 1;
    const tahunKe = parseInt(tahun, 10) || now.getFullYear();

    let startDate, endDate;

    /** === FILTER MINGGUAN === **/
    if (filter === "mingguan") {
      const weekRanges = [
        { start: 1, end: 7 },
        { start: 8, end: 14 },
        { start: 15, end: 21 },
        { start: 22, end: 31 },
      ];
      const selectedWeek = weekRanges[mingguKe - 1] || weekRanges[0];

      startDate = new Date(tahunKe, bulanKe - 1, selectedWeek.start);
      endDate = new Date(tahunKe, bulanKe - 1, selectedWeek.end);
    } 
    /** === FILTER BULANAN === **/
    else if (filter === "bulanan") {
      startDate = new Date(tahunKe, bulanKe - 1, 1);
      endDate = new Date(tahunKe, bulanKe, 0);
    } 
    /** === FILTER TAHUNAN === **/
    else if (filter === "tahunan") {
      startDate = new Date(tahunKe, 0, 1);
      endDate = new Date(tahunKe, 11, 31);
    } 
    /** === FILTER TIDAK VALID === **/
    else {
      return res.status(400).json({ message: "Invalid filter parameter.", wisataTerlarisData: [] });
    }

    // Format tanggal agar sesuai dengan database
    const formattedStart = startDate.toISOString().slice(0, 19).replace("T", " ");
    const formattedEnd = endDate.toISOString().slice(0, 19).replace("T", " ");

    console.log(`📅 Query Wisata Terlaris: ${formattedStart} - ${formattedEnd}`);

    // Query wisata terlaris
    const wisataTerlarisData = await DetailPesananWisata.findAll({
      attributes: [
        [Sequelize.col("wisata.namaWisata"), "namaWisata"],
        [Sequelize.fn("SUM", Sequelize.col("jumlahTiket")), "totalTiket"],
      ],
      include: [
        {
          model: Wisata,
          as: "wisata",
          attributes: [],
          required: true,
        },
      ],
      where: {
        createdAt: {
          [Op.between]: [formattedStart, formattedEnd],
        },
      },
      group: ["wisata.idWisata"],
      order: [[Sequelize.literal("totalTiket"), "DESC"]],
      raw: true,
      limit: 10,
    });

    console.log("🎯 Data Wisata Terlaris:", wisataTerlarisData);

    if (wisataTerlarisData.length === 0) {
      return res.status(200).json({ message: "Tidak ada data wisata terlaris.", data: [] });
    }

    return res.status(200).json(wisataTerlarisData);
  } catch (error) {
    console.error("❌ Error fetching wisata terlaris:", error);
    res.status(500).json({ message: "Terjadi kesalahan server", error: error.message });
  }
};

export const getJenisPesanan = async (req, res) => {
  try {
    const { filter, minggu, bulan, tahun } = req.query;
    const now = new Date();

    const mingguKe = parseInt(minggu, 10) || 1;
    const bulanKe = parseInt(bulan, 10) || now.getMonth() + 1;
    const tahunKe = parseInt(tahun, 10) || now.getFullYear();

    let startDate, endDate;

    /** === FILTER MINGGUAN === **/
    if (filter === "mingguan") {
      const weekRanges = [
        { start: 1, end: 7 },
        { start: 8, end: 14 },
        { start: 15, end: 21 },
        { start: 22, end: 31 },
      ];
      const selectedWeek = weekRanges[mingguKe - 1] || weekRanges[0];

      startDate = new Date(tahunKe, bulanKe - 1, selectedWeek.start);
      endDate = new Date(tahunKe, bulanKe - 1, selectedWeek.end);
    } 
    /** === FILTER BULANAN === **/
    else if (filter === "bulanan") {
      startDate = new Date(tahunKe, bulanKe - 1, 1);
      endDate = new Date(tahunKe, bulanKe, 0);
    } 
    /** === FILTER TAHUNAN === **/
    else if (filter === "tahunan") {
      startDate = new Date(tahunKe, 0, 1);
      endDate = new Date(tahunKe, 11, 31);
    } 
    /** === FILTER TIDAK VALID === **/
    else {
      return res.status(400).json({ message: "Invalid filter parameter.", data: {} });
    }

    // Format tanggal agar sesuai dengan database
    const formattedStart = startDate.toISOString().slice(0, 19).replace("T", " ");
    const formattedEnd = endDate.toISOString().slice(0, 19).replace("T", " ");

    console.log(`📅 Query Jenis Pesanan: ${formattedStart} - ${formattedEnd}`);

    // Query jumlah pesanan berdasarkan jenisPesanan
    const pesananData = await PesananWisata.findAll({
      attributes: [
        ["jenisPesanan", "jenisPesanan"],
        [Sequelize.fn("COUNT", Sequelize.col("jenisPesanan")), "totalPesanan"]
      ],
      where: {
        createdAt: {
          [Op.between]: [formattedStart, formattedEnd],
        },
      },
      group: ["jenisPesanan"],
      raw: true,
    });

    console.log("🎯 Data Jenis Pesanan:", pesananData);

    // Konversi data ke dalam format JSON
    const result = pesananData.reduce((acc, item) => {
      acc[item.jenisPesanan] = parseInt(item.totalPesanan, 10);
      return acc;
    }, {});

    return res.status(200).json(result);
  } catch (error) {
    console.error("❌ Error fetching jenis pesanan:", error);
    res.status(500).json({ message: "Terjadi kesalahan server", error: error.message });
  }
};

// Controller untuk mengambil data Order List Pesanan Wisata

export const getOrderList = async (req, res) => {
  try {
      let orders = await PesananWisata.findAll({
          include: [
              {
                  model: Pelanggan,
                  as: "pelanggan", // Tambahkan alias yang sesuai dengan model
                  attributes: ["namaPelanggan"]
              },
              {
                  model: DetailPesananWisata,
                  as: "detailPesanan", // Sesuaikan dengan alias di asosiasi
                  attributes: ["jumlahTiket"],
                  include: [{
                      model: Wisata,
                      as: "wisata", // Pastikan sesuai dengan alias model
                      attributes: ["namaWisata"]
                  }]
              },
              {
                  model: Pembayaran,
                  as: "pembayarans", // Sesuaikan dengan alias di asosiasi
                  attributes: ["statusPembayaran"]
              }
          ],
          order: [["tanggalKunjungan", "ASC"]]
      });

      const today = new Date();
      orders = orders.map(order => {
        const visitDate = new Date(order.tanggalKunjungan);
        if (isNaN(visitDate)) return order;
    
        const diffTime = visitDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
        let statusKunjungan = "Belum Mendekati Hari H";
        if (order.jenisPesanan === "RESERVASI") {
            if (diffDays <= 3 && diffDays > 0) {
                statusKunjungan = "Sudah Mendekati Hari H";
            } else if (diffDays <= 0) {
                statusKunjungan = "Acara Sudah Selesai";
            }
        } else if (order.jenisPesanan === "LOKET") {
            statusKunjungan = "Acara Hari H";
        }
    
        // Perbaikan status pembayaran
        const statusPembayaran = order.pembayarans?.length > 0 
            ? order.pembayarans[order.pembayarans.length - 1].statusPembayaran 
            : "Belum Bayar";
    
        return {
            id: order.id,
            tanggalPesan: order.tanggalPesan,
            tanggalKunjungan: order.tanggalKunjungan,
            namaPelanggan: order.pelanggan?.namaPelanggan || "Unknown",
            jenisPesanan: order.jenisPesanan,
            wisata: order.detailPesanan?.map(dp => ({
                namaWisata: dp.wisata?.namaWisata || "Unknown",
                jumlahTiket: dp.jumlahTiket || 0
            })) || [],
            totalBayar: order.totalBayar || 0,
            statusKunjungan,
            statusPembayaran
        };
    });
    
      res.json({ success: true, data: orders });
  } catch (error) {
      console.error("Error fetching order list:", error);
      res.status(500).json({ success: false, message: "Terjadi kesalahan pada server" });
  }
};

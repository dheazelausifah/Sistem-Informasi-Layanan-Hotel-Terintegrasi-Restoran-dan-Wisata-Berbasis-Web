import { Op } from "sequelize"; 
import { fn, col, literal } from 'sequelize';
import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Menu from "../../models/resto/menuModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import { Sequelize } from "sequelize";
import dayjs from "dayjs";

export const getDashboardRestoData = async (req, res) => {
  try {
    // Hitung total pesanan restoran
    const totalPesanan = await PesananResto.count();

    // Hitung total pelanggan yang pernah memesan
    const totalPelanggan = await Pelanggan.count();

    // Hitung total menu yang tersedia
    const totalMenu = await Menu.count({
      where: { statusKetersediaan: "Tersedia" },
    });

    // Hitung total pemasukan dari pesanan restoran yang sudah dibayar
    const totalPemasukan = await Pembayaran.sum("totalTagihan", {
      where: {
        jenisTransaksi: "resto",
        statusPembayaran: "selesai",
      },
    });

    res.status(200).json({
      totalPesanan,
      totalPelanggan,
      totalMenu,
      totalPemasukan: totalPemasukan || 0,
    });
  } catch (error) {
    res.status(500).json({ message: "Terjadi kesalahan", error: error.message });
  }
};
// pemasukan resto
export const getPemasukanChart = async (req, res) => {
  try {
    const { filter, tahun, bulan, minggu } = req.query;
    let tanggalMulai, tanggalAkhir;
    let labels = [];
    let chartData = [];
    let labelFormat = "hari";
    let whereCondition = {
      jenisTransaksi: "resto",
      statusPembayaran: "selesai",
    };

    if (!filter) {
      return res.status(400).json({ success: false, message: "Parameter filter wajib diisi" });
    }

    // 🔹 Filter MINGGUAN - DIPERBAIKI sesuai JSX
    if (filter === "mingguan") {
      if (!tahun || !bulan || !minggu) {
        return res.status(400).json({ success: false, message: "Parameter tahun, bulan, dan minggu wajib diisi untuk filter mingguan" });
      }
      
      // Implementasi yang sama dengan JSX - mulai dari tanggal 1
      const firstDay = new Date(parseInt(tahun), parseInt(bulan) - 1, 1);
      const lastDay = new Date(parseInt(tahun), parseInt(bulan), 0);
      
      let weeks = [];
      let currentStart = new Date(firstDay);
      
      // Mulai dari tanggal 1, bukan mencari hari Senin
      while (currentStart <= lastDay) {
        let currentEnd = new Date(currentStart);
        currentEnd.setDate(currentStart.getDate() + 6);
        
        // Pastikan end date tidak melewati akhir bulan
        if (currentEnd > lastDay) {
          currentEnd = new Date(lastDay);
        }
        
        weeks.push({
          start: new Date(currentStart),
          end: new Date(currentEnd)
        });
        
        currentStart.setDate(currentStart.getDate() + 7);
      }
      
      if (parseInt(minggu) > weeks.length) {
        return res.status(400).json({ success: false, message: "Minggu tidak valid untuk bulan ini" });
      }
      
      // Ambil minggu yang dipilih
      const selectedWeek = weeks[parseInt(minggu) - 1];
      tanggalMulai = selectedWeek.start;
      tanggalAkhir = selectedWeek.end;
      
      whereCondition["$pembayaran.tanggalPembayaran$"] = {
        [Sequelize.Op.between]: [tanggalMulai, tanggalAkhir],
      };
      
      // Generate labels untuk setiap hari dalam rentang minggu yang dipilih
      const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
      labels = [];
      chartData = [];
      
      let currentDate = new Date(tanggalMulai);
      while (currentDate <= tanggalAkhir) {
        const dayIndex = currentDate.getDay(); // 0 = Minggu, 1 = Senin, dst.
        const dayName = dayNames[dayIndex];
        const dayNumber = currentDate.getDate();
        
        labels.push(`${dayName} (${dayNumber})`);
        chartData.push(0);
        
        currentDate.setDate(currentDate.getDate() + 1);
      }
      
      // Fetch data dari database
      const data = await DetailPembayaran.findAll({
        attributes: [
          [Sequelize.fn("DATE", Sequelize.col("pembayaran.tanggalPembayaran")), "tanggal"],
          [Sequelize.fn("SUM", Sequelize.col("nominalBayar")), "totalPemasukan"],
        ],
        include: [{ model: Pembayaran, as: "pembayaran", attributes: [], where: whereCondition }],
        group: [Sequelize.fn("DATE", Sequelize.col("pembayaran.tanggalPembayaran"))],
        order: [[Sequelize.fn("DATE", Sequelize.col("pembayaran.tanggalPembayaran")), "ASC"]],
        raw: true,
      });
      
      // Map data ke chartData berdasarkan tanggal
      data.forEach((item) => {
        const itemDate = new Date(item.tanggal);
        const daysDiff = Math.floor((itemDate - tanggalMulai) / (1000 * 60 * 60 * 24));
        
        if (daysDiff >= 0 && daysDiff < chartData.length) {
          chartData[daysDiff] = parseFloat(item.totalPemasukan);
        }
      });
    }
    
    // 🔹 Filter BULANAN (Tanggal 1 - Akhir Bulan)
    else if (filter === "bulanan") {
      if (!tahun || !bulan) {
        return res.status(400).json({ success: false, message: "Parameter tahun dan bulan wajib diisi untuk filter bulanan" });
      }
      
      const startDate = new Date(parseInt(tahun), parseInt(bulan) - 1, 1);
      const endDate = new Date(parseInt(tahun), parseInt(bulan), 0);
      
      tanggalMulai = startDate;
      tanggalAkhir = endDate;
      labelFormat = "tanggal";
      
      whereCondition["$pembayaran.tanggalPembayaran$"] = {
        [Sequelize.Op.between]: [tanggalMulai, tanggalAkhir],
      };
      
      // Membuat label untuk setiap tanggal dalam bulan
      const lastDay = endDate.getDate();
      labels = [];
      chartData = [];
      
      for (let i = 1; i <= lastDay; i++) {
        labels.push(i.toString());
        chartData.push(0);
      }
      
      const data = await DetailPembayaran.findAll({
        attributes: [
          [Sequelize.fn("DAY", Sequelize.col("pembayaran.tanggalPembayaran")), "day"],
          [Sequelize.fn("SUM", Sequelize.col("nominalBayar")), "totalPemasukan"],
        ],
        include: [{ model: Pembayaran, as: "pembayaran", attributes: [], where: whereCondition }],
        group: [Sequelize.fn("DAY", Sequelize.col("pembayaran.tanggalPembayaran"))],
        order: [[Sequelize.fn("DAY", Sequelize.col("pembayaran.tanggalPembayaran")), "ASC"]],
        raw: true,
      });
      
      data.forEach((item) => {
        const dayIndex = parseInt(item.day) - 1;
        if (dayIndex >= 0 && dayIndex < chartData.length) {
          chartData[dayIndex] = parseFloat(item.totalPemasukan);
        }
      });
    }
    
    // 🔹 Filter TAHUNAN (Januari - Desember)
    else if (filter === "tahunan") {
      if (!tahun) {
        return res.status(400).json({ success: false, message: "Parameter tahun wajib diisi untuk filter tahunan" });
      }
      
      tanggalMulai = new Date(`${tahun}-01-01`);
      tanggalAkhir = new Date(`${tahun}-12-31`);
      labelFormat = "bulan";
      
      whereCondition["$pembayaran.tanggalPembayaran$"] = Sequelize.where(
        Sequelize.fn("YEAR", Sequelize.col("pembayaran.tanggalPembayaran")),
        parseInt(tahun)
      );
      
      // Membuat label untuk setiap bulan
      const bulanNames = [
        "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
        "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
      ];
      
      labels = bulanNames;
      chartData = Array(12).fill(0);
      
      const data = await DetailPembayaran.findAll({
        attributes: [
          [Sequelize.fn("MONTH", Sequelize.col("pembayaran.tanggalPembayaran")), "month"],
          [Sequelize.fn("SUM", Sequelize.col("nominalBayar")), "totalPemasukan"],
        ],
        include: [{ model: Pembayaran, as: "pembayaran", attributes: [], where: whereCondition }],
        group: [Sequelize.fn("MONTH", Sequelize.col("pembayaran.tanggalPembayaran"))],
        order: [["month", "ASC"]],
        raw: true,
      });
      
      data.forEach((item) => {
        const monthIndex = parseInt(item.month) - 1;
        chartData[monthIndex] = parseFloat(item.totalPemasukan);
      });
    } 
    else {
      return res.status(400).json({ success: false, message: "Parameter filter tidak valid" });
    }
    
    // Format respons
    const formattedData = labels.map((label, index) => {
      return {
        label,
        totalPemasukan: chartData[index] || 0
      };
    });
    
    return res.status(200).json({ 
      success: true,
      filter,
      labelFormat,
      data: formattedData,
      period: { 
        tahun, 
        bulan, 
        minggu, 
        tanggalMulai: tanggalMulai ? tanggalMulai.toISOString().split('T')[0] : null, 
        tanggalAkhir: tanggalAkhir ? tanggalAkhir.toISOString().split('T')[0] : null 
      }
    });
    
  } catch (error) {
    console.error("Error fetching pemasukan chart data:", error);
    res.status(500).json({ success: false, message: "Terjadi kesalahan", error: error.message });
  }
};

export const getMetodePemesananResto = async (req, res) => {
  try {
    const { start, end } = req.query; // Ambil start & end dari query parameter
    if (!start || !end) {
      return res.status(400).json({ message: "Start date and end date are required" });
    }

    const data = await PesananResto.findAll({
      attributes: ["jenisPesanan"],
      include: [
        {
          model: Pembayaran,
          as: "pembayarans",
          attributes: [],
          where: { statusPembayaran: "selesai" },
        },
      ],
      where: {
        createdAt: {
          [Op.between]: [
            dayjs(start).startOf("day").toDate(),
            dayjs(end).endOf("day").toDate(),
          ],
        },
      },
    });

    const layananTetap = ["Dine in", "Take away", "Prasmanan", "layanan wisata (Dine in)", "layanan wisata (Take away)",  "layanan hotel (Room service)"];
    const metodeCount = data.reduce((acc, item) => {
      acc[item.jenisPesanan] = (acc[item.jenisPesanan] || 0) + 1;
      return acc;
    }, {});

    const chartData = layananTetap.map((key) => ({
      name: key,
      value: metodeCount[key] || 0,
    }));

    res.json({ chartData });
  } catch (error) {
    console.error("Error fetching metode pemesanan data:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// kalender pesanan resto
export const getKalenderPesanan = async (req, res) => {
  try {
    const { tahun, bulan } = req.params;

    const pesanan = await PesananResto.findAll({
      where: {
        jenisPesanan: {
          [Op.in]: ["prasmanan", "layanan wisata", "layanan hotel"],
        },
        [Op.and]: [
          Sequelize.where(Sequelize.fn("YEAR", Sequelize.col("tanggalKehadiran")), tahun),
          Sequelize.where(Sequelize.fn("MONTH", Sequelize.col("tanggalKehadiran")), bulan),
        ],
      },
      include: [
        {
          model: Pembayaran,
          as: "pembayarans",
          where: {
            jenisTransaksi: "resto",
            statusPembayaran: ["selesai","berjalan"]
          },
          attributes: [],
        },
      ],
      attributes: ["idPesananResto", "jenisPesanan", "tanggalKehadiran"], // Sesuaikan primary key
      raw: true,
    });

    let pesananPerHari = {};

    pesanan.forEach((row) => {
      const tanggal = new Date(row.tanggalKehadiran).getDate();
      const jam = new Date(row.tanggalKehadiran).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });

      if (!pesananPerHari[tanggal]) pesananPerHari[tanggal] = [];
      pesananPerHari[tanggal].push(`${row.jenisPesanan} Jam: ${jam}`);
    });

    return res.json({
      bulan: `${tahun}-${bulan.padStart(2, "0")}`,
      pesanan_per_hari: pesananPerHari,
    });
  } catch (error) {
    console.error("Error mengambil data kalender:", error);
    res.status(500).json({ message: "Terjadi kesalahan pada server" });
  }
};

// grafik pesanan resto
export const getGrafikPesananResto = async (req, res) => {
  try {
    const { filter, tahun, bulan, minggu } = req.query;
    let tanggalMulai, tanggalAkhir;
    let labels = [];
    let chartData = [];
    let labelFormat = "hari";
    let groupByFormat = "%Y-%m-%d";

    if (!filter) {
      return res.status(400).json({ success: false, message: "Parameter filter wajib diisi" });
    }

    // 🔹 Filter MINGGUAN - DIPERBAIKI sesuai JSX dan controller pemasukan
    if (filter === "mingguan") {
      if (!tahun || !bulan || !minggu) {
        return res.status(400).json({ success: false, message: "Parameter tahun, bulan, dan minggu wajib diisi untuk filter mingguan" });
      }
    
      // Implementasi yang sama dengan JSX - mulai dari tanggal 1
      const firstDay = new Date(parseInt(tahun), parseInt(bulan) - 1, 1);
      const lastDay = new Date(parseInt(tahun), parseInt(bulan), 0);

      let weeks = [];
      let currentStart = new Date(firstDay);
      
      // Mulai dari tanggal 1, bukan mencari hari Senin
      while (currentStart <= lastDay) {
        let currentEnd = new Date(currentStart);
        currentEnd.setDate(currentStart.getDate() + 6);
        
        // Pastikan end date tidak melewati akhir bulan
        if (currentEnd > lastDay) {
          currentEnd = new Date(lastDay);
        }
        
        weeks.push({
          start: new Date(currentStart),
          end: new Date(currentEnd)
        });
        
        currentStart.setDate(currentStart.getDate() + 7);
      }
    
      if (parseInt(minggu) > weeks.length) {
        return res.status(400).json({ success: false, message: "Minggu tidak valid untuk bulan ini" });
      }
    
      // Ambil minggu yang dipilih
      const selectedWeek = weeks[parseInt(minggu) - 1];
      tanggalMulai = selectedWeek.start.toISOString().split("T")[0];
      tanggalAkhir = selectedWeek.end.toISOString().split("T")[0];
      
      // Generate labels untuk setiap hari dalam rentang minggu yang dipilih - SAMA DENGAN PEMASUKAN
      const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
      labels = [];
      chartData = [];
      
      let currentDate = new Date(selectedWeek.start);
      while (currentDate <= selectedWeek.end) {
        const dayIndex = currentDate.getDay(); // 0 = Minggu, 1 = Senin, dst.
        const dayName = dayNames[dayIndex];
        const dayNumber = currentDate.getDate();
        
        labels.push({
          label: currentDate.toISOString().split("T")[0],
          displayLabel: `${dayName} (${dayNumber})`
        });
        chartData.push(0);
        
        currentDate.setDate(currentDate.getDate() + 1);
      }
      
      // Query database untuk data mingguan
      const totalPesanan = await PesananResto.findAll({
        attributes: [
          [Sequelize.fn("DATE", Sequelize.col("pesananResto.tanggalPesanResto")), "tanggal"],
          [Sequelize.fn("COUNT", Sequelize.col("pesananResto.idPesananResto")), "totalPesanan"]
        ],
        include: [{
          model: Pembayaran,
          as: "pembayarans",
          required: true,
          attributes: [],
          where: { statusPembayaran: "selesai" }
        }],
        where: {
          tanggalPesanResto: { [Op.between]: [tanggalMulai, tanggalAkhir] }
        },
        group: [Sequelize.fn("DATE", Sequelize.col("tanggalPesanResto"))],
        order: [[Sequelize.fn("DATE", Sequelize.col("tanggalPesanResto")), "ASC"]],
        raw: true
      });
      
      // Map data ke chartData berdasarkan tanggal
      totalPesanan.forEach((item) => {
        const itemDate = new Date(item.tanggal);
        const startDate = new Date(selectedWeek.start);
        const daysDiff = Math.floor((itemDate - startDate) / (1000 * 60 * 60 * 24));
        
        if (daysDiff >= 0 && daysDiff < labels.length) {
          chartData[daysDiff] = parseInt(item.totalPesanan);
        }
      });
      
      // Format data untuk response
      const formattedData = labels.map((labelItem, index) => {
        return {
          label: labelItem.displayLabel,
          totalPesanan: chartData[index] || 0
        };
      });
      
      return res.json({ 
        success: true, 
        filter, 
        labelFormat, 
        data: formattedData,
        period: { tahun, bulan, minggu, tanggalMulai, tanggalAkhir }
      });
    }
    // 🔹 Filter BULANAN (Tanggal 1 - Akhir Bulan)
    else if (filter === "bulanan") {
      if (!tahun || !bulan) {
        return res.status(400).json({ success: false, message: "Parameter tahun dan bulan wajib diisi untuk filter bulanan" });
      }

      const startDate = new Date(parseInt(tahun), parseInt(bulan) - 1, 1);
      const endDate = new Date(parseInt(tahun), parseInt(bulan), 0);

      tanggalMulai = startDate.toISOString().split("T")[0];
      tanggalAkhir = endDate.toISOString().split("T")[0];
      labelFormat = "tanggal";
      
      // 🔥 Query Total Pesanan dari Database
      const totalPesanan = await PesananResto.findAll({
        attributes: [
          [Sequelize.fn("DATE_FORMAT", Sequelize.col("pesananResto.tanggalPesanResto"), groupByFormat), "label"],
          [Sequelize.fn("COUNT", Sequelize.col("pesananResto.idPesananResto")), "totalPesanan"]
        ],
        include: [{
          model: Pembayaran,
          as: "pembayarans",  
          required: true,
          attributes: [],
          where: { statusPembayaran: "selesai" }
        }],
        where: {
          tanggalPesanResto: { [Op.between]: [tanggalMulai, tanggalAkhir] }
        },
        group: [Sequelize.fn("DATE_FORMAT", Sequelize.col("tanggalPesanResto"), groupByFormat)],
        order: [[Sequelize.fn("DATE_FORMAT", Sequelize.col("tanggalPesanResto"), groupByFormat), "ASC"]],
        raw: true
      });

      // Generate Labels
      const lastDay = new Date(parseInt(tahun), parseInt(bulan), 0).getDate();
      labels = [];

      for (let i = 1; i <= lastDay; i++) {
        labels.push({
          label: `${tahun}-${bulan.padStart(2, '0')}-${i.toString().padStart(2, '0')}`,
          displayLabel: i.toString()
        });
      }

      // Merge Data with Labels
      const formattedData = labels.map(defaultItem => {
        const found = totalPesanan.find(item => item.label === defaultItem.label);
        return {
          label: defaultItem.displayLabel,
          totalPesanan: found ? parseInt(found.totalPesanan) : 0
        };
      });

      return res.json({ 
        success: true, 
        filter, 
        labelFormat, 
        data: formattedData,
        period: { tahun, bulan, minggu, tanggalMulai, tanggalAkhir }
      });
    } 
    // 🔹 Filter TAHUNAN (Januari - Desember)
    else if (filter === "tahunan") {
      if (!tahun) {
        return res.status(400).json({ success: false, message: "Parameter tahun wajib diisi untuk filter tahunan" });
      }

      tanggalMulai = `${tahun}-01-01`;
      tanggalAkhir = `${tahun}-12-31`;
      labelFormat = "bulan";
      groupByFormat = "%m";
      
      // 🔥 Query Total Pesanan dari Database
      const totalPesanan = await PesananResto.findAll({
        attributes: [
          [Sequelize.fn("DATE_FORMAT", Sequelize.col("pesananResto.tanggalPesanResto"), groupByFormat), "label"],
          [Sequelize.fn("COUNT", Sequelize.col("pesananResto.idPesananResto")), "totalPesanan"]
        ],
        include: [{
          model: Pembayaran,
          as: "pembayarans",
          required: true,
          attributes: [],
          where: { statusPembayaran: "selesai" }
        }],
        where: {
          tanggalPesanResto: { [Op.between]: [tanggalMulai, tanggalAkhir] }
        },
        group: [Sequelize.fn("DATE_FORMAT", Sequelize.col("tanggalPesanResto"), groupByFormat)],
        order: [[Sequelize.fn("DATE_FORMAT", Sequelize.col("tanggalPesanResto"), groupByFormat), "ASC"]],
        raw: true
      });

      // Generate Labels
      const bulanNames = [
        "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
        "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
      ];
      
      labels = [];
      for (let i = 1; i <= 12; i++) {
        labels.push({
          label: i.toString().padStart(2, '0'),
          displayLabel: bulanNames[i - 1]
        });
      }

      // Merge Data with Labels
      const formattedData = labels.map(defaultItem => {
        const found = totalPesanan.find(item => item.label === defaultItem.label);
        return {
          label: defaultItem.displayLabel,
          totalPesanan: found ? parseInt(found.totalPesanan) : 0
        };
      });

      return res.json({ 
        success: true, 
        filter, 
        labelFormat, 
        data: formattedData,
        period: { tahun, bulan, minggu, tanggalMulai, tanggalAkhir }
      });
    } 
    else {
      return res.status(400).json({ success: false, message: "Parameter filter tidak valid" });
    }

  } catch (error) {
    console.error("Error in getGrafikPesananResto:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
export const getRestoOrderList = async (req, res) => {
  try {
      let orders = await PesananResto.findAll({
          include: [
              {
                  model: Pelanggan,
                  as: "pelanggan",
                  attributes: ["namaPelanggan", "nomorTelepon"]
              },
              {
                  model: DetailPesananResto,
                  as: "detailPesananResto",
                  attributes: ["jumlahItemPesan"],
                  include: [{
                      model: Menu,
                      as: "menu",
                      attributes: ["namaMenu"]
                  }]
              },
              {
                  model: Pembayaran,
                  as: "pembayarans",
                  attributes: ["statusPembayaran", "tanggalPembayaran", "sisaBayar"],
                  include: [{
                      model: DetailPembayaran,
                      as: "detailPembayaran",
                      attributes: ["nominalBayar", "metodePembayaran"]
                  }]
              }
          ],
          order: [["tanggalKehadiran", "ASC"]]
      });

      const today = new Date();
      orders = orders.map(order => {
        const attendanceDate = new Date(order.tanggalKehadiran);
        if (isNaN(attendanceDate)) return order;
    
        const diffTime = attendanceDate - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
        let statusKehadiran = "Belum Mendekati Hari H";
        
        // Logic untuk menentukan status kehadiran berdasarkan jenis pesanan
        if (order.jenisPesanan === "dine in" || order.jenisPesanan === "Prasmanan") {
            if (diffDays <= 3 && diffDays > 0) {
                statusKehadiran = "Sudah Mendekati Hari H";
            } else if (diffDays <= 0) {
                statusKehadiran = "Acara Sudah Selesai";
            }
        } else if (order.jenisPesanan === "take away" || 
                   order.jenisPesanan === "layanan wisata (Take away)" ||
                   order.jenisPesanan === "layanan hotel (Room service)") {
            if (diffDays <= 1 && diffDays > 0) {
                statusKehadiran = "Sudah Mendekati Hari H";
            } else if (diffDays <= 0) {
                statusKehadiran = "Acara Sudah Selesai";
            }
        } else {
            // Untuk jenis pesanan lainnya
            if (diffDays <= 2 && diffDays > 0) {
                statusKehadiran = "Sudah Mendekati Hari H";
            } else if (diffDays <= 0) {
                statusKehadiran = "Acara Sudah Selesai";
            }
        }
    
        // Ambil pembayaran terakhir dengan pengecekan yang lebih aman
        const latestPayment = (order.pembayarans && order.pembayarans.length > 0) 
            ? order.pembayarans[order.pembayarans.length - 1] 
            : null;
        
        const statusPembayaran = latestPayment?.statusPembayaran || "Belum Bayar";
        
        // PERBAIKAN: Ambil data pembayaran dengan benar
        let totalNominalBayar = 0;
        let metodePembayaran = "Belum ditentukan";
        let tanggalPembayaran = null;
        
        // Hitung total nominal bayar dari semua detail pembayaran
        if (order.pembayarans && order.pembayarans.length > 0) {
            order.pembayarans.forEach(payment => {
                if (payment && payment.detailPembayaran) {
                    // Jika detailPembayaran adalah array
                    if (Array.isArray(payment.detailPembayaran)) {
                        payment.detailPembayaran.forEach(detail => {
                            if (detail) {
                                totalNominalBayar += parseFloat(detail.nominalBayar) || 0;
                                if (detail.metodePembayaran && detail.metodePembayaran !== "Belum ditentukan") {
                                    metodePembayaran = detail.metodePembayaran;
                                }
                            }
                        });
                    } else {
                        // Jika detailPembayaran adalah objek tunggal
                        totalNominalBayar += parseFloat(payment.detailPembayaran.nominalBayar) || 0;
                        if (payment.detailPembayaran.metodePembayaran && payment.detailPembayaran.metodePembayaran !== "Belum ditentukan") {
                            metodePembayaran = payment.detailPembayaran.metodePembayaran;
                        }
                    }
                }
            });
            
            // Ambil tanggal pembayaran dari pembayaran terakhir
            if (latestPayment) {
                tanggalPembayaran = latestPayment.tanggalPembayaran;
            }
        }
        
        // Perhitungan sisa bayar yang benar
        const totalTagihan = parseFloat(order.totalBayar) || 0;
        let sisaBayar;
        
        // Jika status pembayaran selesai, sisa bayar = 0
        if (statusPembayaran === "selesai") {
            sisaBayar = 0;
        } else {
            // Gunakan sisaBayar dari database pembayaran terakhir, atau hitung manual
            if (latestPayment && latestPayment.sisaBayar !== null && latestPayment.sisaBayar !== undefined) {
                sisaBayar = parseFloat(latestPayment.sisaBayar);
            } else {
                sisaBayar = totalTagihan - totalNominalBayar;
            }
        }
        
        // Format tanggal pembayaran
        const formattedTanggalPembayaran = tanggalPembayaran 
            ? new Date(tanggalPembayaran).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long", 
                year: "numeric"
              })
            : null;
    
        return {
            id: order.idPesananResto,
            tanggalPesanResto: order.tanggalPesanResto,
            tanggalKehadiran: order.tanggalKehadiran,
            namaPelanggan: order.pelanggan?.namaPelanggan || "Unknown",
            // Tampilkan nomorTelepon khusus untuk jenis pesanan prasmanan
            ...(order.jenisPesanan === "Prasmanan" && {
                nomorTelepon: order.pelanggan?.nomorTelepon || "Unknown"
            }),
            jenisPesanan: order.jenisPesanan,
            catatanPesanan: order.catatanPesanan || "",
            menu: order.detailPesananResto?.map(detail => ({
                namaMenu: detail.menu?.namaMenu || "Unknown",
                jumlahItemPesan: detail.jumlahItemPesan || 0
            })) || [],
            totalBayar: totalTagihan,
            uangMuka: totalNominalBayar, // Total yang sudah dibayar
            sisaBayar: sisaBayar, // Sisa yang harus dibayar
            metodePembayaran: metodePembayaran, // Metode pembayaran
            tanggalPembayaran: formattedTanggalPembayaran, // Tanggal pembayaran terakhir
            statusPesananResto: order.statusPesananResto,
            statusKehadiran,
            statusPembayaran,
            pembayaranDetails: (order.pembayarans && order.pembayarans.length > 0) ? 
                order.pembayarans.map(payment => ({
                    nominalBayar: (payment && payment.detailPembayaran) ? (
                        Array.isArray(payment.detailPembayaran) ? 
                            payment.detailPembayaran.reduce((sum, detail) => sum + (parseFloat(detail?.nominalBayar) || 0), 0) :
                            parseFloat(payment.detailPembayaran.nominalBayar) || 0
                    ) : 0,
                    metodePembayaran: (payment && payment.detailPembayaran) ? (
                        Array.isArray(payment.detailPembayaran) ?
                            payment.detailPembayaran[0]?.metodePembayaran || "Belum ditentukan" :
                            payment.detailPembayaran.metodePembayaran || "Belum ditentukan"
                    ) : "Belum ditentukan",
                    tanggalPembayaran: payment?.tanggalPembayaran || null,
                    statusPembayaran: payment?.statusPembayaran || "Belum Bayar"
                })) : []
        };
    });
    
      res.json({ success: true, data: orders });
  } catch (error) {
      console.error("Error fetching resto order list:", error);
      res.status(500).json({ success: false, message: "Terjadi kesalahan pada server" });
  }
};

export const getMenuFavoritDashboard = async (req, res) => {
  try {
    const { limit = 5 } = req.query; // Default limit 5 untuk dashboard

    const whereClause = {
      statusMakanan: "selesai",
    };

    // Ambil data 30 hari terakhir untuk dashboard
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    whereClause.createdAt = {
      [Op.gte]: thirtyDaysAgo,
    };

    const laporan = await DetailPesananResto.findAll({
      attributes: [
        "idMenu",
        [fn("SUM", col("jumlahItemPesan")), "totalDipesan"],
      ],
      include: [
        {
          model: Menu,
          as: "menu",
          attributes: ["namaMenu", "jenisMenu", "fotoMenu"],
        },
      ],
      where: whereClause,
      group: ["idMenu", "menu.idMenu", "menu.namaMenu", "menu.jenisMenu", "menu.fotoMenu"],
      order: [[literal("totalDipesan"), "DESC"]],
      limit: parseInt(limit),
    });

    const result = laporan.map((item, index) => ({
      no: index + 1,
      namaMenu: item.menu.namaMenu,
      jenisMenu: item.menu.jenisMenu,
      totalDipesan: parseInt(item.get("totalDipesan")),
      fotoMenu: item.menu.fotoMenu,
    }));

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal mengambil data menu favorit dashboard" });
  }
};

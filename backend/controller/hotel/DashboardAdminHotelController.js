import Booking from "../../models/hotel/bookingModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Kamar from "../../models/hotel/kamarModel.js"
import Pelanggan from "../../models/umum/pelangganModel.js";
import { Sequelize } from "sequelize";

// 🟢 Fungsi Generate Label (Weekly, Monthly, Yearly)
const generateWeeklyLabels = (startDate, endDate) => {
  const labels = [];
  let current = new Date(startDate);

  while (current <= new Date(endDate)) {
    const year = current.getFullYear();
    const month = (current.getMonth() + 1).toString().padStart(2, "0");

    const firstDayOfMonth = new Date(current.getFullYear(), current.getMonth(), 1);
    const weekNum = Math.ceil((current.getDate() - 1) / 7) + 1;

    labels.push(`${year}-${month} W${weekNum}`);
    current.setDate(current.getDate() + 7);
  }

  return labels;
};

const generateMonthlyLabels = (startDate, endDate) => {
  const labels = [];
  let current = new Date(startDate);

  while (current <= new Date(endDate)) {
    const year = current.getFullYear();
    const month = (current.getMonth() + 1).toString().padStart(2, "0");
    labels.push(`${year}-${month}`);
    current.setMonth(current.getMonth() + 1);
  }

  return labels;
};

const generateYearlyLabels = (startDate, endDate) => {
  const labels = [];
  const startYear = new Date(startDate).getFullYear();
  const endYear = new Date(endDate).getFullYear();

  for (let year = startYear; year <= endYear; year++) {
    labels.push(year.toString());
  }

  return labels;
};

// 🟢 CONTROLLER UNTUK CARD STATISTIK DASHBOARD
export const getHotelDashboardStats = async (req, res) => {
  try {
    console.log('=== DEBUGGING DASHBOARD STATS (TypeKamar Based) ===');
    
    // 1. Available Rooms - SUM dari semua ketersediaan kamar di TypeKamar
    const typeKamarData = await TypeKamar.findAll({
      attributes: [
        'idTypeKamar',
        'namaTypeKamar', 
        'jumlahKamarTersedia' // atau 'jumlahKamarTersedia' - sesuaikan dengan nama kolom
      ]
    });
    
    console.log('TypeKamar data:', typeKamarData.map(t => ({
      id: t.idTypeKamar,
      name: t.namaTypeKamar,
      available: t.ketersediaanKamar || t.jumlahKamarTersedia
    })));
    
    // Hitung total available rooms
    const availableRooms = typeKamarData.reduce((total, typeKamar) => {
      const ketersediaan = typeKamar.ketersediaanKamar || typeKamar.jumlahKamarTersedia || 0;
      return total + ketersediaan;
    }, 0);
    
    console.log('Total Available Rooms:', availableRooms);

    // 2. This Month Orders
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    
    console.log('Current Month:', currentMonth, 'Year:', currentYear);
    
    // Sample bookings untuk debug
    const sampleBookings = await Booking.findAll({
      attributes: ['idBooking', 'tanggalBooking', 'statusBooking'],
      limit: 5,
      order: [['tanggalBooking', 'DESC']]
    });
    
    console.log('Sample Bookings:', sampleBookings.map(b => ({
      id: b.idBooking,
      date: b.tanggalBooking,
      status: b.statusBooking
    })));

    // Method 1: Using MONTH/YEAR functions
    const thisMonthOrders = await Booking.count({
      where: {
        [Sequelize.Op.and]: [
          Sequelize.where(
            Sequelize.fn('MONTH', Sequelize.col('tanggalBooking')),
            currentMonth
          ),
          Sequelize.where(
            Sequelize.fn('YEAR', Sequelize.col('tanggalBooking')),
            currentYear
          )
        ],
        statusBooking: {
          [Sequelize.Op.in]: ['Booking', 'Checkin', 'Checkout']
        }
      }
    });
    
    console.log('This Month Orders:', thisMonthOrders);

    // 3. Monthly Revenue
    const thisMonthRevenue = await Booking.sum('totalBayar', {
      where: {
        [Sequelize.Op.and]: [
          Sequelize.where(
            Sequelize.fn('MONTH', Sequelize.col('tanggalBooking')),
            currentMonth
          ),
          Sequelize.where(
            Sequelize.fn('YEAR', Sequelize.col('tanggalBooking')),
            currentYear
          )
        ],
        statusBooking: {
          [Sequelize.Op.in]: ['Booking', 'Checkin', 'Checkout']
        }
      }
    });
    
    console.log('This Month Revenue:', thisMonthRevenue);

    const responseData = {
      availableRooms: availableRooms,
      totalOrders: thisMonthOrders,
      totalRevenue: thisMonthRevenue || 0
    };

    console.log('Final Response Data:', responseData);
    console.log('=== END DEBUGGING ===');

    res.status(200).json({
      success: true,
      data: responseData,
      debug: {
        typeKamarDetails: typeKamarData.map(t => ({
          name: t.namaTypeKamar,
          ketersediaan: t.ketersediaanKamar || t.jumlahKamarTersedia
        })),
        sampleBookings: sampleBookings.map(b => ({
          id: b.idBooking,
          date: b.tanggalBooking,
          status: b.statusBooking
        }))
      }
    });

  } catch (error) {
    console.error('Error in getDashboardStats:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil statistik dashboard',
      error: error.message
    });
  }
};



// 🟢 Controller Revenue Growth
export const getRevenueGrowth = async (req, res) => {
  try {
    const { filter, startDate, endDate } = req.query;

    const whereCondition = { 
      statusPembayaran: "selesai",
      jenisTransaksi: "hotel"
    };
    if (startDate && endDate) {
      whereCondition.tanggalPembayaran = {
        [Sequelize.Op.between]: [startDate, endDate],
      };
    }

    let labelFormat = "";
    if (filter === "Weekly") {
      labelFormat = `CONCAT(YEAR(tanggalPembayaran), '-', LPAD(MONTH(tanggalPembayaran), 2, '0'), 
                     ' W', WEEK(tanggalPembayaran, 3) - 
                     WEEK(DATE_SUB(tanggalPembayaran, INTERVAL DAYOFMONTH(tanggalPembayaran)-1 DAY), 3) + 1)`;
    } else if (filter === "Monthly") {
      labelFormat = "DATE_FORMAT(tanggalPembayaran, '%Y-%m')";
    } else if (filter === "Yearly") {
      labelFormat = "DATE_FORMAT(tanggalPembayaran, '%Y')";
    } else {
      return res.status(400).json({ message: "Filter tidak valid" });
    }

    // Query untuk mengelompokkan total pemasukan berdasarkan filter
    const data = await Pembayaran.findAll({
      attributes: [
        [Sequelize.literal(labelFormat), "periode"],
        [Sequelize.fn("SUM", Sequelize.col("totalTagihan")), "total_pemasukan"],
      ],
      where: whereCondition,
      group: ["periode"],
      order: [[Sequelize.literal("periode"), "ASC"]],
      raw: true,
    });

    // Pastikan semua periode (Weekly/Monthly/Yearly) ada
    let allPeriods = [];
    if (filter === "Weekly") {
      allPeriods = generateWeeklyLabels(startDate, endDate);
    } else if (filter === "Monthly") {
      allPeriods = generateMonthlyLabels(startDate, endDate);
    } else if (filter === "Yearly") {
      allPeriods = generateYearlyLabels(startDate, endDate);
    }

    const finalData = allPeriods.map((periode) => {
      const existing = data.find((item) => item.periode === periode);
      return {
        periode,
        total_pemasukan: existing ? parseFloat(existing.total_pemasukan) : 0,
      };
    });

    res.status(200).json({ 
      success: true,
      labels: finalData.map((item) => item.periode),
      data: finalData.map((item) => item.total_pemasukan),
    });

  } catch (error) {
    console.error("Error fetching revenue growth data:", error);
    res.status(500).json({ 
      success: false,
      message: "Terjadi kesalahan", 
      error: error.message 
    });
  }
};

// Fix 14-06-2025
// 🟢 Controller Booking Source
export const getBookingSource = async (req, res) => {
  try {
    const { filter, startDate, endDate } = req.query;

    const whereCondition = {};
    if (startDate && endDate) {
      whereCondition.tanggalCheckin = {
        [Sequelize.Op.between]: [startDate, endDate],
      };
    }

    let labelFormat = "";
    if (filter === "Weekly") {
      labelFormat = `CONCAT(YEAR(tanggalCheckin), '-', LPAD(MONTH(tanggalCheckin), 2, '0'), 
                     ' W', WEEK(tanggalCheckin, 3) - 
                     WEEK(DATE_SUB(tanggalCheckin, INTERVAL DAYOFMONTH(tanggalCheckin)-1 DAY), 3) + 1)`;
    } else if (filter === "Monthly") {
      labelFormat = "DATE_FORMAT(tanggalCheckin, '%Y-%m')";
    } else if (filter === "Yearly") {
      labelFormat = "DATE_FORMAT(tanggalCheckin, '%Y')";
    } else {
      return res.status(400).json({ message: "Filter tidak valid" });
    }

    const data = await Booking.findAll({
      attributes: [
        [Sequelize.literal(labelFormat), "periode"],
        "asalBooking",
        [Sequelize.fn("COUNT", Sequelize.col("idBooking")), "jumlahPemesanan"],
      ],
      where: whereCondition,
      group: ["periode", "asalBooking"],
      order: [[Sequelize.literal("periode"), "ASC"]],
      raw: true,
    });

    let allPeriods = [];
    if (filter === "Weekly") {
      allPeriods = generateWeeklyLabels(startDate, endDate);
    } else if (filter === "Monthly") {
      allPeriods = generateMonthlyLabels(startDate, endDate);
    } else if (filter === "Yearly") {
      allPeriods = generateYearlyLabels(startDate, endDate);
    }

    const bookingSources = [...new Set(data.map(item => item.asalBooking))];

    const datasets = bookingSources.map(source => ({
      label: source,
      data: allPeriods.map(period => {
        const found = data.find(item => item.periode === period && item.asalBooking === source);
        return found ? parseInt(found.jumlahPemesanan, 10) : 0;
      }),
    }));

    res.status(200).json({ 
      success: true,
      labels: allPeriods, 
      datasets 
    });

  } catch (error) {
    console.error("Error fetching booking source data:", error);
    res.status(500).json({ 
      success: false,
      message: "Terjadi kesalahan", 
      error: error.message 
    });
  }
};

// Fix 14-06-2025
// 🟢 Controller Room Type Popularity
export const getRoomTypePopularity = async (req, res) => {
  try {
    const { filter, startDate, endDate } = req.query;

    if (!filter || !startDate || !endDate) {
      return res.status(400).json({ 
        success: false,
        message: "Filter, startDate, dan endDate wajib diisi" 
      });
    }

    // Ambil format label berdasarkan filter
    let periodeColumn;
    if (filter === "Weekly") {
      periodeColumn = Sequelize.literal(
        `CONCAT(YEAR(booking.tanggalCheckin), '-', LPAD(MONTH(booking.tanggalCheckin), 2, '0'), ' W', 
        WEEK(booking.tanggalCheckin, 3) - 
        WEEK(DATE_SUB(booking.tanggalCheckin, INTERVAL DAYOFMONTH(booking.tanggalCheckin)-1 DAY), 3) + 1)`
      );
    } else if (filter === "Monthly") {
      periodeColumn = Sequelize.fn("DATE_FORMAT", Sequelize.col("booking.tanggalCheckin"), "%Y-%m");
    } else if (filter === "Yearly") {
      periodeColumn = Sequelize.fn("DATE_FORMAT", Sequelize.col("booking.tanggalCheckin"), "%Y");
    } else {
      return res.status(400).json({ 
        success: false,
        message: "Filter tidak valid" 
      });
    }

    const whereCondition = {
      "$booking.tanggalCheckin$": { [Sequelize.Op.between]: [startDate, endDate] },
    };

    // Ambil jumlah pemesanan berdasarkan tipe kamar
    const data = await DetailBooking.findAll({
      attributes: [
        [periodeColumn, "periode"],
        "idTypeKamar",
        [Sequelize.fn("COUNT", Sequelize.col("idTypeKamar")), "jumlahPemesanan"],
      ],
      include: [
        {
          model: Booking,
          as: "booking",
          attributes: [],
          where: whereCondition,
        },
      ],
      group: ["periode", "idTypeKamar"],
      order: [[Sequelize.literal("periode"), "ASC"]],
      raw: true,
    });

    // Ambil daftar tipe kamar
    const typeKamarList = await TypeKamar.findAll({
      attributes: ["idTypeKamar", "namaTypeKamar"],
      raw: true,
    });

    // Buat semua periode berdasarkan filter
    let allPeriods = [];
    if (filter === "Weekly") allPeriods = generateWeeklyLabels(startDate, endDate);
    else if (filter === "Monthly") allPeriods = generateMonthlyLabels(startDate, endDate);
    else if (filter === "Yearly") allPeriods = generateYearlyLabels(startDate, endDate);

    // Buat dataset berdasarkan jumlah pemesanan setiap tipe kamar
    const datasets = typeKamarList.map((type) => ({
      label: type.namaTypeKamar,
      data: allPeriods.map((periode) => {
        const found = data.find(
          (item) => item.periode === periode && item.idTypeKamar.toString() === type.idTypeKamar.toString()
        );
        return found ? parseInt(found.jumlahPemesanan, 10) : 0;
      }),
    }));

    res.status(200).json({ 
      success: true,
      labels: allPeriods, 
      datasets 
    });

  } catch (error) {
    console.error("Error fetching room type popularity data:", error);
    res.status(500).json({ 
      success: false,
      message: "Terjadi kesalahan", 
      error: error.message 
    });
  }
};

// 🟢 CONTROLLER TAMBAHAN UNTUK DETAIL DATA

// Controller untuk mendapatkan detail kamar tersedia
export const getAvailableRoomDetails = async (req, res) => {
  try {
    console.log('=== DEBUGGING AVAILABLE ROOM DETAILS ===');
    
    // Check which model/approach works
    let availableRoomsData = [];
    
    // Approach 1: Using TypeKamar (your current approach)
    try {
      const typeKamarRooms = await TypeKamar.findAll({
        where: {
          jumlahKamarTersedia: {
            [Sequelize.Op.gt]: 0
          }
        },
        attributes: [
          'idTypeKamar',
          'namaTypeKamar',
          'hargaKamar',
          'kapasitasKamar',
          'jumlahKamarTersedia',
          'fasilitasKamar'
        ],
        order: [['namaTypeKamar', 'ASC']]
      });
      
      console.log('TypeKamar approach result:', typeKamarRooms.length, 'types found');
      availableRoomsData = typeKamarRooms;
      
    } catch (typeKamarError) {
      console.log('TypeKamar error:', typeKamarError.message);
      
      // Approach 2: Using Kamar model if TypeKamar fails
      try {
        const kamarRooms = await Kamar.findAll({
          where: { 
            statusKamar: 'Tersedia' 
          },
          include: [
            {
              model: TypeKamar,
              as: 'typeKamar', // adjust association name
              attributes: [
                'namaTypeKamar',
                'hargaKamar',
                'kapasitasKamar',
                'fasilitasKamar'
              ]
            }
          ],
          order: [['nomorKamar', 'ASC']]
        });
        
        console.log('Kamar approach result:', kamarRooms.length, 'rooms found');
        availableRoomsData = kamarRooms;
        
      } catch (kamarError) {
        console.log('Kamar error:', kamarError.message);
        throw new Error('Both TypeKamar and Kamar approaches failed');
      }
    }

    console.log('Final available rooms data:', availableRoomsData.length);
    console.log('=== END DEBUGGING ===');

    res.status(200).json({
      success: true,
      data: availableRoomsData,
      total: availableRoomsData.length
    });

  } catch (error) {
    console.error('Error fetching available room details:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail kamar tersedia',
      error: error.message
    });
  }
};

// Controller untuk mendapatkan pesanan bulan ini
export const getThisMonthOrders = async (req, res) => {
  try {
    // Query dengan raw SQL untuk debugging
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    const thisMonthOrders = await Booking.findAll({
      where: {
        [Sequelize.Op.and]: [
          Sequelize.where(
            Sequelize.fn('MONTH', Sequelize.col('tanggalBooking')),
            currentMonth
          ),
          Sequelize.where(
            Sequelize.fn('YEAR', Sequelize.col('tanggalBooking')),
            currentYear
          )
        ],
        statusBooking: {
          [Sequelize.Op.in]: ['Booking', 'Checkin', 'Checkout']
        }
      },
      include: [
        {
          model: Pelanggan,
          as: 'pelanggan',
          attributes: ['namaPelanggan', 'emailPelanggan']
        },
        {
          model: TypeKamar,
          as: 'typeKamar',
          attributes: ['namaTypeKamar', 'hargaKamar']
        }
      ],
      order: [['tanggalBooking', 'DESC']]
    });

    res.status(200).json({
      success: true,
      data: thisMonthOrders,
      total: thisMonthOrders.length,
      period: {
        month: currentMonth,
        year: currentYear,
        monthName: new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
      }
    });

  } catch (error) {
    console.error('Error fetching this month orders:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pesanan bulan ini',
      error: error.message
    });
  }
};

// Controller untuk mendapatkan pesanan hari ini (tetap ada untuk keperluan lain)
export const getTodayOrders = async (req, res) => {
  try {
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    const todayOrders = await Booking.findAll({
      where: {
        tanggalBooking: {
          [Sequelize.Op.between]: [startOfDay, endOfDay]
        }
      },
      include: [
        {
          model: Pelanggan,
          as: 'pelanggan',
          attributes: ['namaPelanggan', 'emailPelanggan']
        },
        {
          model: TypeKamar,
          as: 'typeKamar',
          attributes: ['namaTypeKamar', 'hargaKamar']
        }
      ],
      order: [['tanggalBooking', 'DESC']]
    });

    res.status(200).json({
      success: true,
      data: todayOrders,
      total: todayOrders.length,
      date: today.toISOString().split('T')[0]
    });

  } catch (error) {
    console.error('Error fetching today orders:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pesanan hari ini',
      error: error.message
    });
  }
};

// Controller untuk mendapatkan total pemasukan bulan ini
export const getThisMonthRevenue = async (req, res) => {
  try {
    // Mendapatkan tanggal awal dan akhir bulan ini
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const whereCondition = {
      jenisTransaksi: 'hotel',
      statusPembayaran: 'selesai',
      tanggalPembayaran: {
        [Sequelize.Op.between]: [startOfMonth, endOfMonth]
      }
    };

    const totalRevenue = await Pembayaran.sum('totalTagihan', {
      where: whereCondition
    }) || 0;

    const transactionCount = await Pembayaran.count({
      where: whereCondition
    });

    // Detail transaksi bulan ini
    const transactions = await Pembayaran.findAll({
      where: whereCondition,
      include: [
        {
          model: Booking,
          as: 'booking',
          include: [
            {
              model: Pelanggan,
              as: 'pelanggan',
              attributes: ['namaPelanggan']
            }
          ]
        }
      ],
      order: [['tanggalPembayaran', 'DESC']]
    });

    res.status(200).json({
      success: true,
      data: {
        totalRevenue: parseFloat(totalRevenue).toFixed(2),
        transactionCount,
        transactions,
        period: {
          start: startOfMonth.toISOString().split('T')[0],
          end: endOfMonth.toISOString().split('T')[0],
          month: now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
        }
      }
    });

  } catch (error) {
    console.error('Error fetching this month revenue:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil pemasukan bulan ini',
      error: error.message
    });
  }
};

// Controller untuk mendapatkan total pemasukan per periode (tetap ada untuk fleksibilitas)
export const getTotalRevenueByPeriod = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const whereCondition = {
      jenisTransaksi: 'hotel',
      statusPembayaran: 'selesai'
    };

    if (startDate && endDate) {
      whereCondition.tanggalPembayaran = {
        [Sequelize.Op.between]: [startDate, endDate]
      };
    }

    const totalRevenue = await Pembayaran.sum('totalTagihan', {
      where: whereCondition
    }) || 0;

    const transactionCount = await Pembayaran.count({
      where: whereCondition
    });

    res.status(200).json({
      success: true,
      data: {
        totalRevenue: parseFloat(totalRevenue).toFixed(2),
        transactionCount,
        period: startDate && endDate ? `${startDate} - ${endDate}` : 'All time'
      }
    });

  } catch (error) {
    console.error('Error fetching total revenue:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil total pemasukan',
      error: error.message
    });
  }
};

// Controller untuk mendapatkan statistik lengkap dashboard
export const getFullDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Parallel queries untuk performa lebih baik
    const [
      availableRooms,
      totalOrders,
      totalRevenue,
      availableRoomDetails,
      recentOrders
    ] = await Promise.all([
      // Available rooms
      TypeKamar.sum('jumlahKamarTersedia'),
      
      // Total orders this month
      Booking.count({
        where: {
          statusBooking: {
            [Sequelize.Op.in]: ['confirmed', 'checkedin', 'pending']
          },
          tanggalBooking: {
            [Sequelize.Op.between]: [startOfMonth, endOfMonth]
          }
        }
      }),
      
      // Total revenue this month
      Pembayaran.sum('totalTagihan', {
        where: {
          jenisTransaksi: 'hotel',
          statusPembayaran: 'selesai',
          tanggalPembayaran: {
            [Sequelize.Op.between]: [startOfMonth, endOfMonth]
          }
        }
      }),
      
      // Available room details
      TypeKamar.findAll({
        where: {
          jumlahKamarTersedia: {
            [Sequelize.Op.gt]: 0
          }
        },
        attributes: ['namaTypeKamar', 'jumlahKamarTersedia', 'hargaKamar']
      }),
      
      // Recent orders (last 5)
      Booking.findAll({
        where: {
          tanggalBooking: {
            [Sequelize.Op.between]: [startOfMonth, endOfMonth]
          }
        },
        include: [
          {
            model: Pelanggan,
            as: 'pelanggan',
            attributes: ['namaPelanggan']
          }
        ],
        order: [['tanggalBooking', 'DESC']],
        limit: 5
      })
    ]);

    res.status(200).json({
      success: true,
      data: {
        summary: {
          availableRooms: Math.round(availableRooms || 0),
          totalOrders: totalOrders || 0,
          totalRevenue: parseFloat(totalRevenue || 0).toFixed(2)
        },
        details: {
          availableRoomDetails,
          recentOrders
        },
        period: {
          start: startOfMonth.toISOString().split('T')[0],
          end: endOfMonth.toISOString().split('T')[0],
          month: now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
        }
      }
    });

  } catch (error) {
    console.error('Error fetching full dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil data dashboard lengkap',
      error: error.message
    });
  }
};

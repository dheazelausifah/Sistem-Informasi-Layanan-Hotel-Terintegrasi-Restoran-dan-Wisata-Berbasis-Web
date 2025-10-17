// controllers/notaTagihanController.js
import { Op } from 'sequelize'; // ✅ TAMBAHKAN IMPORT INI - MASALAH UTAMA!
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import MenuResto from "../../models/resto/menuModel.js";

// Controller untuk mendapatkan data lengkap nota tagihan
export const getNotaTagihan = async (req, res) => {
  try {
    const { idPembayaran } = req.params;

    if (!idPembayaran) {
      return res.status(400).json({
        status: 'error',
        message: 'ID Pembayaran diperlukan'
      });
    }

    // Ambil data pembayaran utama dengan detail pembayaran
    const pembayaran = await Pembayaran.findOne({
      where: { idPembayaran },
      include: [
        {
          model: DetailPembayaran,
          as: 'detailPembayaran',
          required: false
        }
      ]
    });

    if (!pembayaran) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pembayaran tidak ditemukan'
      });
    }

    // ✅ AMBIL METODE PEMBAYARAN DARI DETAIL PEMBAYARAN
    let metodePembayaran = '';
    let totalNominalBayar = 0;
    let allPaymentMethods = [];

    if (pembayaran.detailPembayaran && pembayaran.detailPembayaran.length > 0) {
      pembayaran.detailPembayaran.forEach(detail => {
        if (detail.metodePembayaran) {
          allPaymentMethods.push(detail.metodePembayaran);
          totalNominalBayar += parseFloat(detail.nominalBayar || 0);
        }
      });

      if (allPaymentMethods.length === 1) {
        metodePembayaran = allPaymentMethods[0];
      } else if (allPaymentMethods.length > 1) {
        const uniqueMethods = [...new Set(allPaymentMethods)];
        metodePembayaran = uniqueMethods.join(' + ');
      }
    }

    let notaData = {
      idPembayaran: pembayaran.idPembayaran,
      idBooking: pembayaran.idBooking || null,
      tanggalPembayaran: pembayaran.tanggalPembayaran,
      metodePembayaran: metodePembayaran,
      allPaymentMethods: allPaymentMethods,
      totalTagihan: pembayaran.totalTagihan,
      totalNominalBayar: totalNominalBayar,
      sisaBayar: pembayaran.sisaBayar || 0,
      statusPembayaran: pembayaran.statusPembayaran,
      detailPembayaran: pembayaran.detailPembayaran || [],
      pelanggan: {},
      detailTagihan: [],
      totalKeseluruhan: 0,
      biayaKeterlambatan: 0,
      isLateCheckout: false
    };

    // ✅ HANDLING TRANSAKSI HOTEL
    let customerId = null;
    let bookingDate = null;
    
    if (pembayaran.idBooking) {
      const booking = await Booking.findOne({
        where: { idBooking: pembayaran.idBooking },
        include: [
          {
            model: Pelanggan,
            as: 'pelanggan'
          },
          {
            model: DetailBooking,
            as: 'detailBooking',
            include: [
              {
                model: TypeKamar,
                as: 'typeKamar'
              }
            ]
          }
        ]
      });

      if (booking) {
        // ✅ SIMPAN CUSTOMER ID DAN TANGGAL BOOKING UNTUK PENCARIAN PESANAN RESTO
        customerId = booking.pelanggan?.idPelanggan || booking.idPelanggan;
        bookingDate = booking.tanggalBooking || booking.createdAt;
        
        console.log('🏨 Booking Info:', {
          idBooking: booking.idBooking,
          customerId: customerId,
          bookingDate: bookingDate,
          checkin: booking.tanggalCheckin,
          checkout: booking.tanggalCheckout
        });
        
        notaData.pelanggan = {
          nama: booking.pelanggan?.namaPelanggan || booking.pelanggan?.namaLengkap || 'N/A',
          email: booking.pelanggan?.email || '-',
          telepon: booking.pelanggan?.nomorTelepon || '-'
        };

        notaData.tanggalCheckin = booking.tanggalCheckin;
        notaData.tanggalCheckout = booking.tanggalCheckout;
        
        // Calculate duration of stay
        if (booking.tanggalCheckin && booking.tanggalCheckout) {
          const checkinDate = new Date(booking.tanggalCheckin);
          const checkoutDate = new Date(booking.tanggalCheckout);
          const diffTime = Math.abs(checkoutDate - checkinDate);
          notaData.durasiMenginap = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        }

        // Detail kamar hotel
        if (booking.detailBooking && booking.detailBooking.length > 0) {
          booking.detailBooking.forEach((detail) => {
            notaData.detailTagihan.push({
              jenis: 'Kamar Hotel',
              deskripsi: `${detail.typeKamar?.namaTypeKamar || 'Suite Room'} - ${detail.jumlahPesanKamar} kamar`,
              jumlah: detail.jumlahPesanKamar,
              harga: parseFloat(detail.hargaPerUnitKamar || 0),
              total: parseFloat(detail.subtotal || 0)
            });
          });
        }

        // ✅ PERBAIKAN BIAYA KETERLAMBATAN
        const currentDate = new Date();
        const checkoutDate = new Date(booking.tanggalCheckout);

        // Set jam checkout standar ke 12:00 jika tidak ada jam spesifik
        if (checkoutDate.getHours() === 0 && checkoutDate.getMinutes() === 0) {
          checkoutDate.setHours(12, 0, 0, 0);
        }

        console.log('🕒 Checking late checkout:', {
          currentDate: currentDate.toISOString(),
          scheduledCheckout: checkoutDate.toISOString(),
          bookingStatus: booking.statusBooking,
          isAfterCheckout: currentDate > checkoutDate,
          diffMs: currentDate - checkoutDate
        });

        // ✅ KONDISI YANG DIPERLUAS - SEMUA STATUS KECUALI 'cancelled'
        const validStatusForLateFee = ['konfirmasi', 'checkin', 'pending', 'checkout', 'selesai'];

        if (currentDate > checkoutDate && validStatusForLateFee.includes(booking.statusBooking)) {
          const diffTime = Math.abs(currentDate - checkoutDate);
          const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          // ✅ HITUNG DENDA SESUAI JAM ATAU HARI
          if (diffHours >= 1) { // Minimal 1 jam keterlambatan
            const penaltyPerHour = 10000;
            const penaltyPerDay = 240000;
            
            let totalPenalty = 0;
            let penaltyDescription = '';
            let penaltyUnit = 0;
            let penaltyRate = 0;
            
            if (diffHours <= 24) {
              totalPenalty = diffHours * penaltyPerHour;
              penaltyDescription = `Biaya keterlambatan checkout ${diffHours} jam`;
              penaltyUnit = diffHours;
              penaltyRate = penaltyPerHour;
            } else {
              totalPenalty = diffDays * penaltyPerDay;
              penaltyDescription = `Biaya keterlambatan checkout ${diffDays} hari`;
              penaltyUnit = diffDays;
              penaltyRate = penaltyPerDay;
            }
            
            notaData.biayaKeterlambatan = totalPenalty;
            notaData.isLateCheckout = true;
            
            // ✅ TAMBAHKAN KE DETAIL TAGIHAN
            notaData.detailTagihan.push({
              jenis: 'Biaya Keterlambatan',
              deskripsi: penaltyDescription,
              jumlah: penaltyUnit,
              harga: penaltyRate,
              total: totalPenalty
            });

            console.log('💰 Late checkout penalty calculated:', {
              hours: diffHours,
              days: diffDays,
              penalty: totalPenalty,
              description: penaltyDescription
            });
          }
        }
      }
    }

    // ✅ PERBAIKAN UTAMA: PENCARIAN PESANAN RESTO YANG LEBIH AKURAT
    console.log(`🔍 DEBUG - Searching Restaurant Orders for:`, {
      idPembayaran: idPembayaran,
      idBooking: pembayaran.idBooking, 
      customerId: customerId,
      bookingDate: bookingDate
    });
    
    // ✅ OBJECT UNTUK MENGELOMPOKKAN ITEM RESTO BERDASARKAN NAMA MENU
    const groupedRestoItems = {};
    let totalRestoOrdersFound = 0;
    
    try {
      // ✅ STRATEGI PENCARIAN YANG LEBIH KOMPREHENSIF DAN AKURAT
      let allRestoOrders = [];
      
      // 1. ✅ PENCARIAN BERDASARKAN CUSTOMER ID DENGAN RENTANG TANGGAL YANG LUAS
      if (customerId) {
        console.log(`🔍 Mencari pesanan resto untuk customer ID: ${customerId}`);
        
        // Ambil rentang 30 hari terakhir untuk memastikan tidak ada yang terlewat
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
        
        const customerOrders = await PesananResto.findAll({
          where: {
            idPelanggan: customerId,
            tanggalPesanResto: {
              [Op.between]: [startDate, endDate]
            }
          },
          include: [
            {
              model: DetailPesananResto,
              as: "detailPesananResto",
              include: [
                {
                  model: MenuResto,
                  as: "menu"
                }
              ]
            }
          ],
          order: [['tanggalPesanResto', 'DESC']]
        });
        
        console.log(`🍽️ Ditemukan ${customerOrders.length} pesanan untuk customer ID ${customerId}`);
        allRestoOrders = [...allRestoOrders, ...customerOrders];
      }
      
      // 2. ✅ PENCARIAN BERDASARKAN STATUS YANG RELEVAN (BACKUP)
      if (allRestoOrders.length === 0) {
        console.log('🔍 Mencari pesanan resto berdasarkan status dibayar/selesai');
        
        const today = new Date();
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);
        
        const statusOrders = await PesananResto.findAll({
          where: {
            statusPesananResto: {
              [Op.in]: ['dibayar', 'selesai', 'konfirmasi']
            },
            tanggalPesanResto: {
              [Op.between]: [weekAgo, today]
            }
          },
          include: [
            {
              model: DetailPesananResto,
              as: "detailPesananResto",
              include: [
                {
                  model: MenuResto,
                  as: "menu"
                }
              ]
            }
          ],
          order: [['tanggalPesanResto', 'DESC']]
        });
        
        console.log(`🍽️ Ditemukan ${statusOrders.length} pesanan berdasarkan status`);
        allRestoOrders = [...allRestoOrders, ...statusOrders];
      }
      
      // 3. ✅ PENCARIAN SEMUA PESANAN HARI INI (FALLBACK TERAKHIR)
      if (allRestoOrders.length === 0) {
        console.log('🔍 Mencari semua pesanan resto hari ini');
        
        const today = new Date();
        const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
        
        const todayOrders = await PesananResto.findAll({
          where: {
            tanggalPesanResto: {
              [Op.between]: [startOfDay, endOfDay]
            }
          },
          include: [
            {
              model: DetailPesananResto,
              as: "detailPesananResto",
              include: [
                {
                  model: MenuResto,
                  as: "menu"
                }
              ]
            }
          ],
          order: [['tanggalPesanResto', 'DESC']]
        });
        
        console.log(`🍽️ Ditemukan ${todayOrders.length} pesanan hari ini`);
        allRestoOrders = [...allRestoOrders, ...todayOrders];
      }

      // ✅ PROSES SEMUA PESANAN YANG DITEMUKAN
      const processedOrderIds = new Set(); // Hindari duplikasi
      
      allRestoOrders.forEach(order => {
        if (!processedOrderIds.has(order.idPesananResto)) {
          processedOrderIds.add(order.idPesananResto);
          
          console.log(`📋 Memproses pesanan ID: ${order.idPesananResto}`, {
            customer: order.idPelanggan,
            tanggal: order.tanggalPesanResto,
            jenis: order.jenisPesanan,
            status: order.statusPesananResto,
            statusPembayaran: order.statusPembayaran,
            totalItems: order.detailPesananResto?.length || 0
          });
          
          // Proses detail pesanan
          if (order.detailPesananResto && order.detailPesananResto.length > 0) {
            order.detailPesananResto.forEach((detail, detailIndex) => {
              const jumlah = detail.jumlahItemPesan || detail.jumlahPesan || 1;
              
              // ✅ Prioritas pengambilan harga
              let harga = 0;
              if (detail.hargaPermenu && detail.hargaPermenu > 0) {
                harga = parseFloat(detail.hargaPermenu);
              } else if (detail.menu?.hargaMenu && detail.menu.hargaMenu > 0) {
                harga = parseFloat(detail.menu.hargaMenu);
              } else if (detail.harga && detail.harga > 0) {
                harga = parseFloat(detail.harga);
              }
              
              // ✅ Prioritas pengambilan total
              let total = 0;
              if (detail.subtotal && detail.subtotal > 0) {
                total = parseFloat(detail.subtotal);
              } else if (detail.subtotalBayar && detail.subtotalBayar > 0) {
                total = parseFloat(detail.subtotalBayar);
              } else {
                total = harga * jumlah;
              }

              const namaMenu = detail.menu?.namaMenu || `Menu ${detailIndex + 1}`;
              
              // ✅ BUAT KEY UNIK UNTUK SETIAP ITEM (JANGAN GABUNGKAN YANG SAMA)
              const menuKey = `${namaMenu}_${harga}_${order.idPesananResto}_${detail.idDetailPesananResto}`;
              
              // ✅ LANGSUNG TAMBAHKAN KE DETAIL TAGIHAN
              notaData.detailTagihan.push({
                jenis: 'Restaurant',
                deskripsi: `${namaMenu}`,
                jumlah: jumlah,
                harga: harga,
                total: total,
                idDetail: detail.idDetailPesananResto,
                idPesanan: order.idPesananResto,
                tanggalPesan: order.tanggalPesanResto,
                jenisPesanan: order.jenisPesanan
              });

              console.log(`➕ Item resto ditambahkan: ${namaMenu} - Jumlah: ${jumlah} - Harga: ${harga} - Total: ${total}`);
            });
            
            totalRestoOrdersFound++;
          }
        }
      });

    } catch (error) {
      console.error('⚠️ Error mengambil pesanan resto:', error);
    }

    // ✅ Hitung total keseluruhan dari detail tagihan
    notaData.totalKeseluruhan = notaData.detailTagihan.reduce((sum, item) => {
      return sum + (parseFloat(item.total) || 0);
    }, 0);

    // ✅ Verifikasi konsistensi data
    if (notaData.sisaBayar > notaData.totalKeseluruhan) {
      notaData.sisaBayar = Math.max(0, notaData.totalKeseluruhan - totalNominalBayar);
    }

    // ✅ TAMBAHKAN INFORMASI DETAIL PEMBAYARAN UNTUK NOTA
    notaData.rincianPembayaran = pembayaran.detailPembayaran.map(detail => ({
      metodePembayaran: detail.metodePembayaran,
      nominalBayar: parseFloat(detail.nominalBayar || 0),
      statusBayar: detail.statusBayar
    }));

    // ✅ Log final untuk debugging
    const jumlahItemResto = notaData.detailTagihan.filter(item => item.jenis === 'Restaurant').length;
    console.log('📊 SUMMARY NOTA FINAL:', {
      totalItems: notaData.detailTagihan.length,
      itemsResto: jumlahItemResto,
      totalRestoOrdersFound: totalRestoOrdersFound,
      totalKeseluruhan: notaData.totalKeseluruhan,
      biayaKeterlambatan: notaData.biayaKeterlambatan,
      metodePembayaran: notaData.metodePembayaran,
      customerId: customerId
    });

    // ✅ DETAIL LOG SETIAP ITEM RESTO
    console.log('🍽️ DETAIL ITEM RESTO:');
    const restoItems = notaData.detailTagihan.filter(item => item.jenis === 'Restaurant');
    restoItems.forEach((item, index) => {
      console.log(`${index + 1}. ${item.deskripsi} - Jumlah: ${item.jumlah} - Harga: ${item.harga} - Total: ${item.total}`);
    });

    res.json({
      status: 'success',
      message: 'Data nota berhasil diambil',
      data: notaData
    });

  } catch (error) {
    console.error('Error getting nota tagihan:', error);
    res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil data nota tagihan',
      error: error.message
    });
  }
};

// ✅ TAMBAHAN: Controller khusus untuk mendapatkan nota berdasarkan ID Pesanan
export const getNotaByPesanan = async (req, res) => {
  try {
    const { idPesanan } = req.params;

    if (!idPesanan) {
      return res.status(400).json({
        status: 'error',
        message: 'ID Pesanan diperlukan'
      });
    }

    // Cari pembayaran berdasarkan pesanan
    const pembayaran = await Pembayaran.findOne({
      where: { 
        [Op.or]: [
          { idPesananResto: idPesanan },
          { idBooking: idPesanan },
          { idPembayaran: idPesanan }
        ]
      },
      include: [
        {
          model: DetailPembayaran,
          as: 'detailPembayaran'
        }
      ],
      order: [['tanggalPembayaran', 'DESC']]
    });

    if (!pembayaran) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pembayaran untuk pesanan ini tidak ditemukan'
      });
    }

    // Redirect ke getNotaTagihan dengan idPembayaran
    req.params.idPembayaran = pembayaran.idPembayaran;
    return getNotaTagihan(req, res);

  } catch (error) {
    console.error('Error getting nota by pesanan:', error);
    res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil data nota berdasarkan pesanan',
      error: error.message
    });
  }
};

// Controller untuk mendapatkan nota berdasarkan ID Booking (alternatif)
export const getNotaByBooking = async (req, res) => {
  try {
    const { idBooking } = req.params;

    if (!idBooking) {
      return res.status(400).json({
        status: 'error',
        message: 'ID Booking diperlukan'
      });
    }

    // Cari pembayaran berdasarkan booking
    const pembayaran = await Pembayaran.findOne({
      where: { idBooking },
      include: [
        {
          model: DetailPembayaran,
          as: 'detailPembayaran'
        }
      ],
      order: [['tanggalPembayaran', 'DESC']]
    });

    if (!pembayaran) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pembayaran untuk booking ini tidak ditemukan'
      });
    }

    // Redirect ke getNotaTagihan dengan idPembayaran
    req.params.idPembayaran = pembayaran.idPembayaran;
    return getNotaTagihan(req, res);

  } catch (error) {
    console.error('Error getting nota by booking:', error);
    res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil data nota berdasarkan booking',
      error: error.message
    });
  }
};

// Helper function untuk format mata uang
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount || 0);
};

// ✅ TAMBAHAN: Controller debug untuk melihat semua pesanan
export const debugPesananResto = async (req, res) => {
  try {
    const { idBooking, idPelanggan } = req.query;
    
    console.log('🔍 DEBUG - Parameters:', { idBooking, idPelanggan });
    
    // Ambil semua pesanan resto tanpa filter
    const allOrders = await PesananResto.findAll({
      include: [
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: [
            {
              model: MenuResto,
              as: "menu"
            }
          ]
        }
      ],
      order: [['tanggalPesanResto', 'DESC']],
      limit: 20
    });
    
    console.log(`🍽️ Total pesanan ditemukan: ${allOrders.length}`);
    
    const debugData = allOrders.map(order => ({
      idPesananResto: order.idPesananResto,
      idPelanggan: order.idPelanggan,
      tanggalPesanResto: order.tanggalPesanResto,
      jenisPesanan: order.jenisPesanan,
      statusPesananResto: order.statusPesananResto,
      statusPembayaran: order.statusPembayaran,
      totalBayar: order.totalBayar,
      jumlahItems: order.detailPesananResto?.length || 0,
      items: order.detailPesananResto?.map(detail => ({
        namaMenu: detail.menu?.namaMenu,
        jumlah: detail.jumlahItemPesan || detail.jumlahPesan,
        hargaPermenu: detail.hargaPermenu,
        hargaMenu: detail.menu?.hargaMenu,
        subtotal: detail.subtotal,
        subtotalBayar: detail.subtotalBayar
      })) || []
    }));
    
    res.json({
      status: 'success',
      message: 'Debug data pesanan resto',
      totalOrders: allOrders.length,
      data: debugData
    });
    
  } catch (error) {
    console.error('Error debug pesanan resto:', error);
    res.status(500).json({
      status: 'error',
      message: 'Gagal debug pesanan resto',
      error: error.message
    });
  }
};
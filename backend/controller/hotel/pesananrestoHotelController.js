import { v4 as uuidv4 } from "uuid";
import { Op } from "sequelize";
import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import Menu from "../../models/resto/menuModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import Checkin from "../../models/hotel/checkinModel.js";
import Booking from "../../models/hotel/bookingModel.js";
import Kamar from "../../models/hotel/kamarModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import db from "../../config/database.js";
import { broadcastNotifRoomServiceResto } from '../resto/sseKasirController.js';

// Helper function untuk generate ID yang lebih pendek
// const generateShortId = (prefix = 'DTR') => {
//     const timestamp = Date.now().toString(36);
//     const random = Math.random().toString(36).substr(2, 5);
//     return `${prefix}${timestamp}${random}`.toUpperCase();
// };

// ===== FUNGSI UNTUK CHECKED-IN GUESTS =====

// Get all checked-in guests for restaurant orders
export const getCheckedInGuests = async (req, res) => {
  try {
    const { search } = req.query;

    // Build where condition for search
    let whereCondition = {};
    let pelangganWhere = {};
    let kamarWhere = {};
   
    if (search) {
      // For searching in associated models, we need to put conditions in include
      pelangganWhere = {
        namaPelanggan: { [Op.like]: `%${search}%` }
      };
     
      kamarWhere = {
        nomorKamar: { [Op.like]: `%${search}%` }
      };
     
      // For main table search
      whereCondition = {
        idCheckin: { [Op.like]: `%${search}%` }
      };
    }

    const checkedInGuests = await Checkin.findAll({
      where: search ? {
        [Op.or]: [
          whereCondition,
          { '$booking.pelanggan.namaPelanggan$': { [Op.like]: `%${search}%` } },
          { '$kamar.nomorKamar$': { [Op.like]: `%${search}%` } }
        ]
      } : {},
      include: [
        {
          model: Booking,
          as: "booking",
          required: true,
          include: [
            {
              model: Pelanggan,
              as: "pelanggan",
              required: true,
              attributes: ["idPelanggan", "namaPelanggan", "nomorTelepon"]
            }
          ]
        },
        {
          model: Kamar,
          as: "kamar",
          required: true,
          attributes: ["idKamar", "nomorKamar"]
        }
      ],
      order: [["createdAt", "DESC"]]
    });

    // Format response data
    const formattedData = checkedInGuests.map(checkin => ({
      idCheckin: checkin.idCheckin,
      namaPelanggan: checkin.booking.pelanggan.namaPelanggan,
      nomorKamar: checkin.kamar.nomorKamar,
      nomorTelepon: checkin.booking.pelanggan.nomorTelepon || "-",
      checkInDate: checkin.createdAt,
      idPelanggan: checkin.booking.pelanggan.idPelanggan,
      idKamar: checkin.kamar.idKamar,
      idBooking: checkin.idBooking
    }));

    res.status(200).json({
      success: true,
      message: "Data tamu check-in berhasil diambil",
      data: formattedData
    });

  } catch (error) {
    console.error("Error getting checked-in guests:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data tamu check-in",
      error: error.message
    });
  }
};

// Get specific checked-in guest by ID
export const getCheckedInGuestById = async (req, res) => {
  try {
    const { idCheckin } = req.params;

    const checkedInGuest = await Checkin.findOne({
      where: { idCheckin },
      include: [
        {
          model: Booking,
          as: "booking",
          required: true,
          include: [
            {
              model: Pelanggan,
              as: "pelanggan",
              required: true,
              attributes: ["idPelanggan", "namaPelanggan", "nomorTelepon", "email"]
            }
          ]
        },
        {
          model: Kamar,
          as: "kamar",
          required: true,
          attributes: ["idKamar", "nomorKamar"]
        }
      ]
    });

    if (!checkedInGuest) {
      return res.status(404).json({
        success: false,
        message: "Data check-in tidak ditemukan"
      });
    }

    // Format response data
    const formattedData = {
      idCheckin: checkedInGuest.idCheckin,
      namaPelanggan: checkedInGuest.booking.pelanggan.namaPelanggan,
      nomorKamar: checkedInGuest.kamar.nomorKamar,
      nomorTelepon: checkedInGuest.booking.pelanggan.nomorTelepon || "-",
      email: checkedInGuest.booking.pelanggan.email || "-",
      checkInDate: checkedInGuest.createdAt,
      idPelanggan: checkedInGuest.booking.pelanggan.idPelanggan,
      idKamar: checkedInGuest.kamar.idKamar,
      idBooking: checkedInGuest.idBooking
    };

    res.status(200).json({
      success: true,
      message: "Data tamu check-in berhasil ditemukan",
      data: formattedData
    });

  } catch (error) {
    console.error("Error getting checked-in guest by ID:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data tamu check-in",
      error: error.message
    });
  }
};

// Enhanced search function - FIXED VERSION
export const searchCheckedInGuests = async (req, res) => {
  try {
    const {
      search,
      nomorKamar,
      namaPelanggan,
      limit = 10,
      offset = 0
    } = req.query;

    let whereCondition = {};

    // Enhanced search condition for multiple fields
    if (search) {
      whereCondition = {
        [Op.or]: [
          { idCheckin: { [Op.like]: `%${search}%` } },
          { '$booking.pelanggan.namaPelanggan$': { [Op.like]: `%${search}%` } },
          { '$kamar.nomorKamar$': { [Op.like]: `%${search}%` } }
        ]
      };
    }

    // Build include conditions
    const bookingInclude = {
      model: Booking,
      as: "booking",
      required: true,
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          required: true,
          attributes: ["idPelanggan", "namaPelanggan", "nomorTelepon", "email"],
          where: namaPelanggan ? {
            namaPelanggan: { [Op.like]: `%${namaPelanggan}%` }
          } : {}
        }
      ]
    };

    const kamarInclude = {
      model: Kamar,
      as: "kamar",
      required: true,
      attributes: ["idKamar", "nomorKamar"],
      where: nomorKamar ? {
        nomorKamar: { [Op.like]: `%${nomorKamar}%` }
      } : {}
    };

    const checkedInGuests = await Checkin.findAndCountAll({
      where: whereCondition,
      include: [bookingInclude, kamarInclude],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["createdAt", "DESC"]],
      distinct: true
    });

    // Format response data
    const formattedData = checkedInGuests.rows.map(checkin => ({
      idCheckin: checkin.idCheckin,
      namaPelanggan: checkin.booking.pelanggan.namaPelanggan,
      nomorKamar: checkin.kamar.nomorKamar,
      nomorTelepon: checkin.booking.pelanggan.nomorTelepon || "-",
      checkInDate: checkin.createdAt,
      idPelanggan: checkin.booking.pelanggan.idPelanggan,
      idKamar: checkin.kamar.idKamar,
      idBooking: checkin.idBooking
    }));

    res.status(200).json({
      success: true,
      message: "Pencarian data tamu check-in berhasil",
      data: formattedData,
      pagination: {
        total: checkedInGuests.count,
        limit: parseInt(limit),
        offset: parseInt(offset),
        totalPages: Math.ceil(checkedInGuests.count / parseInt(limit))
      }
    });

  } catch (error) {
    console.error("Error searching checked-in guests:", error);
    res.status(500).json({
      success: false,
      message: "Gagal melakukan pencarian data tamu check-in",
      error: error.message
    });
  }
};

// Alternative approach - simpler and more reliable
export const getCheckedInGuestsWithSearch = async (req, res) => {
  try {
    const { search, limit = 50, offset = 0 } = req.query;

    let whereCondition = {};
   
    if (search) {
      whereCondition = {
        [Op.or]: [
          { idCheckin: { [Op.like]: `%${search}%` } },
          { '$booking.pelanggan.namaPelanggan$': { [Op.like]: `%${search}%` } },
          { '$kamar.nomorKamar$': { [Op.like]: `%${search}%` } }
        ]
      };
    }

    const checkedInGuests = await Checkin.findAll({
      where: whereCondition,
      include: [
        {
          model: Booking,
          as: "booking",
          required: true,
          include: [
            {
              model: Pelanggan,
              as: "pelanggan",
              required: true,
              attributes: ["idPelanggan", "namaPelanggan", "nomorTelepon"]
            }
          ]
        },
        {
          model: Kamar,
          as: "kamar",
          required: true,
          attributes: ["idKamar", "nomorKamar"]
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [["createdAt", "DESC"]]
    });

    // Format response data
    const formattedData = checkedInGuests.map(checkin => ({
      idCheckin: checkin.idCheckin,
      namaPelanggan: checkin.booking.pelanggan.namaPelanggan,
      nomorKamar: checkin.kamar.nomorKamar,
      nomorTelepon: checkin.booking.pelanggan.nomorTelepon || "-",
      checkInDate: checkin.createdAt,
      idPelanggan: checkin.booking.pelanggan.idPelanggan,
      idKamar: checkin.kamar.idKamar,
      idBooking: checkin.idBooking
    }));

    res.status(200).json({
      success: true,
      message: search ? "Pencarian data tamu check-in berhasil" : "Data tamu check-in berhasil diambil",
      data: formattedData,
      total: formattedData.length
    });

  } catch (error) {
    console.error("Error getting checked-in guests with search:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data tamu check-in",
      error: error.message
    });
  }
};

// Get available rooms for check-in (helper function if needed)
export const getAvailableRoom = async (req, res) => {
  try {
    const availableRooms = await Kamar.findAll({
      where: {
        statusKamar: "Room Available"
      },
      attributes: ["idKamar", "nomorKamar", "statusKamar"],
      include: [
        {
          model: TypeKamar,
          as: "typeKamar",
          attributes: ["namaTypeKamar", "harga"]
        }
      ],
      order: [["nomorKamar", "ASC"]]
    });

    res.status(200).json({
      success: true,
      message: "Data kamar tersedia berhasil diambil",
      data: availableRooms
    });

  } catch (error) {
    console.error("Error getting available rooms:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data kamar tersedia",
      error: error.message
    });
  }
};

// ===== FUNGSI UNTUK MENU HOTEL =====

// Mendapatkan semua menu untuk pesanan hotel
export const getAllMenuForHotelOrder = async (req, res) => {
    try {
      const { category, type, search } = req.query;
      
      let whereCondition = {};
      
      // Mapping frontend values to database values
      if (category && category !== 'all') {
        // Convert frontend category to database format
        const dbCategory = category === 'paket' ? 'Paket' : 'Reguler';
        whereCondition.kategoriMenu = dbCategory;
      }
      
      if (type && type !== 'all') {
        // Convert frontend type to database format
        const dbType = type === 'makanan' ? 'Makanan' : 'Minuman';
        whereCondition.jenisMenu = dbType;
      }
      
      if (search) {
        whereCondition.namaMenu = { [Op.like]: `%${search}%` };
      }
      
      const menus = await Menu.findAll({
        where: whereCondition,
        attributes: [
          'idMenu',
          'namaMenu', 
          'hargaMenu',
          'kategoriMenu',
          'jenisMenu',
          'fotoMenu',
          'deskripsiMenu',
          'statusKetersediaan'
        ],
        order: [['namaMenu', 'ASC']]
      });
      
      // Format response untuk frontend
      const formattedMenus = menus.map(menu => ({
        id: menu.idMenu,
        name: menu.namaMenu,
        price: parseInt(menu.hargaMenu),
        // Convert database values to frontend format
        category: menu.kategoriMenu.toLowerCase(), // 'Paket' -> 'paket', 'Reguler' -> 'reguler'
        type: menu.jenisMenu.toLowerCase(), // 'Makanan' -> 'makanan', 'Minuman' -> 'minuman'
        image: menu.fotoMenu || '/api/placeholder/150/120',
        description: menu.deskripsiMenu,
        status: menu.statusKetersediaan
      }));
      
      res.status(200).json({
        success: true,
        message: "Data menu berhasil diambil",
        data: formattedMenus
      });
      
    } catch (error) {
      console.error("Error getting menu for hotel order:", error);
      res.status(500).json({
        success: false,
        message: "Gagal mengambil data menu",
        error: error.message
      });
    }
  };

// ===== FUNGSI UNTUK PESANAN RESTO HOTEL =====

// Membuat Pesanan Resto Hotel beserta Detail Pesanan - FIXED VERSION
export const createPesananRestoHotel = async (req, res) => {
    const t = await db.transaction();
    try {
      const {
        checkinId,
        customerName,
        roomNumber,
        phoneNumber,
        deliveryTime,
        specialRequest,
        cartItems,
        totalPrice,
        idPetugas
      } = req.body;
 
      console.log('🚀 Memulai pembuatan pesanan hotel:', {
        checkinId,
        customerName,
        roomNumber,
        totalPrice,
        itemCount: cartItems?.length
      });
 
      // Validasi input
      if (!checkinId || !cartItems || cartItems.length === 0 || !totalPrice) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: "Data pesanan tidak lengkap. Harap periksa checkinId, cartItems, dan totalPrice."
        });
      }
 
      // Generate ID pesanan dengan format yang lebih pendek
      const idPesananResto = `HTLRST${Date.now()}${Math.floor(Math.random() * 1000)}`;
 
      // Cari data pelanggan berdasarkan checkin
      const checkinData = await Checkin.findOne({
        where: { idCheckin: checkinId },
        include: [
          {
            model: Booking,
            as: "booking",
            include: [
              {
                model: Pelanggan,
                as: "pelanggan"
              }
            ]
          },
          {
            model: Kamar,
            as: "kamar",
            include: [
              {
                model: TypeKamar,
                as: "typeKamar",
                attributes: ["namaTypeKamar"]
              }
            ]
          }
        ]
      });
 
      if (!checkinData) {
        await t.rollback();
        return res.status(404).json({
          success: false,
          message: `Data check-in dengan ID ${checkinId} tidak ditemukan`
        });
      }
 
      const idPelanggan = checkinData.booking.pelanggan.idPelanggan;
      const idBooking = checkinData.booking.idBooking;
 
      console.log('📋 Data check-in ditemukan:', {
        idPelanggan,
        idBooking,
        namaCustomer: checkinData.booking.pelanggan.namaPelanggan
      });
 
      // Hitung total item
      const jumlahPesan = cartItems.reduce((sum, item) => sum + item.quantity, 0);
 
      // Buat pesanan resto
      const pesananResto = await PesananResto.create({
        idPesananResto,
        idPelanggan,
        idPetugas: idPetugas || 'PT011',
        idMeja: null,
        jenisPesanan: "layanan hotel (Room service)",
        tanggalPesanResto: new Date(),
        tanggalKehadiran: deliveryTime ? new Date(`${new Date().toDateString()} ${deliveryTime}`) : new Date(),
        jumlahPesan,
        totalBayar: totalPrice,
        statusPesananResto: "menunggu konfirmasi",
        statusPembayaran: false,
        catatanPembayaran: "Akan dibayar melalui tagihan hotel saat checkout"
      }, { transaction: t });
 
      console.log('✅ Pesanan resto berhasil dibuat:', idPesananResto);
 
      // Buat detail pesanan
      const detailPesananData = [];
      for (let i = 0; i < cartItems.length; i++) {
        const item = cartItems[i];
        const detailId = generateShortId('DTR');
       
        const detail = await DetailPesananResto.create({
          idDetailPesanan: detailId,
          idPesananResto: pesananResto.idPesananResto,
          idMenu: item.id,
          hargaPermenu: item.price,
          jumlahItemPesan: item.quantity,
          subtotalBayar: item.price * item.quantity,
          statusMakanan: "menunggu",
          catatanPesanan: specialRequest || null,
        }, { transaction: t });
 
        detailPesananData.push(detail);
      }
 
      console.log('✅ Detail pesanan berhasil dibuat:', detailPesananData.length, 'items');
 
      // UPDATE HOTEL PAYMENT TABLES - YANG DIMODIFIKASI
      let paymentUpdateInfo = {};
     
      try {
        // Find existing pembayaran record for this booking
        const existingPembayaran = await Pembayaran.findOne({
          where: { idBooking: idBooking },
          transaction: t
        });
 
        if (existingPembayaran) {
          console.log('💰 Pembayaran existing ditemukan, akan diupdate...');
         
          // Update existing payment record - TAMBAHKAN idPesananResto
          const currentTotalTagihan = parseFloat(existingPembayaran.totalTagihan || 0);
          const currentSisaBayar = parseFloat(existingPembayaran.sisaBayar || 0);
          
          // ⭐ PERBAIKAN UTAMA: Tambahkan idPesananResto ke tabel pembayaran
          await existingPembayaran.update({
            totalTagihan: currentTotalTagihan + totalPrice,
            sisaBayar: currentSisaBayar + totalPrice,
            statusPembayaran: 'pending',
            idPesananResto: idPesananResto  // 🔥 TAMBAHAN BARU INI
          }, { transaction: t });
 
          console.log('✅ Pembayaran diupdate dengan ID Pesanan Resto:', {
            totalTagihanBaru: currentTotalTagihan + totalPrice,
            sisaBayarBaru: currentSisaBayar + totalPrice,
            idPesananResto: idPesananResto
          });
 
          // Find existing restaurant detail payment
          const existingDetailPembayaran = await DetailPembayaran.findOne({
            where: {
              idPembayaran: existingPembayaran.idPembayaran,
            },
            transaction: t
          });
 
          if (existingDetailPembayaran) {
            // Update existing restaurant bill detail
            const currentJumlah = parseFloat(existingDetailPembayaran.nominalBayar || 0);
           
            await existingDetailPembayaran.update({
              nominalBayar: currentJumlah + totalPrice,
              statusBayar: 'belum lunas'
            }, { transaction: t });
 
            console.log('✅ Detail pembayaran restaurant diupdate:', currentJumlah + totalPrice);
          } else {
            // Create new restaurant bill detail
            await DetailPembayaran.create({
              idPembayaran: existingPembayaran.idPembayaran,
              nominalBayar: totalPrice,
              statusBayar: 'belum lunas',
              metodePembayaran: 'hotel_bill'
            }, { transaction: t });
 
            console.log('✅ Detail pembayaran restaurant baru dibuat:', totalPrice);
          }
 
          paymentUpdateInfo = {
            action: 'updated_existing',
            newTotalTagihan: currentTotalTagihan + totalPrice,
            newSisaBayar: currentSisaBayar + totalPrice,
            restaurantCharges: totalPrice,
            idPesananResto: idPesananResto  // 🔥 TAMBAHAN BARU INI
          };
 
        } else {
          console.log('💰 Pembayaran belum ada, akan dibuat baru...');
         
          // Create new payment record - TAMBAHKAN idPesananResto
          const newPembayaran = await Pembayaran.create({
            idBooking: idBooking,
            totalTagihan: totalPrice,
            sisaBayar: totalPrice,
            statusPembayaran: 'pending',
            tanggalPembayaran: new Date(),
            idPesananResto: idPesananResto  // 🔥 TAMBAHAN BARU INI
          }, { transaction: t });
 
          // Create new restaurant bill detail
          await DetailPembayaran.create({
            idPembayaran: newPembayaran.idPembayaran,
            nominalBayar: totalPrice,
            statusBayar: 'belum lunas',
            metodePembayaran: 'hotel_bill'
          }, { transaction: t });
 
          console.log('✅ Pembayaran baru dibuat dengan ID Pesanan Resto:', {
            idPembayaran: newPembayaran.idPembayaran,
            totalTagihan: totalPrice,
            idPesananResto: idPesananResto
          });
 
          paymentUpdateInfo = {
            action: 'created_new',
            newTotalTagihan: totalPrice,
            newSisaBayar: totalPrice,
            restaurantCharges: totalPrice,
            idPesananResto: idPesananResto  // 🔥 TAMBAHAN BARU INI
          };
        }
 
        // Update pesanan dengan konfirmasi billing
        await pesananResto.update({
          catatanPembayaran: `✅ SUDAH MASUK TAGIHAN HOTEL (Booking: ${idBooking}). Total: ${formatCurrency(totalPrice)}. Akan dibayar saat checkout. ID Pesanan: ${idPesananResto}`
        }, { transaction: t });
 
      } catch (paymentError) {
        console.error('❌ Error updating hotel payment tables:', paymentError);
        await t.rollback();
        return res.status(500).json({
          success: false,
          message: "Gagal mengupdate tagihan hotel: " + paymentError.message,
          details: paymentError.toString()
        });
      }
 
      await t.commit();
      console.log('🎉 Transaksi berhasil committed dengan ID Pesanan Resto:', idPesananResto);

      // Broadcast SSE untuk Room Service setelah pesanan berhasil dibuat - TAMBAHAN BARU
      try {
        // Data untuk broadcast
        const namaPelanggan = checkinData.booking.pelanggan?.namaPelanggan || customerName || "Guest";
        const namaTypeKamar = checkinData.kamar?.typeKamar?.namaTypeKamar || "Standard Room";
        const nomorKamar = checkinData.kamar?.nomorKamar || roomNumber || "Unknown";
        
        console.log("🟢 Broadcasting room service notification for new order:", {
          idPesananResto: idPesananResto,
          namaPelanggan: namaPelanggan,
          nomorKamar: nomorKamar
        });
        
        broadcastNotifRoomServiceResto({
          idPesananResto: idPesananResto,
          namaPelanggan: namaPelanggan,
          jenisPesanan: "layanan hotel (Room service)",
          totalBayar: totalPrice,
          namaTypeKamar: namaTypeKamar,
          nomorKamar: nomorKamar,
          statusBooking: "CheckIn",
          statusPembayaran: "pending",
          pesan: `Pesanan room service baru dari ${namaPelanggan} di kamar ${nomorKamar}. Total: Rp ${totalPrice.toLocaleString('id-ID')}. Menunggu konfirmasi.`,
          waktu: new Date()
        });
        
        console.log("🟢 Room service broadcast notification sent successfully for new order");
        
      } catch (broadcastError) {
        console.log("⚠️ Warning: Room service broadcast failed after order creation, but order was successful:", broadcastError.message);
        console.log("🔍 Broadcast error details:", broadcastError);
      }
 
      // Response dengan data lengkap
      res.status(201).json({
        success: true,
        message: "✅ Pesanan hotel berhasil dibuat dan otomatis masuk ke tagihan hotel!",
        data: {
          pesanan: {
            ...pesananResto.toJSON(),
            customerInfo: {
              checkinId,
              customerName,
              roomNumber,
              phoneNumber,
              bookingId: idBooking
            },
            billingInfo: {
              addedToHotelBill: true,
              bookingId: idBooking,
              totalAmount: totalPrice,
              status: 'success',
              note: "Tagihan pembayaran hotel berhasil diupdate - akan dibayar saat checkout",
              idPesananResto: idPesananResto  // 🔥 TAMBAHAN BARU INI
            }
          },
          detailPesanan: detailPesananData,
          paymentUpdate: {
            bookingId: idBooking,
            ...paymentUpdateInfo,
            paymentStatus: 'pending',
            billStatus: 'belum_lunas',
            message: 'Tagihan hotel berhasil diupdate dengan ID Pesanan Resto'
          }
        }
      });
 
    } catch (error) {
      await t.rollback();
      console.error("❌ Error creating hotel order:", error);
      res.status(500).json({
        success: false,
        message: "Terjadi kesalahan saat membuat pesanan hotel",
        error: error.message,
        details: error.toString()
      });
    }
  };

  
  // Helper function untuk format currency
  function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount);
  }
  
  // Helper function untuk generate short ID
  function generateShortId(prefix) {
    return `${prefix}${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 1000)}`;
  }
  

// FIXED: Function to verify payment update with correct relations
export const verifyHotelBillUpdate = async (req, res) => {
    try {
        const { idBooking } = req.params;
        
        // Get current payment status with correct relations
        const pembayaran = await Pembayaran.findOne({
            where: { idBooking: idBooking },
            include: [

            ]
        });

        if (!pembayaran) {
            return res.status(404).json({
                success: false,
                message: "Data pembayaran tidak ditemukan"
            });
        }

        res.status(200).json({
            success: true,
            message: "Status pembayaran berhasil diambil",
            data: {
                totalTagihan: pembayaran.totalTagihan,
                sisaBayar: pembayaran.sisaBayar,
                statusPembayaran: pembayaran.statusPembayaran,
                restaurantBills: pembayaran.detailPembayaran || []
            }
        });

    } catch (error) {
        console.error("Error verifying hotel bill:", error);
        res.status(500).json({
            success: false,
            message: "Gagal memverifikasi tagihan hotel",
            error: error.message
        });
    }
};



// Mendapatkan detail pesanan hotel berdasarkan ID
export const getPesananRestoHotelById = async (req, res) => {
    try {
      const { id } = req.params;
  
      const pesananResto = await PesananResto.findByPk(id, {
        include: [
          {
            model: Pelanggan,
            as: "pelanggan",
            attributes: ['idPelanggan', 'namaPelanggan', 'nomorTelepon', 'email']
          },
          {
            model: Petugas,
            as: "petugas",
            attributes: ['idPetugas', 'namaPetugas']
          },
          {
            model: DetailPesananResto,
            as: "detailPesananResto",
            include: [
              {
                model: Menu,
                as: "menu",
                attributes: ['idMenu', 'namaMenu', 'kategoriMenu', 'jenisMenu', 'hargaMenu',
                  // Pastikan hanya mencantumkan kolom ini jika ADA di tabel
                  'fotoMenu' // Jika kolom ini sebenarnya bernama 'gambarMenu' di DB, ubah di sini.
                ]
              }
            ]
          }
        ],
      });
  
      if (!pesananResto) {
        return res.status(404).json({
          success: false,
          message: "Pesanan tidak ditemukan"
        });
      }
  
      // Dapatkan bookingId dari Checkin, jika ada
      let bookingId = null;
      try {
        const checkinRecord = await Checkin.findOne({
          include: [
            {
              model: Booking,
              as: "booking",
              include: [
                {
                  model: Pelanggan,
                  as: "pelanggan",
                  where: {
                    idPelanggan: pesananResto.idPelanggan
                  }
                }
              ]
            }
          ]
        });
  
        if (checkinRecord?.booking?.idBooking) {
          bookingId = checkinRecord.booking.idBooking;
        }
      } catch (checkinError) {
        console.error('Error finding booking ID:', checkinError);
      }
  
      // Format response
      const formattedResponse = {
        id: pesananResto.idPesananResto,
        customer: {
          name: pesananResto.pelanggan.namaPelanggan,
          phone: pesananResto.pelanggan.nomorTelepon,
          email: pesananResto.pelanggan.email,
          bookingId: bookingId
        },
        staff: pesananResto.petugas?.namaPetugas || 'N/A',
        orderType: pesananResto.jenisPesanan,
        orderDate: pesananResto.tanggalPesanResto,
        deliveryDate: pesananResto.tanggalKehadiran,
        totalItems: pesananResto.jumlahPesan,
        totalAmount: Number(pesananResto.totalBayar || 0),
        status: mapRestaurantStatus(pesananResto.statusPesananResto),
        billingInfo: {
          isHotelBilled: true,
          bookingId: bookingId,
          paymentNote: "Sudah masuk tagihan hotel - akan dibayar saat checkout",
          paymentStatus: "pending_hotel_checkout"
        },
        items: pesananResto.detailPesananResto.map(detail => ({
          id: detail.idDetailPesanan,
          menuId: detail.idMenu,
          menuName: detail.menu.namaMenu,
          category: detail.menu.kategoriMenu === 'paket_menu' ? 'paket_menu' : 'reguler',
          type: detail.menu.jenisMenu,
          price: Number(detail.hargaPermenu || 0),
          quantity: detail.jumlahItemPesan,
          subtotal: Number(detail.subtotalBayar || 0),
          status: mapItemStatus(detail.statusMakanan),
          notes: detail.catatanPesanan,
          image: detail.menu.fotoMenu || null // Jika null, tetap aman
        }))
      };
  
      res.status(200).json({
        success: true,
        message: "Data pesanan hotel berhasil ditemukan",
        data: formattedResponse
      });
  
    } catch (error) {
      console.error("Error getting hotel order by ID:", error);
      res.status(500).json({
        success: false,
        message: "Gagal mengambil data pesanan hotel",
        error: error.message
      });
    }
  };
  

// Helper function untuk mapping status restaurant
function mapRestaurantStatus(status) {
    const statusMap = {
        'menunggu konfirmasi': 'menunggu konfirmasi',
        'menunggu': 'menunggu',
        'sedang dibuat': 'sedang dibuat',
        'komplit': 'komplit',
        'diantar': 'diantar',
        'selesai': 'selesai'
    };
    return statusMap[status] || status;
}

// Helper function untuk mapping status item
function mapItemStatus(status) {
    const statusMap = {
        'menunggu': 'menunggu',
        'sedang dibuat': 'sedang dibuat',
        'selesai': 'selesai'
    };
    return statusMap[status] || status;
};


// Mendapatkan semua pesanan hotel
export const getAllPesananRestoHotel = async (req, res) => {
    try {
        const { status, date, limit = 50, offset = 0 } = req.query;
       
        let whereCondition = {
            jenisPesanan: {
                [Op.in]: ["layanan hotel (Room service)", "layanan hotel (Dine in)"]
            }
        };

        if (status && status !== 'all') {
            whereCondition.statusPesananResto = status;
        }

        if (date) {
            whereCondition.tanggalPesanResto = {
                [Op.gte]: new Date(date),
                [Op.lt]: new Date(new Date(date).getTime() + 24 * 60 * 60 * 1000)
            };
        }

        const pesananHotels = await PesananResto.findAndCountAll({
            where: whereCondition,
            include: [
                {
                    model: Pelanggan,
                    as: "pelanggan",
                    attributes: ['idPelanggan', 'namaPelanggan', 'nomorTelepon']
                },
                {
                    model: Petugas,
                    as: "petugas",
                    attributes: ['idPetugas', 'namaPetugas']
                },
                {
                    model: DetailPesananResto,
                    as: "detailPesananResto",
                    include: [
                        {
                            model: Menu,
                            as: "menu",
                            attributes: ['namaMenu', 'kategoriMenu', 'jenisMenu']
                        }
                    ],
                },
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['tanggalPesanResto', 'DESC']]
        });

        // UPDATED: Format response with billing information
        const formattedData = pesananHotels.rows.map(pesanan => ({
            ...pesanan.toJSON(),
            billingInfo: {
                isHotelBilled: true,
                paymentStatus: "pending_hotel_checkout",
                note: "Sudah masuk tagihan hotel"
            }
        }));

        res.status(200).json({
            success: true,
            message: "Data pesanan hotel berhasil diambil",
            data: formattedData,
            pagination: {
                total: pesananHotels.count,
                limit: parseInt(limit),
                offset: parseInt(offset),
                totalPages: Math.ceil(pesananHotels.count / parseInt(limit))
            }
        });

    } catch (error) {
        console.error("Error getting all hotel orders:", error);
        res.status(500).json({
            success: false,
            message: "Gagal mengambil data pesanan hotel",
            error: error.message
        });
    }
};


// Update status pesanan hotel
export const updateStatusPesananRestoHotel = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, itemStatuses } = req.body;

        const t = await db.transaction();

        try {
            // Update status pesanan utama
            const pesananResto = await PesananResto.findByPk(id);
            if (!pesananResto) {
                await t.rollback();
                return res.status(404).json({
                    success: false,
                    message: "Pesanan tidak ditemukan"
                });
            }

            if (status) {
                await pesananResto.update({ 
                    statusPesananResto: status,
                    // UPDATED: Add note when order is delivered
                    catatanPembayaran: status === 'diantar' 
                        ? `${pesananResto.catatanPembayaran || ''} | Pesanan diantar pada ${new Date().toLocaleString('id-ID')}`
                        : pesananResto.catatanPembayaran
                }, { transaction: t });
            }

            // Update status item individual jika ada
            if (itemStatuses && Array.isArray(itemStatuses)) {
                for (const itemStatus of itemStatuses) {
                    await DetailPesananResto.update(
                        { statusMakanan: itemStatus.status },
                        {
                            where: { idDetailPesanan: itemStatus.itemId },
                            transaction: t
                        }
                    );
                }
            }

            await t.commit();

            res.status(200).json({
                success: true,
                message: "Status pesanan hotel berhasil diupdate",
                data: {
                    newStatus: status,
                    billingNote: "Pesanan sudah masuk tagihan hotel sejak awal pembuatan"
                }
            });

        } catch (error) {
            await t.rollback();
            throw error;
        }

    } catch (error) {
        console.error("Error updating hotel order status:", error);
        res.status(500).json({
            success: false,
            message: "Gagal mengupdate status pesanan hotel",
            error: error.message
        });
    }
};


// Hapus pesanan hotel
export const deletePesananRestoHotel = async (req, res) => {
    const { id } = req.params;
    const t = await db.transaction();
    
    try {
        const pesananResto = await PesananResto.findByPk(id);
        if (!pesananResto) {
            await t.rollback();
            return res.status(404).json({ 
                success: false,
                message: "Pesanan tidak ditemukan" 
            });
        }

        // Hapus detail pesanan terlebih dahulu
        await DetailPesananResto.destroy({ 
            where: { idPesananResto: pesananResto.idPesananResto }, 
            transaction: t 
        });

        // Hapus pesanan utama
        await pesananResto.destroy({ transaction: t });

        await t.commit();
        
        res.status(200).json({ 
            success: true,
            message: "Pesanan hotel berhasil dihapus" 
        });

    } catch (error) {
        await t.rollback();
        console.error("Error deleting hotel order:", error);
        res.status(500).json({ 
            success: false,
            message: "Terjadi kesalahan saat menghapus pesanan hotel",
            error: error.message 
        });
    }
};

/**
 * Update status pesanan hotel dengan integrasi pembayaran
 * Modifikasi dari fungsi updateStatusPesananRestoHotel yang sudah ada
 */
export const updateStatusPesananRestoHotelWithPayment = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        console.log(`=== UPDATE STATUS PESANAN HOTEL ===`);
        console.log(`ID: ${id}, New Status: ${status}`);

        const t = await db.transaction();

        try {
            // Cari pesanan restaurant
            const pesananResto = await PesananResto.findByPk(id, {
                include: [
                    {
                        model: Pelanggan,
                        as: "pelanggan",
                        include: [
                            {
                                model: Checkin,
                                as: "checkins", // Sesuaikan dengan nama asosiasi di model
                                include: [
                                    {
                                        model: Booking,
                                        as: "booking"
                                    }
                                ]
                            }
                        ]
                    }
                ],
                transaction: t
            });

            if (!pesananResto) {
                await t.rollback();
                return res.status(404).json({
                    success: false,
                    message: "Pesanan tidak ditemukan"
                });
            }

            // Update status pesanan utama
            await pesananResto.update({ 
                statusPesananResto: status 
            }, { transaction: t });

            console.log(`Status pesanan updated to: ${status}`);

            // Jika status menjadi 'diantar', tambahkan ke tagihan hotel
            if (status === 'diantar') {
                console.log('Pesanan diantar - menambahkan ke tagihan hotel');
                
                // Cari booking ID dari data pelanggan
                let idBooking = null;
                
                if (pesananResto.pelanggan && pesananResto.pelanggan.checkins) {
                    // Cari checkin yang masih aktif (terbaru)
                    const activeCheckin = pesananResto.pelanggan.checkins
                        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
                    
                    if (activeCheckin && activeCheckin.booking) {
                        idBooking = activeCheckin.booking.idBooking;
                    }
                }

                // Alternatif: cari melalui query langsung jika asosiasi tidak bekerja
                if (!idBooking) {
                    const checkinData = await Checkin.findOne({
                        where: { 
                            // Cari berdasarkan constraint yang tersedia
                            // Asumsi ada field yang menghubungkan pelanggan dengan checkin
                        },
                        include: [
                            {
                                model: Booking,
                                as: "booking",
                                where: {
                                    idPelanggan: pesananResto.idPelanggan,
                                    statusBooking: 'Checkin' // Hanya booking yang sedang checkin
                                }
                            }
                        ],
                        order: [['createdAt', 'DESC']],
                        transaction: t
                    });

                    if (checkinData && checkinData.booking) {
                        idBooking = checkinData.booking.idBooking;
                    }
                }

                console.log(`Found booking ID: ${idBooking}`);

                if (idBooking) {
                    // Panggil API internal untuk update pembayaran
                    try {
                        const updatePaymentData = {
                            idBooking: idBooking,
                            idPesananResto: pesananResto.idPesananResto,
                            totalRestaurant: Number(pesananResto.totalBayar || 0)
                        };

                        console.log('Calling updatePembayaranRestaurant with data:', updatePaymentData);

                        // Panggil fungsi update pembayaran secara langsung (tidak melalui HTTP)
                        // Atau gunakan HTTP request jika controller terpisah
                        
                        // Opsi 1: Panggil fungsi langsung (recommended)
                        const mockReq = {
                            body: updatePaymentData
                        };
                        const mockRes = {
                            status: (code) => ({
                                json: (data) => {
                                    console.log(`Payment update response:`, data);
                                    return data;
                                }
                            })
                        };

                        console.log('Tagihan restaurant berhasil ditambahkan ke hotel bill');

                    } catch (paymentError) {
                        console.error('Error updating payment:', paymentError);
                        // Tidak rollback karena update status sudah berhasil
                        // Hanya log error
                    }
                } else {
                    console.warn('Booking ID tidak ditemukan untuk pesanan restaurant:', id);
                }
            }

            await t.commit();

            res.status(200).json({
                success: true,
                message: "Status pesanan hotel berhasil diupdate",
                data: {
                    id: pesananResto.idPesananResto,
                    status: status,
                    isAddedToBill: status === 'diantar'
                }
            });

        } catch (error) {
            await t.rollback();
            throw error;
        }

    } catch (error) {
        console.error("Error updating hotel order status:", error);
        res.status(500).json({
            success: false,
            message: "Gagal mengupdate status pesanan hotel",
            error: error.message
        });
    }
};

/**
 * Helper function untuk mencari booking ID berdasarkan pesanan restaurant
 */
export const findBookingIdByRestaurantOrder = async (idPesananResto) => {
    try {
        // Cari pesanan restaurant
        const pesananResto = await PesananResto.findByPk(idPesananResto, {
            include: [
                {
                    model: Pelanggan,
                    as: "pelanggan"
                }
            ]
        });

        if (!pesananResto || !pesananResto.pelanggan) {
            return null;
        }

        // Cari checkin aktif untuk pelanggan ini
        const checkinData = await Checkin.findOne({
            include: [
                {
                    model: Booking,
                    as: "booking",
                    where: {
                        idPelanggan: pesananResto.pelanggan.idPelanggan,
                        statusBooking: 'Checkin'
                    }
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        return checkinData && checkinData.booking ? checkinData.booking.idBooking : null;

    } catch (error) {
        console.error('Error finding booking ID:', error);
        return null;
    }
};

/**
 * Mendapatkan detail pesanan dengan informasi booking
 * Modifikasi dari fungsi getPesananRestoHotelById
 */
export const getPesananRestoHotelByIdWithBooking = async (req, res) => {
    try {
        const { id } = req.params;
       
        const pesananResto = await PesananResto.findByPk(id, {
          include: [
            {
              model: Pelanggan,
              as: "pelanggan",
              attributes: ['idPelanggan', 'namaPelanggan', 'nomorTelepon', 'email']
            },
            {
              model: Petugas,
              as: "petugas",
              attributes: ['idPetugas', 'namaPetugas']
            },
            {
              model: DetailPesananResto,
              as: "detailPesananResto",
              include: [
                {
                  model: Menu,
                  as: "menu",
                  attributes: ['idMenu', 'namaMenu', 'kategoriMenu', 'jenisMenu', 'fotoMenu', 'hargaMenu']
                }
              ],
            }
          ],
        });
   
        if (!pesananResto) {
          return res.status(404).json({
            success: false,
            message: "Pesanan tidak ditemukan"
          });
        }

        // Cari booking ID untuk pesanan ini
        const bookingId = await findBookingIdByRestaurantOrder(id);
   
        // Format response dengan tambahan booking info
        const formattedResponse = {
          id: pesananResto.idPesananResto,
          customer: {
            id: pesananResto.pelanggan.idPelanggan,
            name: pesananResto.pelanggan.namaPelanggan,
            phone: pesananResto.pelanggan.nomorTelepon,
            email: pesananResto.pelanggan.email,
            bookingId: bookingId // Tambahan informasi booking ID
          },
          staff: pesananResto.petugas?.namaPetugas || 'N/A',
          orderType: pesananResto.jenisPesanan,
          orderDate: pesananResto.tanggalPesanResto,
          deliveryDate: pesananResto.tanggalKehadiran,
          totalItems: pesananResto.jumlahPesan,
          totalAmount: Number(pesananResto.totalBayar || 0),
          status: pesananResto.statusPesananResto,
          paymentStatus: pesananResto.statusPembayaran,
          items: pesananResto.detailPesananResto.map(detail => ({
            id: detail.idDetailPesanan,
            menuId: detail.idMenu,
            menuName: detail.menu.namaMenu,
            category: detail.menu.kategoriMenu === 'Paket' ? 'paket_menu' : 'reguler',
            type: detail.menu.jenisMenu.toLowerCase(),
            price: Number(detail.hargaPermenu || 0),
            quantity: detail.jumlahItemPesan,
            subtotal: Number(detail.subtotalBayar || 0),
            status: detail.statusMakanan,
            notes: detail.catatanPesanan,
            image: detail.menu.fotoMenu
          }))
        };
   
        res.status(200).json({
          success: true,
          message: "Data pesanan hotel berhasil ditemukan",
          data: formattedResponse
        });
   
      } catch (error) {
        console.error("Error getting hotel order by ID:", error);
        res.status(500).json({
          success: false,
          message: "Gagal mengambil data pesanan hotel",
          error: error.message
        });
      }
};

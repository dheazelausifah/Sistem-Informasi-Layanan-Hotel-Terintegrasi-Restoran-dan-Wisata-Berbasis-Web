import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";

import { Op } from "sequelize";

export const getNotifikasiBookingResepsionis = async (req, res) => {
  try {
    const { statusPembayaran, id } = req.query;

    const whereCondition = {
      asalBooking: {
        [Op.in]: ["Web", "loket wisata"]
      }
    };

    if (id) {
      whereCondition.idBooking = id;
    }

    const bookingList = await Booking.findAll({
      where: whereCondition,
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ['idPelanggan', 'namaPelanggan', 'email', 'nomorTelepon']
        },
        {
          model: DetailBooking,
          as: "detailBooking",
          include: [
            {
              model: TypeKamar,
              as: "typeKamar",
              attributes: ['idTypeKamar', 'namaTypeKamar', 'hargaKamar', 'kapasitasKamar']
            }
          ]
        },
        {
          model: Pembayaran,
          as: "pembayarans",
          where: statusPembayaran ? { statusPembayaran } : undefined,
          required: false,
          include: [
            {
              model: DetailPembayaran,
              as: "detailPembayaran",
              attributes: ['idDetailPembayaran', 'metodePembayaran', 'nominalBayar', 'statusBayar']
            }
          ]
        }
      ],
      order: [['tanggalBooking', 'DESC']]
    });

    const notifikasi = bookingList.map(booking => {
      const b = booking.toJSON();
    
      let status = b.statusBooking || "Booking";
      let statusPembayaran = "pending";
      
      if (b.pembayarans && b.pembayarans.length > 0) {
        statusPembayaran = b.pembayarans[0].statusPembayaran;
      }
    
      const detailKamar = b.detailBooking.map(detail => ({
        idDetailBooking: detail.idDetailBooking,
        idTypeKamar: detail.idTypeKamar,
        namaTypeKamar: detail.typeKamar?.namaTypeKamar || "Unknown",
        jumlahPesanKamar: detail.jumlahPesanKamar,
        jumlahTamu: detail.jumlahTamu,
        hargaKamar: detail.typeKamar?.hargaKamar || 0,
        kapasitasKamar: detail.typeKamar?.kapasitasKamar || 0,
        subtotal: detail.subtotal,
        status: detail.status,
        durasi: detail.durasi || 1
      }));
    
      const highestPriceRoom = detailKamar.reduce((max, room) => 
        (room.hargaKamar > max.hargaKamar) ? room : max, 
        { hargaKamar: 0, namaTypeKamar: 'Unknown' }
      );
    
      return {
        id: b.idBooking,
        idBooking: b.idBooking,
        title: `Pesanan Hotel #${b.idBooking}`,
        refId: b.idBooking,
        type: "hotel",
        tanggalBooking: b.tanggalBooking,
        
        // PERBAIKAN: Pastikan semua variasi nama field untuk tanggal tersedia
        tanggalCheckin: b.tanggalCheckin, // Pastikan menggunakan nama field yang sesuai model
        tanggalCheckout: b.tanggalCheckout,
        // Untuk kompatibilitas, bisa ditambahkan alias
        tanggalCheckIn: b.tanggalCheckin,
        tanggalCheckOut: b.tanggalCheckout,
        
        // PERBAIKAN: Tambah raw date format untuk frontend
        rawCheckIn: b.tanggalCheckIn,
        rawCheckOut: b.tanggalCheckOut,
        
        // Pelanggan information
        namaPelanggan: b.pelanggan?.namaPelanggan || "Unknown",
        emailPelanggan: b.pelanggan?.email || "",
        teleponPelanggan: b.pelanggan?.nomorTelepon || "",
        idPelanggan: b.pelanggan?.idPelanggan,
        
        // Booking details
        asalBooking: b.asalBooking,
        statusBooking: status,
        statusPembayaran: statusPembayaran,
        totalKamar: b.totalKamar || detailKamar.reduce((sum, detail) => sum + (detail.jumlahPesanKamar || 0), 0),
        totalTamu: b.totalTamu || b.totalKamar || 1,
        totalBayar: b.totalBayar,
        
        // Detail booking lengkap
        detailBooking: detailKamar,
        
        // Gunakan room dengan harga tertinggi untuk display
        namaTypeKamar: highestPriceRoom.namaTypeKamar,
        jumlahPesanKamar: detailKamar.reduce((sum, detail) => sum + (detail.jumlahPesanKamar || 0), 0),
        hargaKamar: highestPriceRoom.hargaKamar,
        
        // Durasi menginap
        lamaInap: detailKamar[0]?.durasi || 1,
        
        // Payment information
        pembayaran: b.pembayarans?.map(p => ({
          idPembayaran: p.idPembayaran,
          tanggalPembayaran: p.tanggalPembayaran,
          jenisPembayaran: p.jenisPembayaran,
          totalTagihan: p.totalTagihan,
          statusPembayaran: p.statusPembayaran,
          sisaBayar: p.sisaBayar,
          detailPembayaran: p.detailPembayaran?.map(dp => ({
            idDetailPembayaran: dp.idDetailPembayaran,
            metodePembayaran: dp.metodePembayaran,
            nominalBayar: dp.nominalBayar,
            statusBayar: dp.statusBayar
          })) || []
        })) || [],
        
        // Timestamps
        createdAt: b.createdAt,
        updatedAt: b.updatedAt
      };
    });

    console.log('Query params:', { statusPembayaran, id });
    console.log('Found bookings:', bookingList.length);
    
    // PERBAIKAN: Log tanggal untuk debugging
    if (notifikasi.length > 0) {
      console.log('Sample booking dates:', {
        tanggalCheckIn: notifikasi[0].tanggalCheckIn,
        tanggalCheckin: notifikasi[0].tanggalCheckin,
        rawCheckIn: notifikasi[0].rawCheckIn,
        tanggalCheckOut: notifikasi[0].tanggalCheckOut,
        tanggalCheckout: notifikasi[0].tanggalCheckout,
        rawCheckOut: notifikasi[0].rawCheckOut
      });
    }
    
    if (id) {
      console.log(`Filtering by ID: ${id}, Found: ${notifikasi.length} records`);
    }

    res.json({
      success: true,
      data: notifikasi,
      message: `${id ? 'Detail booking' : 'Notifikasi'} berhasil diambil`,
      debug: {
        requestedId: id,
        totalFound: notifikasi.length,
        queryType: id ? 'single' : 'list'
      }
    });
  } catch (error) {
    console.error("Error in getBookingNotificationsResepsionis:", error);
    res.status(500).json({ 
      success: false,
      msg: error.message,
      data: []
    });
  }
};
import { format } from "date-fns";
import db from "../../config/database.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import PesananWisata from "../../models/wisata/pesananWisataModel.js";
import DetailPesananWisata from "../../models/wisata/detailPesananWisataModel.js";
import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import Menu from "../../models/resto/menuModel.js";
import Meja from "../../models/resto/mejaModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Kamar from "../../models/hotel/kamarModel.js";
import Wisata from "../../models/wisata/wisataModel.js";
import { broadcastNotifLayananTambahan } from "../resto/sseKasirController.js";


export const getRiwayatPesananPelanggan = async (req, res) => {
  const { idPelanggan } = req.params;

  if (!idPelanggan) {
    return res.status(400).json({ message: "ID Pelanggan tidak ditemukan" });
  }

  try {
    const riwayat = await Pembayaran.findAll({
      where: {
        statusPembayaran: "selesai",
      },
      include: [
        {
          model: DetailPembayaran,
          as: "detailPembayaran",
          required: true,
        },
        {
          model: PesananResto,
          as: "pesananResto",
          required: false,
          where: { idPelanggan: idPelanggan },
          include: [
            {
              model: DetailPesananResto,
              as: "detailPesananResto", // pastikan alias sama dengan di model
            },
          ],
        },
        {
          model: PesananWisata,
          as: "pesananWisata",
          required: false,
          where: { idPelanggan: idPelanggan },
          include: [
            {
              model: DetailPesananWisata,
              as: "detailPesanan", // pastikan alias sama dengan di model
            },
          ],
        },
        {
          model: Booking,
          as: "booking",
          required: false,
          where: { idPelanggan: idPelanggan },
          include: [
            {
              model: DetailBooking,
              as: "detailBooking", // pastikan alias sama dengan di model
            },
          ],
        },
      ],
      order: [["tanggalPembayaran", "DESC"]],
    });

    const hasil = riwayat.filter((item) => {
      return (
        item.pesananResto !== null ||
        item.pesananWisata !== null ||
        item.booking !== null
      );
    });

    res.status(200).json(hasil);
  } catch (error) {
    console.error("Gagal mengambil riwayat pesanan:", error);
    res.status(500).json({ message: "Terjadi kesalahan saat mengambil riwayat pesanan" });
  }
};



/**
 * ✅ Tambah Pembayaran
 */
export const addPembayaran = async (req, res) => {

    const t = await db.transaction();
    try {
        const {
            idPembayaran,
            idPesananWisata,
            idBooking,
            idPesananResto,
            jenisTransaksi,
            tanggalPembayaran,
            jenisPembayaran,
            metodePembayaran,
            nominalBayar,
            statusPembayaran: requestStatusPembayaran // Get status from request
        } = req.body;
        
        console.log("Data pembayaran yang diterima:", {
            idPembayaran,
            idPesananWisata,
            idBooking,
            idPesananResto,
            jenisTransaksi,
            tanggalPembayaran,
            jenisPembayaran,
            metodePembayaran,
            nominalBayar,
            statusPembayaran: requestStatusPembayaran
        });

        // Validasi minimal salah satu id pesanan harus ada
        if (!idPesananWisata && !idBooking && !idPesananResto) {
            console.log("Validasi gagal: Tidak ada ID pesanan yang valid");
            return res.status(400).json({ msg: "Harus ada minimal satu jenis pesanan." });
        }

        // Use the client-provided ID directly without generating a new one
        if (!idPembayaran) {
            console.log("Validasi gagal: ID Pembayaran tidak disediakan");
            return res.status(400).json({ msg: "ID Pembayaran harus disediakan." });
        }

        // Generate detail payment ID based on the payment ID pattern
        const idDetailPembayaran = `DP/${idPembayaran.substring(idPembayaran.indexOf('-') + 1)}`;
        console.log("ID Detail Pembayaran yang dibuat:", idDetailPembayaran);

        // Hitung total tagihan berdasarkan pesanan yang dipilih
        let totalTagihan = 0;
        if (idPesananWisata) {
            const wisata = await PesananWisata.findByPk(idPesananWisata);
            if (wisata) {
                totalTagihan += parseFloat(wisata.totalBayar);
                console.log(`Total dari pesanan wisata ${idPesananWisata}: ${wisata.totalBayar}`);
            } else {
                console.log(`Pesanan wisata dengan ID ${idPesananWisata} tidak ditemukan`);
            }
        }
        if (idBooking) {
            const booking = await Booking.findByPk(idBooking);
            if (booking) {
                totalTagihan += parseFloat(booking.totalBayar);
                console.log(`Total dari booking hotel ${idBooking}: ${booking.totalBayar}`);
            } else {
                console.log(`Booking hotel dengan ID ${idBooking} tidak ditemukan`);
            }
        }
        if (idPesananResto) {
            const resto = await PesananResto.findByPk(idPesananResto);
            if (resto) {
                totalTagihan += parseFloat(resto.totalBayar);
                console.log(`Total dari pesanan resto ${idPesananResto}: ${resto.totalBayar}`);
            } else {
                console.log(`Pesanan resto dengan ID ${idPesananResto} tidak ditemukan`);
            }
        }

        console.log("Total tagihan yang dihitung:", totalTagihan);

        // Calculate change if nominal > total
        const parsedNominal = parseFloat(nominalBayar);
        const kembalian = parsedNominal > totalTagihan ? parsedNominal - totalTagihan : 0;
        const effectiveNominal = Math.min(parsedNominal, totalTagihan);
        console.log("Nominal yang dibayarkan:", parsedNominal);
        console.log("Kembalian:", kembalian);
        console.log("Nominal efektif:", effectiveNominal);

        // Hitung sisa bayar
        let sisaBayar = totalTagihan - effectiveNominal;
        console.log("Sisa bayar:", sisaBayar);
        
        // Use requestStatusPembayaran if provided, otherwise calculate
        let statusPembayaran = requestStatusPembayaran || (sisaBayar === 0 ? "selesai" : "berjalan");
        console.log("Status pembayaran yang akan digunakan:", statusPembayaran);
        
        // Determine if this is an initial payment based on status
        const isInitialPayment = statusPembayaran === "pending";

        // Data yang akan disimpan ke tabel pembayaran
        const pembayaranData = {
            idPembayaran,
            idPesananWisata: idPesananWisata || null,
            idBooking: idBooking || null,
            idPesananResto: idPesananResto || null,
            jenisTransaksi,
            tanggalPembayaran,
            jenisPembayaran,
            totalTagihan,
            sisaBayar,
            statusPembayaran
        };
        
        console.log("Data yang akan dimasukkan ke tabel pembayaran:", pembayaranData);

        // Simpan data pembayaran dengan ID yang diberikan oleh client
        const pembayaran = await Pembayaran.create(pembayaranData, { transaction: t });
        console.log("Data pembayaran berhasil disimpan");

        // Data yang akan disimpan ke tabel detail pembayaran
        const detailPembayaranData = {
            idDetailPembayaran,
            idPembayaran,
            metodePembayaran,
            nominalBayar: effectiveNominal,
            // MODIFIED: For initial payments (status="pending"), always set "belum lunas"
            // For other payments, use the original logic
            statusBayar: isInitialPayment ? "belum lunas" : (sisaBayar === 0 ? "lunas" : "belum lunas")
        };
        
        console.log("Data yang akan dimasukkan ke tabel detail pembayaran:", detailPembayaranData);

        // Simpan detail pembayaran
        await DetailPembayaran.create(detailPembayaranData, { transaction: t });
        console.log("Data detail pembayaran berhasil disimpan");

        // Commit transaksi
        await t.commit();

        let namaPelanggan = null;

        if (idPesananResto) {
            const resto = await PesananResto.findByPk(idPesananResto, {
                include: {
                    model: Pelanggan,
                    as: 'pelanggan',
                    attributes: ['namaPelanggan']
                }
            });
            if (resto && resto.pelanggan) {
                namaPelanggan = resto.pelanggan.namaPelanggan;
            }
        }

        // Broadcast notifikasi jika pembayaran selesai
        if (sisaBayar === 0) {
            let namaPelanggan = null;
            let waktu = new Date().toISOString();
            let totalBayar = 0;
            let jenisPesanan = null; // TAMBAHAN: variable untuk jenis pesanan

            if (idPesananResto) {
                const resto = await PesananResto.findByPk(idPesananResto, {
                    attributes: ['totalBayar', 'tanggalKehadiran', 'jenisPesanan'], // TAMBAHAN: ambil jenisPesanan
                    include: {
                        model: Pelanggan,
                        as: 'pelanggan',
                        attributes: ['namaPelanggan']
                    }
                });

                if (resto) {
                    namaPelanggan = resto.pelanggan?.namaPelanggan || null;
                    waktu = resto.tanggalKehadiran?.toISOString() || waktu;
                    totalBayar = parseFloat(resto.totalBayar) || 0;
                    jenisPesanan = resto.jenisPesanan || null; // TAMBAHAN: ambil jenisPesanan dari database
                }
            }

            broadcastNotifLayananTambahan({
                idPesanan: idPesananResto,
                jenisTransaksi: "layanan tambahan",
                statusPembayaran: "selesai",
                totalBayar,
                namaPelanggan,
                jenisPesanan, // TAMBAHAN: kirim jenisPesanan ke broadcast
                pesan: "Pembayaran resto telah selesai dan layanan tambahan dapat diproses.",
                waktu
            });
        }

        console.log("Transaksi berhasil di-commit");
        
        res.status(201).json({ 
            msg: "Pembayaran berhasil ditambahkan", 
            data: { 
                pembayaran,
                kembalian
            } 
        });
    } catch (error) {
        await t.rollback();
        console.error("ERROR SAAT MENAMBAHKAN PEMBAYARAN:", error);
        console.error("Detail error:", error.name, error.message);
        
        if (error.parent) {
            console.error("SQL Error:", {
                code: error.parent.code,
                sqlMessage: error.parent.sqlMessage,
                sqlState: error.parent.sqlState
            });
        }
        
        if (error.errors) {
            console.error("Validation errors:", error.errors.map(e => ({
                message: e.message,
                type: e.type,
                path: e.path,
                value: e.value
            })));
        }
        
        res.status(500).json({ 
            msg: "Terjadi kesalahan saat menambahkan pembayaran", 
            error: {
                name: error.name,
                message: error.message,
                sql: error.sql,
                parameters: error.parameters
            }
        });
    }
  };

// add pembayaranhotels
export const addPembayaranHotel = async (req, res) => {
  const t = await db.transaction();
  try {
      const {
          idPembayaran,
          idPesananWisata,
          idBooking,
          idPesananResto,
          jenisTransaksi,
          tanggalPembayaran,
          jenisPembayaran,
          metodePembayaran,
          nominalBayar,
      } = req.body;

      let finalJenisTransaksi = jenisTransaksi;
      if (!jenisTransaksi || jenisTransaksi.trim() === "") {
          finalJenisTransaksi = "hotel";
      }

      console.log("=== DEBUGGING INPUT ===");
      console.log("Request body:", JSON.stringify(req.body, null, 2));
      console.log("idPesananResto received:", idPesananResto, "Type:", typeof idPesananResto);
      console.log("idBooking received:", idBooking, "Type:", typeof idBooking);
      console.log("======================");
      
      // Validasi minimal satu ID ada
      if ((!idBooking || idBooking === '' || idBooking === null) &&
          (!idPesananWisata || idPesananWisata === '' || idPesananWisata === null) &&
          (!idPesananResto || idPesananResto === '' || idPesananResto === null)) {
          await t.rollback();
          return res.status(400).json({ msg: "Harus ada minimal satu jenis pesanan." });
      }

      if (!idPembayaran) {
          await t.rollback();
          return res.status(400).json({ msg: "ID Pembayaran harus disediakan." });
      }

      // Validasi dan ambil data booking
      let bookingData = null;
      if (idBooking && idBooking !== '' && idBooking !== null) {
          bookingData = await Booking.findByPk(idBooking);
          if (!bookingData) {
              await t.rollback();
              return res.status(404).json({ msg: "Data booking tidak ditemukan." });
          }
          console.log("Booking found:", bookingData.toJSON());
      }

      // Validasi dan ambil data pesanan resto
      let pesananRestoData = null;
      if (idPesananResto && idPesananResto !== '' && idPesananResto !== null) {
          pesananRestoData = await PesananResto.findOne({
              where: { idPesananResto: idPesananResto }
          });
          if (!pesananRestoData) {
              await t.rollback();
              return res.status(404).json({ msg: "Data pesanan resto tidak ditemukan." });
          }
          console.log("Pesanan resto found:", pesananRestoData.toJSON());
      }

      // Generate ID detail pembayaran
      const idDetailPembayaran = `DP/${idPembayaran.substring(3)}`;

      // ✅ PERBAIKAN UTAMA: Perhitungan total yang benar
      let totalTagihan = 0;
      let debugInfo = {
          includeBooking: false,
          includeResto: false,
          includeWisata: false,
          bookingTotal: 0,
          restoTotal: 0,
          wisataTotal: 0
      };

      // LOGIKA SEDERHANA: Jika ada booking, pakai total booking saja
      if (bookingData) {
          // Booking sudah include semua (kamar + makan jika ada paket)
          totalTagihan = parseFloat(bookingData.totalBayar);
          debugInfo.includeBooking = true;
          debugInfo.bookingTotal = totalTagihan;
          console.log("✅ Using booking total (includes all services):", totalTagihan);
      } else {
          // Jika tidak ada booking, hitung komponen terpisah
          if (idPesananWisata) {
              const wisata = await PesananWisata.findByPk(idPesananWisata);
              if (wisata) {
                  const wisataTotal = parseFloat(wisata.totalBayar);
                  totalTagihan += wisataTotal;
                  debugInfo.includeWisata = true;
                  debugInfo.wisataTotal = wisataTotal;
                  console.log("Adding wisata total:", wisataTotal);
              }
          }
          
          if (pesananRestoData) {
              const restoTotal = parseFloat(pesananRestoData.totalBayar || pesananRestoData.totalTagihan || 0);
              totalTagihan += restoTotal;
              debugInfo.includeResto = true;
              debugInfo.restoTotal = restoTotal;
              console.log("Adding resto total:", restoTotal);
          }
      }

      console.log("=== TOTAL CALCULATION SUMMARY ===");
      console.log("Final totalTagihan:", totalTagihan);
      console.log("Debug info:", debugInfo);
      console.log("================================");

      if (totalTagihan === 0) {
          await t.rollback();
          return res.status(400).json({ msg: "Total tagihan tidak valid." });
      }

      const parsedNominal = parseFloat(nominalBayar);
      const kembalian = parsedNominal > totalTagihan ? parsedNominal - totalTagihan : 0;
      const effectiveNominal = Math.min(parsedNominal, totalTagihan);

      let sisaBayar = totalTagihan - effectiveNominal;
      let statusPembayaran = sisaBayar <= 0 ? "selesai" : "pending";

      // Normalisasi jenis pembayaran
      let normalizedJenisPembayaran;
      if (jenisPembayaran === 'Penuh') {
          normalizedJenisPembayaran = 'penuh';
      } else if (jenisPembayaran === 'DP') {
          normalizedJenisPembayaran = 'DP';
      } else {
          normalizedJenisPembayaran = 'penuh';
      }

      // Validasi metode pembayaran
      const validMetodePembayaran = ['Cash', 'QRIS', 'TransferBank'];
      if (!validMetodePembayaran.includes(metodePembayaran)) {
          await t.rollback();
          return res.status(400).json({ 
              msg: "Metode pembayaran tidak valid. Gunakan salah satu dari: Cash, QRIS, atau TransferBank." 
          });
      }

      // Buat payload dengan explicit null handling
      const pembayaranPayload = {
          idPembayaran: idPembayaran,
          jenisTransaksi: finalJenisTransaksi,
          tanggalPembayaran: tanggalPembayaran,
          jenisPembayaran: normalizedJenisPembayaran,
          totalTagihan: totalTagihan,
          sisaBayar: sisaBayar,
          statusPembayaran: statusPembayaran,
          idBooking: (idBooking && idBooking !== '' && idBooking !== null) ? idBooking : null,
          idPesananWisata: (idPesananWisata && idPesananWisata !== '' && idPesananWisata !== null) ? idPesananWisata : null,
          idPesananResto: (idPesananResto && idPesananResto !== '' && idPesananResto !== null) ? idPesananResto : null,
      };

      console.log("=== FINAL PAYLOAD CHECK ===");
      console.log("Corrected totalTagihan:", pembayaranPayload.totalTagihan);
      console.log("Payload:", JSON.stringify(pembayaranPayload, null, 2));
      console.log("===========================");

      // Create pembayaran
      const pembayaran = await Pembayaran.create(pembayaranPayload, { 
          transaction: t,
          fields: [
              'idPembayaran', 
              'jenisTransaksi', 
              'tanggalPembayaran', 
              'jenisPembayaran', 
              'totalTagihan', 
              'sisaBayar', 
              'statusPembayaran',
              'idBooking',
              'idPesananWisata', 
              'idPesananResto'
          ]
      });
      
      console.log("Pembayaran created:", pembayaran.toJSON());

      // Buat detail pembayaran
      const detailPembayaran = await DetailPembayaran.create({
          idDetailPembayaran,
          idPembayaran,
          metodePembayaran,
          nominalBayar: effectiveNominal,
          statusBayar: sisaBayar <= 0 ? "lunas" : "belum lunas",
      }, { transaction: t });

      // Update status booking jika perlu
      if (idBooking && statusPembayaran === "selesai") {
          await Booking.update(
              { status: "checkin" },
              { where: { idBooking: idBooking }, transaction: t }
          );
          console.log("Booking status updated to checkin");
      }

      // Update status pesanan resto jika perlu
      if (idPesananResto && statusPembayaran === "selesai") {
          await PesananResto.update(
              { status: "selesai" },
              { where: { idPesananResto: idPesananResto }, transaction: t }
          );
          console.log("Pesanan resto status updated to selesai");
      }

      await t.commit();
      console.log("Transaction committed successfully");
      
      // Final fetch dengan include untuk response
      const finalPembayaran = await Pembayaran.findOne({
          where: { idPembayaran },
          include: [
              { model: DetailPembayaran, as: 'detailPembayaran' },
              { model: Booking, as: 'booking' },
              { model: PesananResto, as: 'pesananResto' }
          ]
      });
      
      res.status(201).json({ 
          msg: "Pembayaran berhasil ditambahkan", 
          data: { 
              pembayaran: finalPembayaran,
              kembalian,
              idDetailPembayaran,
              debug: {
                  totalTagihan,
                  nominalBayar: effectiveNominal,
                  sisaBayar,
                  statusPembayaran,
                  calculation: debugInfo
              }
          } 
      });
      
  } catch (error) {
      console.error("Error in addPembayaran:", error);
      console.error("Stack trace:", error.stack);
      await t.rollback();
      res.status(500).json({ 
          msg: "Terjadi kesalahan saat menambahkan pembayaran", 
          error: error.message,
          stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
  }
};

/**
 * ✅ Ambil Semua Pembayaran
 */
export const getAllPembayaran = async (req, res) => {
    try {
        const pembayaran = await Pembayaran.findAll({
            include: [
                { model: PesananWisata, as: "pesananWisata" },
                { model: Booking, as: "booking" },
                { model: PesananResto, as: "pesananResto" },
                { model: DetailPembayaran, as: "detailPembayaran" }
            ],
            order: [["tanggalPembayaran", "DESC"]]
        });
        res.status(200).json({ msg: "Data semua pembayaran", data: pembayaran });
    } catch (error) {
        res.status(500).json({ msg: "Terjadi kesalahan saat mengambil data pembayaran", error });
    }
};

/**
 * ✅ Ambil Pembayaran berdasarkan ID
 */
export const getPembayaranById = async (req, res) => {
  try {
    const { id } = req.params;
    const pembayaran = await Pembayaran.findOne({
      where: { idPembayaran: id },
      include: [
        {
          model: PesananWisata,
          as: "pesananWisata",
          include: [
            {
              model: DetailPesananWisata,
              as: "detailPesanan",
              include: [
                {
                  model: Wisata,
                  as: "wisata"
                }
              ]
            },
            {
              model: Pelanggan,
              as: "pelanggan" // relasi untuk ambil namaPelanggan
            }
          ]
        },
        {
          model: Booking,
          as: "booking",
          include: [
            {
              model: DetailBooking,
              as: "detailBooking",
              include: [
                {
                  model: TypeKamar,
                  as: "typeKamar"
                }
              ]
            },
            {
              model: Pelanggan,
              as: "pelanggan" // relasi untuk ambil namaPelanggan
            }
          ]
        },
        {
          model: PesananResto,
          as: "pesananResto",
          include: [
            {
              model: DetailPesananResto,
              as: "detailPesananResto",
              include: [
                {
                  model: Menu,
                  as: "menu"
                }
              ]
            },
            {
              model: Pelanggan,
              as: "pelanggan" // relasi untuk ambil namaPelanggan
            }
          ]
        },
        {
          model: DetailPembayaran,
          as: "detailPembayaran"
        }
      ]
    });

    if (!pembayaran) {
      return res.status(404).json({ msg: "Pembayaran tidak ditemukan" });
    }

    res.status(200).json({ msg: "Detail pembayaran", data: pembayaran });
  } catch (error) {
    console.error("DETAIL ERROR:", error);
    res.status(500).json({ msg: "Terjadi kesalahan saat mengambil data pembayaran", error });
  }
};


/**
 * ✅ Ambil Pembayaran berdasarkan ID Pesanan Wisata
 */
export const getPembayaranByPesananWisata = async (req, res) => {
  try {
    const { idPesananWisata } = req.params;

    if (!idPesananWisata) {
      return res.status(400).json({ msg: "ID Pesanan Wisata diperlukan" });
    }

    const pembayaran = await Pembayaran.findOne({
      where: { idPesananWisata },
      include: [
        { model: PesananWisata, as: "pesananWisata" },
        { 
          model: DetailPembayaran, 
          as: "detailPembayaran",
          order: [['createdAt', 'ASC']] // Ini tidak akan berfungsi di include
        }
      ]
    });

    if (!pembayaran) {
      return res.status(404).json({ msg: "Pembayaran tidak ditemukan" });
    }

    // Urutkan detail pembayaran berdasarkan waktu pembuatan
    if (pembayaran.detailPembayaran && pembayaran.detailPembayaran.length > 0) {
      pembayaran.detailPembayaran.sort((a, b) => 
        new Date(a.createdAt) - new Date(b.createdAt)
      );
    }

    return res.status(200).json({
      msg: "Detail pembayaran ditemukan",
      data: pembayaran
    });
  } catch (error) {
    console.error("Error fetching pembayaran:", error);
    return res.status(500).json({
      msg: "Terjadi kesalahan",
      error: error.message
    });
  }
};
/**
 * ✅ Hapus Pembayaran
 */
export const deletePembayaran = async (req, res) => {
    try {
        const { id } = req.params;
        const pembayaran = await Pembayaran.findByPk(id);
        if (!pembayaran) {
            return res.status(404).json({ msg: "Pembayaran tidak ditemukan" });
        }

        await pembayaran.destroy();
        res.status(200).json({ msg: "Pembayaran berhasil dihapus" });
    } catch (error) {
        res.status(500).json({ msg: "Terjadi kesalahan saat menghapus pembayaran", error });
    }
};

// * ✅ Tambah Detail Pembayaran untuk Pelunasan
export const addDetailPembayaran = async (req, res) => {
  const t = await db.transaction();
  try {
    const {
      idDetailPembayaran,
      idPembayaran,
      metodePembayaran,
      nominalBayar,
    } = req.body;

    if (!idDetailPembayaran || !idPembayaran || !metodePembayaran || !nominalBayar) {
      return res.status(400).json({ msg: "Semua field harus diisi" });
    }

    // Cek pembayaran
    const pembayaran = await Pembayaran.findOne({ where: { idPembayaran } });
    if (!pembayaran) {
      return res.status(404).json({ msg: "Data pembayaran tidak ditemukan" });
    }

    // Ambil semua detail pembayaran yang sudah ada
    const existingDetails = await DetailPembayaran.findAll({ 
      where: { idPembayaran },
      transaction: t 
    });
    
    const sisaBayarLama = pembayaran.sisaBayar;
    const sisaBayarBaru = Math.max(0, sisaBayarLama - nominalBayar);
    const statusPembayaranBaru = sisaBayarBaru === 0 ? "selesai" : "berjalan";
    const statusBayar = sisaBayarBaru === 0 ? "lunas" : "belum lunas";

    // Simpan ke DetailPembayaran
    const detailPembayaran = await DetailPembayaran.create({
      idDetailPembayaran,
      idPembayaran,
      metodePembayaran,
      nominalBayar,
      statusBayar
    }, { transaction: t });
    
    // Update detail pembayaran yang lama menjadi "lunas" jika pembayaran sudah lunas
    if (statusPembayaranBaru === "selesai") {
      for (const detail of existingDetails) {
        await detail.update({ statusBayar: "lunas" }, { transaction: t });
      }
    }

    // Update data Pembayaran
    await pembayaran.update({
      sisaBayar: sisaBayarBaru,
      statusPembayaran: statusPembayaranBaru
    }, { transaction: t });

    await t.commit();

    res.status(201).json({
      msg: "Detail pembayaran berhasil ditambahkan dan pembayaran diperbarui",
      data: detailPembayaran
    });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ msg: "Terjadi kesalahan saat menyimpan", error: error.message });
  }
};
  
/**
 * ✅ Update Status Pembayaran
 */
export const updatePembayaran = async (req, res) => {
  const t = await db.transaction();
  try {
    const { id } = req.params;
    
    // Ambil data dari request body
    const { sisaBayar, statusPembayaran, statusBayar } = req.body;
    
    console.log("Data update pembayaran:", {
      idPembayaran: id, 
      sisaBayar, 
      statusPembayaran, 
      statusBayar
    });
    
    // 1. Update tabel pembayaran (tanpa statusBayar)
    const pembayaran = await Pembayaran.findOne({
      where: { idPembayaran: id }
    });
    
    if (!pembayaran) {
      await t.rollback();
      return res.status(404).json({ msg: "Pembayaran tidak ditemukan" });
    }
    
    // Update data di tabel pembayaran
    await pembayaran.update({
      sisaBayar,
      statusPembayaran
      // statusBayar tidak ada di tabel ini
    }, { transaction: t });
    
    // 2. Update tabel detailpembayaran untuk field statusBayar
    const detailPembayaran = await DetailPembayaran.findOne({
      where: { idPembayaran: id }
    });
    
    if (!detailPembayaran) {
      console.log(`DetailPembayaran dengan id ${id} tidak ditemukan`);
      await t.rollback();
      return res.status(404).json({ msg: "Detail pembayaran tidak ditemukan" });
    }
    
    // Update statusBayar di tabel detailpembayaran
    await detailPembayaran.update({
      statusBayar
    }, { transaction: t });
    
    console.log(`StatusBayar berhasil diupdate ke '${statusBayar}' untuk pembayaran ${id}`);
    
    // Commit transaksi
    await t.commit();
    
    // Gabungkan data untuk response
    const responseData = {
      ...pembayaran.dataValues,
      statusBayar: detailPembayaran.statusBayar
    };
    
    res.status(200).json({ 
      msg: "Status pembayaran berhasil diupdate", 
      data: responseData 
    });
  } catch (error) {
    await t.rollback();
    console.error("Error saat update pembayaran:", error);
    res.status(500).json({ 
      msg: "Terjadi kesalahan saat mengupdate status pembayaran", 
      error: error.message 
    });
  }
};

// update pembayaran hotel
export const updatePembayaranHotel = async (req, res) => {
  const t = await db.transaction();
  try {
    const { id } = req.params;
    const { sisaBayar, statusPembayaran } = req.body;

    // Find the payment record by idPembayaran
    const pembayaran = await Pembayaran.findOne({
      where: { idPembayaran: id }
    });
    
    if (!pembayaran) {
      return res.status(404).json({ msg: "Pembayaran tidak ditemukan" });
    }

    // Update the payment record
    await pembayaran.update({
      sisaBayar,
      statusPembayaran
    }, { transaction: t });

    // Commit transaction
    await t.commit();
    
    res.status(200).json({ 
      msg: "Status pembayaran berhasil diupdate", 
      data: pembayaran 
    });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ 
      msg: "Terjadi kesalahan saat mengupdate status pembayaran", 
      error: error.message 
    });
  }
};


/**
 * ✅ Ambil Detail Pembayaran berdasarkan ID Pembayaran
 */
export const getDetailPembayaranByIdPembayaran = async (req, res) => {
  try {
    const { idPembayaran } = req.params;
    
    const detailPembayaran = await DetailPembayaran.findAll({
      where: { idPembayaran },
      order: [["createdAt", "ASC"]]
    });

    if (!detailPembayaran || detailPembayaran.length === 0) {
      return res.status(404).json({ msg: "Detail pembayaran tidak ditemukan" });
    }

    res.status(200).json({ 
      msg: "Detail pembayaran ditemukan", 
      data: detailPembayaran 
    });
  } catch (error) {
    res.status(500).json({ 
      msg: "Terjadi kesalahan saat mengambil detail pembayaran", 
      error: error.message 
    });
  }
};

//get by id pembayran resto

export const getPembayaranRestoById = async (req, res) => {
  try {
    const { idPesananResto } = req.params;

    if (!idPesananResto) {
      return res.status(400).json({ msg: "ID Pesanan Resto diperlukan" });
    }

    const pembayaran = await Pembayaran.findOne({
      where: { idPesananResto },
      include: [
        {
          model: PesananResto,
          as: "pesananResto",
          include: [
            { model: DetailPesananResto, as: "detailPesananResto", include: [{ model: Menu, as: "menu" }] },
           
            { model: Meja, as: "meja" },
          ]
        },
        {
          model: DetailPembayaran,
          as: "detailPembayaran"
        }
      ]
    });

    if (!pembayaran) return res.status(404).json({ msg: "Data pembayaran tidak ditemukan" });

    if (pembayaran.detailPembayaran && pembayaran.detailPembayaran.length > 0) {
      pembayaran.detailPembayaran.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    }

    res.status(200).json({
      msg: "Detail pembayaran resto ditemukan",
      data: pembayaran
    });
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

export const getPembayaranRestoByIdHotel = async (req, res) => {
  try {
    const pembayaran = await Pembayaran.findByPk(req.params.id, {
      where: {
        jenisTransaksi: "resto"
      },
      include: [
        {
          model: PesananResto,
          as: "pesananResto",
          include: [
            { model: DetailPesananResto, as: "detailPesananResto", include: [{ model: Menu, as: "menu" }] },
            { model: Pelanggan, as: "pelanggan" },
            { model: Petugas, as: "petugas" },
            { model: Meja, as: "meja" },
          ]
        },
        {
          model: DetailPembayaran,
          as: "detailPembayaran"
        }
      ]
    });

    if (!pembayaran) return res.status(404).json({ msg: "Data pembayaran tidak ditemukan" });

    res.json(pembayaran);
  } catch (error) {
    res.status(500).json({ msg: error.message });
  }
};

export const getPembayaranHotelById = async (req, res) => {
  try {
    const { idBooking } = req.params;

    if (!idBooking) {
      return res.status(400).json({ msg: "ID Booking diperlukan" });
    }

    const pembayaran = await Pembayaran.findOne({
      where: { idBooking },
      include: [
        {
          model: Booking,
          as: "booking",
          include: [
            { model: DetailBooking, as: "detailBooking", include: [{ model: TypeKamar, as: "typeKamar" }] },
            { model: Pelanggan, as: "pelanggan" },
            { model: Petugas, as: "petugas" },
           
          ]
        },
        {
          model: DetailPembayaran,
          as: "detailPembayaran"
        }
      ]
    });

    if (!pembayaran) {
      return res.status(404).json({ msg: "Data pembayaran tidak ditemukan" });
    }

    if (pembayaran.detailPembayaran && pembayaran.detailPembayaran.length > 0) {
      pembayaran.detailPembayaran.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    }

    return res.status(200).json({
      msg: "Detail pembayaran hotel ditemukan",
      data: pembayaran
    });
  } catch (error) {
    return res.status(500).json({ msg: error.message });
  }
};

export const checkExistingPayment = async (req, res) => {
  try {
    const { idPesananWisata, idPesananResto, idBooking } = req.query;
    
    // Log the request for debugging
    console.log('Checking for existing payments with IDs:', { 
      idPesananWisata, 
      idPesananResto, 
      idBooking 
    });
    
    // Validate that at least one ID is provided
    if (!idPesananWisata && !idPesananResto && !idBooking) {
      return res.status(400).json({
        status: 'error',
        message: 'Minimal satu ID pesanan harus disediakan',
        exists: false
      });
    }
    
    // Build the query - search for any payment with these order IDs that's still pending
    const whereCondition = {
      statusPembayaran: "pending"
    };
    
    // Add the order IDs to the query if they exist
    if (idPesananWisata) whereCondition.idPesananWisata = idPesananWisata;
    if (idPesananResto) whereCondition.idPesananResto = idPesananResto;
    if (idBooking) whereCondition.idBooking = idBooking;
    
    // If using raw SQL, you might need to adjust this query accordingly
    // Find the most recent pending payment for these order IDs
    const payment = await Pembayaran.findOne({
      where: whereCondition,
      order: [['tanggalPembayaran', 'DESC']] // Get the latest one first
    });
    
    if (payment) {
      console.log(`Found existing pending payment: ${payment.idPembayaran}`);
      
      // Return the existing payment
      return res.status(200).json({
        status: 'success',
        message: 'Pembayaran yang masih pending ditemukan',
        exists: true,
        payment: payment
      });
    } else {
      console.log('No existing pending payment found');
      
      // No pending payment found
      return res.status(200).json({
        status: 'success',
        message: 'Tidak ada pembayaran pending untuk ID pesanan yang diberikan',
        exists: false
      });
    }
  } catch (error) {
    console.error('Error in checkExistingPayment:', error);
    
    // Return error response
    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan saat memeriksa pembayaran yang ada',
      error: error.message,
      exists: false
    });
  }
};

export const logPaymentEvent = async (req, res) => {
  try {
    const { id, event, t } = req.query;
    
    if (!id || !event) {
      return res.status(400).send('Missing parameters');
    }
    
    console.log(`PAYMENT EVENT: ${event} for payment ${id} at ${new Date().toISOString()}`);
    
    // You can save this to your database if needed
    // For now just returning success
    return res.status(200).send('OK');
  } catch (error) {
    console.error('Error logging payment event:', error);
    return res.status(500).send('Error');
  }
};

// Controller function to check for existing pending payments
export const checkPendingPayment = async (req, res) => {
  try {
    const { idPesananWisata, idPesananResto, idBooking } = req.query;
    
    // Log the request for debugging
    console.log('Checking for existing payments with IDs:', { 
      idPesananWisata, 
      idPesananResto, 
      idBooking 
    });
    
    // Validate that at least one ID is provided
    if (!idPesananWisata && !idPesananResto && !idBooking) {
      return res.status(400).json({
        status: 'error',
        message: 'Minimal satu ID pesanan harus disediakan',
        exists: false
      });
    }
    
    // Build the query - search for any payment with these order IDs that's still pending
    const whereCondition = {
      statusPembayaran: "pending"
    };
    
    // Add the order IDs to the query if they exist
    if (idPesananWisata) whereCondition.idPesananWisata = idPesananWisata;
    if (idPesananResto) whereCondition.idPesananResto = idPesananResto;
    if (idBooking) whereCondition.idBooking = idBooking;
    
    // If using raw SQL, you might need to adjust this query accordingly
    // Find the most recent pending payment for these order IDs
    const payment = await Pembayaran.findOne({
      where: whereCondition,
      order: [['tanggalPembayaran', 'DESC']] // Get the latest one first
    });
    
    if (payment) {
      console.log(`Found existing pending payment: ${payment.idPembayaran}`);
      
      // Check if the payment is still within the valid time window (10 minutes)
      const now = new Date();
      const createdAt = new Date(payment.tanggalPembayaran);
      const tenMinutesLater = new Date(createdAt.getTime() + 10 * 60 * 1000);
      
      if (now >= tenMinutesLater) {
        // Payment has expired but is still marked as pending
        console.log(`Payment ${payment.idPembayaran} has expired but is still marked as pending`);
        
        // You could update the payment here or let the frontend handle it
        return res.status(200).json({
          status: 'success',
          message: 'Ditemukan pembayaran yang sudah expired',
          exists: true,
          payment: payment,
          expired: true
        });
      }
      
      // Return the existing payment
      return res.status(200).json({
        status: 'success',
        message: 'Pembayaran yang masih pending ditemukan',
        exists: true,
        payment: payment
      });
    } else {
      console.log('No existing pending payment found');
      
      // No pending payment found
      return res.status(200).json({
        status: 'success',
        message: 'Tidak ada pembayaran pending untuk ID pesanan yang diberikan',
        exists: false
      });
    }
  } catch (error) {
    console.error('Error in checkPendingPayment:', error);
    
    // Return error response
    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan saat memeriksa pembayaran yang ada',
      error: error.message,
      exists: false
    });
  }
};

// Controller function for cancel payment through tracking pixel
export const cancelPaymentTracking = async (req, res) => {
  try {
    const { id, status, sisaBayar } = req.query;
    
    // Log the request
    console.log(`Received cancelPayment request for payment ID: ${id}`);
    
    if (!id) {
      console.error('Missing payment ID in cancelPayment request');
      return res.status(400).send('Missing payment ID');
    }
    
    // Get the payment from database
    const payment = await Pembayaran.findByPk(id);
    
    if (!payment) {
      console.error(`Payment ID ${id} not found in database`);
      return res.status(404).send('Payment not found');
    }
    
    // Only update if the payment is still pending
    if (payment.statusPembayaran === 'pending') {
      // Log the update operation
      console.log(`Updating payment ${id} status to ${status || 'dibatalkan'}`);
      
      payment.statusPembayaran = status || 'dibatalkan';
      payment.statusBayar = 'belum lunas';
      payment.sisaBayar = parseFloat(sisaBayar || payment.nominalBayar);
      
      await payment.save();
      
      console.log(`Payment ${id} cancelled via tracking pixel`);
    }
    
    // Return a 1x1 transparent GIF
    const transparentGif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    res.writeHead(200, {
      'Content-Type': 'image/gif',
      'Content-Length': transparentGif.length,
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    res.end(transparentGif);
    
  } catch (error) {
    console.error('Error in cancelPaymentTracking:', error);
    
    // Still return a transparent GIF to avoid client-side errors
    const transparentGif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    res.writeHead(200, {
      'Content-Type': 'image/gif',
      'Content-Length': transparentGif.length
    });
    res.end(transparentGif);
  }
};

// Fungsi controller untuk cek status pembayaran
// Fungsi controller untuk cek status pembayaran berdasarkan ID pembayaran
export const cekStatusPembayaran = async (req, res) => {
  try {
    const { idPembayaran } = req.params;
    
    // Log request untuk debugging
    console.log('Memeriksa status pembayaran dengan ID:', idPembayaran);
    
    // Validasi bahwa ID pembayaran disediakan
    if (!idPembayaran) {
      return res.status(400).json({
        status: 'error',
        message: 'ID Pembayaran harus disediakan',
        data: null
      });
    }
    
    // Cek apakah menggunakan Sequelize atau raw SQL query
    let payment;
    
    // Jika menggunakan Sequelize
    if (typeof Pembayaran !== 'undefined') {
      // Query menggunakan Sequelize
      payment = await Pembayaran.findOne({
        where: { idPembayaran }
      });
    } else {
      // Jika menggunakan raw SQL
      const connection = await global.connection;
      const [rows] = await connection.execute(
        'SELECT * FROM pembayaran WHERE idPembayaran = ?',
        [idPembayaran]
      );
      
      if (rows.length > 0) {
        payment = rows[0];
      }
    }
    
    // Jika pembayaran tidak ditemukan
    if (!payment) {
      return res.status(404).json({
        status: 'error',
        message: 'Pembayaran tidak ditemukan',
        data: null
      });
    }
    
    // Jika pembayaran ditemukan
    console.log(`Pembayaran ditemukan dengan status: ${payment.statusPembayaran}`);
    
    return res.status(200).json({
      status: 'success',
      message: 'Status pembayaran berhasil ditemukan',
      data: {
        idPembayaran: payment.idPembayaran,
        statusPembayaran: payment.statusPembayaran,
        tanggalPembayaran: payment.tanggalPembayaran
      }
    });
  } catch (error) {
    console.error('Error saat cek status pembayaran:', error);
    
    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan saat memeriksa status pembayaran',
      error: error.message,
      data: null
    });
  }
};

//Ambil Pembayaran berdasarkan ID Booking Hotel
export const getPembayaranByBooking = async (req, res) => {
    try {
      const { idBooking } = req.params;
  
      if (!idBooking) {
        return res.status(400).json({ msg: "ID Booking Hotel diperlukan" });
      }
  
      const pembayaran = await Pembayaran.findOne({
        where: { idBooking },
        include: [
          { 
            model: Booking, 
            as: "booking",
            include: [
              { model: Pelanggan, as: "pelanggan" },
              { model: Petugas, as: "petugas" }
            ]
          },
          { 
            model: DetailPembayaran, 
            as: "detailPembayaran"
          }
        ]
      });
  
      if (!pembayaran) {
        return res.status(404).json({ msg: "Pembayaran tidak ditemukan" });
      }
  
      // Urutkan detail pembayaran berdasarkan waktu pembuatan
      if (pembayaran.detailPembayaran && pembayaran.detailPembayaran.length > 0) {
        pembayaran.detailPembayaran.sort((a, b) => 
          new Date(a.createdAt) - new Date(b.createdAt)
        );
      }
  
      return res.status(200).json({
        msg: "Detail pembayaran hotel ditemukan",
        data: pembayaran
      });
    } catch (error) {
      console.error("Error fetching pembayaran hotel:", error);
      return res.status(500).json({
        msg: "Terjadi kesalahan",
        error: error.message
      });
    }
  };


// Tambahkan endpoint baru di controller pesanan resto
export const getPesananRestoByBooking = async (req, res) => {
  try {
    const { idBooking } = req.params;
    
    console.log('🔍 Searching restaurant orders for booking:', idBooking);
    
    // Pertama, ambil data booking untuk mendapatkan idPelanggan
    const booking = await Booking.findOne({
      where: { idBooking: idBooking },
      attributes: ['idBooking', 'idPelanggan']
    });
    
    if (!booking) {
      return res.status(404).json({
        msg: "Booking tidak ditemukan",
        data: []
      });
    }
    
    const { idPelanggan } = booking;
    console.log('📋 Found booking:', booking.idBooking, 'for pelanggan:', idPelanggan);
    
    // Cari pesanan resto berdasarkan idPelanggan yang sama
    const pesananResto = await PesananResto.findAll({
      where: {
        idPelanggan: idPelanggan
      },
      include: [
        {
          model: DetailPesananResto,
          as: 'detailPesananResto'
        }
        // Tambahkan include lain sesuai kebutuhan seperti Menu, dll
      ],
      order: [['createdAt', 'DESC']]
    });

    console.log(`✅ Found ${pesananResto.length} restaurant orders for pelanggan ${idPelanggan}`);
    
    // Filter hanya pesanan yang belum selesai/dibayar (opsional)
    const filteredPesanan = pesananResto.filter(order => 
      order.status !== 'selesai' && order.status !== 'dibayar'
    );
    
    res.status(200).json({
      msg: "Data pesanan resto berhasil diambil",
      data: pesananResto, // atau filteredPesanan jika ingin yang belum dibayar saja
      debug: {
        idBooking,
        idPelanggan,
        totalFound: pesananResto.length,
        unpaidFound: filteredPesanan.length
      }
    });
    
  } catch (error) {
    console.error("❌ Error getting pesanan resto by booking:", error);
    res.status(500).json({
      msg: "Terjadi kesalahan saat mengambil data pesanan resto",
      error: error.message
    });
  }
};


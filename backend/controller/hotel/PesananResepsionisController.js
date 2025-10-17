import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import Checkin from "../../models/hotel/checkinModel.js";
import Kamar from "../../models/hotel/kamarModel.js";
import TypeKamar from "../../models/hotel/typeKamarModel.js";
import Booking from "../../models/hotel/bookingModel.js";
import DetailBooking from "../../models/hotel/detailBookingModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Pemesan from "../../models/hotel/pemesananModel.js";
import Menu from "../../models/resto/menuModel.js";
import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";

export const getDataTypeKamarChekin = async (req, res) => {
  try {
    const typeKamarData = await TypeKamar.findAll({
      include: [
        {
          model: Kamar,
          as: "kamar",
          attributes: ["idKamar", "statusKamar", "nomorKamar"],
        },
      ],
    });

    const response = typeKamarData.map((type, index) => {
      // Filter kamar yang tersedia
      const kamarTersedia = type.kamar.filter(
        (k) => k.statusKamar === "tersedia"
      );

      // Menggunakan jumlahKamarTersedia langsung dari tabel type_kamar
      const jumlahKamarTersedia = kamarTersedia.length;

      // Include both nomorKamar and idKamar in the response
      const availableRooms = kamarTersedia.map((k) => ({
        nomorKamar: k.nomorKamar,
        idKamar: k.idKamar,
      }));

      return {
        No: index + 1,
        idTypeKamar: type.idTypeKamar,
        namaTypeKamar: type.namaTypeKamar,
        fasilitasKamar: type.fasilitasKamar,
        kapasitasKamar: type.kapasitasKamar + " orang",
        hargaKamar: parseFloat(type.hargaKamar),
        statusKamar: jumlahKamarTersedia > 0 ? "Tersedia" : "Penuh",
        jumlahKamarTersedia: jumlahKamarTersedia,
        availableRooms: availableRooms, // Added structure with both nomorKamar and idKamar
      };
    });

    res.status(200).json(response);
  } catch (error) {
    console.error("Error fetching type kamar:", error);
    res.status(500).json({ message: "Gagal mengambil data tipe kamar" });
  }
};

// createBookingByResepsionis include resto
export const createBookingByResepsionis = async (req, res) => {
  let t;
  try {
    console.log("=== UNIFIED BOOKING REQUEST ===");
    console.log("Request headers:", req.headers);
    console.log("Request body:", JSON.stringify(req.body, null, 2));

    // Handle different request content types
    let bookingData;

    if (
      req.headers["content-type"] &&
      req.headers["content-type"].includes("application/json")
    ) {
      bookingData = req.body;
    } else if (req.body.bookingData) {
      try {
        bookingData = JSON.parse(req.body.bookingData);
      } catch (parseError) {
        console.error("Error parsing bookingData string:", parseError);
        return res.status(400).json({ msg: "Format data booking tidak valid" });
      }
    } else {
      console.error("Unsupported content type or missing bookingData");
      return res.status(400).json({ msg: "Format request tidak valid" });
    }

    // Extract data components
    const {
      tamuData,
      pemesanData,
      bookingData: bookingDetails,
      kamarData,
      pesananRestoData,
    } = bookingData;

    // Validation
    if (!tamuData || !tamuData.namaTamu || !tamuData.nomorTeleponTamu) {
      return res.status(400).json({ msg: "Data tamu tidak lengkap" });
    }

    if (
      !bookingDetails ||
      !bookingDetails.tanggalCheckin ||
      !bookingDetails.tanggalCheckout
    ) {
      return res.status(400).json({ msg: "Detail booking tidak lengkap" });
    }

    if (!kamarData || !Array.isArray(kamarData) || kamarData.length === 0) {
      return res
        .status(400)
        .json({ msg: "Data kamar tidak valid atau kosong" });
    }

    // Validate pemesan data if booking for others
    if (pemesanData && pemesanData.namaPemesan) {
      if (!pemesanData.nomorTelepon) {
        return res
          .status(400)
          .json({ msg: "Nomor telepon pemesan wajib diisi" });
      }
      if (!pemesanData.email) {
        return res.status(400).json({ msg: "Email pemesan wajib diisi" });
      }
    }

    // Validate kamar data
    for (const kamar of kamarData) {
      if (!kamar.idTypeKamar || !kamar.quantity || !kamar.hargaKamar) {
        return res.status(400).json({ msg: "Data kamar tidak lengkap" });
      }
    }

    // Get idPetugas from request (assume it's in req.user or req.petugas)
    const idPetugas = req.user?.idPetugas || req.petugas?.idPetugas || "PTG19"; // Default fallback

    // Start transaction
    t = await db.transaction({ timeout: 30000 });

    console.log("=== STEP 1: CREATE PELANGGAN ===");
    // 1. Save tamu data to pelanggan table
    const idPelanggan = `PL${Date.now()}${Math.floor(Math.random() * 1000)}`;

    const pelanggan = await Pelanggan.create(
      {
        idPelanggan,
        namaPelanggan: tamuData.namaTamu,
        nomorTelepon: tamuData.nomorTeleponTamu,
        email: tamuData.emailTamu || null,
      },
      { transaction: t }
    );

    console.log("Pelanggan created:", pelanggan.idPelanggan);

    console.log("=== STEP 2: CREATE PEMESAN (IF NEEDED) ===");
    // 2. Save pemesan data if booking is for someone else
    let idPemesan = null;
    let pemesan = null;
    if (pemesanData && pemesanData.namaPemesan) {
      try {
        idPemesan = `PM${Date.now()}${Math.floor(Math.random() * 1000)}`;

        pemesan = await Pemesan.create(
          {
            idPemesan,
            namaPemesan: pemesanData.namaPemesan,
            nomorTelepon: pemesanData.nomorTelepon,
            email: pemesanData.email || null,
          },
          { transaction: t }
        );

        console.log("Pemesan created:", pemesan.idPemesan);
      } catch (pemesanError) {
        console.error("Error creating pemesan:", pemesanError);
        throw new Error(
          `Gagal menyimpan data pemesan: ${pemesanError.message}`
        );
      }
    }

    console.log("=== STEP 3: CALCULATE TOTALS ===");
    // 3. Calculate booking totals
    const checkinDate = new Date(bookingDetails.tanggalCheckin);
    const checkoutDate = new Date(bookingDetails.tanggalCheckout);
    const diffTime = Math.abs(checkoutDate - checkinDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

    // Calculate hotel room total only
    let hotelTotalBayar = 0;
    for (const item of kamarData) {
      hotelTotalBayar +=
        parseFloat(item.hargaKamar) * parseInt(item.quantity, 10) * diffDays;
    }

    // PERBAIKAN: Calculate restaurant total dengan logika yang benar
    let restoTotalBayar = 0;
    if (
      pesananRestoData &&
      Array.isArray(pesananRestoData) &&
      pesananRestoData.length > 0
    ) {
      console.log("=== CALCULATING RESTAURANT TOTAL ===");

      for (const item of pesananRestoData) {
        // PERBAIKAN: Gunakan subtotal yang dikirim dari frontend
        // Frontend sudah menghitung: harga per kamar × jumlah kamar
        const itemSubtotal = parseFloat(item.subtotal || 0);
        restoTotalBayar += itemSubtotal;

        console.log("Restaurant item:", {
          namaMenu: item.namaMenu,
          quantity: item.quantity,
          harga: item.harga,
          subtotal: item.subtotal,
          tipeLayanan: item.tipeLayanan,
        });
      }

      console.log("Restaurant total calculated:", restoTotalBayar);
    }

    // Total booking amount (hotel + restaurant)
    const totalBayar = hotelTotalBayar + restoTotalBayar;

    console.log("=== FINAL TOTALS ===");
    console.log("Hotel Total:", hotelTotalBayar);
    console.log("Restaurant Total:", restoTotalBayar);
    console.log("Grand Total:", totalBayar);

    console.log("=== STEP 4: CREATE BOOKING ===");
    // 4. Create booking record
    const idBooking = `HTLR-${Date.now()}${Math.floor(Math.random() * 1000)}`;

    const booking = await Booking.create(
      {
        idBooking,
        idPelanggan: pelanggan.idPelanggan,
        idPemesan: pemesan ? pemesan.idPemesan : null, // Add this line to associate pemesan
        idPetugas: idPetugas,
        tanggalBooking: new Date(),
        tanggalCheckin: new Date(bookingDetails.tanggalCheckin),
        tanggalCheckout: new Date(bookingDetails.tanggalCheckout),
        jumlahTamu: parseInt(bookingDetails.jumlahTamu, 10),
        totalBayar: totalBayar, // PERBAIKAN: Pastikan total yang benar
        asalBooking: bookingDetails.asalBooking || "Resepsionis",
        statusBooking: "Booking",
      },
      { transaction: t }
    );

    console.log("Booking created with total:", booking.totalBayar);

    console.log("=== STEP 5: CREATE DETAIL BOOKING (BOOKING KAMAR) ===");
    // 5. Create detail booking records
    const detailBookingIds = [];
    for (const kamar of kamarData) {
      const idDetailBooking = `DB${Date.now()}${Math.floor(
        Math.random() * 1000
      )}`;

      const detailBooking = await DetailBooking.create(
        {
          idDetailBooking,
          idBooking: booking.idBooking,
          idTypeKamar: kamar.idTypeKamar,
          jumlahPesanKamar: parseInt(kamar.quantity, 10),
          hargaPerUnitKamar: parseFloat(kamar.hargaKamar),
          subtotal:
            parseFloat(kamar.hargaKamar) *
            parseInt(kamar.quantity, 10) *
            diffDays,
        },
        { transaction: t }
      );

      detailBookingIds.push(detailBooking.idDetailBooking);
      console.log("DetailBooking created:", detailBooking.idDetailBooking);
    }

    // PERBAIKAN: Bagian untuk menggabungkan tanggal check-in dengan jam kedatangan
    console.log("=== STEP 6: CREATE RESTAURANT ORDER (IF NEEDED) ===");
    // 6. Create restaurant order if pesananRestoData exists
    let idPesananResto = null;
    let pesananRestoIds = [];

    if (
      pesananRestoData &&
      Array.isArray(pesananRestoData) &&
      pesananRestoData.length > 0
    ) {
      try {
        // PERBAIKAN: Siapkan tanggalKehadiran dengan menggabungkan tanggal check-in dan jam kedatangan
        const checkinDate = new Date(bookingDetails.tanggalCheckin);
        const jamKedatangan = bookingDetails.jamKedatangan || "07:00";

        // Parse jam kedatangan (format: "HH:MM")
        const [hours, minutes] = jamKedatangan
          .split(":")
          .map((num) => parseInt(num, 10));

        // Buat tanggalKehadiran dengan tanggal check-in dan jam kedatangan
        const tanggalKehadiran = new Date(checkinDate);
        tanggalKehadiran.setHours(hours, minutes, 0, 0); // Set jam, menit, detik, milidetik

        console.log("Tanggal Check-in:", checkinDate);
        console.log("Jam Kedatangan:", jamKedatangan);
        console.log("Tanggal Kehadiran Final:", tanggalKehadiran);

        // Create main restaurant order
        idPesananResto = `HTLRST${Date.now()}${Math.floor(
          Math.random() * 1000
        )}`;

        const pesananResto = await PesananResto.create(
          {
            idPesananResto,
            idPelanggan: pelanggan.idPelanggan,
            idPetugas: null,
            idMeja: null,
            jenisPesanan: "layanan hotel (Room service)",
            tanggalPesanResto: new Date(),
            tanggalKehadiran: tanggalKehadiran, // PERBAIKAN: Gunakan tanggal + jam yang sudah digabung
            jumlahPesan: pesananRestoData.reduce(
              (total, item) => total + parseInt(item.quantity || 0),
              0
            ),
            totalBayar: restoTotalBayar,
            statusPesananResto: "menunggu konfirmasi",
          },
          { transaction: t }
        );

        console.log(
          "PesananResto created with tanggalKehadiran:",
          pesananResto.tanggalKehadiran
        );

        // Create detail restaurant order items
        for (let i = 0; i < pesananRestoData.length; i++) {
          const item = pesananRestoData[i];
          const idDetailPesananResto = `DTR${Date.now()}${i}${Math.floor(
            Math.random() * 1000
          )}`;

          // Find menu ID based on menu name
          let idMenu = null;
          try {
            const menuItem = await Menu.findOne({
              where: {
                namaMenu: item.namaMenu,
              },
              transaction: t,
            });

            if (menuItem) {
              idMenu = menuItem.idMenu;
            } else {
              console.warn(`Menu not found: ${item.namaMenu}`);
            }
          } catch (menuError) {
            console.error("Error finding menu:", menuError);
          }

          // Create catatan based on service info
          let catatan = "";
          if (item.catatan) {
            catatan = item.catatan;
          }
          // Tambahkan info jam jika ada
          const jamPelayanan = item.jamPelayanan || jamKedatangan; // PERBAIKAN: Gunakan jamKedatangan sebagai fallback
          if (catatan) {
            catatan += ` | Waktu pelayanan: ${jamPelayanan}`;
          } else {
            catatan = `Waktu pelayanan: ${jamPelayanan}`;
          }

          const detailPesanan = await DetailPesananResto.create(
            {
              idDetailPesanan: idDetailPesananResto,
              idPesananResto: pesananResto.idPesananResto,
              idMenu: idMenu,
              hargaPermenu: parseFloat(item.harga),
              jumlahItemPesan: parseInt(item.quantity, 10),
              subtotalBayar: parseFloat(item.subtotal),
              statusMakanan: "menunggu",
              catatanPesanan: catatan,
            },
            { transaction: t }
          );

          pesananRestoIds.push(detailPesanan.idDetailPesanan);
          console.log("DetailPesananResto created:", {
            id: detailPesanan.idDetailPesanan,
            menu: item.namaMenu,
            harga: item.harga,
            quantity: item.quantity,
            subtotal: item.subtotal,
            jamPelayanan: jamPelayanan,
          });
        }
      } catch (restoError) {
        console.error("Error creating restaurant order:", restoError);
        throw new Error(`Gagal menyimpan pesanan resto: ${restoError.message}`);
      }
    }

    console.log("=== STEP 7: COMMIT TRANSACTION ===");
    // Commit transaction
    await t.commit();

    console.log("=== BOOKING CREATION SUCCESSFUL ===");
    // Return success response with all necessary IDs
    const responseData = {
      success: true,
      msg: idPesananResto
        ? "Booking kamar dan layanan restoran berhasil dibuat (menunggu konfirmasi)"
        : "Booking kamar berhasil dibuat (menunggu konfirmasi)",
      data: {
        idBooking: booking.idBooking,
        idPelanggan: pelanggan.idPelanggan,
        idPemesan: pemesan ? pemesan.idPemesan : null,
        detailBookingIds: detailBookingIds,
        idPesananResto: idPesananResto,
        pesananRestoIds: pesananRestoIds,
        totalHotel: hotelTotalBayar,
        totalResto: restoTotalBayar,
        totalBayar: totalBayar, // PERBAIKAN: Total yang benar
        statusBooking: booking.statusBooking,
        hasRestaurantServices: idPesananResto !== null,
      },
    };

    console.log("=== STEP 8: ADDITIONAL RESPONSE HEADERS ===");
    // PERBAIKAN: Tambahkan header untuk memudahkan frontend tracking
    if (idPesananResto) {
      res.setHeader("X-PesananResto-ID", idPesananResto);
      console.log("Set header X-PesananResto-ID:", idPesananResto);
    }

    if (booking.idBooking) {
      res.setHeader("X-Booking-ID", booking.idBooking);
      console.log("Set header X-Booking-ID:", booking.idBooking);
    }

    // MODIFIKASI responseData yang sudah ada - JANGAN BUAT BARU
    // Tambahkan paymentInfo ke responseData yang sudah ada
    responseData.paymentInfo = {
      idBooking: booking.idBooking,
      idPesananResto: idPesananResto,
      totalHotel: hotelTotalBayar,
      totalResto: restoTotalBayar,
      totalBayar: totalBayar,
      requiresPayment: true,
    };

    console.log("=== FINAL RESPONSE DATA ===");
    console.log("Total Hotel:", responseData.data.totalHotel);
    console.log("Total Resto:", responseData.data.totalResto);
    console.log("Total Bayar:", responseData.data.totalBayar);

    return res.status(201).json(responseData);
  } catch (error) {
    // Rollback transaction if it exists
    if (t) {
      try {
        await t.rollback();
        console.log("Transaction rolled back");
      } catch (rollbackError) {
        console.error("Error rolling back transaction:", rollbackError);
      }
    }

    console.error("=== ERROR IN UNIFIED BOOKING ===");
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);

    return res.status(500).json({
      success: false,
      msg: "Gagal membuat booking",
      error: error.message,
      details:
        process.env.NODE_ENV === "development"
          ? {
              stack: error.stack,
              name: error.name,
            }
          : undefined,
    });
  }
};

// Get all bookings
export const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.findAll({
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "nomorTelepon", "email"],
        },
        {
          model: Pemesan,
          as: "pemesan",
          attributes: ["namaPemesan", "nomorTelepon", "email"],
        },
        {
          model: DetailBooking,
          as: "detailBooking",
          include: [
            {
              model: TypeKamar,
              as: "typeKamar",
              attributes: ["namaTypeKamar", "fasilitasKamar", "kapasitasKamar"],
            },
          ],
        },
        {
          model: Checkin,
          as: "checkin",
          include: [
            {
              model: Kamar,
              as: "kamar",
              attributes: ["nomorKamar"],
            },
          ],
        },
      ],
      order: [["tanggalBooking", "DESC"]],
    });

    res.status(200).json({
      msg: "Data booking berhasil diambil",
      data: bookings,
    });
  } catch (error) {
    console.error("Error fetching bookings:", error);
    res.status(500).json({ msg: "Gagal mengambil data booking" });
  }
};

// Get booking by ID
export const getBookingByIdResepsionis = async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await Booking.findOne({
      where: { idBooking: id },
      include: [
        {
          model: Pelanggan,
          as: "pelanggan",
          attributes: ["namaPelanggan", "nomorTelepon", "email", "alamat"],
        },
        {
          model: Pemesan,
          as: "pemesan",
          attributes: ["namaPemesan", "nomorTelepon", "email"],
        },
        {
          model: DetailBooking,
          as: "detailBooking",
          include: [
            {
              model: TypeKamar,
              as: "typeKamar",
              attributes: [
                "namaTypeKamar",
                "fasilitasKamar",
                "kapasitasKamar",
                "hargaKamar",
              ],
            },
          ],
        },
        {
          model: Checkin,
          as: "checkin",
          include: [
            {
              model: Kamar,
              as: "kamar",
              attributes: ["nomorKamar", "statusKamar"],
            },
          ],
        },
      ],
    });

    if (!booking) {
      return res.status(404).json({ msg: "Booking tidak ditemukan" });
    }

    res.status(200).json({
      msg: "Data booking ditemukan",
      data: booking,
    });
  } catch (error) {
    console.error("Error fetching booking:", error);
    res.status(500).json({ msg: "Gagal mengambil data booking" });
  }
};

// Get all menus
export const getAllMenusbyHotel = async (req, res) => {
  try {
    const { kategori, jenis, status } = req.query;

    let whereCondition = {};

    // Filter berdasarkan kategori (Paket/Makanan)
    if (kategori && kategori !== "" && kategori !== "undefined") {
      whereCondition.kategoriMenu = {
        [Op.like]: `%${kategori}%`,
      };
    }

    // Filter berdasarkan jenis (Makanan/Minuman)
    if (jenis && jenis !== "" && jenis !== "undefined") {
      whereCondition.jenisMenu = {
        [Op.like]: `%${jenis}%`,
      };
    }

    // Filter berdasarkan status ketersediaan (default: Tersedia)
    whereCondition.statusKetersediaan = status || "Tersedia";

    console.log("🔍 Menu query conditions:", whereCondition);

    const menus = await Menu.findAll({
      where: whereCondition,
      order: [
        ["kategoriMenu", "ASC"],
        ["jenisMenu", "ASC"],
        ["namaMenu", "ASC"],
      ],
    });

    console.log(`📋 Found ${menus.length} menus`);

    if (menus.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Tidak ada menu yang tersedia untuk kriteria yang dipilih",
        data: [],
        total: 0,
      });
    }

    res.status(200).json({
      success: true,
      message: "Data menu berhasil diambil",
      data: menus,
      total: menus.length,
    });
  } catch (error) {
    console.error("❌ Error fetching menus:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data menu",
      error: error.message,
      data: [],
    });
  }
};

// Get menus by category untuk dropdown "Paket"
export const getMenusByCategory = async (req, res) => {
  try {
    const { kategori } = req.params;

    if (!kategori || kategori === "undefined") {
      return res.status(400).json({
        success: false,
        message: "Kategori menu wajib dipilih",
        data: [],
      });
    }

    console.log(`🔍 Fetching menus for category: ${kategori}`);

    const menus = await Menu.findAll({
      where: {
        kategoriMenu: {
          [Op.like]: `%${kategori}%`,
        },
        statusKetersediaan: "Tersedia",
      },
      order: [["namaMenu", "ASC"]],
    });

    console.log(`📋 Found ${menus.length} menus for category ${kategori}`);

    res.status(200).json({
      success: true,
      message: `Menu ${kategori} berhasil diambil`,
      data: menus,
      total: menus.length,
    });
  } catch (error) {
    console.error("❌ Error fetching menus by category:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil menu berdasarkan kategori",
      error: error.message,
      data: [],
    });
  }
};

// Get menus by type untuk dropdown "Makanan/Minuman"
export const getMenusByType = async (req, res) => {
  try {
    const { jenis } = req.params;

    if (!jenis || jenis === "undefined") {
      return res.status(400).json({
        success: false,
        message: "Jenis menu wajib dipilih",
        data: [],
      });
    }

    console.log(`🔍 Fetching menus for type: ${jenis}`);

    const menus = await Menu.findAll({
      where: {
        jenisMenu: {
          [Op.like]: `%${jenis}%`,
        },
        statusKetersediaan: "Tersedia",
      },
      order: [
        ["kategoriMenu", "ASC"],
        ["namaMenu", "ASC"],
      ],
    });

    console.log(`📋 Found ${menus.length} menus for type ${jenis}`);

    res.status(200).json({
      success: true,
      message: `Menu ${jenis} berhasil diambil`,
      data: menus,
      total: menus.length,
    });
  } catch (error) {
    console.error("❌ Error fetching menus by type:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil menu berdasarkan jenis",
      error: error.message,
      data: [],
    });
  }
};

// Get filtered menus (untuk kombinasi kategori + jenis)
export const getFilteredMenus = async (req, res) => {
  try {
    const { kategori, jenis } = req.query;

    let whereCondition = {
      statusKetersediaan: "Tersedia",
    };

    // More flexible filtering for kategori
    if (kategori && kategori !== "" && kategori !== "undefined") {
      whereCondition.kategoriMenu = {
        [Op.or]: [
          { [Op.like]: `%${kategori}%` },
          { [Op.iLike]: `%${kategori}%` }, // Case insensitive
        ],
      };
    }

    // More flexible filtering for jenis with common variations
    if (jenis && jenis !== "" && jenis !== "undefined") {
      let jenisConditions = [];

      if (jenis.toLowerCase().includes("makanan")) {
        jenisConditions.push(
          { jenisMenu: { [Op.iLike]: "%makanan%" } },
          { jenisMenu: { [Op.iLike]: "%food%" } },
          { jenisMenu: { [Op.iLike]: "%makan%" } }
        );
      }

      if (jenis.toLowerCase().includes("minuman")) {
        jenisConditions.push(
          { jenisMenu: { [Op.iLike]: "%minuman%" } },
          { jenisMenu: { [Op.iLike]: "%drink%" } },
          { jenisMenu: { [Op.iLike]: "%minum%" } },
          { jenisMenu: { [Op.iLike]: "%beverage%" } }
        );
      }

      // If no specific matches, use the original jenis
      if (jenisConditions.length === 0) {
        jenisConditions.push({ jenisMenu: { [Op.iLike]: `%${jenis}%` } });
      }

      whereCondition[Op.or] = jenisConditions;
    }

    console.log(
      "🔍 Flexible menu query conditions:",
      JSON.stringify(whereCondition, null, 2)
    );

    const menus = await Menu.findAll({
      where: whereCondition,
      order: [
        ["kategoriMenu", "ASC"],
        ["jenisMenu", "ASC"],
        ["namaMenu", "ASC"],
      ],
    });

    console.log(`📋 Found ${menus.length} menus with flexible filtering`);

    res.status(200).json({
      success: true,
      message: "Menu berhasil difilter",
      data: menus,
      total: menus.length,
      filters: { kategori, jenis },
    });
  } catch (error) {
    console.error("❌ Error in flexible menu filtering:", error);
    res.status(500).json({
      success: false,
      message: "Gagal memfilter menu",
      error: error.message,
      data: [],
    });
  }
};

// Get menu categories untuk populate dropdown "Kategori Menu"
export const getMenuCategories = async (req, res) => {
  try {
    const categories = await Menu.findAll({
      attributes: ["kategoriMenu"],
      where: {
        statusKetersediaan: "Tersedia",
        kategoriMenu: {
          [Op.not]: null,
          [Op.ne]: "",
        },
      },
      group: ["kategoriMenu"],
      order: [["kategoriMenu", "ASC"]],
    });

    const categoryList = categories
      .map((cat) => cat.kategoriMenu)
      .filter((cat) => cat && cat.trim() !== "");

    console.log(`📋 Available categories:`, categoryList);

    res.status(200).json({
      success: true,
      message: "Kategori menu berhasil diambil",
      data: categoryList,
      total: categoryList.length,
    });
  } catch (error) {
    console.error("❌ Error fetching menu categories:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil kategori menu",
      error: error.message,
      data: [],
    });
  }
};

// Get menu types untuk populate dropdown "Jenis Menu"
export const getMenuTypes = async (req, res) => {
  try {
    const types = await Menu.findAll({
      attributes: ["jenisMenu"],
      where: {
        statusKetersediaan: "Tersedia",
        jenisMenu: {
          [Op.not]: null,
          [Op.ne]: "",
        },
      },
      group: ["jenisMenu"],
      order: [["jenisMenu", "ASC"]],
    });

    const typeList = types
      .map((type) => type.jenisMenu)
      .filter((type) => type && type.trim() !== "");

    console.log(`📋 Available types:`, typeList);

    res.status(200).json({
      success: true,
      message: "Jenis menu berhasil diambil",
      data: typeList,
      total: typeList.length,
    });
  } catch (error) {
    console.error("❌ Error fetching menu types:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil jenis menu",
      error: error.message,
      data: [],
    });
  }
};

// Get single menu by ID
export const getMenuById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || id === "undefined") {
      return res.status(400).json({
        success: false,
        message: "ID menu wajib diisi",
      });
    }

    const menu = await Menu.findOne({
      where: {
        idMenu: id,
        statusKetersediaan: "Tersedia",
      },
    });

    if (!menu) {
      return res.status(404).json({
        success: false,
        message: "Menu tidak ditemukan atau tidak tersedia",
      });
    }

    res.status(200).json({
      success: true,
      message: "Menu berhasil diambil",
      data: menu,
    });
  } catch (error) {
    console.error("❌ Error fetching menu by ID:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data menu",
      error: error.message,
    });
  }
};

// Fungsi untuk menambahkan layanan tambahan hotel ke pesanan resto
export const addIncludeResto = async (req, res) => {
  const transaction = await db.transaction();

  try {
    const { idPelanggan, bookingData, layananTambahan } = req.body;

    console.log("Received data:", {
      idPelanggan,
      bookingData,
      layananTambahan,
    }); // Debug log

    // Validasi input
    if (!idPelanggan) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "ID Pelanggan harus diisi",
      });
    }

    if (
      !layananTambahan ||
      !Array.isArray(layananTambahan) ||
      layananTambahan.length === 0
    ) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Data layanan tambahan harus diisi dan berupa array",
      });
    }

    // Validasi bookingData
    if (!bookingData || !bookingData.tanggalCheckin) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Data booking (tanggal check-in) harus diisi",
      });
    }

    // Generate ID untuk pesanan resto
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substr(2, 6).toUpperCase();
    const idPesananResto = `PRESTO-${timestamp}-${randomStr}`;

    // Hitung total dari semua layanan tambahan
    let totalBayar = 0;
    let jumlahPesan = 0;

    layananTambahan.forEach((item) => {
      const subtotal = parseFloat(item.subtotal || 0);
      const quantity = parseInt(item.quantity || 1);

      if (isNaN(subtotal) || isNaN(quantity)) {
        console.warn("Invalid data in layanan tambahan:", item);
      } else {
        totalBayar += subtotal;
        jumlahPesan += quantity;
      }
    });

    // Tentukan tanggal kehadiran berdasarkan check-in
    let tanggalKehadiran;
    try {
      tanggalKehadiran = new Date(bookingData.tanggalCheckin);
      if (isNaN(tanggalKehadiran.getTime())) {
        throw new Error("Invalid date");
      }
    } catch (dateError) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Format tanggal check-in tidak valid",
      });
    }

    // Create data pesanan resto
    const pesananRestoData = {
      idPesananResto: idPesananResto,
      idPelanggan: idPelanggan,
      idPetugas: "PTG19", // Akan diisi saat konfirmasi oleh staff resto
      idMeja: null, // Untuk layanan hotel tidak perlu meja
      jenisPesanan: "layanan hotel (Room service)",
      tanggalPesanResto: new Date(),
      tanggalKehadiran: tanggalKehadiran,
      jumlahPesan: jumlahPesan,
      totalBayar: totalBayar,
      statusPesananResto: "menunggu konfirmasi",
    };

    console.log("Creating pesanan resto with data:", pesananRestoData);

    // Simpan pesanan resto
    const pesananResto = await PesananResto.create(pesananRestoData, {
      transaction,
    });

    // Array untuk menyimpan detail pesanan
    const detailPesananArray = [];

    // Process setiap layanan tambahan
    for (let i = 0; i < layananTambahan.length; i++) {
      const layanan = layananTambahan[i];

      let idMenu = null;
      let hargaPermenu = 0;
      let catatan = "";

      try {
        // Cari menu berdasarkan tipe layanan
        if (layanan.tipe === "breakfast") {
          // Cari menu breakfast berdasarkan nama paket
          if (layanan.paketSarapan) {
            const menuBreakfast = await Menu.findOne({
              where: {
                [Op.or]: [
                  {
                    namaMenu: {
                      [Op.like]: `%${layanan.paketSarapan}%`,
                    },
                  },
                  {
                    namaMenu: layanan.paketSarapan,
                  },
                ],
              },
            });

            if (menuBreakfast) {
              idMenu = menuBreakfast.idMenu;
              hargaPermenu = parseFloat(menuBreakfast.hargaMenu) || 0;
            } else {
              console.warn(
                `Menu breakfast tidak ditemukan: ${layanan.paketSarapan}`
              );
            }
          }
          catatan = `Sarapan - Jam: ${
            layanan.jamKedatangan || "Tidak ditentukan"
          }${
            layanan.catatanSarapan
              ? ` | Catatan: ${layanan.catatanSarapan}`
              : ""
          }`;
        } else if (layanan.tipe === "dinner") {
          // Cari menu dinner berdasarkan nama paket
          if (layanan.paketMakanMalam) {
            const menuDinner = await Menu.findOne({
              where: {
                [Op.or]: [
                  {
                    namaMenu: {
                      [Op.like]: `%${layanan.paketMakanMalam}%`,
                    },
                  },
                  {
                    namaMenu: layanan.paketMakanMalam,
                  },
                ],
              },
            });

            if (menuDinner) {
              idMenu = menuDinner.idMenu;
              hargaPermenu = parseFloat(menuDinner.hargaMenu) || 0;
            } else {
              console.warn(
                `Menu dinner tidak ditemukan: ${layanan.paketMakanMalam}`
              );
            }
          }
          catatan = `Makan Malam - Jam: ${
            layanan.waktuMakanMalam || "Tidak ditentukan"
          }${
            layanan.catatanMakanMalam
              ? ` | Catatan: ${layanan.catatanMakanMalam}`
              : ""
          }`;
        } else if (layanan.tipe === "menu") {
          // Untuk menu item langsung dari restoran
          if (layanan.menuName) {
            const menuItem = await Menu.findOne({
              where: {
                namaMenu: layanan.menuName,
              },
            });

            if (menuItem) {
              idMenu = menuItem.idMenu;
              hargaPermenu = parseFloat(menuItem.hargaMenu) || 0;
            } else {
              console.warn(`Menu item tidak ditemukan: ${layanan.menuName}`);
            }
          }
          catatan = `Menu Tambahan - Jam: ${
            layanan.jamKehadiran || "Tidak ditentukan"
          }${layanan.catatan ? ` | Catatan: ${layanan.catatan}` : ""}`;
        }

        // Generate ID detail pesanan
        const detailTimestamp = Date.now() + i; // Tambah index untuk uniqueness
        const detailRandomStr = Math.random()
          .toString(36)
          .substr(2, 6)
          .toUpperCase();
        const idDetailPesanan = `DPRESTO-${detailTimestamp}-${detailRandomStr}`;

        // Data detail pesanan
        const detailData = {
          idDetailPesanan: idDetailPesanan,
          idPesananResto: idPesananResto,
          idMenu: idMenu,
          hargaPermenu: hargaPermenu,
          jumlahItemPesan: parseInt(layanan.quantity || 1),
          subtotalBayar: parseFloat(layanan.subtotal || 0),
          statusMakanan: "menunggu",
          catatanPesanan: catatan,
        };

        console.log(`Detail pesanan ${i + 1}:`, detailData);
        detailPesananArray.push(detailData);
      } catch (menuError) {
        console.error(`Error processing layanan ${i + 1}:`, menuError);
        // Tetap lanjutkan dengan data yang ada
        const detailTimestamp = Date.now() + i;
        const detailRandomStr = Math.random()
          .toString(36)
          .substr(2, 6)
          .toUpperCase();
        const idDetailPesanan = `DPRESTO-${detailTimestamp}-${detailRandomStr}`;

        detailPesananArray.push({
          idDetailPesanan: idDetailPesanan,
          idPesananResto: idPesananResto,
          idMenu: null,
          hargaPermenu: 0,
          jumlahItemPesan: parseInt(layanan.quantity || 1),
          subtotalBayar: parseFloat(layanan.subtotal || 0),
          statusMakanan: "menunggu",
          catatanPesanan: `Error processing menu: ${layanan.tipe} - ${menuError.message}`,
        });
      }
    }

    // Simpan semua detail pesanan
    if (detailPesananArray.length > 0) {
      console.log("Saving detail pesanan array:", detailPesananArray);
      await DetailPesananResto.bulkCreate(detailPesananArray, {
        transaction,
      });
    }

    // Commit transaction
    await transaction.commit();

    // Response success
    res.status(201).json({
      success: true,
      message: "Layanan tambahan berhasil ditambahkan ke pesanan restoran",
      data: {
        idPesananResto: idPesananResto,
        totalBayar: totalBayar,
        jumlahPesan: jumlahPesan,
        jumlahDetail: detailPesananArray.length,
        statusPesananResto: "menunggu konfirmasi",
      },
    });
  } catch (error) {
    // Rollback transaction jika terjadi error
    await transaction.rollback();

    console.error("Error adding restaurant services:", error);
    console.error("Error stack:", error.stack);

    res.status(500).json({
      success: false,
      message: "Gagal menambahkan layanan tambahan ke restoran",
      error: error.message,
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

// Fungsi untuk mendapatkan pesanan resto berdasarkan pelanggan (untuk hotel)
export const getIncludeRestoByPelanggan = async (req, res) => {
  try {
    const { idPelanggan } = req.params;

    if (!idPelanggan) {
      return res.status(400).json({
        success: false,
        message: "ID Pelanggan harus diisi",
      });
    }

    const pesananResto = await PesananResto.findAll({
      where: {
        idPelanggan: idPelanggan,
        jenisPesanan: {
          [Op.in]: ["layanan hotel (Room service)", "layanan hotel (Dine in)"],
        },
      },
      include: [
        {
          model: DetailPesananResto,
          as: "detailPesananResto",
          include: [
            {
              model: Menu,
              as: "menu",
              attributes: ["idMenu", "namaMenu", "hargaMenu", "deskripsiMenu"],
              required: false, // Left join jika menu tidak ada
            },
          ],
        },
      ],
      order: [
        ["tanggalPesanResto", "DESC"],
        [
          { model: DetailPesananResto, as: "detailPesananResto" },
          "idDetailPesanan",
          "ASC",
        ],
      ],
    });

    // Format response untuk kebutuhan hotel
    const formattedData = pesananResto.map((pesanan) => ({
      idPesananResto: pesanan.idPesananResto,
      jenisPesanan: pesanan.jenisPesanan,
      tanggalPesanResto: pesanan.tanggalPesanResto,
      tanggalKehadiran: pesanan.tanggalKehadiran,
      jumlahPesan: pesanan.jumlahPesan,
      totalBayar: parseFloat(pesanan.totalBayar),
      statusPesananResto: pesanan.statusPesananResto,
      layananTambahan: pesanan.detailPesananResto.map((detail) => ({
        idDetailPesanan: detail.idDetailPesanan,
        namaMenu: detail.menu ? detail.menu.namaMenu : "Menu tidak ditemukan",
        hargaPermenu: parseFloat(detail.hargaPermenu),
        jumlahItemPesan: detail.jumlahItemPesan,
        subtotalBayar: parseFloat(detail.subtotalBayar),
        statusMakanan: detail.statusMakanan,
        catatanPesanan: detail.catatanPesanan,
      })),
    }));

    res.status(200).json({
      success: true,
      message: "Data pesanan restoran berhasil diambil",
      data: formattedData,
      total: formattedData.length,
    });
  } catch (error) {
    console.error("Error getting pesanan resto by pelanggan:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil data pesanan restoran",
      error: error.message,
    });
  }
};

import { QueryTypes } from "sequelize";
import db from "../../config/database.js";

export const getLaporanPesanan = async (req, res) => {
  try {
    let { startDate, endDate } = req.query;

    // Jika tidak ada filter tanggal dari frontend, gunakan default 30 hari terakhir
    if (!startDate || !endDate) {
      const today = new Date();
      const pastDate = new Date();
      pastDate.setDate(today.getDate() - 30);

      startDate = pastDate.toISOString().split("T")[0];
      endDate = today.toISOString().split("T")[0];
    }

    const query = `
            SELECT 
                b.idBooking AS idBooking, 
                DATE_FORMAT(b.tanggalBooking, '%Y-%m-%d') AS tanggalBooking, 
                DATEDIFF(b.tanggalCheckout, b.tanggalCheckin) AS Durasi_Menginap, 
                tk.namaTypeKamar AS typeKamar, 
                b.asalBooking AS asalBooking, 
                dp.metodePembayaran AS pembayaran, 
                b.totalBayar AS totalBayar 
            FROM booking b 
            JOIN detailBooking db ON b.idBooking = db.idBooking 
            JOIN typeKamar tk ON db.idTypeKamar = tk.idTypeKamar 
            JOIN pembayaran p ON b.idBooking = p.idBooking
            JOIN detailPembayaran dp ON p.idPembayaran = dp.idPembayaran
            WHERE DATE(b.tanggalBooking) BETWEEN :startDate AND :endDate
        `;

    const laporan = await db.query(query, {
      type: QueryTypes.SELECT,
      replacements: { startDate, endDate },
    });

    res.json({
      success: true,
      message: "Laporan berhasil diambil",
      data: laporan,
    });
  } catch (error) {
    console.error("Error mengambil laporan:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil laporan",
      error: error.message,
    });
  }
};

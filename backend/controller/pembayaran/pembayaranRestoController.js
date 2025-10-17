import db from "../../config/database.js";
import PesananResto from '../../models/resto/pesananRestoModel.js';
import Pembayaran from '../../models/umum/pembayaranModel.js';
import DetailPembayaran from '../../models/umum/detailPembayaranModel.js';
import Pelanggan from "../../models/umum/pelangganModel.js";
import { broadcastNotifLayananPrasmanan} from "../resto/sseKasirController.js";
import { sendNotificationToResto } from "../resto/sseDapurController.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";

export const addPembayaranResto = async (req, res) => {
    const t = await db.transaction();
    let namaPelanggan = "Guest";

    try {
        console.log("🟢 Data yang diterima:", req.body);

        const {
            idPembayaran,
            idDetailPembayaran,
            idPesananResto,
            jenisTransaksi,
            tanggalPembayaran,
            jenisPembayaran,
            metodePembayaran,
            nominalBayar,
        } = req.body;

        if (!idPesananResto) {
            console.log("❌ Error: ID Pesanan Resto tidak ada");
            return res.status(400).json({ msg: "ID Pesanan Resto wajib diisi." });
        }

        if (!idPembayaran || !idDetailPembayaran) {
            console.log("❌ Error: ID Pembayaran atau ID Detail Pembayaran tidak ada");
            return res.status(400).json({ msg: "ID Pembayaran dan ID Detail Pembayaran wajib diisi." });
        }
        
        let jumlahItem = 0;
        try {
            const detail = await DetailPesananResto.findAll({
                where: { idPesananResto }
            });
            jumlahItem = detail.reduce((acc, item) => acc + (item.jumlahItemPesan || 0), 0);
            console.log("🟢 Total jumlah item:", jumlahItem);
        } catch (e) {
            console.log("⚠️ Gagal ambil detail pesanan untuk hitung jumlah item:", e.message);
        }
        console.log("🟢 Mencari pesanan resto...");
        const resto = await PesananResto.findByPk(idPesananResto);

        if (!resto) {
            console.log("❌ Error: Pesanan Resto tidak ditemukan");
            return res.status(404).json({ msg: "Pesanan Resto tidak ditemukan." });
        }

        console.log("🟢 Pesanan resto ditemukan:", resto.dataValues);

        const totalTagihan = parseFloat(resto.totalBayar);
        const nominalBayarFloat = parseFloat(nominalBayar);

        console.log("🟢 Total tagihan:", totalTagihan);
        console.log("🟢 Nominal bayar:", nominalBayarFloat);

        if (nominalBayarFloat > totalTagihan) {
            console.log("❌ Error: Nominal bayar lebih dari total tagihan");
            return res.status(400).json({ msg: "Nominal bayar tidak boleh lebih dari total tagihan." });
        }

        const sisaBayar = totalTagihan - nominalBayarFloat;
        const statusPembayaran = sisaBayar === 0 ? "selesai" : "berjalan";

        console.log("🟢 Sisa bayar:", sisaBayar);
        console.log("🟢 Status pembayaran:", statusPembayaran);

        console.log("🟢 Membuat pembayaran...");
        const pembayaran = await Pembayaran.create({
            idPembayaran,
            idPesananResto,
            jenisTransaksi: jenisTransaksi || "resto",
            tanggalPembayaran,
            jenisPembayaran,
            totalTagihan,
            sisaBayar,
            statusPembayaran,
        }, { transaction: t });

        console.log("🟢 Pembayaran berhasil dibuat:", pembayaran.dataValues);

        console.log("🟢 Membuat detail pembayaran...");
        const detailPembayaran = await DetailPembayaran.create({
            idDetailPembayaran,
            idPembayaran,
            metodePembayaran,
            nominalBayar: nominalBayarFloat,
            statusBayar: sisaBayar === 0 ? "lunas" : "belum lunas",
        }, { transaction: t });

        console.log("🟢 Detail pembayaran berhasil dibuat:", detailPembayaran.dataValues);

        if (sisaBayar === 0) {
            console.log("🟢 Update status pesanan resto menjadi dibayar...");
            await resto.update({ statusPesanan: 'dibayar' }, { transaction: t });
        }

        // Commit transaksi ke DB
        await t.commit();
        console.log("🟢 Transaksi berhasil di-commit");

        // Ambil nama pelanggan untuk notifikasi
        const pesananWithPelanggan = await PesananResto.findByPk(idPesananResto, {
            include: {
                model: Pelanggan,
                as: 'pelanggan',
                attributes: ['namaPelanggan']
            }
        });

        if (pesananWithPelanggan?.pelanggan?.namaPelanggan) {
            namaPelanggan = pesananWithPelanggan.pelanggan.namaPelanggan;
        }

        // === Broadcast SSE ke layanan prasmanan ===
        try {
            if (resto.jenisPesanan === 'Prasmanan') {
                const waktuBroadcast = resto.tanggalKehadiran || resto.createdAt;
                console.log("🟢 Waktu broadcast yang digunakan:", waktuBroadcast);

                let pesanBroadcast = "Pembayaran prasmanan berhasil layanan tambahan dapat diproses.";
                if (jenisPembayaran === 'DP') {
                    pesanBroadcast = "Pembayaran DP prasmanan berhasil, pesanan dapat diproses.";
                }

                broadcastNotifLayananPrasmanan({
                    idPesananResto,
                    jenisTransaksi: "resto",
                    statusPembayaran: pembayaran.statusPembayaran,
                    totalBayar: resto.totalBayar,
                    namaPelanggan,
                    jenisPesanan: "prasmanan",
                    pesan: pesanBroadcast,
                    waktu: waktuBroadcast
                });

                console.log(`🟢 Broadcast SSE berhasil untuk prasmanan dengan jenis pembayaran: ${jenisPembayaran}`);
            } else {
                console.log(`ℹ️ Tidak melakukan broadcast karena bukan pesanan prasmanan. Jenis pesanan: ${resto.jenisPesanan}`);
            }
        } catch (broadcastError) {
            console.log("⚠️ Warning: Broadcast SSE gagal, tapi pembayaran tetap berhasil:", broadcastError.message);
        }

        // === Kirim notifikasi ke dapur ===
        try {
            const statusPesananResto = "menunggu";
            sendNotificationToResto({
                idPesanan: idPesananResto,
                status: statusPesananResto,
                namaPelanggan: namaPelanggan || "-",
                noMeja: resto.nomorMeja || "-",
                jumlahItem: jumlahItem || 0,
                keterangan: "Ada pesanan baru masuk dapur"
            });
        } catch (notifError) {
            console.log("⚠️ Gagal kirim notifikasi ke dapur:", notifError.message);
        }

        // === Respon sukses ke client ===
        res.status(201).json({
            msg: "Pembayaran Resto berhasil ditambahkan",
            data: {
                pembayaran,
                detailPembayaran: {
                    idDetailPembayaran,
                    metodePembayaran,
                    nominalBayar: nominalBayarFloat,
                    statusBayar: sisaBayar === 0 ? "lunas" : "belum lunas"
                },
                orderInfo: {
                    idPesanan: idPesananResto,
                    totalBayar: resto.totalBayar,
                    sisaBayar,
                    statusPembayaran: pembayaran.statusPembayaran
                }
            }
        });

        console.log("🟢 Response berhasil dikirim");

    } catch (error) {
        await t.rollback();
        console.log("❌ Error dalam transaksi:", error);
        res.status(500).json({
            msg: "Terjadi kesalahan saat menambahkan pembayaran resto",
            error: error.message,
            details: error.stack
        });
    }
};

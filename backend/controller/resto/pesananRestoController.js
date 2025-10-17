import { v4 as uuidv4 } from "uuid";
import { Sequelize } from "sequelize";
import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import Menu from "../../models/resto/menuModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import Meja from "../../models/resto/mejaModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import db from "../../config/database.js";
import { broadcastPesananBaru } from '../../controller/resto/sseKasirController.js';


// Membuat Pesanan Resto beserta Detail Pesanan Resto
export const createPesananResto = async (req, res) => {
    const t = await db.transaction();
    try {
        const { 
            idPesananResto, 
            idPelanggan, 
            idPetugas, 
            idMeja, 
            jenisPesanan, 
            tanggalKehadiran, 
            jumlahPesan, 
            totalBayar, 
            detailPesanan 
        } = req.body;

        const pesanan = await PesananResto.create({
            idPesananResto,
            idPelanggan,
            idPetugas,
            idMeja,
            jenisPesanan,
            tanggalPesanResto: new Date(), // Jika ingin simpan waktu sekarang
            tanggalKehadiran,
            jumlahPesan,
            totalBayar,
            statusPesananResto: "menunggu konfirmasi", // Tambahkan ini
        }, { transaction: t });

        const detailPesananData = [];

        for (const item of detailPesanan) {
            const detail = await DetailPesananResto.create({
                idDetailPesanan: item.idDetailPesanan || uuidv4(),
                idPesananResto: pesanan.idPesananResto,
                idMenu: item.idMenu,
                hargaPermenu: item.hargaPermenu,
                jumlahItemPesan: item.jumlahItemPesan,
                subtotalBayar: item.subtotalBayar,
                statusMakanan: item.statusMakanan || "menunggu",
                catatanPesanan: item.catatanPesanan,
            }, { transaction: t });

            detailPesananData.push(detail);
        }

        await t.commit();
        res.status(201).json({ 
            msg: "Pesanan Resto berhasil ditambahkan", 
            data: { pesanan, detailPesanan: detailPesananData } 
        });
      } catch (error) {
        await t.rollback();
        res.status(500).json({ msg: "Terjadi kesalahan saat membuat pesanan", error });
    }
};

export const createPesananRestoPelayan = async (req, res) => {
  let transaction; 
  try {
    transaction = await db.transaction();  
    const {
      idPesananResto,
      idPelanggan,
      idPetugas,
      idMeja,
      jenisPesanan,
      tanggalPesanResto,
      tanggalKehadiran,
      jumlahPesan,
      totalBayar,
      detailPesanan
    } = req.body;
    
    console.log("📦 Payload pesanan:", {
      idPesananResto,
      idPelanggan,
      idPetugas,
      idMeja,
      jenisPesanan,
      tanggalPesanResto,
      tanggalKehadiran,
      jumlahPesan,
      totalBayar
    });
    
    // Verifikasi keberadaan petugas
    const petugasExists = await Petugas.findByPk(idPetugas);
    if (!petugasExists) {
      console.log(`❌ Petugas dengan ID ${idPetugas} tidak ditemukan dalam database`);
      return res.status(400).json({ 
        success: false, 
        msg: `Petugas dengan ID ${idPetugas} tidak ditemukan` 
      });
    }
    
    
    console.log(`✅ Petugas ditemukan: ${JSON.stringify(petugasExists)}`);
    
    // Verifikasi data pelanggan jika diperlukan
    if (!idPelanggan) {
      console.log(`❌ ID Pelanggan tidak tersedia`);
      return res.status(400).json({ 
        success: false, 
        msg: 'Data pelanggan tidak lengkap' 
      });
    }
    
    // Convert idMeja array to string if it's an array
    const mejaId = Array.isArray(idMeja) ? idMeja[0] : idMeja;
    
    // Buat pesanan resto dengan mejaId yang sudah dikonversi
    const pesanan = await PesananResto.create({
      idPesananResto,
      idPelanggan,
      idPetugas,
      idMeja: mejaId, // Gunakan mejaId yang sudah dikonversi
      jenisPesanan,
      tanggalPesanResto,
      tanggalKehadiran,
      jumlahPesan,
      totalBayar
    }, { transaction });
    
    console.log("🧾 Detail Pesanan:", detailPesanan);
    
    // Buat detail pesanan
    const detailPromises = detailPesanan.map(async (detail) => {
      return await DetailPesananResto.create({
        idDetailPesanan: detail.idDetailPesanan,
        idPesananResto: idPesananResto,
        idMenu: detail.idMenu,
        hargaPermenu: detail.hargaPermenu,
        jumlahItemPesan: detail.jumlahItemPesan,
        subtotalBayar: detail.subtotalBayar,
        statusMakanan: detail.statusMakanan,
        catatanPesanan: detail.catatanPesanan
      }, { transaction });
    });
    
    await Promise.all(detailPromises);
    
    // If there are additional tables, create additional records for each table
    if (Array.isArray(idMeja) && idMeja.length > 1) {
      const additionalTablePromises = idMeja.slice(1).map(async (tableId) => {
        // You may need to adjust this depending on your database schema
        // Option 1: Create additional PesananResto entries with same order ID but different tables
        return await PesananResto.create({
          idPesananResto, // Same order ID
          idPelanggan,
          idPetugas,
          idMeja: tableId,
          jenisPesanan,
          tanggalPesanResto,
          tanggalKehadiran,
          jumlahPesan,
          totalBayar: 0 // Set to 0 to avoid double counting in reports
        }, { transaction });
        
      });
      
      await Promise.all(additionalTablePromises);
    }
    
    // Commit transaksi jika semua operasi berhasil
    await transaction.commit();

    // Ambil data pelanggan jika ingin dimasukkan ke notifikasi
    const pelanggan = await Pelanggan.findByPk(idPelanggan);


 // Setelah berhasil buat pesanan:
    broadcastPesananBaru({
      idPesanan: idPesananResto,
      namaPelanggan: pelanggan.namaPelanggan,
      tanggal: tanggalPesanResto,
      jenisPesanan,
      totalBayar
    });
    
    return res.status(200).json({
      success: true,
      msg: 'Pesanan berhasil dibuat',
      pesanan: {
        idPesananResto,
        totalBayar
      }
    });
    
  } catch (error) {
    // Rollback transaksi jika terjadi error
    if (transaction) await transaction.rollback();
    
    console.log("❌ Gagal membuat pesanan:", error);
    
    // Log detail error untuk foreign key constraint
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      console.log(`Foreign key constraint error:
        - Table: ${error.table}
        - Fields: ${error.fields}
        - Value: ${error.value}
        - Index: ${error.index}
      `);
    }
    
    return res.status(500).json({
      success: false,
      msg: `Terjadi kesalahan: ${error.message}`
    });
  }
};
  

export const getAllPesananResto = async (req, res) => {
    try {
        const pesananRestos = await PesananResto.findAll({
            include: [
                { model: Pelanggan, as: "pelanggan" },
                { model: Petugas, as: "petugas" },
                { model: Meja, as: "meja" },
                { 
                    model: DetailPesananResto, 
                    as: "detailPesananResto", // Sesuai dengan alias di model
                    include: [{ model: Menu, as: "menu" }]
                },
            ],
        });
        res.json(pesananRestos);
    } catch (error) {
        res.status(500).json({ msg: error.message });
    }
};

// Mengambil Pesanan Resto Berdasarkan ID
export const getPesananRestoById = async (req, res) => {
    try {
      const pesananResto = await PesananResto.findByPk(req.params.id, {
        include: [
          { model: Pelanggan, as: "pelanggan" },
          { model: Petugas, as: "petugas" },
          { model: Meja, as: "meja" },
          {
            model: DetailPesananResto,
            as: "detailPesananResto",
            include: [{ model: Menu, as: "menu" }],
          },
          {
            model: Pembayaran,
            as: "pembayarans", // relasi dari PesananResto.hasMany(Pembayaran, ...)
            include: [
              {
                model: DetailPembayaran,
                as: "detailPembayaran", // relasi dari Pembayaran.hasMany(DetailPembayaran, ...)
              },
            ],
          },
        ],
      });
  
      if (!pesananResto) {
        return res.status(404).json({ msg: "Pesanan tidak ditemukan" });
      }
  
      res.json(pesananResto);
    } catch (error) {
      res.status(500).json({ msg: error.message });
    }
  };
  

// Mengupdate Pesanan Resto dan Detail Pesanan Resto
export const updatePesananResto = async (req, res) => {
    const { idPesananResto, detailPesanan } = req.body;
    const t = await db.transaction();

    try {
        const pesananResto = await PesananResto.findByPk(idPesananResto);
        if (!pesananResto) return res.status(404).json({ msg: "Pesanan tidak ditemukan" });

        await pesananResto.update(req.body, { transaction: t });
        await DetailPesananResto.destroy({ where: { idPesananResto }, transaction: t });

        for (const item of detailPesanan) {
            if(!item.idDetailPesanan){
                return res.status(400).json({msg:"Pesanan Harus meliliki id pesanan"});    
            }
            
            await DetailPesananResto.create({
                idDetailPesanan: item.idDetailPesanan || uuidv4(),
                idPesananResto,
                idMenu: item.idMenu,
                hargaPermenu: item.hargaPermenu,
                jumlahItemPesan: item.jumlahItemPesan,
                subtotalBayar: item.subtotalBayar,
                statusMakanan: item.statusMakanan || "menunggu",
                catatanPesanan: item.catatanPesanan,
            }, { transaction: t });
        }

        await t.commit();
        res.json({ msg: "Pesanan Resto berhasil diperbarui", pesananResto });
    } catch (error) {
        await t.rollback();
        res.status(500).json({ msg: "Terjadi kesalahan saat mengupdate pesanan", error });
    }
};

// Menghapus Pesanan Resto dan Detail Pesanan Resto
export const deletePesananResto = async (req, res) => {
    const { id } = req.params;
    const t = await db.transaction();
    try {
        const pesananResto = await PesananResto.findByPk(id);
        if (!pesananResto) return res.status(404).json({ msg: "Pesanan tidak ditemukan" });

        await DetailPesananResto.destroy({ where: { idPesananResto: pesananResto.idPesananResto }, transaction: t });
        await pesananResto.destroy({ transaction: t });

        await t.commit();
        res.json({ msg: "Pesanan Resto berhasil dihapus" });
    } catch (error) {
        await t.rollback();
        res.status(500).json({ msg: "Terjadi kesalahan saat menghapus pesanan" });
    }
};

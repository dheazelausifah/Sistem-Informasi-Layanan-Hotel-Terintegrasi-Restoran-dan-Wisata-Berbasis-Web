import { Op, fn, col, literal } from "sequelize";
import PesananResto from "../../models/resto/pesananRestoModel.js";
import DetailPesananResto from "../../models/resto/detailPesananRestoModel.js";
import Pembayaran from "../../models/umum/pembayaranModel.js";
import DetailPembayaran from "../../models/umum/detailPembayaranModel.js";
import Menu from "../../models/resto/menuModel.js";
import Pelanggan from "../../models/umum/pelangganModel.js";
import Petugas from "../../models/umum/petugasModel.js";
import Meja from "../../models/resto/mejaModel.js";

export const getLaporanPesananResto = async (req, res) => {
    try {
        const laporan = await PesananResto.findAll({
            include: [
                { model: Pelanggan, as: "pelanggan" },
                { model: Petugas, as: "petugas" },
                { model: Meja, as: "meja" },
                { 
                    model: DetailPesananResto, 
                    as: "detailPesananResto",
                    include: [{ model: Menu, as: "menu" }]
                },
                { 
                    model: Pembayaran, 
                    as: "pembayarans", // ✅ Sesuai dengan alias di model PesananResto
                    include: [{ model: DetailPembayaran, as: "detailPembayaran" }] // ✅ Sesuai dengan alias di model Pembayaran
                }
            ],
            order: [["tanggalKehadiran", "DESC"]]
        });

        res.json({
            msg: "Laporan Pesanan Resto berhasil diambil",
            data: laporan
        });
    } catch (error) {
        res.status(500).json({ 
            msg: "Terjadi kesalahan saat mengambil laporan", 
            error: error.message 
        });
    }
};
// by id pesanan resto
export const getLaporanPesananRestoById = async (req, res) => {
    try {
        const { idPesananResto } = req.params;

        // Cek apakah idPesananResto dikirim atau tidak
        if (!idPesananResto) {
            return res.status(400).json({ msg: "ID Pesanan Resto wajib dikirim!" });
        }

        const laporan = await PesananResto.findOne({
            where: { idPesananResto },
            include: [
                { model: Pelanggan, as: "pelanggan" },
                { model: Petugas, as: "petugas" },
                { model: Meja, as: "meja" },
                { 
                    model: DetailPesananResto, 
                    as: "detailPesananResto",
                    include: [{ model: Menu, as: "menu" }]
                },
                { 
                    model: Pembayaran, 
                    as: "pembayarans",
                    include: [{ model: DetailPembayaran, as: "detailPembayaran" }]
                }
            ]
        });

        if (!laporan) {
            return res.status(404).json({
                msg: `Pesanan resto dengan ID ${idPesananResto} tidak ditemukan`
            });
        }

        res.json({
            msg: "Laporan Pesanan Resto berhasil diambil",
            data: laporan
        });
    } catch (error) {
        res.status(500).json({ 
            msg: "Terjadi kesalahan saat mengambil laporan", 
            error: error.message 
        });
    }
};

export const getLaporanMenuFavorit = async (req, res) => {
    try {
      const { startDate, endDate, kategoriMenu, jenisMenu } = req.query;
  
      const whereClause = {
        statusMakanan: "selesai",
      };
  
      if (startDate && endDate) {
        whereClause.createdAt = {
            [Op.between]: [new Date(startDate), new Date(endDate)],
          };
          
      }
  
      if (kategoriMenu) {
        whereClause["$menu.kategoriMenu$"] = kategoriMenu;
      }
  
      if (jenisMenu) {
        whereClause["$menu.jenisMenu$"] = jenisMenu;
      }
  
      const laporan = await DetailPesananResto.findAll({
        attributes: [
          "idMenu",
          [fn("SUM", col("jumlahItemPesan")), "totalDipesan"],
        ],
        include: [
          {
            model: Menu,
            as: "menu",
            attributes: ["namaMenu", "kategoriMenu", "jenisMenu"],
          },
        ],
        where: whereClause,
        group: ["idMenu", "menu.idMenu", "menu.namaMenu", "menu.kategoriMenu", "menu.jenisMenu"],
        order: [[literal("totalDipesan"), "DESC"]],
      });
  
      const result = laporan.map((item, index) => ({
        no: index + 1,
        namaMenu: item.menu.namaMenu,
        kategoriMenu: item.menu.kategoriMenu,
        jenisMenu: item.menu.jenisMenu,
        totalDipesan: parseInt(item.get("totalDipesan")),
      }));
  
      res.json(result);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Gagal mengambil laporan menu favorit" });
    }
  };
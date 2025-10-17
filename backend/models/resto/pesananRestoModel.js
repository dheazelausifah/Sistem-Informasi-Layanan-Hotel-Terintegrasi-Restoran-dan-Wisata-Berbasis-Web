import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import Pelanggan from "../umum/pelangganModel.js";
import Petugas from "../umum/petugasModel.js";
import Meja from "./mejaModel.js";

const { DataTypes } = Sequelize;

const PesananResto = db.define(
  "pesananResto",
  {
    idPesananResto: {
      type: DataTypes.STRING(25),
      primaryKey: true,
    },
    idPelanggan: {
      type: DataTypes.STRING(25),
      references: {
        model: Pelanggan,
        key: "idPelanggan",
      },
    },
    idPetugas: {
      type: DataTypes.STRING(25),
      references: {
        model: Petugas,
        key: "idPetugas",
      },
    },
    idMeja: {
      type: DataTypes.STRING(25),
      references: {
        model: Meja,
        key: "idMeja",
      },
    },
    jenisPesanan: {
      type: DataTypes.ENUM(
        "Dine in",
        "Take away",
        "Prasmanan",
        "layanan wisata (Take away)",
        "layanan wisata (Dine in)",
        "layanan hotel (Room service)",
        "layanan hotel (Dine in)"
      ),
      allowNull: false,
    },
    tanggalPesanResto: {
      type: DataTypes.DATE,

      allowNull: false,
    },
    tanggalKehadiran: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    jumlahPesan: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    totalBayar: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    statusPesananResto: {
      type: DataTypes.ENUM(
        "menunggu konfirmasi",
        "dijadwalkan",
        "menunggu",
        "sedang dibuat",
        "komplit",
        "diantar"
      ),
      defaultValue: "menunggu",
    },
  },
  {
    freezeTableName: true, // Prevents Sequelize from changing table name to plural
  }
);

// Relationships with other tables
PesananResto.belongsTo(Pelanggan, {
  foreignKey: "idPelanggan",
  as: "pelanggan",
});
PesananResto.belongsTo(Petugas, { foreignKey: "idPetugas", as: "petugas" });
PesananResto.belongsTo(Meja, { foreignKey: "idMeja", as: "meja" });

Pelanggan.hasMany(PesananResto, {
  foreignKey: "idPelanggan",
  as: "pesananResto",
});
Petugas.hasMany(PesananResto, { foreignKey: "idPetugas", as: "pesananResto" });
Meja.hasMany(PesananResto, { foreignKey: "idMeja", as: "pesananResto" });

export default PesananResto;

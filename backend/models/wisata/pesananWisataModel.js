import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import Pelanggan from "../umum/pelangganModel.js";
import Petugas from "../umum/petugasModel.js";

const { DataTypes } = Sequelize;

const PesananWisata = db.define(
  "pesananWisata",
  {
    idPesananWisata: {
      type: DataTypes.STRING(25),
      primaryKey: true,
      allowNull: false,
    },
    idPelanggan: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: Pelanggan,
        key: "idPelanggan",
      },
    },
    idPetugas: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: Petugas,
        key: "idPetugas",
      },
    },
    tanggalPesan: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    tanggalKunjungan: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    jamMulaiKunjungan: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    jamSelesaiKunjungan: {
      type: DataTypes.TIME,
      allowNull: false,
    },
    totalTiketKeseluruhan: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    totalBayar: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    jenisPesanan: {
      type: DataTypes.ENUM("loket", "reservasi", "hotel"),
      allowNull: false,
    },
  },
  {
    freezeTableName: true,
  }
);

// Definisikan relasi
PesananWisata.belongsTo(Pelanggan, { foreignKey: "idPelanggan", as: "pelanggan" });
PesananWisata.belongsTo(Petugas, { foreignKey: "idPetugas", as: "petugas" });

export default PesananWisata;

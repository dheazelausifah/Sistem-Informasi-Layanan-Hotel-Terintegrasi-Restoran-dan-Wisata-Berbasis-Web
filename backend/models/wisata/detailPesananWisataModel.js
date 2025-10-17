import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import PesananWisata from "./pesananWisataModel.js";
import Wisata from "./wisataModel.js";

const { DataTypes } = Sequelize;

const DetailPesananWisata = db.define(
  "detailPesananWisata",
  {
    idDetailPesanan: {
      type: DataTypes.STRING(25),
      primaryKey: true,
      allowNull: false,
    },
    idPesananWisata: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: PesananWisata,
        key: "idPesananWisata",
      },
    },
    idWisata: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: Wisata,
        key: "idWisata",  
      },
    },
    hargaPertiket: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    jumlahTiket: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    verifyTiket: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    tanggalVerifikasi: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    terakhirDiupdate: {
      type: DataTypes.DATE,
      allowNull: true,
    },    
    subtotalBayar: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
  },
  {
    freezeTableName: true, // Mencegah Sequelize mengubah nama tabel menjadi jamak
  }
);

// Definisikan relasi
DetailPesananWisata.belongsTo(PesananWisata, { foreignKey: "idPesananWisata", as: "pesananWisata" });
DetailPesananWisata.belongsTo(Wisata, { foreignKey: "idWisata", as: "wisata" });

PesananWisata.hasMany(DetailPesananWisata, { foreignKey: "idPesananWisata", as: "detailPesanan" });
Wisata.hasMany(DetailPesananWisata, { foreignKey: "idWisata", as: "detailWisata" });

export default DetailPesananWisata;

import { Sequelize } from "sequelize";
import db from "../../config/database.js";

const { DataTypes } = Sequelize;

const Wisata = db.define(
  "wisata",
  {
    idWisata: {
      type: DataTypes.STRING(25),
      primaryKey: true,
      allowNull: false,
    },
    namaWisata: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    jenisWisata: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    deskripsiWisata: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    hargaWisata: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    fotoWisata: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    statusKetersediaan: {
      type: DataTypes.ENUM("Tersedia", "Habis", "Nonaktif"),
      allowNull: false,
    },
    jumlahKetersediaan: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    freezeTableName: true, // Mencegah Sequelize mengubah nama tabel menjadi jamak
  }
);

export default Wisata;

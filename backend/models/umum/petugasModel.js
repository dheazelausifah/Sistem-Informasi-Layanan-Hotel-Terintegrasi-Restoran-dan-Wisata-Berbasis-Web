import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import HakAkses from "./hakAksesModel.js";  

const { DataTypes } = Sequelize;

const Petugas = db.define(
  "petugas",
  {
    idPetugas: {
      type: DataTypes.STRING(25),
      primaryKey: true,
    },
    idHakAkses: { 
      type: DataTypes.STRING(25),
      allowNull: true,
      references: {
        model: HakAkses,
        key: "idHakAkses",
      },
    },
    namaPetugas: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    nomorTelepon: {
      type: DataTypes.STRING(15),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: false, // Disarankan agar email wajib diisi
      unique: true,
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    refreshToken: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    jenisPetugas: {
      type: DataTypes.ENUM("hotel", "resto", "wisata"),
      allowNull: false,
    },
    statusPetugas: {
      type: DataTypes.ENUM("Aktif", "Nonaktif"),
      allowNull: false,
    },
  },
  {
    freezeTableName: true,
  }
);

//  Definisikan relasi setelah model dibuat
HakAkses.hasMany(Petugas, { foreignKey: "idHakAkses" });
Petugas.belongsTo(HakAkses, { foreignKey: "idHakAkses", as: "hakAkses" });

export default Petugas;

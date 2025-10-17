import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import HakAkses from "./hakAksesModel.js";

const { DataTypes } = Sequelize;

const Pelanggan = db.define("pelanggan", {
  idPelanggan: { 
    type: DataTypes.STRING(25),
    primaryKey: true,
    allowNull: false,
  },
  idHakAkses: { 
    type: DataTypes.STRING(25),
    allowNull: false,
    defaultValue: "HA01",
    references: {
      model: HakAkses,
      key: "idHakAkses", 
    },
  },
  namaPelanggan: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  nomorTelepon: {
    type: DataTypes.STRING(15),
    allowNull: true,
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: true,
    unique: true,
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: true,  // Bisa null jika belum diatur
  },
  refreshToken: {
    type: DataTypes.TEXT,
    allowNull: true,  // Bisa null jika belum login/token belum dibuat
  },
}, {
  freezeTableName: true,
  timestamps: false, // Tidak menggunakan createdAt & updatedAt
});

HakAkses.hasMany(Pelanggan, { foreignKey: "idHakAkses" });
Pelanggan.belongsTo(HakAkses, { foreignKey: "idHakAkses", as: "hakAkses" });

export default Pelanggan;  // Pastikan ada ekspor default

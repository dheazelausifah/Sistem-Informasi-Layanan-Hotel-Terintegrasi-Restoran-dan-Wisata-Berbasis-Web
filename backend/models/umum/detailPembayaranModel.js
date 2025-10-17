import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import Pembayaran from "./pembayaranModel.js";


const { DataTypes } = Sequelize;

const DetailPembayaran = db.define(
  "detailPembayaran",
  {
    idDetailPembayaran: {
      type: DataTypes.STRING(25),
      primaryKey: true,
    },
    idPembayaran: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: Pembayaran,
        key: "idPembayaran", // Changed to camelCase
      },
    },
    metodePembayaran: {
      type: DataTypes.ENUM("Cash", "QRIS", "TransferBank"),
      allowNull: true,
    },
    nominalBayar: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    statusBayar: {
      type: DataTypes.ENUM("lunas", "belum lunas"),
      allowNull: false,
      defaultValue: "belum lunas",
    },
  },
  {
    freezeTableName: true, // Prevents Sequelize from changing table name to plural
  }
);

// Relationships with Pembayaran
DetailPembayaran.belongsTo(Pembayaran, { foreignKey: "idPembayaran", as: "pembayaran" });
Pembayaran.hasMany(DetailPembayaran, { foreignKey: "idPembayaran", as: "detailPembayaran" });

export default DetailPembayaran;

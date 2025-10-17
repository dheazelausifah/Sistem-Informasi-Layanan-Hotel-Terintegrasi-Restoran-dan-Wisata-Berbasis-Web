import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import PesananResto from "./pesananRestoModel.js";
import Menu from "./menuModel.js";

const { DataTypes } = Sequelize;

const DetailPesananResto = db.define(
  "detailPesananResto",
  {
    idDetailPesanan: {
      type: DataTypes.STRING(25),
      primaryKey: true,
    },
    idPesananResto: {
      type: DataTypes.STRING(25),
      references: {
        model: PesananResto,
        key: "idPesananResto", 
      },
    },
    idMenu: {
      type: DataTypes.STRING(25),
      references: {
        model: Menu,
        key: "idMenu", 
      },
    },
    hargaPermenu: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    jumlahItemPesan: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    subtotalBayar: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    statusMakanan: {
      type: DataTypes.ENUM("menunggu", "di proses", "selesai"),
      defaultValue: "menunggu",
    },
    catatanPesanan: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    freezeTableName: true, // Prevents Sequelize from changing table name to plural
  }
);

// Relationships with other tables
DetailPesananResto.belongsTo(PesananResto, {
  foreignKey: "idPesananResto", as: "pesananResto"});

DetailPesananResto.belongsTo(Menu, { foreignKey: "idMenu", as: "menu" });

PesananResto.hasMany(DetailPesananResto, { foreignKey: "idPesananResto", as: "detailPesananResto" });

Menu.hasMany(DetailPesananResto, { foreignKey: "idMenu", as: "detailMenu" });

export default DetailPesananResto;

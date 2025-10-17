import { Sequelize } from "sequelize";
import db from "../../config/database.js";

const { DataTypes } = Sequelize;

const Menu = db.define(
  "menu",
  {
    idMenu: {
      type: DataTypes.STRING(25),
      primaryKey: true,
    },
    namaMenu: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    kategoriMenu: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    jenisMenu: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    hargaMenu: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    deskripsiMenu: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    statusKetersediaan: {
      type: DataTypes.ENUM("tersedia", "habis", "nonaktif"),
      allowNull: false,
    },
    fotoMenu: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
  },
  {
    freezeTableName: true, // Prevents Sequelize from changing table name to plural
  }
);

export default Menu;

import { Sequelize } from "sequelize";
import db from "../../config/database.js";

const { DataTypes } = Sequelize;

const Meja = db.define(
  "meja",
  {
    idMeja: {
      type: DataTypes.STRING(25),
      primaryKey: true,
    },
    nomorMeja: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    statusMeja: {
      type: DataTypes.ENUM("tersedia", "terpakai", "nonaktif"),
      allowNull: false,
    },
  },
  {
    freezeTableName: true, // Mencegah Sequelize mengubah nama tabel menjadi jamak
  }
);

export default Meja;

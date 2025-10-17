import { DataTypes } from "sequelize";
import db from "../../config/database.js";

const Pemesan = db.define(
  "pemesan",
  {
    idPemesan: {
      type: DataTypes.STRING(25),
      primaryKey: true,
      allowNull: false,
    },
    namaPemesan: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    nomorTelepon: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    freezeTableName: true,
    timestamps: false,
  }
);

export default Pemesan;

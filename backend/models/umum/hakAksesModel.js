import { Sequelize } from "sequelize";
import db from "../../config/database.js";

const { DataTypes } = Sequelize;

const HakAkses = db.define(
  "hakAkses", 
  {
    idHakAkses: { 
      type: DataTypes.STRING(25),
      primaryKey: true,
    },
    role: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
  },
  {
    freezeTableName: true, 
  }
);

export default HakAkses;

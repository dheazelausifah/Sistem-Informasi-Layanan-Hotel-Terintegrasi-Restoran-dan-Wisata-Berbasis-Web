import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import Kamar from "./kamarModel.js";
import Booking from "./bookingModel.js";

const { DataTypes } = Sequelize;

const Checkin = db.define(
  "Checkin",
  {
    idCheckin: {
      type: DataTypes.STRING(25),
      primaryKey: true,
      allowNull: false,
    },
    idKamar: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: Kamar,
        key: "idKamar",
      },
    },
    idBooking: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: Booking,
        key: "idBooking",
      },
    },
    jenisId: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  },
  {
    freezeTableName: true,
  }
);

Checkin.belongsTo(Kamar, { foreignKey: "idKamar", as: "kamar" });
Checkin.belongsTo(Booking, { foreignKey: "idBooking", as: "booking" });

Kamar.hasMany(Checkin, { foreignKey: "idKamar", as: "checkIns" });
Booking.hasMany(Checkin, { foreignKey: "idBooking", as: "checkIns" });

export default Checkin;

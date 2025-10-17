import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import Booking from "./bookingModel.js";
import TypeKamar from "./typeKamarModel.js";

const { DataTypes } = Sequelize;

const DetailBooking = db.define(
  "detailBooking",
  {
    idDetailBooking: {
      type: DataTypes.STRING(25),
      primaryKey: true,
      allowNull: false,
    },
    idBooking: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: Booking,
        key: "idBooking",
      },
    },
    idTypeKamar: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: TypeKamar,
        key: "idTypeKamar",
      },
    },
    jumlahPesanKamar: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    hargaPerUnitKamar: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
  },
  {
    freezeTableName: true, // Mencegah Sequelize mengubah nama tabel menjadi jamak
  }
);

// Definisikan relasi
DetailBooking.belongsTo(Booking, { foreignKey: "idBooking", as: "booking" });
DetailBooking.belongsTo(TypeKamar, { foreignKey: "idTypeKamar", as: "typeKamar" });


Booking.hasMany(DetailBooking, { foreignKey: "idBooking", as: "detailBooking" });

TypeKamar.hasMany(DetailBooking, { foreignKey: "idTypeKamar", as: "detailBooking" });

export default DetailBooking;

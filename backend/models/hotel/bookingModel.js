import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import Pelanggan from "../umum/pelangganModel.js";
import Petugas from "../umum/petugasModel.js";
import Pemesan from "../hotel/pemesananModel.js"


const { DataTypes } = Sequelize;

const Booking = db.define(
  "booking",
  {
    idBooking: {
      type: DataTypes.STRING(25),
      primaryKey: true,
      allowNull: false,
    },
    idPelanggan: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: Pelanggan,
        key: "idPelanggan",
      },
    },
    idPetugas: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: Petugas,
        key: "idPetugas",
      },
    },
    tanggalBooking: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    tanggalCheckin: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    tanggalCheckout: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    jumlahTamu: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    asalBooking: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    totalBayar: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    statusBooking: {
      type: DataTypes.STRING(25),
      allowNull: true,

    },
    idPemesan: {
      type: DataTypes.STRING(25),
      allowNull: true,
    },
  },
  {
    freezeTableName: true, // Mencegah Sequelize mengubah nama tabel menjadi jamak
  }
);

// Definisikan relasi setelah semua model didefinisikan
Booking.belongsTo(Pelanggan, { foreignKey: "idPelanggan", as: "pelanggan" });
Booking.belongsTo(Petugas, { foreignKey: "idPetugas", as: "petugas" });

Pelanggan.hasMany(Booking, { foreignKey: "idPelanggan", as: "bookings" });

Petugas.hasMany(Booking, { foreignKey: "idPetugas", as: "bookings" });
Pemesan.hasMany(Booking, { foreignKey: "idPemesan", as: "bookings" });

export default Booking;

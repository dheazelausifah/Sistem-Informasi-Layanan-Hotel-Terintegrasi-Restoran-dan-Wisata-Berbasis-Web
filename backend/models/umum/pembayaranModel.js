import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import PesananWisata from "../wisata/pesananWisataModel.js";
import Booking from "../hotel/bookingModel.js";
import PesananResto from "../resto/pesananRestoModel.js";

const { DataTypes } = Sequelize;

const Pembayaran = db.define(
  "pembayaran",
  {
    idPembayaran: {
      type: DataTypes.STRING(50),
      primaryKey: true,
    },
    idPesananWisata: {
      type: DataTypes.STRING(25),
      allowNull: true,
      references: {
        model: PesananWisata,
        key: "idPesananWisata", 
      },
    },
    idBooking: {
      type: DataTypes.STRING(25),
      allowNull: true,
      references: {
        model: Booking,
        key: "idBooking", 
      },
    },
    idPesananResto: {
      type: DataTypes.STRING(25),
      allowNull: true,
      references: {
        model: PesananResto,
        key: "idPesananResto", 
      },
    },
    jenisTransaksi: {
      type: DataTypes.ENUM("wisata", "hotel", "resto", "layanan tambahan"),
      allowNull: false,
    },
    tanggalPembayaran: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    jenisPembayaran: {
      type: DataTypes.ENUM("penuh", "DP"),
      allowNull: true,
    },
    totalTagihan: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    sisaBayar: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    statusPembayaran: {
      type: DataTypes.ENUM("pending", "selesai", "dibatalkan"),
      defaultValue: "pending",
    },
  },
  {
    freezeTableName: true, 
  }
);

// Relationships with other tables
Pembayaran.belongsTo(PesananWisata, { foreignKey: "idPesananWisata", as: "pesananWisata" });
Pembayaran.belongsTo(Booking, { foreignKey: "idBooking", as: "booking" });
Pembayaran.belongsTo(PesananResto, { foreignKey: "idPesananResto", as: "pesananResto" });

PesananWisata.hasMany(Pembayaran, { foreignKey: "idPesananWisata" });
Booking.hasMany(Pembayaran, { foreignKey: "idBooking" });
PesananResto.hasMany(Pembayaran, { foreignKey: "idPesananResto" });



export default Pembayaran;

import { Sequelize } from "sequelize";
import db from "../../config/database.js";

const { DataTypes } = Sequelize;

const TypeKamar = db.define(
  "typeKamar",
  {
    idTypeKamar: {
      type: DataTypes.STRING(25),
      primaryKey: true,
      allowNull: false,
    },
    namaTypeKamar: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    imageTypeKamar: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    fasilitasKamar: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    hargaKamar: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    kapasitasKamar: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    jumlahKamarTersedia: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    freezeTableName: true, // Mencegah Sequelize mengubah nama tabel menjadi jamak
    timestamps: false, // Tidak membutuhkan createdAt dan updatedAt
  }
);

export default TypeKamar;

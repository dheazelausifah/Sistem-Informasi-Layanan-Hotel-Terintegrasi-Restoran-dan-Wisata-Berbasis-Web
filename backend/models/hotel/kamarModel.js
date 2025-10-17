import { Sequelize } from "sequelize";
import db from "../../config/database.js";
import TypeKamar from "./typeKamarModel.js"; // Menghubungkan dengan model TypeKamar

const { DataTypes } = Sequelize;

const Kamar = db.define(
  "kamar",
  {
    idKamar: {
      type: DataTypes.STRING(25),
      primaryKey: true,
      allowNull: false,
    },
    idTypeKamar: {
      type: DataTypes.STRING(25),
      allowNull: false,
      references: {
        model: TypeKamar, // ✅ Gunakan objek model, bukan string nama tabel
        key: "idTypeKamar",
      },
    },
    nomorKamar: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    statusKamar: {
      type: DataTypes.ENUM("tersedia", "tidak tersedia", "nonaktif"),
      allowNull: false,
    },
  },
  {
    freezeTableName: true, // Mencegah Sequelize mengubah nama tabel menjadi jamak
    timestamps: true, // Menyediakan createdAt dan updatedAt
  }
);

// Definisikan relasi
Kamar.belongsTo(TypeKamar, { foreignKey: "idTypeKamar", as: "typeKamar" });
TypeKamar.hasMany(Kamar, { foreignKey: "idTypeKamar", as: "kamar" });

export default Kamar;

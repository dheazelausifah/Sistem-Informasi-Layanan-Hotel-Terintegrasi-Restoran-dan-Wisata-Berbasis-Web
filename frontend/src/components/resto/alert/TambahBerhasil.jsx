import React from "react";
import { FaCheckCircle } from "react-icons/fa"; // Import ikon centang dari react-icons

const TambahBerhasil = ({ onClose }) => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-8 rounded-lg shadow-lg w-96 text-center">
        <FaCheckCircle className="text-green-500 text-6xl mx-auto mb-4" /> {/* Ikon centang */}
        <h2 className="text-xl font-bold mb-2 text-gray-800">Berhasil!</h2>
        <p className="text-gray-600">Tambah Data Berhasil!</p>
        <button
          onClick={onClose}
          className="mt-4 bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition"
        >
          OKE
        </button>
      </div>
    </div>
  );
};

export default TambahBerhasil;

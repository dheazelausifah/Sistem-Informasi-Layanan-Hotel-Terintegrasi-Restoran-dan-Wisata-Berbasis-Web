import React from "react";
import { MdError } from "react-icons/md"; // Import ikon error

const GagalAlert = ({ message, onClose }) => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-900 bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded-lg shadow-lg flex flex-col items-center">
        <MdError className="text-red-600 text-5xl mb-2" /> {/* Ikon error */}
        <h2 className="text-red-600 text-lg font-bold mb-2">Operasi Gagal</h2>
        <p className="text-gray-700 text-center">{message}</p>
        <div className="mt-4 flex justify-end">
          <button 
            onClick={onClose} 
            className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 flex items-center"
          >
             Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

export default GagalAlert;

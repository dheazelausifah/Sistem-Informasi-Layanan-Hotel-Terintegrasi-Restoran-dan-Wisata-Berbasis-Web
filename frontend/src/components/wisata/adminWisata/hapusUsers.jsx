import React from "react";

const HapusUsers = ({ user, onClose }) => {
  const handleDelete = async () => {
    try {
      await fetch(`${process.env.REACT_APP_API_URL}/delete/${user.idPetugas}`, {
        method: "DELETE",
      });
      window.location.reload();
    } catch (error) {
      console.error("Error deleting user:", error);
      alert("Terjadi kesalahan saat menghapus user");
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-900 bg-opacity-50">
      <div className="bg-white p-6 rounded-lg shadow-lg w-[400px] border border-gray-300">
        <h2 className="text-xl font-semibold text-red-500 mb-4">
          Konfirmasi Hapus
        </h2>
        <p className="text-gray-700 mb-4">
          Apakah Anda yakin ingin menghapus pengguna "{user.namaPetugas}"?
        </p>
        <div className="flex justify-between mt-4">
          <button
            onClick={onClose}
            className="bg-gray-500 text-white px-4 py-2 rounded text-sm"
          >
            BATAL
          </button>
          <button
            onClick={handleDelete}
            className="bg-red-500 text-white px-4 py-2 rounded text-sm"
          >
            HAPUS
          </button>
        </div>
      </div>
    </div>
  );
};

export default HapusUsers;

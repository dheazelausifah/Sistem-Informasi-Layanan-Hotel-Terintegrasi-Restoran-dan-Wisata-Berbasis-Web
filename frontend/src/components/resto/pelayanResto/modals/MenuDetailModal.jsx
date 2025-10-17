import React, { useState, useEffect } from "react";

const MenuDetailModal = ({ menu, onClose, onAddToOrder }) => {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [total, setTotal] = useState(menu.hargaMenu);

  useEffect(() => {
    setTotal(quantity * menu.hargaMenu);
  }, [quantity, menu.hargaMenu]);

  const handleAddToOrder = () => {
    if (quantity < 1) {
      alert("Jumlah minimal 1");
      return;
    }
    onAddToOrder(menu, quantity, notes);
    onClose();
  };

  const formatRupiah = (value) =>
    `Rp ${Number(value)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-2xl mx-4 overflow-hidden shadow-lg animate-fadeIn">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-lg font-bold">{menu.namaMenu}</h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-red-600"
          >
            ✕
          </button>
        </div>

        {/* Body: Grid 2 Kolom */}
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Kiri: Gambar dan Deskripsi */}
          <div>
            <img
              src={`${process.env.REACT_APP_API_URL}${menu.fotoMenu}`}
              alt={menu.namaMenu}
              className="w-full h-48 object-cover rounded-lg mb-2"
            />
            <p className="text-gray-700 text-sm">{menu.deskripsiMenu}</p>
          </div>

          {/* Kanan: Detail & Input */}
          <div className="flex flex-col gap-3">
            <div className="text-sm text-gray-600">
              Harga:{" "}
              <span className="font-semibold text-green-600">
                {formatRupiah(menu.hargaMenu)}
              </span>
            </div>
            <div className="text-sm text-gray-600">
              Kategori: {menu.kategoriMenu}
            </div>
            <div className="text-sm text-gray-600">Jenis: {menu.jenisMenu}</div>

            <div className="flex items-center gap-2">
              <label className="text-sm">Jumlah:</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value))}
                className="w-16 px-2 py-1 border rounded text-center"
              />
            </div>

            <div>
              <label className="text-sm block mb-1">Catatan:</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-2 border rounded text-sm"
                rows={2}
                placeholder="Contoh: tanpa sambal"
              />
            </div>

            <div className="mt-2 font-semibold text-sm text-gray-700">
              Total:{" "}
              <span className="text-green-700">{formatRupiah(total)}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 p-4 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded bg-gray-300 hover:bg-gray-400 text-sm"
          >
            Tutup
          </button>
          <button
            onClick={handleAddToOrder}
            className="px-4 py-2 rounded bg-green-600 text-white hover:bg-green-700 text-sm"
          >
            Pilih
          </button>
        </div>
      </div>
    </div>
  );
};

export default MenuDetailModal;

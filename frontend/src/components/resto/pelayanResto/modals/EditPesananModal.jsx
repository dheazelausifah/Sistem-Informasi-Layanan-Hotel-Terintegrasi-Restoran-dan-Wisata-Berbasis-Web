import React, { useState, useEffect } from "react";

const EditPesananModal = ({ item, onClose, onSave }) => {
  const [jumlahItemPesan, setJumlahItemPesan] = useState(
    item.jumlahItemPesan || 1
  );
  const [catatanPesanan, setCatatanPesanan] = useState(
    item.catatanPesanan || ""
  );

  useEffect(() => {
    setJumlahItemPesan(item.jumlahItemPesan || 1);
    setCatatanPesanan(item.catatanPesanan || "");
  }, [item]);
  const handleSave = () => {
    if (jumlahItemPesan < 1) {
      alert("Jumlah minimal 1");
      return;
    }

    const updatedItem = {
      ...item,
      jumlahItemPesan,
      catatanPesanan,
    };

    onSave(updatedItem);
  };
  const formatRupiah = (value) =>
    `Rp ${Number(value)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-40 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-lg font-semibold">Edit Pesanan</h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-red-600"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          <div className="flex items-center gap-4">
            <img
              src={`${process.env.REACT_APP_API_URL}${item.fotoMenu}`}
              alt={item.namaMenu}
              className="w-20 h-20 object-cover rounded"
            />
            <div>
              <h3 className="font-bold">{item.namaMenu}</h3>
              <p className="text-sm text-gray-500">
                {formatRupiah(item.hargaMenu)}
              </p>
            </div>
          </div>

          <div className="flex flex-col">
            <label className="text-sm mb-1">Jumlah</label>
            <input
              type="number"
              min="1"
              value={jumlahItemPesan}
              onChange={(e) => setJumlahItemPesan(Number(e.target.value))}
              className="border px-3 py-2 rounded"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-sm mb-1">Catatan</label>
            <textarea
              value={catatanPesanan}
              onChange={(e) => setCatatanPesanan(e.target.value)}
              rows="3"
              className="border px-3 py-2 rounded resize-none"
              placeholder="Contoh: Tanpa pedas"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end p-4 border-t gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm bg-gray-300 hover:bg-gray-400 rounded"
          >
            Batal
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded"
          >
            Simpan
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditPesananModal;

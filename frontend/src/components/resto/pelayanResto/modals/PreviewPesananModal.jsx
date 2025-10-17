import React from "react";

const PreviewPesananModal = ({ pesanan, onClose }) => {
  const namaPemesan =
    pesanan.dataPelanggan?.namaPelanggan || pesanan.namaPemesan;
  const totalQty = pesanan.items.reduce(
    (sum, item) => sum + (parseInt(item.jumlahItemPesan) || 0),
    0
  );
  const subtotal = pesanan.items.reduce(
    (sum, item) =>
      sum +
      (parseInt(item.jumlahItemPesan) || 0) * (parseInt(item.hargaMenu) || 0),
    0
  );

  const formatRupiah = (value) =>
    `Rp ${Number(value)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center">
      <div className="bg-white w-full max-w-2xl rounded-lg shadow-xl overflow-hidden mx-4">
        <div className="flex justify-between items-center p-4 border-b">
          <h2 className="text-lg font-bold">Preview Pesanan</h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-red-600 text-xl font-bold"
          >
            ✕
          </button>
        </div>

        <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            {/* KIRI */}
            <div className="space-y-4">
              <div className="flex flex-col">
                <label className="text-gray-500 mb-1">ID Pesanan</label>
                <div className="border rounded px-3 py-2 bg-gray-100 text-gray-800">
                  {pesanan.id}
                </div>
              </div>

              {namaPemesan && (
                <div className="flex flex-col">
                  <label className="text-gray-500 mb-1">Nama Pemesan</label>
                  <div className="border rounded px-3 py-2 bg-gray-100 text-gray-800">
                    {namaPemesan}
                  </div>
                </div>
              )}
            </div>

            {/* KANAN */}
            <div className="space-y-4">
              {pesanan.orderType && (
                <div className="flex flex-col">
                  <label className="text-gray-500 mb-1">Jenis Pesanan</label>
                  <div className="border rounded px-3 py-2 bg-gray-100 text-gray-800">
                    {pesanan.orderType}
                  </div>
                </div>
              )}

              {pesanan.orderType === "Dine in" && pesanan.meja?.length > 0 && (
                <div className="flex flex-col">
                  <label className="text-gray-500 mb-1">Nomor Meja</label>
                  <div className="border rounded px-3 py-2 bg-gray-100 text-gray-800">
                    {pesanan.meja.map((m) => m.nomorMeja || m).join(", ")}
                  </div>
                </div>
              )}

              {pesanan.orderType === "Prasmanan" && (
                <div className="flex flex-col">
                  <label className="text-gray-500 mb-1">Nomor Telepon</label>
                  <div className="border rounded px-3 py-2 bg-gray-100 text-gray-800">
                    {pesanan.dataPelanggan?.nomorTelepon || "-"}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-md font-semibold mb-2">Daftar Menu</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border rounded">
                <thead className="bg-gray-100 text-gray-700">
                  <tr>
                    <th className="p-2 border">Foto</th>
                    <th className="p-2 border text-left">Nama Menu</th>
                    <th className="p-2 border">Harga</th>
                    <th className="p-2 border">Jumlah</th>
                    <th className="p-2 border text-left">Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {pesanan.items.map((item, index) => (
                    <tr key={index} className="border-t">
                      <td className="p-2 border text-center">
                        <img
                          src={`${process.env.REACT_APP_API_URL}${item.fotoMenu}`}
                          alt={item.namaMenu}
                          className="w-14 h-14 object-cover rounded mx-auto"
                        />
                      </td>
                      <td className="p-2 border">{item.namaMenu}</td>
                      <td className="p-2 border text-center">
                        {formatRupiah(item.hargaMenu)}
                      </td>
                      <td className="p-2 border text-center">
                        {item.jumlahItemPesan}
                      </td>
                      <td className="p-2 border">
                        {item.catatanPesanan || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex justify-end gap-6 text-sm">
              <div>
                <strong>Total Qty:</strong> {totalQty}
              </div>
              <div>
                <strong>Subtotal:</strong> {formatRupiah(subtotal)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end p-4 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 hover:bg-gray-400 rounded text-sm"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

export default PreviewPesananModal;

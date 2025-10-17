import React, { useState, useEffect } from "react";

const FilterMenuFav = ({
  startDate,
  endDate,
  kategoriMenu,
  jenisMenu,
  onClose,
  onReset,
  onApply,
}) => {
  const [tempStartDate, setTempStartDate] = useState(startDate || "");
  const [tempEndDate, setTempEndDate] = useState(endDate || "");
  const [tempKategoriMenu, setTempKategoriMenu] = useState(kategoriMenu || "all");
  const [tempJenisMenu, setTempJenisMenu] = useState(jenisMenu || "all");

  useEffect(() => {
    setTempStartDate(startDate || "");
    setTempEndDate(endDate || "");
    setTempKategoriMenu(kategoriMenu || "all");
    setTempJenisMenu(jenisMenu || "all");
  }, [startDate, endDate, kategoriMenu, jenisMenu]);

  const handleApply = () => {
    onApply({
      startDate: tempStartDate,
      endDate: tempEndDate,
      kategoriMenu: tempKategoriMenu === "all" ? "" : tempKategoriMenu,
      jenisMenu: tempJenisMenu === "all" ? "" : tempJenisMenu,
    });
    onClose();
  };

  const handleReset = () => {
    setTempStartDate("");
    setTempEndDate("");
    setTempKategoriMenu("all");
    setTempJenisMenu("all");
    onReset();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-lg w-[90%] max-w-md">
        <h2 className="text-lg font-semibold mb-4">Filter Laporan Menu</h2>
        <div className="flex flex-col gap-3">
          <label className="text-sm font-medium text-gray-600">Tanggal Mulai</label>
          <input
            type="date"
            className="border px-3 py-2 rounded"
            value={tempStartDate}
            onChange={(e) => setTempStartDate(e.target.value)}
          />
          <label className="text-sm font-medium text-gray-600">Tanggal Akhir</label>
          <input
            type="date"
            className="border px-3 py-2 rounded"
            value={tempEndDate}
            onChange={(e) => setTempEndDate(e.target.value)}
          />
          <label className="text-sm font-medium text-gray-600">Kategori Menu</label>
          <select
            value={tempKategoriMenu}
            onChange={(e) => setTempKategoriMenu(e.target.value)}
            className="border px-3 py-2 rounded"
          >
            <option value="all">Semua Kategori</option>
            <option value="Reguler">Reguler</option>
            <option value="Paket">Paket</option>
          </select>
          <label className="text-sm font-medium text-gray-600">Jenis Menu</label>
          <select
            value={tempJenisMenu}
            onChange={(e) => setTempJenisMenu(e.target.value)}
            className="border px-3 py-2 rounded"
          >
            <option value="all">Semua Jenis</option>
            <option value="Makanan">Makanan</option>
            <option value="Minuman">Minuman</option>
          </select>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button
            onClick={onClose}
            className="bg-gray-200 text-gray-800 px-4 py-2 rounded"
          >
            Batal
          </button>
          <button
            onClick={handleReset}
            className="bg-yellow-500 text-white px-4 py-2 rounded"
          >
            Reset
          </button>
          <button
            onClick={handleApply}
            className="bg-blue-500 text-white px-4 py-2 rounded"
          >
            Terapkan
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterMenuFav;
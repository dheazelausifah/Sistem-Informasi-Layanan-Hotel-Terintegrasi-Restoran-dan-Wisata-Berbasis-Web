import React, { useState, useEffect } from "react";
import axios from "axios";

const JenisPesananChart = () => {
  const [data, setData] = useState({ loket: 0, reservasi: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("mingguan");
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [bulan, setBulan] = useState(new Date().getMonth() + 1);
  const [minggu, setMinggu] = useState(1);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/dashboard/wisata/chartJenisPesanan`,
        {
          params: { filter, tahun, bulan, minggu },
        }
      );
      console.log("Response data dari backend:", response.data);
      setData({
        loket: response.data.loket || 0,
        reservasi: response.data.reservasi || 0,
      });
    } catch (err) {
      setError("Gagal mengambil data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filter, tahun, bulan, minggu]);

  const totalPesanan = data.loket + data.reservasi;
  const loketPercentage =
    totalPesanan > 0 ? (data.loket / totalPesanan) * 100 : 0;
  const reservasiPercentage =
    totalPesanan > 0 ? (data.reservasi / totalPesanan) * 100 : 0;

  return (
    <div className="bg-white p-9 rounded-lg shadow-md max-w-4xl h-full">
      <h3 className="text-lg font-semibold text-center mb-3 text-gray-700">
        Jenis Pesanan
      </h3>

      {/* Filter Utama */}
      <div className="mb-3">
        <p className="text-xs font-semibold text-gray-600 mb-1">
          Pilihan Periode
        </p>
        <div className="flex justify-center gap-1 bg-gray-100 p-1 rounded-md">
          {["mingguan", "bulanan", "tahunan"].map((opt) => (
            <button
              key={opt}
              className={`px-2 py-1 text-xs rounded-md font-medium ${
                filter === opt
                  ? "bg-blue-500 text-white"
                  : "bg-gray-200 text-gray-700"
              }`}
              onClick={() => setFilter(opt)}
            >
              {opt.charAt(0).toUpperCase() + opt.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Tambahan */}
      <div className="flex flex-wrap gap-2 justify-center p-2 bg-gray-50 rounded-md border border-gray-200">
        <select
          className="p-1 border rounded-md text-xs"
          value={tahun}
          onChange={(e) => setTahun(Number(e.target.value))}
        >
          {[...Array(5)].map((_, i) => (
            <option key={i} value={tahun - i}>
              {tahun - i}
            </option>
          ))}
        </select>
        {filter !== "tahunan" && (
          <select
            className="p-1 border rounded-md text-xs"
            value={bulan}
            onChange={(e) => setBulan(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={i + 1}>{`Bulan ${i + 1}`}</option>
            ))}
          </select>
        )}
        {filter === "mingguan" && (
          <select
            className="p-1 border rounded-md text-xs"
            value={minggu}
            onChange={(e) => setMinggu(Number(e.target.value))}
          >
            {Array.from({ length: 4 }, (_, i) => (
              <option key={i} value={i + 1}>{`Minggu ${i + 1}`}</option>
            ))}
          </select>
        )}
      </div>

      {/* Diagram Persentase */}
      <div className="mt-3 flex-grow">
        <div className="flex items-center mb-1">
          <span className="w-3 h-3 rounded-full inline-block mr-1 bg-green-500"></span>
          <span className="text-xs font-medium text-gray-700">
            Loket ({loketPercentage.toFixed(2)}%)
          </span>
        </div>
        <div className="w-full h-3 bg-gray-200 rounded-md overflow-hidden mb-2">
          <div
            className="h-full bg-green-500"
            style={{ width: `${loketPercentage}%` }}
          ></div>
        </div>
        <div className="flex items-center mb-1">
          <span className="w-3 h-3 rounded-full inline-block mr-1 bg-orange-400"></span>
          <span className="text-xs font-medium text-gray-700">
            Reservasi ({reservasiPercentage.toFixed(2)}%)
          </span>
        </div>
        <div className="w-full h-3 bg-gray-200 rounded-md overflow-hidden">
          <div
            className="h-full bg-orange-400"
            style={{ width: `${reservasiPercentage}%` }}
          ></div>
        </div>
      </div>

      {/* Legenda */}
      <div className="mt-4 text-xs text-gray-600 text-center">
        <p>
          <span className="inline-block w-3 h-3 bg-green-500 rounded-full mr-1"></span>
          Loket: Tiket dibeli langsung di tempat
        </p>
        <p>
          <span className="inline-block w-3 h-3 bg-orange-400 rounded-full mr-1"></span>
          Reservasi: Tiket dipesan sebelumnya
        </p>
      </div>

      {error && (
        <p className="text-red-500 text-center text-xs mt-2">{error}</p>
      )}
    </div>
  );
};

export default JenisPesananChart;

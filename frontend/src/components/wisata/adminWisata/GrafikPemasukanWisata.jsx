import React, { useState, useEffect } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
} from "chart.js";
import axios from "axios"; // Make sure axios is installed

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend
);

const GrafikPemasukanWisata = () => {
  const [filter, setFilter] = useState("mingguan");
  const [bulan, setBulan] = useState(new Date().getMonth() + 1); // Current month
  const [tahun, setTahun] = useState(new Date().getFullYear()); // Current year
  const [minggu, setMinggu] = useState(1);
  const [chartData, setChartData] = useState({ labels: [], datasets: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Nama bulan
  const monthNames = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const years = [2022, 2023, 2024, 2025];

  // Format angka ke format Rupiah
  const formatRupiah = (angka) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(angka);
  };

  // Fetch data dari API
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/dashboard/wisata/grafikPemasukan`,
        {
          params: {
            filter,
            minggu,
            bulan,
            tahun,
          },
        }
      );

      if (response.data && response.data.pemasukanData) {
        formatChartData(response.data.pemasukanData);
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      setError("Gagal memuat data grafik. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  // Format data untuk chart
  const formatChartData = (rawData) => {
    let labels = [];
    let values = [];

    if (filter === "mingguan") {
      // Mapping English day names to Indonesian abbreviations
      const dayMapping = {
        Monday: "Sen",
        Tuesday: "Sel",
        Wednesday: "Rab",
        Thursday: "Kam",
        Friday: "Jum",
        Saturday: "Sab",
        Sunday: "Min",
      };

      // Sort days in correct order (Monday to Sunday)
      const sortedData = rawData.sort((a, b) => {
        const days = [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ];
        return days.indexOf(a.hari) - days.indexOf(b.hari);
      });

      labels = sortedData.map((item) => dayMapping[item.hari]);
      values = sortedData.map((item) => item.totalPemasukan || 0);
    } else if (filter === "bulanan") {
      // Pastikan data tidak kosong dan memiliki minggu
      if (rawData.length === 0) {
        labels = ["Minggu 1", "Minggu 2", "Minggu 3", "Minggu 4"];
        values = [0, 0, 0, 0]; // Set default 0 jika tidak ada data
      } else {
        labels = rawData.map((item) => `Minggu ${item.minggu}`);
        values = rawData.map((item) => item.totalPemasukan || 0);
      }
    } else if (filter === "tahunan") {
      // Mapping bulan dari angka ke nama bulan Indonesia
      const monthMapping = [
        "Januari",
        "Februari",
        "Maret",
        "April",
        "Mei",
        "Juni",
        "Juli",
        "Agustus",
        "September",
        "Oktober",
        "November",
        "Desember",
      ];

      // Pastikan data diurutkan berdasarkan bulanIndex
      const sortedData = rawData.sort((a, b) => a.bulanIndex - b.bulanIndex);

      // Jika tidak ada data, buat default bulan dengan nilai 0
      if (rawData.length === 0) {
        labels = monthMapping;
        values = new Array(12).fill(0);
      } else {
        labels = sortedData.map((item) => monthMapping[item.bulanIndex - 1]);
        values = sortedData.map((item) => item.totalPemasukan || 0);
      }
    }

    setChartData({
      labels: labels,
      datasets: [
        {
          label: "Pemasukan (IDR)",
          data: values,
          backgroundColor: "rgba(219, 39, 119, 0.6)",
          borderColor: "rgba(219, 39, 119, 1)",
          type: "bar",
        },
        {
          label: "Tren Pemasukan",
          data: values,
          borderColor: "rgba(219, 39, 119, 1)",
          backgroundColor: "rgba(219, 39, 119, 0.2)",
          pointBorderColor: "rgba(219, 39, 119, 1)",
          pointBackgroundColor: "#fff",
          type: "line",
          fill: false,
        },
      ],
    });
  };

  // Fetch data whenever filters change
  useEffect(() => {
    fetchData();
  }, [filter, bulan, tahun, minggu]);

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    height: 300,
    plugins: {
      tooltip: {
        callbacks: {
          label: function (context) {
            return `Pemasukan: ${formatRupiah(context.raw)}`;
          },
        },
      },
    },
    scales: {
      y: {
        ticks: {
          callback: function (value) {
            if (value >= 1000000) return (value / 1000000).toFixed(1) + " Jt";
            else if (value >= 1000) return (value / 1000).toFixed(0) + " Rb";
            return value;
          },
        },
      },
    },
  };

  return (
    <div className=" bg-white p-4 rounded-lg shadow-md max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-3">
        <h2 className="text-base font-bold text-gray-800">
          Grafik Pemasukan Wisata
        </h2>
        <div className="flex space-x-1">
          {["mingguan", "bulanan", "tahunan"].map((item) => (
            <button
              key={item}
              className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                filter === item
                  ? "bg-pink-600 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
              onClick={() => setFilter(item)}
            >
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Filter */}
      <div className="mb-4 bg-gray-50 p-3 rounded-lg flex flex-wrap gap-3 items-center">
        {filter === "mingguan" && (
          <>
            <div className="flex items-center">
              <label className="mr-2 text-xs font-medium text-gray-600">
                Bulan:
              </label>
              <select
                className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
                value={bulan}
                onChange={(e) => setBulan(Number(e.target.value))}
              >
                {monthNames.map((month, index) => (
                  <option key={index + 1} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center">
              <label className="mr-2 text-xs font-medium text-gray-600">
                Tahun:
              </label>
              <select
                className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
                value={tahun}
                onChange={(e) => setTahun(Number(e.target.value))}
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center">
              <label className="mr-2 text-xs font-medium text-gray-600">
                Minggu:
              </label>
              <select
                className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
                value={minggu}
                onChange={(e) => setMinggu(Number(e.target.value))}
              >
                {[1, 2, 3, 4].map((week) => (
                  <option key={week} value={week}>
                    Minggu {week}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        {filter === "bulanan" && (
          <>
            <div className="flex items-center">
              <label className="mr-2 text-xs font-medium text-gray-600">
                Bulan:
              </label>
              <select
                className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
                value={bulan}
                onChange={(e) => setBulan(Number(e.target.value))}
              >
                {monthNames.map((month, index) => (
                  <option key={index + 1} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center">
              <label className="mr-2 text-xs font-medium text-gray-600">
                Tahun:
              </label>
              <select
                className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
                value={tahun}
                onChange={(e) => setTahun(Number(e.target.value))}
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        {filter === "tahunan" && (
          <div className="flex items-center">
            <label className="mr-2 text-xs font-medium text-gray-600">
              Tahun:
            </label>
            <select
              className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
              value={tahun}
              onChange={(e) => setTahun(Number(e.target.value))}
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Chart */}
      <div className="bg-white p-3 rounded-lg h-64">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-pink-600"></div>
          </div>
        ) : error ? (
          <div className="flex justify-center items-center h-full text-red-500">
            {error}
          </div>
        ) : (
          <Bar data={chartData} options={chartOptions} />
        )}
      </div>
    </div>
  );
};

export default GrafikPemasukanWisata;

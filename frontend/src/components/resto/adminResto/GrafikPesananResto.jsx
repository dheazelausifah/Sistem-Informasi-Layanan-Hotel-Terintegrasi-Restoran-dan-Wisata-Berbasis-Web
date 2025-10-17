import { useState, useEffect, useCallback } from "react";
import { Bar } from "react-chartjs-2";
import { FaCalendarAlt } from "react-icons/fa";
import axios from "axios";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const bulanNama = [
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

// Fungsi untuk menghitung informasi minggu dalam bulan - DIPERBAIKI sesuai tanggal sebenarnya
const calculateWeekInfo = (year, month) => {
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);

  let weeks = [];
  let currentStart = new Date(firstDay);

  // Mulai dari tanggal 1, bukan mencari hari Senin
  while (currentStart <= lastDay) {
    let currentEnd = new Date(currentStart);
    currentEnd.setDate(currentStart.getDate() + 6);

    // Pastikan end date tidak melewati akhir bulan
    if (currentEnd > lastDay) {
      currentEnd = new Date(lastDay);
    }

    weeks.push({
      start: new Date(currentStart),
      end: new Date(currentEnd),
    });

    currentStart.setDate(currentStart.getDate() + 7);
  }
  return weeks;
};

const GrafikPesananResto = () => {
  const currentYear = new Date().getFullYear().toString();
  const currentMonth = (new Date().getMonth() + 1).toString();
  const [filter, setFilter] = useState("mingguan");
  const [tahun, setTahun] = useState(currentYear);
  const [bulan, setBulan] = useState(currentMonth);
  const [minggu, setMinggu] = useState("1");
  const [labels, setLabels] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [weekInfo, setWeekInfo] = useState([]);

  useEffect(() => {
    const weeks = calculateWeekInfo(parseInt(tahun), parseInt(bulan));
    setWeekInfo(weeks);

    // Debug: tampilkan informasi minggu
    console.log(`Minggu untuk ${bulanNama[parseInt(bulan) - 1]} ${tahun}:`);
    weeks.forEach((week, index) => {
      console.log(
        `Minggu ${
          index + 1
        }: ${week.start.toDateString()} - ${week.end.toDateString()}`
      );
    });

    const currentWeekIndex = weeks.findIndex(
      (week) => new Date() >= week.start && new Date() <= week.end
    );
    setMinggu(
      currentWeekIndex !== -1 ? (currentWeekIndex + 1).toString() : "1"
    );
  }, [tahun, bulan]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      let params = { filter, tahun };
      if (filter === "bulanan") params.bulan = bulan;
      if (filter === "mingguan") {
        params.bulan = bulan;
        params.minggu = minggu;
        const selectedWeek = weekInfo[parseInt(minggu) - 1];
        if (selectedWeek) {
          // Pastikan format tanggal benar untuk backend
          const startDate = selectedWeek.start.toISOString().split("T")[0];
          const endDate = selectedWeek.end.toISOString().split("T")[0];

          console.log(`Minggu ${minggu}: ${startDate} sampai ${endDate}`);

          params.tanggalMulai = startDate;
          params.tanggalAkhir = endDate;
        }
      }
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/dashboard/resto/grafik/pesanan`,
        { params }
      );
      if (response.data.success) {
        setLabels(response.data.data.map((item) => item.label));
        setChartData(response.data.data.map((item) => item.totalPesanan));
      }
    } catch (error) {
      console.error("Error fetching chart data:", error);
    } finally {
      setLoading(false);
    }
  }, [filter, tahun, bulan, minggu, weekInfo]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="p-6 bg-white shadow-md rounded-lg max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold text-gray-900">
          Grafik Pesanan Resto
        </h2>
        <div className="flex space-x-2">
          {["mingguan", "bulanan", "tahunan"].map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`px-4 py-2 text-sm font-semibold rounded transition duration-200 ${
                filter === item
                  ? "bg-blue-600 text-white shadow-md"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {item.charAt(0).toUpperCase() + item.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center space-x-2 mb-6">
        <FaCalendarAlt className="text-gray-500" size={20} />
        <select
          className="px-3 py-2 border rounded-md text-sm"
          value={tahun}
          onChange={(e) => setTahun(e.target.value)}
        >
          {[2023, 2024, 2025, 2026].map((year) => (
            <option key={year} value={year}>{`Tahun ${year}`}</option>
          ))}
        </select>
        {filter !== "tahunan" && (
          <select
            className="px-3 py-2 border rounded-md text-sm"
            value={bulan}
            onChange={(e) => setBulan(e.target.value)}
          >
            {bulanNama.map((name, index) => (
              <option key={index} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        )}
        {filter === "mingguan" && (
          <select
            className="px-3 py-2 border rounded-md text-sm"
            value={minggu}
            onChange={(e) => setMinggu(e.target.value)}
          >
            {weekInfo.map((_, index) => (
              <option key={index} value={index + 1}>{`Minggu ${
                index + 1
              }`}</option>
            ))}
          </select>
        )}
      </div>
      <div className="h-56 flex justify-center items-center">
        {loading ? (
          <p className="text-gray-500">Memuat data...</p>
        ) : (
          <Bar
            data={{
              labels: labels,
              datasets: [
                {
                  label: "Total Pesanan",
                  data: chartData,
                  backgroundColor: "#2563EB",
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              scales: {
                x: {
                  grid: { display: false },
                  ticks: {
                    beginAtZero: true,
                    maxRotation: 0,
                    minRotation: 0,
                  },
                },
                y: {
                  grid: { color: "#E5E7EB" },
                  ticks: { beginAtZero: true },
                },
              },
            }}
          />
        )}
      </div>
    </div>
  );
};

export default GrafikPesananResto;

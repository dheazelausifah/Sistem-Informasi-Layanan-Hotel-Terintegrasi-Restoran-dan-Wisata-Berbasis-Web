import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const GrafikPengunjungWisata = () => {
  const [pengunjungData, setPengunjungData] = useState([]);
  const [filter, setFilter] = useState("mingguan");
  const [minggu, setMinggu] = useState(1);
  const [bulan, setBulan] = useState(new Date().getMonth() + 1);
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [tanggal, setTanggal] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [loading, setLoading] = useState(true);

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

  // English to Indonesian day mapping
  const dayMapping = {
    Monday: "Senin",
    Tuesday: "Selasa",
    Wednesday: "Rabu",
    Thursday: "Kamis",
    Friday: "Jumat",
    Saturday: "Sabtu",
    Sunday: "Minggu",
  };

  // Default data for weekly view (days of the week)
  const defaultWeeklyData = [
    { hari: "Senin", jumlahPengunjung: 0 },
    { hari: "Selasa", jumlahPengunjung: 0 },
    { hari: "Rabu", jumlahPengunjung: 0 },
    { hari: "Kamis", jumlahPengunjung: 0 },
    { hari: "Jumat", jumlahPengunjung: 0 },
    { hari: "Sabtu", jumlahPengunjung: 0 },
    { hari: "Minggu", jumlahPengunjung: 0 },
  ];

  // Updated: Default data for daily view now matches backend format (8:00, 9:00, etc.)
  const defaultDailyData = Array.from({ length: 11 }, (_, i) => {
    const hour = i + 8;
    return {
      jam: `${hour}:00`,
      jumlahPengunjung: 0,
    };
  });

  // Default data for monthly view (weeks)
  const defaultMonthlyData = [
    { minggu: "Minggu ke-1", jumlahPengunjung: 0 },
    { minggu: "Minggu ke-2", jumlahPengunjung: 0 },
    { minggu: "Minggu ke-3", jumlahPengunjung: 0 },
    { minggu: "Minggu ke-4", jumlahPengunjung: 0 },
  ];

  // Generate years for select dropdown (current year and 5 years back)
  const years = Array.from(
    { length: 6 },
    (_, i) => new Date().getFullYear() - i
  );

  useEffect(() => {
    const fetchGrafikData = async () => {
      setLoading(true);
      try {
        console.log(
          `🔥 Fetching Grafik Data: ${filter}, minggu: ${minggu}, bulan: ${bulan}, tahun: ${tahun}, tanggal: ${tanggal}`
        );

        const params = { filter, minggu, bulan, tahun };

        // Add date parameter for daily view
        if (filter === "harian") {
          params.tanggal = tanggal;
        }

        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/dashboard/wisata/grafik`,
          { params }
        );

        console.log("🔥 DATA API RAW:", response.data);

        // Handle different filter views
        if (filter === "harian") {
          handleDailyData(response.data);
        } else if (filter === "mingguan") {
          handleWeeklyData(response.data);
        } else if (filter === "bulanan") {
          handleMonthlyData(response.data);
        }
      } catch (error) {
        console.error("❌ Error saat mengambil data grafik:", error);
        setDefaultDataForCurrentFilter();
      } finally {
        setLoading(false);
      }
    };

    fetchGrafikData();
  }, [filter, minggu, bulan, tahun, tanggal]);

  // Set default data based on current filter
  const setDefaultDataForCurrentFilter = () => {
    if (filter === "harian") {
      setPengunjungData([...defaultDailyData]);
    } else if (filter === "mingguan") {
      setPengunjungData([...defaultWeeklyData]);
    } else if (filter === "bulanan") {
      setPengunjungData([...defaultMonthlyData]);
    }
  };

  // FIXED: Handle Daily Data to match backend format
  const handleDailyData = (data) => {
    if (
      !data ||
      !Array.isArray(data.pelangganData) ||
      data.pelangganData.length === 0
    ) {
      console.log("⚠️ Tidak ada data pengunjung harian ditemukan!");
      setPengunjungData([...defaultDailyData]);
      return;
    }

    console.log("✅ Data pengunjung harian ditemukan:", data.pelangganData);

    // Create a fresh copy of the default data with the same hour format as the backend
    const newData = [...defaultDailyData].map((item) => ({ ...item }));

    // Map data from API directly to our array using the hour
    data.pelangganData.forEach((item) => {
      // Extract hour from the string format "8:00"
      const hour = parseInt(item.jam, 10);

      if (!isNaN(hour) && hour >= 8 && hour <= 18) {
        const index = hour - 8; // hours 8-18 correspond to indices 0-10
        if (index >= 0 && index < newData.length) {
          newData[index].jumlahPengunjung =
            parseInt(item.jumlahPelanggan, 10) || 0;
          console.log(
            `📊 Update jam ${hour}:00: ${newData[index].jumlahPengunjung}`
          );
        }
      }
    });

    setPengunjungData(newData);
  };

  // Handle Weekly Data
  const handleWeeklyData = (data) => {
    if (
      !data ||
      !Array.isArray(data.pelangganData) ||
      data.pelangganData.length === 0
    ) {
      console.log("⚠️ Tidak ada data pengunjung mingguan yang ditemukan!");
      setPengunjungData([...defaultWeeklyData]);
      return;
    }

    console.log("✅ Data pengunjung mingguan ditemukan!");

    // Create a fresh copy of the default data
    const newData = [...defaultWeeklyData].map((day) => ({ ...day }));

    // Map data from API to our format
    data.pelangganData.forEach((item) => {
      const hariIndo = dayMapping[item.hari];
      if (hariIndo) {
        const index = newData.findIndex((d) => d.hari === hariIndo);
        if (index !== -1) {
          newData[index].jumlahPengunjung =
            parseInt(item.jumlahPelanggan, 10) || 0;
          console.log(
            `📊 Update ${hariIndo}: ${newData[index].jumlahPengunjung}`
          );
        }
      }
    });

    // Always use the full week data structure
    setPengunjungData(newData);
  };

  // Handle Monthly Data
  const handleMonthlyData = (data) => {
    if (
      !data ||
      !Array.isArray(data.pelangganData) ||
      data.pelangganData.length === 0
    ) {
      console.log("⚠️ Tidak ada data pengunjung bulanan yang ditemukan!");
      setPengunjungData([...defaultMonthlyData]);
      return;
    }

    console.log("✅ Data pengunjung bulanan ditemukan!");

    // Start with default data structure
    const newData = [...defaultMonthlyData].map((week) => ({ ...week }));

    // Map data from API response
    data.pelangganData.forEach((item) => {
      const mingguMatch = item.minggu.match(/Minggu ke-(\d+)/);
      if (mingguMatch) {
        const mingguNum = parseInt(mingguMatch[1], 10);
        const weekIndex = mingguNum - 1;
        if (weekIndex >= 0 && weekIndex < newData.length) {
          newData[weekIndex].jumlahPengunjung =
            parseInt(item.jumlahPelanggan, 10) || 0;
          console.log(
            `📊 Update ${item.minggu}: ${newData[weekIndex].jumlahPengunjung}`
          );
        }
      }
    });

    setPengunjungData(newData);
  };

  // Get the correct dataKey based on current filter
  const getDataKey = () => {
    switch (filter) {
      case "harian":
        return "jam";
      case "mingguan":
        return "hari";
      case "bulanan":
        return "minggu";
      default:
        return "hari";
    }
  };

  // Reset filter-specific states when changing filter
  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    setLoading(true);
    // Reset to defaults when changing filters
    setDefaultDataForCurrentFilter();
  };

  // Handle date change in daily view
  const handleDateChange = (e) => {
    setTanggal(e.target.value);
  };

  // Format tick labels for daily view
  const formatXAxis = (tickItem) => {
    if (filter === "harian") {
      return tickItem; // Keep the hour format simple: "8:00", "9:00", etc.
    }
    return tickItem;
  };

  // Customize tooltip for better readability
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-2 border border-gray-200 shadow-sm rounded text-sm">
          <p className="font-medium">{label}</p>
          <p className="text-blue-600">
            {`Jumlah Pengunjung: ${payload[0].value}`}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className=" bg-white p-4 rounded-lg shadow-md max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-base font-bold text-gray-800">Grafik Pengunjung</h2>
        <div className="flex space-x-1">
          <button
            className={`px-3 py-1 rounded-full text-xs font-medium transition ${
              filter === "bulanan"
                ? "bg-blue-600 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
            onClick={() => handleFilterChange("bulanan")}
          >
            Bulanan
          </button>
          <button
            className={`px-3 py-1 rounded-full text-xs font-medium transition ${
              filter === "mingguan"
                ? "bg-green-600 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
            onClick={() => handleFilterChange("mingguan")}
          >
            Mingguan
          </button>
          <button
            className={`px-3 py-1 rounded-full text-xs font-medium transition ${
              filter === "harian"
                ? "bg-purple-600 text-white"
                : "bg-gray-200 text-gray-700 hover:bg-gray-300"
            }`}
            onClick={() => handleFilterChange("harian")}
          >
            Harian
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-500 mb-2">
        * Data pengunjung berdasarkan periode yang dipilih.
      </p>

      <div className="mb-4 bg-gray-50 p-3 rounded-lg flex flex-wrap gap-3 items-center">
        {filter === "harian" && (
          <div className="flex items-center">
            <label className="mr-2 text-xs font-medium text-gray-600">
              Tanggal:
            </label>
            <input
              type="date"
              className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={tanggal}
              onChange={handleDateChange}
            />
          </div>
        )}
        {filter === "mingguan" && (
          <>
            <div className="flex items-center">
              <label className="mr-2 text-xs font-medium text-gray-600">
                Bulan:
              </label>
              <select
                className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                Minggu:
              </label>
              <select
                className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={minggu}
                onChange={(e) => setMinggu(Number(e.target.value))}
              >
                {[
                  "Pertama (1-7)",
                  "Kedua (8-14)",
                  "Ketiga (15-21)",
                  "Keempat (22-akhir)",
                ].map((week, index) => (
                  <option key={index + 1} value={index + 1}>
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
                Tahun:
              </label>
              <select
                className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                Bulan:
              </label>
              <select
                className="border border-gray-300 rounded-md p-1 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          </>
        )}
      </div>

      <div className="bg-white p-3 rounded-lg">
        {loading ? (
          <div className="flex justify-center items-center h-40">
            <p className="text-gray-500">Loading data...</p>
          </div>
        ) : pengunjungData.length === 0 ? (
          <div className="flex justify-center items-center h-40">
            <p className="text-gray-500">
              Tidak ada data pengunjung untuk periode ini
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={128}>
            <LineChart
              data={pengunjungData}
              margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey={getDataKey()}
                tick={{ fill: "#4b5563", fontSize: 10 }}
                tickFormatter={formatXAxis}
                axisLine={{ stroke: "#d1d5db" }}
              />
              <YAxis
                tick={{ fill: "#4b5563", fontSize: 10 }}
                axisLine={{ stroke: "#d1d5db" }}
                allowDecimals={false}
                width={30}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="jumlahPengunjung"
                stroke="#2563eb"
                strokeWidth={2}
                dot={{ r: 3, fill: "#2563eb" }}
                activeDot={{ r: 5, fill: "#1e40af" }}
                isAnimationActive={true}
              />
            </LineChart>
          </ResponsiveContainer>
        )}

        <div className="mt-4 flex justify-center">
          <div className="flex items-center">
            <div className="w-3 h-3 rounded-full bg-blue-600 mr-2"></div>
            <span className="text-sm text-gray-600">Jumlah Pengunjung</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GrafikPengunjungWisata;

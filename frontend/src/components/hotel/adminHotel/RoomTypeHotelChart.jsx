import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

const RoomTypeChart = () => {
  const today = new Date().toISOString().split("T")[0];
  const firstDayOfMonth = new Date(new Date().setDate(1))
    .toISOString()
    .split("T")[0];

  const [filter, setFilter] = useState("Monthly");
  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);
  const [chartData, setChartData] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      if (new Date(startDate) > new Date(endDate)) {
        setError("Tanggal mulai tidak boleh lebih besar dari tanggal akhir!");
        return;
      }

      setError("");
      setLoading(true);
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/room-type-popularity`,
          {
            params: { filter, startDate, endDate },
          }
        );

        const { labels, datasets } = response.data;

        if (!labels.length) {
          setChartData([]);
          return;
        }

        const transformedData = labels.map((label, index) => {
          const dataPoint = { time: label };
          datasets.forEach((dataset) => {
            dataPoint[dataset.label] = dataset.data[index];
          });
          return dataPoint;
        });

        setChartData(transformedData);
        setRoomTypes(datasets.map((d) => d.label));
      } catch (error) {
        console.error("Error fetching room type popularity:", error);
        setError("Gagal mengambil data. Periksa koneksi Anda.");
      } finally {
        setLoading(false);
      }
    };

    const debounceFetch = setTimeout(fetchData, 500);
    return () => clearTimeout(debounceFetch);
  }, [filter, startDate, endDate]);

  const getColor = (index) => {
    const colors = [
      "#E63946",
      "#F4A261",
      "#2A9D8F",
      "#264653",
      "#8E44AD",
      "#3498DB",
      "#1ABC9C",
      "#D35400",
    ];
    return colors[index % colors.length];
  };

  return (
    <div className="bg-white text-gray-900 p-6 rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Room Type Popularity</h2>
        <div className="flex space-x-2">
          {["Weekly", "Monthly", "Yearly"].map((option) => (
            <button
              key={option}
              onClick={() => setFilter(option)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition duration-200 
              ${
                filter === option
                  ? "bg-blue-600 text-white shadow-md"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Tanggal */}
      <div className="flex space-x-4 mb-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Tanggal Mulai
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              if (new Date(e.target.value) > new Date(endDate)) return;
              setStartDate(e.target.value);
            }}
            className="border border-gray-300 rounded-md px-3 py-1 w-full focus:ring-2 focus:ring-blue-500"
            max={today}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Tanggal Akhir
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              if (new Date(e.target.value) < new Date(startDate)) return;
              setEndDate(e.target.value);
            }}
            className="border border-gray-300 rounded-md px-3 py-1 w-full focus:ring-2 focus:ring-blue-500"
            max={today}
          />
        </div>
      </div>

      {/* Tampilkan pesan error jika ada */}
      {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

      {/* Grafik */}
      {loading ? (
        <div className="text-center text-gray-500">🔄 Memuat data...</div>
      ) : chartData.length === 0 ? (
        <p className="text-center text-gray-500">
          📉 Tidak ada data untuk periode ini.
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart
            data={chartData}
            margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#ddd" />
            <XAxis dataKey="time" stroke="#333" />
            <YAxis stroke="#333" />
            <Tooltip
              contentStyle={{
                backgroundColor: "#fff",
                borderColor: "#ddd",
                color: "#333",
              }}
            />
            <Legend />
            {roomTypes.map((roomType, index) => (
              <Line
                key={index}
                type="monotone"
                dataKey={roomType}
                stroke={getColor(index)}
                strokeWidth={3}
                dot={{ r: 4 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default RoomTypeChart;

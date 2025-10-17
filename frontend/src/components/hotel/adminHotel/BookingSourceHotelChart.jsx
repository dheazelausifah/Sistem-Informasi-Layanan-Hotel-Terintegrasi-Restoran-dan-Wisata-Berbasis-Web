import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const BookingSourceHotelChart = () => {
  const [filter, setFilter] = useState("Monthly");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState([]);
  const [sources, setSources] = useState([]); // Untuk daftar sumber booking

  const fetchData = useCallback(async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/booking-source`,
        {
          params: { filter, startDate, endDate },
        }
      );

      const rawData = response.data;
      const colors = [
        "#8884d8",
        "#82ca9d",
        "#ffc658",
        "#ff7300",
        "#d88884",
        "#a832a8",
        "#32a8a3",
      ];

      if (!rawData || !rawData.labels || !rawData.datasets) {
        console.warn("Data dari backend kosong atau tidak sesuai format.");
        setData([]);
        setSources([]);
        return;
      }

      // Ambil daftar semua sumber booking dari datasets
      const bookingSources = rawData.datasets.map((dataset) => dataset.label);
      setSources(bookingSources);

      // Transformasi data agar sesuai format Recharts
      const formattedData = rawData.labels.map((label, index) => {
        const dataEntry = { name: label }; // Label waktu (Weekly, Monthly, Yearly)

        rawData.datasets.forEach((dataset, datasetIndex) => {
          dataEntry[dataset.label] = dataset.data[index] || 0; // Nilai pemesanan per sumber booking
          dataEntry[`color_${dataset.label}`] =
            colors[datasetIndex % colors.length]; // Warna unik
        });

        return dataEntry;
      });

      setData(formattedData);
    } catch (error) {
      console.error("Error fetching booking source data:", error);
      setData([]); // Jika error, kosongkan data
    }
  }, [filter, startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="bg-white p-4 rounded-lg shadow relative">
      {/* Header dan Filter Button */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Booking Source</h2>
        <div className="flex space-x-2">
          {["Weekly", "Monthly", "Yearly"].map((type) => (
            <button
              key={type}
              className={`px-4 py-2 rounded-md text-sm font-medium ${
                filter === type
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-600"
              }`}
              onClick={() => setFilter(type)}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="flex space-x-2 mb-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Tanggal Mulai
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1 w-full"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Tanggal Akhir
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1 w-full"
          />
        </div>
      </div>

      {/* Chart dengan grid selalu tampil */}
      <ResponsiveContainer width="100%" height={350}>
        <BarChart data={data.length === 0 ? [{}] : data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Legend />
          {sources.map((source, index) => (
            <Bar
              key={source}
              dataKey={source}
              fill={
                data[0] && data[0][`color_${source}`]
                  ? data[0][`color_${source}`]
                  : [
                      "#8884d8",
                      "#82ca9d",
                      "#ffc658",
                      "#ff7300",
                      "#d88884",
                      "#a832a8",
                      "#32a8a3",
                    ][index % 7]
              }
              name={source}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>

      {/* Pesan jika data kosong */}
      {data.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <p className="text-center text-gray-500">
            Tidak ada data untuk periode ini.
          </p>
        </div>
      )}
    </div>
  );
};

export default BookingSourceHotelChart;

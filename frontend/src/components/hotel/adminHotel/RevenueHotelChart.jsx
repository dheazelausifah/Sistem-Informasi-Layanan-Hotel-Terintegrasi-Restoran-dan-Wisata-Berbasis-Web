import React, { useState, useEffect, useCallback } from "react";
import {
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ComposedChart,
} from "recharts";

const RevenueChart = () => {
  const [filter, setFilter] = useState("Monthly"); // Default Monthly
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fungsi untuk memastikan semua periode dalam rentang waktu muncul
  const ensureAllPeriodsExist = (data, startDate, endDate, filter) => {
    const allPeriods = [];
    let current = new Date(startDate);
    const end = new Date(endDate);

    while (current <= end) {
      let periodStr = "";
      if (filter === "Weekly") {
        const weekNumber = Math.ceil((current.getDate() - 1) / 7) + 1;
        periodStr = `${current.getFullYear()}-${(current.getMonth() + 1)
          .toString()
          .padStart(2, "0")} W${weekNumber}`;
        current.setDate(current.getDate() + 7);
      } else if (filter === "Monthly") {
        periodStr = current.toISOString().slice(0, 7);
        current.setMonth(current.getMonth() + 1);
      } else if (filter === "Yearly") {
        periodStr = current.getFullYear().toString();
        current.setFullYear(current.getFullYear() + 1);
      }

      allPeriods.push({ periode: periodStr, pemasukan: 0 });
    }

    return allPeriods.map((period) => {
      const existing = data.find((d) => d.periode === period.periode);
      return existing || period;
    });
  };

  // Fungsi untuk mengatur tanggal berdasarkan filter (Weekly, Monthly, Yearly)
  useEffect(() => {
    const now = new Date();
    let newStartDate = "";
    let newEndDate = "";

    if (filter === "Monthly") {
      newStartDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      ).toLocaleDateString("fr-CA");
      newEndDate = new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        0
      ).toLocaleDateString("fr-CA");
    } else if (filter === "Weekly") {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      newStartDate = startOfWeek.toLocaleDateString("fr-CA");
      newEndDate = now.toLocaleDateString("fr-CA");
    } else if (filter === "Yearly") {
      newStartDate = `${now.getFullYear() - 2}-01-01`;
      newEndDate = `${now.getFullYear()}-12-31`;
    }

    setStartDate(newStartDate);
    setEndDate(newEndDate);
  }, [filter]);

  // Fetch data dengan useCallback
  const fetchRevenueData = useCallback(async () => {
    if (!startDate || !endDate) return;
    setLoading(true);
    try {
      let url = `${process.env.REACT_APP_API_URL}/revenue-growth?filter=${filter}&startDate=${startDate}&endDate=${endDate}`;
      const response = await fetch(url);
      const data = await response.json();

      if (!data || !data.labels || !data.data) {
        console.warn("Data tidak lengkap dari backend:", data);
        setChartData([]);
        return;
      }

      const formattedData = data.labels.map((periode, index) => ({
        periode,
        pemasukan: parseFloat(data.data[index]) || 0,
      }));

      const finalData = ensureAllPeriodsExist(
        formattedData,
        startDate,
        endDate,
        filter
      );
      setChartData(finalData);
    } catch (error) {
      console.error("Error fetching revenue data:", error);
    } finally {
      setLoading(false);
    }
  }, [filter, startDate, endDate]);

  useEffect(() => {
    fetchRevenueData();
  }, [fetchRevenueData]);

  return (
    <div className="bg-white text-gray-900 p-4 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Revenue Growth</h2>

        <div className="flex space-x-2">
          {["Weekly", "Monthly", "Yearly"].map((option) => (
            <button
              key={option}
              onClick={() => setFilter(option)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                filter === option
                  ? "bg-blue-600 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="flex space-x-4 mb-4">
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

      {loading ? (
        <p className="text-center">Loading...</p>
      ) : (
        <ResponsiveContainer width="100%" height={350}>
          <ComposedChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ddd" />
            <XAxis dataKey="periode" stroke="#333" />
            <YAxis stroke="#333" />
            <Tooltip
              contentStyle={{
                backgroundColor: "#fff",
                borderColor: "#ddd",
                color: "#333",
              }}
            />
            <Legend />
            <Bar
              dataKey="pemasukan"
              fill="rgba(0, 123, 255, 0.3)"
              barSize={30}
            />
            <Line
              type="monotone"
              dataKey="pemasukan"
              stroke="#FF9800"
              strokeWidth={3}
              dot={{ r: 5, stroke: "#FF9800", strokeWidth: 2, fill: "#fff" }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default RevenueChart;

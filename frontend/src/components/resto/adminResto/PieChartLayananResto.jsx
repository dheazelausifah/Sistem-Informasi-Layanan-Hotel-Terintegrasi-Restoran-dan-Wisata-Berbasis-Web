import React, { useEffect, useState, useCallback } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import dayjs from "dayjs";

const PieChartLayananResto = () => {
  const [data, setData] = useState([]);
  const [startDate, setStartDate] = useState(
    dayjs().startOf("week").format("YYYY-MM-DD")
  );
  const [endDate, setEndDate] = useState(
    dayjs().endOf("week").format("YYYY-MM-DD")
  );
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/dashboard/resto/pie/metode/pesanan?start=${startDate}&end=${endDate}`
      );
      const result = await response.json();
      setData(result.chartData);
    } catch (error) {
      console.error("Error fetching chart data:", error);
    }
    setLoading(false);
  }, [startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const COLORS = [
    "#D81B60",
    "#8E24AA",
    "#22C55E",
    "#FFB74D",
    "#42A5F5",
    "#5C6BC0",
  ];
  const totalDays = dayjs(endDate).diff(dayjs(startDate), "day") + 1;

  return (
    <div className="p-6 bg-white shadow-md rounded-lg max-w-4xl mx-auto">
      {/* Header */}
      <h2 className="text-lg font-semibold text-gray-900 mb-2">
        Layanan Pemesanan Populer
      </h2>
      <div className="flex space-x-2 items-center mb-4">
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700"
        />
        <span className="text-xs">to</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-700"
        />
      </div>

      {/* Chart */}
      {loading ? (
        <div className="text-center text-gray-500">Loading...</div>
      ) : (
        <div className="relative flex justify-center items-center my-3 h-[185px]">
          <ResponsiveContainer width="100%" height="100%" className="p-1">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value.toLocaleString()}`} />
            </PieChart>
          </ResponsiveContainer>

          {/* Label tengah */}
          <div className="absolute text-center text-gray-900 font-bold text-lg">
            {totalDays} <br />
            <span className="text-xs text-gray-500">Days</span>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
        {data.map((entry, index) => (
          <div key={index} className="flex items-center space-x-1">
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: COLORS[index % COLORS.length] }}
            ></div>
            <span className="text-gray-700">
              {entry.name} ({entry.value})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PieChartLayananResto;

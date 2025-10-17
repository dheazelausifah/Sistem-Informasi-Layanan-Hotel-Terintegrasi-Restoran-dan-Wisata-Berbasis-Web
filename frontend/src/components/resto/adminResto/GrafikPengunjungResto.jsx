import React, { useEffect, useState, useRef } from "react";
import { Line } from "react-chartjs-2";
import { FaCalendarAlt } from "react-icons/fa";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

// Registrasi Chart.js modules
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const GrafikPengunjungResto = () => {
  const chartRef = useRef(null);
  const [pengunjungChartData, setPengunjungChartData] = useState({
    labels: [],
    datasets: [],
  });

  const [pengunjungFilter, setPengunjungFilter] = useState("weekly");
  const [pengunjungDateRange, setPengunjungDateRange] = useState({
    startDate: new Date(new Date().setDate(new Date().getDate() - 7))
      .toISOString()
      .split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
  });

  const currentDate = new Date().toISOString().split("T")[0];

  // Fungsi untuk menentukan rentang tanggal berdasarkan filter
  const setAppropriateRange = (filterType) => {
    const today = new Date();
    let startDate = new Date();

    if (filterType === "weekly") {
      startDate.setDate(today.getDate() - 7);
    } else if (filterType === "monthly") {
      startDate.setMonth(today.getMonth() - 6);
    } else if (filterType === "yearly") {
      startDate.setFullYear(today.getFullYear() - 5);
    }

    setPengunjungDateRange({
      startDate: startDate.toISOString().split("T")[0],
      endDate: today.toISOString().split("T")[0],
    });
  };

  // Fungsi untuk memformat data berdasarkan filter
  const formatChartData = (result, filterType) => {
    let formattedLabels = result.labels;
    let formattedData = result.data;

    if (filterType === "weekly") {
      const daysOfWeek = [
        "Minggu",
        "Senin",
        "Selasa",
        "Rabu",
        "Kamis",
        "Jumat",
        "Sabtu",
      ];

      formattedLabels = formattedLabels.map((date) => {
        const dateObj = new Date(date);
        const day = daysOfWeek[dateObj.getDay()];
        return `${day}, ${dateObj.getDate()}`;
      });

      const existingDays = formattedLabels.map((label) => label.split(",")[0]);
      const missingDays = daysOfWeek.filter(
        (day) => !existingDays.includes(day)
      );

      missingDays.forEach((day) => {
        formattedLabels.push(`${day}, -`);
        formattedData.push(0);
      });

      formattedLabels = daysOfWeek.map((day) => {
        return (
          formattedLabels.find((label) => label.startsWith(day)) || `${day}, -`
        );
      });

      formattedData = daysOfWeek.map((day) => {
        const index = formattedLabels.findIndex((label) =>
          label.startsWith(day)
        );
        return index !== -1 ? formattedData[index] : 0;
      });
    } else if (filterType === "monthly") {
      formattedLabels = formattedLabels.map((date) => {
        const dateObj = new Date(date);
        return dateObj.toLocaleDateString("id-ID", {
          month: "long",
          year: "numeric",
        });
      });
    } else if (filterType === "yearly") {
      formattedLabels = formattedLabels.map((date) =>
        new Date(date).getFullYear().toString()
      );
    }

    return { labels: formattedLabels, data: formattedData };
  };

  // Fetch data dan update chart
  useEffect(() => {
    const fetchPengunjungChartData = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/dashboard/resto/visitors?filter=${pengunjungFilter}&startDate=${pengunjungDateRange.startDate}&endDate=${pengunjungDateRange.endDate}`
        );
        const result = await response.json();

        const formatted = formatChartData(result, pengunjungFilter);

        setPengunjungChartData({
          labels: formatted.labels,
          datasets: [
            {
              label: "Jumlah Pengunjung",
              data: formatted.data,
              borderColor: "#FF6384",
              backgroundColor: "rgba(255, 99, 132, 0.2)",
              borderWidth: 2,
              pointBackgroundColor: "#FF6384",
              pointBorderColor: "#fff",
              pointBorderWidth: 2,
              pointRadius: 5,
              pointHoverRadius: 7,
              fill: true,
              tension: 0.4,
            },
          ],
        });
      } catch (error) {
        console.error("Error fetching pengunjung chart data:", error);
      }
    };

    fetchPengunjungChartData();
  }, [pengunjungFilter, pengunjungDateRange]);

  useEffect(() => {
    setAppropriateRange(pengunjungFilter);
  }, [pengunjungFilter]);

  const handlePengunjungDateChange = (e) => {
    setPengunjungDateRange({
      ...pengunjungDateRange,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <div className="p-4 bg-white shadow-md rounded-lg">
      <div className="flex flex-col mb-3">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-lg font-bold text-gray-900">Grafik Pengunjung</h2>
          <div className="flex space-x-2">
            {["weekly", "monthly", "yearly"].map((type) => (
              <button
                key={type}
                onClick={() => setPengunjungFilter(type)}
                className={`px-3 py-1 text-sm rounded transition ${
                  pengunjungFilter === type
                    ? "bg-blue-500 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                {type === "weekly"
                  ? "Mingguan"
                  : type === "monthly"
                  ? "Bulanan"
                  : "Tahunan"}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between mt-2 bg-gray-50 p-2 rounded-md">
          <div className="flex items-center">
            <FaCalendarAlt className="text-gray-500 mr-2" />
            <span className="text-sm text-gray-700">Rentang Tanggal:</span>
          </div>
          <div className="flex space-x-2">
            <input
              type="date"
              name="startDate"
              value={pengunjungDateRange.startDate}
              onChange={handlePengunjungDateChange}
              max={pengunjungDateRange.endDate}
              className="text-sm border rounded px-2 py-1"
            />
            <span className="text-gray-500">-</span>
            <input
              type="date"
              name="endDate"
              value={pengunjungDateRange.endDate}
              onChange={handlePengunjungDateChange}
              max={currentDate}
              min={pengunjungDateRange.startDate}
              className="text-sm border rounded px-2 py-1"
            />
          </div>
        </div>
      </div>

      <div className="h-64 mt-4">
        <Line
          ref={chartRef}
          data={pengunjungChartData}
          options={{ responsive: true }}
        />
      </div>
    </div>
  );
};

export default GrafikPengunjungResto;

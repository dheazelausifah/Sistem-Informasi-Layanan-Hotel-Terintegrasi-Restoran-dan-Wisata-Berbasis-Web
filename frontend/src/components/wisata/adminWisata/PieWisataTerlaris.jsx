import React, { useState, useEffect } from "react";
import axios from "axios";
import { Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

const PieWisataTerlaris = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("mingguan");
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [bulan, setBulan] = useState(new Date().getMonth() + 1);
  const [minggu, setMinggu] = useState(1);

  // Helper function untuk menghitung minggu dalam bulan yang lebih akurat
  const getMingguInfo = (tahun, bulan) => {
    const today = new Date();
    const currentDate = today.getDate();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    
    // Perbaikan logika minggu - berdasarkan rentang tanggal yang tepat
    let weekOfMonth = 1;
    if (currentDate >= 1 && currentDate <= 7) weekOfMonth = 1;
    else if (currentDate >= 8 && currentDate <= 14) weekOfMonth = 2;
    else if (currentDate >= 15 && currentDate <= 21) weekOfMonth = 3;
    else if (currentDate >= 22) weekOfMonth = 4;
    
    return {
      currentWeek: (currentYear === tahun && currentMonth === bulan) ? weekOfMonth : 1,
      weekRanges: [
        { week: 1, range: "1-7" },
        { week: 2, range: "8-14" },
        { week: 3, range: "15-21" },
        { week: 4, range: "22-31" }
      ]
    };
  };

  const mingguInfo = getMingguInfo(tahun, bulan);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/dashboard/wisata/PieWisataTerlaris`,
          {
            params: { filter, tahun, bulan, minggu },
          }
        );
        
        // Debug: log response untuk troubleshooting
        console.log("API Response:", response.data);
        console.log("Filter:", filter, "Tahun:", tahun, "Bulan:", bulan, "Minggu:", minggu);
        
        // Perbaikan: handle berbagai format response
        let responseData = [];
        
        if (response.data.message) {
          // Jika ada message, berarti tidak ada data
          responseData = [];
        } else if (Array.isArray(response.data)) {
          responseData = response.data;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          responseData = response.data.data;
        }
        
        // Perbaikan: filter yang lebih fleksibel
        const filteredData = responseData.filter((item) => {
          // Pastikan totalTiket adalah number
          const totalTiket = Number(item.totalTiket) || 0;
          return totalTiket > 0; // Ubah dari > 1 ke > 0 untuk menampilkan semua data yang ada
        });
        
        // Convert totalTiket ke number untuk memastikan perhitungan yang benar
        const processedData = filteredData.map(item => ({
          ...item,
          totalTiket: Number(item.totalTiket) || 0
        }));
        
        console.log("Processed Data:", processedData);
        setData(processedData);
        
      } catch (err) {
        console.error("Error fetching data:", err);
        setError("Gagal mengambil data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [filter, tahun, bulan, minggu]);

  // Perbaikan: Generate warna yang cukup untuk semua data
  const generateColors = (count) => {
    const baseColors = [
      "#4C9AFF", "#36B37E", "#FFAB00", "#FF5630", "#6554C0", 
      "#00B8D9", "#FF8B00", "#DE350B", "#5243AA", "#0052CC",
      "#008DA6", "#974F0C", "#BF2600", "#403294", "#0065FF"
    ];
    
    const colors = [];
    for (let i = 0; i < count; i++) {
      if (i < baseColors.length) {
        colors.push(baseColors[i]);
      } else {
        // Generate warna tambahan jika diperlukan
        const hue = (i * 137.508) % 360; // Golden angle untuk distribusi warna yang baik
        colors.push(`hsl(${hue}, 70%, 60%)`);
      }
    }
    return colors;
  };

  // Perhitungan total dengan validasi
  const totalTikets = data.reduce((acc, cur) => {
    const tiket = Number(cur.totalTiket) || 0;
    return acc + tiket;
  }, 0);

  const chartData = {
    labels:
      data.length > 0
        ? data.map((item) => item.namaWisata)
        : ["Tidak ada data"],
    datasets: [
      {
        data: data.length > 0 ? data.map((item) => item.totalTiket) : [1],
        backgroundColor: data.length > 0 ? generateColors(data.length) : ["#E0E0E0"],
        borderWidth: 2,
        borderColor: "#fff"
      },
    ],
  };

  const chartOptions = {
    plugins: {
      legend: {
        display: false // Menonaktifkan legend bawaan Chart.js
      }
    },
    maintainAspectRatio: false,
    // Tambahan untuk mengontrol ukuran chart
    responsive: true,
    cutout: '50%' // Mengatur ketebalan donut
  };

  return (
    <div className="bg-white p-3 rounded-lg shadow-md max-w-4xl mx-auto"> {/* Ubah ml-4 ke mx-auto untuk center */}
      <h3 className="text-sm font-semibold text-center mb-2 text-gray-700">
        Wisata Terlaris
      </h3>
      <div className="p-2 bg-gray-200 rounded-md text-center shadow-sm">
        <h4 className="text-xs font-medium text-gray-700 mb-1">
          Pilihan Periode
        </h4>
        <select
          className="px-3 py-1 border rounded-md bg-white text-gray-700 shadow-sm text-xs"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["mingguan", "bulanan", "tahunan"].map((opt) => (
            <option key={opt} value={opt}>
              {opt.charAt(0).toUpperCase() + opt.slice(1)}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-2 flex flex-wrap gap-1 justify-center p-2 bg-gray-100 rounded-md shadow-inner text-xs">
        <select
          className="px-3 py-1 border rounded-md bg-white text-gray-700 shadow-sm"
          value={tahun}
          onChange={(e) => setTahun(Number(e.target.value))}
        >
          {Array.from(
            { length: 5 },
            (_, i) => new Date().getFullYear() - i
          ).map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>
        {filter !== "tahunan" && (
          <select
            className="px-3 py-1 border rounded-md bg-white text-gray-700 shadow-sm"
            value={bulan}
            onChange={(e) => setBulan(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={i + 1}>
                {new Date(0, i).toLocaleString('id-ID', { month: 'long' })}
              </option>
            ))}
          </select>
        )}
        {filter === "mingguan" && (
          <div className="flex flex-col gap-1">
            <select
              className="px-3 py-1 border rounded-md bg-white text-gray-700 shadow-sm"
              value={minggu}
              onChange={(e) => setMinggu(Number(e.target.value))}
            >
              {mingguInfo.weekRanges.map((item) => (
                <option key={item.week} value={item.week}>
                  Minggu {item.week} (Tgl {item.range})
                  {item.week === mingguInfo.currentWeek && tahun === new Date().getFullYear() && bulan === new Date().getMonth() + 1 ? " - Sekarang" : ""}
                </option>
              ))}
            </select>
            <div className="text-xs text-blue-600 text-center">
              Hari ini: {new Date().getDate()}/{new Date().getMonth() + 1} = Minggu {mingguInfo.currentWeek}
            </div>
          </div>
        )}
      </div>
      
      {/* Chart Container - Ukuran diperkecil */}
      <div className="h-24 w-24 mx-auto flex items-center justify-center mt-3 mb-3 relative">
        {loading ? (
          <p className="text-gray-700 font-medium text-xs">Loading...</p>
        ) : data.length === 0 ? (
          <div className="text-center">
            <p className="text-gray-500 text-xs">Tidak ada data untuk periode ini</p>
            
          </div>
        ) : (
          <div className="w-full h-full">
            <Doughnut data={chartData} options={chartOptions} />
          </div>
        )}
      </div>
      
      {/* Legend di bawah - hanya ini yang ditampilkan */}
      <div className="mt-2 text-xs">
        {data.length > 0 &&
          data.map((item, index) => {
            // Perbaikan: perhitungan persentase yang lebih robust
            const itemTiket = Number(item.totalTiket) || 0;
            const percentage = totalTikets > 0 ? (itemTiket / totalTikets) * 100 : 0;
            
            return (
              <div
                key={index}
                className="flex items-center justify-between px-2 py-1"
              >
                <div className="flex items-center">
                  <span
                    className="w-2 h-2 rounded-full inline-block mr-1"
                    style={{
                      backgroundColor:
                        chartData.datasets[0].backgroundColor[index],
                    }}
                  ></span>
                  <span>
                    {item.namaWisata} ({percentage.toFixed(2)}%)
                  </span>
                </div>
                <span className="text-gray-500">{item.totalTiket} Tiket</span>
              </div>
            );
          })}
      </div>
      {error && (
        <p className="text-red-500 text-center mt-2 text-xs font-medium">
          {error}
        </p>
      )}
    </div>
  );
};

export default PieWisataTerlaris;
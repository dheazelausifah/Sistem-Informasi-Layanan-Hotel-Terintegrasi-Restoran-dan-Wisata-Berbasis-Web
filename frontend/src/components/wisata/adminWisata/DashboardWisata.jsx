import React, { useState, useEffect } from "react";
import axios from "axios";
import { FaGlobe, FaUsers, FaReceipt, FaMoneyBillWave } from "react-icons/fa";
import { useNavigate } from "react-router-dom"; // ✅ Tambahkan ini
import Sidebar from "../sidebar/sidebar";
import GrafikPengunjungWisata from "./GrafikPengunjungWisata";
import GrafikPemasukanWisata from "./GrafikPemasukanWisata";
import PieWisataTerlaris from "./PieWisataTerlaris";
import ChartJenisPesananWisata from "./ChartJenisPesananWisata";
import OrderListPesananWisata from "./OrderListPesananWisata";

const DashboardWisata = () => {
  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const [cardData, setCardData] = useState({
    totalWisata: 0,
    totalPelanggan: 0,
    totalPesanan: 0,
    totalPendapatan: 0,
  });

  const currentDate = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  useEffect(() => {
    const fetchCardData = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/dashboard/wisata/card`
        );
        setCardData(response.data);
      } catch (error) {
        console.error("Error fetching card data:", error);
      }
    };

    fetchCardData();
  }, []);

  const stats = [
    {
      title: "Jumlah Wisata",
      value: `${cardData.totalWisata} Wisata`,
      icon: <FaGlobe />,
      color: "bg-cyan-100 text-cyan-700",
    },
    {
      title: "Jumlah Pengunjung",
      value: `${cardData.totalPelanggan} Orang`,
      icon: <FaUsers />,
      color: "bg-green-100 text-green-700",
    },
    {
      title: "Jumlah Pesanan Wisata",
      value: `${cardData.totalPesanan} Pesanan`,
      icon: <FaReceipt />,
      color: "bg-yellow-100 text-yellow-700",
    },
    {
      title: "Pemasukan Wisata",
      value: `Rp. ${cardData.totalPendapatan.toLocaleString()}`,
      icon: <FaMoneyBillWave />,
      color: "bg-red-100 text-red-700",
    },
  ];

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar className="h-screen" />
      <div className="flex-1 p-6 overflow-x-auto h-screen">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold text-gray-800">Dashboard Wisata</h1>
          <div className="text-right">
            <p className="text-sm text-gray-700 font-medium">Admin</p>
            <p className="text-xs text-gray-500">{currentDate}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat, index) => (
            <div
              key={index}
              className={`p-4 rounded-lg shadow-md flex items-center ${stat.color}`}
            >
              <div className="text-3xl mr-3">{stat.icon}</div>
              <div>
                <p className="text-sm font-semibold">{stat.title}</p>
                <p className="text-lg font-bold">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <GrafikPengunjungWisata />
          </div>
          <div className="lg:col-span-1">
            <PieWisataTerlaris />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1">
            <ChartJenisPesananWisata />
          </div>
          <div className="lg:col-span-2">
            <GrafikPemasukanWisata />
          </div>
        </div>

        <div className="mt-6">
          <OrderListPesananWisata />
        </div>
      </div>
    </div>
  );
};

export default DashboardWisata;

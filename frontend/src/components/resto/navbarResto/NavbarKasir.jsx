// components/NavbarKasir.jsx
import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import KasirRestoNotif from "../kasirResto/KasirRestoNotif";

const NavbarKasir = () => {
  const [currentDate, setCurrentDate] = useState("");
  const location = useLocation();

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatted = now.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }) + " | " + now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setCurrentDate(formatted);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Judul dinamis berdasarkan pathname
  const getPageTitle = (path) => {
    const menuTitles = {
      "/kasir/resto/pesanan/masuk": "Pembayaran Pesanan",
      "/kasir/resto/pelunasan/pesanan": "Pelunasan Pesanan",
      "/kasir/resto/daftar/pesanan": "Daftar Pesanan",
      "/kasir/resto/riwayan/pesanan": "Riwayat Pesanan",
    };
    return menuTitles[path] || "Kasir Resto";
  };

  const pageTitle = getPageTitle(location.pathname);

  return (
    <div className="w-full p-3 bg-white border-b border-gray-200 flex items-center px-8 justify-between shadow-sm">
      <h1 className="text-xl font-bold text-gray-800">{pageTitle}</h1>
      
      {/* Container untuk notifikasi dan info kasir */}
      <div className="flex items-center space-x-4">
        {/* Komponen Notifikasi - Terpisah dari navbar */}
        <KasirRestoNotif />
        
        {/* Info Kasir dan Waktu */}
        <div className="flex flex-col items-end text-gray-800 leading-tight text-sm">
          <span className="font-semibold text-gray-800">Kasir Resto</span>
          <span className="text-xs text-gray-500">{currentDate}</span>
        </div>
      </div>
    </div>
  );
};

export default NavbarKasir;
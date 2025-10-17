import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

const NavbarPelayan = () => {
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
      "/pelayan/resto/dashboard": "Dashboard Pesanan",
      "/pelayan/resto/daftar/pesanan": "Daftar Pesanan",
      "/pelayan/resto/riwayat/pesanan": "Riwayat Pesanan",
      "/pelayan/resto/daftar/menu": "Daftar Menu",
      "/pelayan/resto/daftar/meja": "Daftar Meja",
    };
    return menuTitles[path] || "Pesanan Resto";
  };

  const pageTitle = getPageTitle(location.pathname);

  return (
    <div className="w-full bg-blue-500 flex justify-between items-center p-3">
      <h1 className="text-xl font-bold text-white">{pageTitle}</h1>
      <div className="flex flex-col items-end text-white leading-tight text-sm">
        <span className="font-semibold">Pelayan Resto</span>
        <span className="text-xs">{currentDate}</span>
      </div>
    </div>
  );
};
export default NavbarPelayan;

import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";
import CheckInStatus from "./CheckInStatus";

const DetailPesananHotel = () => {
  const { kode, tanggal } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBooking = async () => {
      try {
        const idBooking = `${kode}/${tanggal}`;
        const encodedId = encodeURIComponent(idBooking);
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL}/booking/${encodedId}`
        );
        const data = response.data;
        setBooking(data);
      } catch (error) {
        console.error("Gagal mengambil detail booking:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [kode, tanggal]);

  if (loading) return <p className="p-4">Memuat detail pesanan...</p>;
  if (!booking)
    return <p className="p-4 text-red-500">Data pesanan tidak ditemukan.</p>;

  // Format tanggal ke DD/MM/YYYY
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date
      .toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
      .replace(/\//g, "/");
  };

  // Menghitung status pembayaran
  const getPembayaranStatus = () => {
    if (booking.totalBayar === 0) return "Belum Bayar";

    const totalHargaKamar =
      booking.detailBooking?.reduce(
        (total, item) => total + item.subtotal,
        0
      ) || 0;

    if (booking.totalBayar >= totalHargaKamar) return "Lunas";
    return "Belum Lunas";
  };

  return (
    <div className="flex h-screen text-xs md:text-sm">
      <SidebarResepsionis />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <div className="flex-1 p-4 pt-20 overflow-auto bg-gray-50">
          <div className="max-w-2xl mx-auto bg-white shadow-md rounded-lg overflow-hidden">
            {/* Header */}
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-lg font-bold">Detail Pesanan</h2>
              <div className="text-sm text-gray-500">
                Date: {new Date().toISOString().split("T")[0]}
              </div>
            </div>

            {/* Informasi Pelanggan */}
            <div className="p-4 border-b">
              <h3 className="font-semibold mb-2">Informasi Pelanggan</h3>
              <div className="text-sm">
                <p>Nama: {booking.namaPemesan || "Tidak tersedia"}</p>
                <p>Email: {booking.emailPemesan || "Tidak tersedia"}</p>
                <p>Telepon: {booking.teleponPemesan || "Tidak tersedia"}</p>
              </div>
            </div>

            {/* Rincian Pesanan */}
            <div className="p-4 border-b">
              <h3 className="font-semibold mb-2">Rincian Pesanan</h3>
              <div className="text-sm">
                <p>ID Pesanan: {booking.idBooking}</p>
                {booking.detailBooking && booking.detailBooking.length > 0 && (
                  <p>
                    Tipe Kamar:{" "}
                    {booking.detailBooking[0].typeKamar?.namaTypeKamar ||
                      "Tidak tersedia"}
                  </p>
                )}
                <p>
                  Nomor Kamar:{" "}
                  {(booking.detailBooking &&
                    booking.detailBooking[0]?.nomorKamar) ||
                    "Belum ditentukan"}
                </p>
                <p>Check-in: {formatDate(booking.tanggalCheckin)}</p>
                <p>Check-out: {formatDate(booking.tanggalCheckout)}</p>
                <p>Jumlah Tamu: {booking.jumlahTamu}</p>
                <p>
                  Harga per Kamar: Rp.{" "}
                  {(booking.detailBooking &&
                    booking.detailBooking[0]?.hargaPerUnitKamar.toLocaleString()) ||
                    "0"}
                </p>
                <p>Jumlah Kamar: {booking.jumlahPesanKamar}</p>
                <p>Asal Booking: {booking.asalBooking}</p>
                <p>Status Pembayaran: {getPembayaranStatus()}</p>
                <p>Total Bayar: Rp. {booking.totalBayar.toLocaleString()}</p>
              </div>
            </div>

            {/* Status Check-in */}
            <div className="p-4 border-b">
              {booking.detailBooking &&
                booking.detailBooking.map((item) => (
                  <CheckInStatus
                    key={item.idDetailBooking}
                    detailBooking={item}
                  />
                ))}
            </div>

            {/* Tombol Tutup */}
            <div className="p-4 text-right">
              <button
                onClick={() => navigate(-1)}
                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailPesananHotel;

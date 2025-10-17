import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "../sidebar/sidebar";
import { TbListDetails } from "react-icons/tb";
import { MdOutlinePayment } from "react-icons/md";
import { IoArrowBackOutline } from "react-icons/io5";

// Fungsi format Rupiah
const formatRupiah = (value) =>
  `Rp ${Number(value)
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

const ViewLaporan = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [pesanan, setPesanan] = useState(null);
  const [pembayaran, setPembayaran] = useState(null);
  const [detailPembayaran, setDetailPembayaran] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (id) {
      fetchData(id);
    }
  }, [id]);

  const fetchData = async (pesananId) => {
    setLoading(true);
    setError(null);

    try {
      console.log("Fetching data for Pesanan ID:", pesananId);

      // Fetch Pesanan Wisata
      const pesananRes = await axios.get(
        `${process.env.REACT_APP_API_URL}/pesananWisata/${pesananId}`
      );
      console.log("Pesanan Data:", pesananRes.data);
      setPesanan(pesananRes.data.data);

      // Fetch Pembayaran
      const pembayaranRes = await axios.get(
        `${process.env.REACT_APP_API_URL}/pembayaran/wisata/${pesananId}`
      );
      console.log("Pembayaran Data:", pembayaranRes.data);

      // Store pembayaran and detailPembayaran separately
      if (pembayaranRes.data.data) {
        setPembayaran(pembayaranRes.data.data);
        setDetailPembayaran(pembayaranRes.data.data.detailPembayaran || []);
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      setError(
        "Gagal mengambil data. Pastikan server API berjalan dan data tersedia."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar tetap fix di samping */}
      <Sidebar className="h-screen" />

      {/* Konten utama */}
      <div className="flex-1 p-6 overflow-y-auto h-screen">
        {/* Tombol Kembali */}
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-md bg-sky-200 hover:bg-gray-300 transition-all duration-200 shadow-sm"
        >
          <IoArrowBackOutline className="text-xl text-gray-700" />
        </button>

        <h1 className="text-2xl font-bold text-gray-800 mb-4">
          Detail Laporan Pesanan Wisata
        </h1>

        {error && <p className="text-red-500">{error}</p>}

        {loading ? (
          <p className="text-gray-500">Memuat data...</p>
        ) : (
          <div className="flex flex-col space-y-6">
            {/* Detail Pesanan Wisata */}
            <div className="bg-white shadow-md rounded-lg p-4">
              <h2 className="flex items-center text-blue-600 p-2 text-lg font-semibold mb-2 border-b pb-2">
                <TbListDetails className="mr-2 text-xl" /> Detail Pesanan Wisata
              </h2>
              {pesanan ? (
                <div>
                  <div className="py-2">
                    <strong>ID Pesanan:</strong>{" "}
                    {pesanan.idPesananWisata || "Tidak tersedia"}
                  </div>
                  <div className="py-2">
                    <strong>Jam Mulai:</strong>{" "}
                    {pesanan.jamMulaiKunjungan || "Tidak tersedia"}
                  </div>
                  <div className="py-2">
                    <strong>Jam Akhir:</strong>{" "}
                    {pesanan.jamSelesaiKunjungan || "Tidak tersedia"}
                  </div>

                  <h3 className="text-md font-semibold mt-4 mb-2 border-b pb-2">
                    Detail Wisata yang Dipesan
                  </h3>

                  {pesanan.detailPesanan && pesanan.detailPesanan.length > 0 ? (
                    pesanan.detailPesanan.map((detail, index) => (
                      <div
                        key={index}
                        className="border p-3 rounded-md mb-3 bg-gray-50"
                      >
                        <h4 className="font-medium text-blue-700">
                          {detail.wisata?.namaWisata || "Wisata Tidak Tersedia"}
                        </h4>
                        <ul className="text-gray-700">
                          <li className="py-1">
                            <strong>Harga Per Tiket:</strong>{" "}
                            {formatRupiah(detail.hargaPertiket || 0)}
                          </li>
                          <li className="py-1">
                            <strong>Jumlah Tiket:</strong>{" "}
                            {detail.jumlahTiket || "0"}
                          </li>
                          <li className="py-1">
                            <strong>Subtotal:</strong>{" "}
                            {formatRupiah(detail.subtotalBayar || 0)}
                          </li>
                        </ul>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500">
                      Tidak ada detail wisata yang ditemukan.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-gray-500">Data pesanan tidak ditemukan.</p>
              )}
            </div>

            {/* Detail Pembayaran */}
            <div className="bg-white shadow-md rounded-lg p-4">
              <h2 className="flex items-center text-blue-600 p-2 text-lg font-semibold mb-2 border-b pb-2">
                <MdOutlinePayment className="mr-2 text-xl" /> Detail Pembayaran
              </h2>
              {pembayaran ? (
                <div>
                  <ul className="text-gray-700 divide-y">
                    <li className="py-2">
                      <strong>ID Pembayaran:</strong>{" "}
                      {pembayaran.idPembayaran || "Tidak tersedia"}
                    </li>
                    <li className="py-2">
                      <strong>Jenis Transaksi:</strong>{" "}
                      {pembayaran.jenisTransaksi || "Tidak tersedia"}
                    </li>
                    <li className="py-2">
                      <strong>Tanggal Pembayaran:</strong>{" "}
                      {new Date(
                        pembayaran.tanggalPembayaran
                      ).toLocaleDateString("id-ID") || "Tidak tersedia"}
                    </li>
                    <li className="py-2">
                      <strong>Jenis Pembayaran:</strong>{" "}
                      {pembayaran.jenisPembayaran || "Tidak tersedia"}
                    </li>
                    <li className="py-2">
                      <strong>Sisa Bayar:</strong>{" "}
                      {formatRupiah(pembayaran.sisaBayar || 0)}
                    </li>
                    <li className="py-2">
                      <strong>Status Pembayaran:</strong>{" "}
                      {pembayaran.statusPembayaran || "Tidak tersedia"}
                    </li>
                  </ul>

                  {/* Detail Pembayaran dari detailPembayaran array */}
                  {detailPembayaran && detailPembayaran.length > 0 ? (
                    <div className="mt-4">
                      <h3 className="text-md font-semibold mb-2 border-b pb-2">
                        Rincian Pembayaran
                      </h3>
                      {detailPembayaran.map((detail, index) => (
                        <div
                          key={index}
                          className="border p-3 rounded-md mb-3 bg-gray-50"
                        >
                          <ul className="text-gray-700">
                            <li className="py-1">
                              <strong>ID Detail:</strong>{" "}
                              {detail.idDetailPembayaran || "Tidak tersedia"}
                            </li>
                            <li className="py-1">
                              <strong>Metode Pembayaran:</strong>{" "}
                              {detail.metodePembayaran || "Tidak tersedia"}
                            </li>

                            <li className="py-1">
                              <strong>Status Bayar:</strong>{" "}
                              {detail.statusBayar || "Tidak tersedia"}
                            </li>
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 mt-4">
                      Tidak ada detail pembayaran yang ditemukan.
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-gray-500">
                  Belum ada pembayaran untuk pesanan ini.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ViewLaporan;

import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../../sidebarResto/sidebarResto";
import {
  FaUtensils,
  FaReceipt,
  FaMoneyBillWave,
  FaArrowLeft,
} from "react-icons/fa";

const ViewLaporanResto = () => {
  const { idPesananResto } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const currentDate = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const formatRupiah = (value) =>
    `Rp ${Number(value)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  useEffect(() => {
    if (!idPesananResto) {
      setError("ID Pesanan tidak valid");
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/laporan/resto/${idPesananResto}`
        );
        const result = await response.json();

        if (response.ok) {
          setData(result.data);
        } else {
          setError(result.msg);
        }
      } catch (error) {
        setError("Gagal mengambil data laporan");
        console.error("Error fetching laporan data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [idPesananResto]);

  if (loading) return <p className="text-center mt-10">Loading...</p>;
  if (error) return <p className="text-center mt-10 text-red-500">{error}</p>;

  return (
    <div className="flex h-screen bg-white">
      <Sidebar className="h-screen" />
      <div className="flex-1 p-6 overflow-x-auto h-screen">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            Laporan Detail Transaksi Resto
          </h1>
          <div className="text-right">
            <p className="text-sm text-gray-700 font-medium">Admin</p>
            <p className="text-xs text-gray-500">{currentDate}</p>
          </div>
        </div>
        {/* Pesanan */}
        <div className="bg-white p-4 rounded-lg shadow-md mb-4 border border-gray-300">
          <div className="flex justify-between items-center mb-4 border-b pb-2">
            <h2 className="text-lg font-semibold text-blue-500 flex items-center">
              <FaReceipt className="mr-2 text-blue-500" /> Pesanan
            </h2>
            <button
              onClick={() => navigate("/admin/resto/laporan")}
              className="flex items-center  hover:text-blue-500 text-blue-300 font-light py-2 px-4 transition"
            >
              <FaArrowLeft className="mr-2 mt-1" /> Kembali
            </button>
          </div>
          <div className="grid grid-cols-2 gap-x-2 mb-4">
            <div className="border border-gray-300 rounded-md overflow-hidden">
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  ID Pesanan:{" "}
                  <span className="font-semibold">{data.idPesananResto}</span>
                </div>
              </div>
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  Nama Pelanggan:{" "}
                  <span className="font-normal">
                    {data.pelanggan?.namaPelanggan || "N/A"}
                  </span>
                </div>
              </div>
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  Nomor Meja:{" "}
                  <span className="font-normal">
                    {data.meja?.nomorMeja || "N/A"}
                  </span>
                </div>
              </div>
              <div className="p-2 bg-white">
                <div className="font-normal">
                  Jenis Pesanan:{" "}
                  <span className="font-normal bg-blue-100  text-blue-500 px-1 rounded">
                    {data.jenisPesanan}
                  </span>
                </div>
              </div>
            </div>

            <div className="border border-gray-300 rounded-md overflow-hidden">
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  Tanggal Kehadiran:{" "}
                  <span className="font-normal">
                    {new Date(data.tanggalKehadiran).toLocaleDateString(
                      "id-ID"
                    )}
                  </span>
                </div>
              </div>
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  Jumlah Item Pesanan:{" "}
                  <span className="font-normal">{data.jumlahPesan}</span>
                </div>
              </div>
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  Total Bayar:{" "}
                  <span className="font-normal ">
                    {formatRupiah(data.totalBayar)}
                  </span>
                </div>
              </div>
              <div className="p-2 bg-white">
                <div className="font-normal">
                  Status Makanan:{" "}
                  <span className="font-normal bg-red-100  text-red-500 px-1 rounded">
                    {data.detailPesananResto?.[0]?.statusMakanan || "Menunggu"}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <h2 className="text-lg font-semibold text-green-500 mb-2 border-b pb-2 flex items-center">
            <FaUtensils className="mr-2 text-green-500" /> Item Pesanan
          </h2>

          <div className="grid grid-cols-1 gap-y-2">
            {data.detailPesananResto.map((item, index) => (
              <div
                key={index}
                className="border border-gray-300 rounded-md overflow-hidden"
              >
                <div className="border-b border-gray-300 p-2 bg-white">
                  <div className="font-normal">
                    Menu:{" "}
                    <span className="font-normal">
                      {item.menu?.namaMenu || "Tidak ada nama"}
                    </span>
                  </div>
                </div>
                <div className="border-b border-gray-300 p-2 bg-white">
                  <div className="font-normal">
                    Harga:{" "}
                    <span className="font-normal">
                      {formatRupiah(item.menu?.hargaMenu || 0)}
                    </span>
                  </div>
                </div>
                <div className=" border-b border-gray-300 p-2 bg-white">
                  <div className="font-normal">
                    Jumlah:{" "}
                    <span className="font-normal">
                      {item.jumlahItemPesan || 0}
                    </span>
                  </div>
                </div>
                <div className="p-2 bg-white">
                  <div className="font-normal">
                    Subtotal:{" "}
                    <span className="font-normal">
                      {formatRupiah(item.subtotalBayar || 0)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Detail Pembayaran */}
        <div className="bg-white p-4 rounded-lg shadow-md border border-gray-300">
          <h2 className="text-lg font-semibold text-yellow-500 mb-3 border-b pb-2 flex items-center">
            <FaMoneyBillWave className="mr-2 text-yellow-500" /> Pembayaran
          </h2>

          <div className="grid grid-cols-2 gap-x-2">
            <div className="border border-gray-300 rounded-md overflow-hidden">
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  ID Pembayaran:{" "}
                  <span className="font-semibold">
                    {data.pembayarans?.[0]?.idPembayaran || "N/A"}
                  </span>
                </div>
              </div>
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  Metode Pembayaran:{" "}
                  <span className="font-normal">
                    {data.pembayarans?.[0]?.metodePembayaran || "N/A"}
                  </span>
                </div>
              </div>
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  Jenis Pembayaran:{" "}
                  <span className="font-normal">
                    {data.pembayarans?.[0]?.jenisPembayaran || "N/A"}
                  </span>
                </div>
              </div>
              <div className="p-2 bg-white">
                <div className="font-normal">
                  Tanggal Pembayaran:{" "}
                  <span className="font-normal">
                    {data.pembayarans?.[0]?.tanggalPembayaran
                      ? new Date(
                          data.pembayarans[0].tanggalPembayaran
                        ).toLocaleDateString("id-ID")
                      : "N/A"}
                  </span>
                </div>
              </div>
            </div>

            <div className="border border-gray-300 rounded-md overflow-hidden">
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  Total Tagihan:{" "}
                  <span className="font-normal ">
                    {formatRupiah(data.pembayarans?.[0]?.totalTagihan || 0)}
                  </span>
                </div>
              </div>
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  Sisa Bayar:{" "}
                  <span className="font-normal">
                    {formatRupiah(data.pembayarans?.[0]?.sisaBayar || 0)}
                  </span>
                </div>
              </div>
              <div className="border-b border-gray-300 p-2 bg-white">
                <div className="font-normal">
                  Status Pembayaran:{" "}
                  <span className="font-normal bg-yellow-100  text-yellow-500 px-1 rounded">
                    {data.pembayarans?.[0]?.statusPembayaran || "Pending"}
                  </span>
                </div>
              </div>
              <div className="p-2 bg-white">
                <div className="font-normal">
                  Status Pelunasan:{" "}
                  <span className="font-normal bg-green-100  text-green-500 px-1 rounded">
                    {data.pembayarans?.[0]?.detailPembayaran?.[0]
                      ?.statusBayar || "Belum Lunas"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewLaporanResto;

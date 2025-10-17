import React, { useEffect, useState } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useParams } from "react-router-dom";

const PelunasanPembayaran = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [pesananData, setPesananData] = useState(null);
  const [pembayaranData, setPembayaranData] = useState(null);
  const [detailPembayaranData, setDetailPembayaranData] = useState([]);

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  // State for the new payment
  const [newPayment, setNewPayment] = useState({
    idPembayaran: "", // Will be set from existing payment
    jenisPembayaran: "", // Read-only, from existing payment
    metodePembayaran: "Cash", // For the new detail payment
    nominalBayar: "",
    kembalian: 0,
  });

  const [sisaBayar, setSisaBayar] = useState(0);
  const [totalBayar, setTotalBayar] = useState(0);
  const [bayarSebelumnya, setBayarSebelumnya] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [idPesanan, setIdPesanan] = useState("");

  const formatDate = (date) => {
    const options = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return date.toLocaleDateString("id-ID", options);
  };

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  // Generate new detail payment ID
  const generateDetailPaymentId = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hour = String(now.getHours()).padStart(2, "0");
    const minute = String(now.getMinutes()).padStart(2, "0");
    const second = String(now.getSeconds()).padStart(2, "0");
    return `DP/${year}${month}${day}${hour}${minute}${second}`;
  };

  useEffect(() => {
    if (!id) {
      setError("ID Pembayaran tidak ditemukan");
      setLoading(false);
      return;
    }

    const fetchPembayaranData = async () => {
      try {
        // Directly get the payment data using the ID from URL parameter
        const paymentResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/pembayaranPesanan/${id}`
        );

        if (paymentResponse.status === 200) {
          const paymentData = paymentResponse.data.data;

          // Get detail payments for this payment ID
          const detailResponse = await axios.get(
            `${process.env.REACT_APP_API_URL}/detailpembayaran/${id}`
          );
          let detailData = [];

          if (detailResponse.status === 200) {
            detailData = detailResponse.data.data;
          }

          // Set payment and detail payment data
          setPembayaranData(paymentData);
          setDetailPembayaranData(detailData);

          // Calculate total already paid
          const totalPaid = detailData.reduce(
            (sum, detail) => sum + parseFloat(detail.nominalBayar || 0),
            0
          );

          setBayarSebelumnya(totalPaid);

          // Set remaining balance - FIX: Use paymentData.totalTagihan instead of any sisaBayar field
          const remaining = Math.max(
            0,
            parseFloat(paymentData.totalTagihan) - totalPaid
          );
          setSisaBayar(remaining);
          setTotalBayar(parseFloat(paymentData.totalTagihan));

          // Set payment ID and payment type for the new payment
          // FIX: Only set default nominal if there's still a remaining balance
          setNewPayment((prev) => ({
            ...prev,
            idPembayaran: paymentData.idPembayaran,
            jenisPembayaran: paymentData.jenisPembayaran || "N/A",
            nominalBayar: remaining > 0 ? remaining.toString() : "",
          }));

          // Fetch the order data based on the payment type
          if (paymentData.idPesananWisata) {
            const wisataResponse = await axios.get(
              `${process.env.REACT_APP_API_URL}/pesananWisata/${paymentData.idPesananWisata}`
            );
            setPesananData(wisataResponse.data.data);
            setIdPesanan(paymentData.idPesananWisata);
          } else if (paymentData.idBooking) {
            const bookingResponse = await axios.get(
              `${process.env.REACT_APP_API_URL}/booking/${paymentData.idBooking}`
            );
            setPesananData(bookingResponse.data.data);
            setIdPesanan(paymentData.idBooking);
          } else if (paymentData.idPesananResto) {
            const restoResponse = await axios.get(
              `${process.env.REACT_APP_API_URL}/pesananResto/${paymentData.idPesananResto}`
            );
            setPesananData(restoResponse.data.data);
            setIdPesanan(paymentData.idPesananResto);
          }

          // FIX: Check if payment is already fully paid
          if (remaining <= 0) {
            setError("Pembayaran sudah lunas. Tidak perlu pelunasan lagi.");
          }
        }

        setLoading(false);
      } catch (error) {
        console.error("Error fetching payment data:", error);
        setError(`Gagal mengambil data pembayaran: ${error.message}`);
        setLoading(false);
      }
    };

    fetchPembayaranData();

    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    return () => clearInterval(intervalId);
  }, [id]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    if (name === "nominalBayar") {
      const sanitizedValue = value.replace(/^0+/, "").replace(/[^0-9]/g, "");
      const nominal = sanitizedValue === "" ? 0 : parseFloat(sanitizedValue);

      // FIX: Calculate kembalian properly
      const kembalian = nominal > sisaBayar ? nominal - sisaBayar : 0;

      setNewPayment({
        ...newPayment,
        [name]: sanitizedValue,
        kembalian,
      });
    } else {
      setNewPayment({
        ...newPayment,
        [name]: value,
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const nominal = parseFloat(newPayment.nominalBayar || 0);

      if (nominal <= 0) {
        setError("Nominal pembayaran harus lebih dari 0");
        return;
      }

      // Check if payment is already fully paid
      if (sisaBayar <= 0) {
        setError("Pembayaran sudah lunas. Tidak perlu pelunasan lagi.");
        return;
      }

      // Generate new detail payment ID
      const idDetailPembayaran = generateDetailPaymentId();

      // Add current date to the detail payment
      const currentDate = new Date().toISOString();

      // Calculate the new payment amount (not exceeding remaining payment)
      const paymentAmount = Math.min(nominal, sisaBayar);

      // Calculate if this payment will fully settle the transaction
      const willBeFullyPaid = sisaBayar - paymentAmount <= 0;

      // Kirim ke backend, biarkan backend yang hitung sisa bayar & status
      const detailPaymentData = {
        idDetailPembayaran,
        idPembayaran: newPayment.idPembayaran,
        metodePembayaran: newPayment.metodePembayaran,
        nominalBayar: paymentAmount,
        tanggalPembayaran: currentDate,
      };

      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/detailPembayaran`,
        detailPaymentData,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (response.status === 201) {
        setSuccess(true);

        // Redirect setelah sukses
        setTimeout(() => {
          // If payment is now fully paid (lunas), redirect to ticket printing page
          if (willBeFullyPaid) {
            const params = new URLSearchParams();
            if (pembayaranData.idPesananWisata) {
              params.append("id", pembayaranData.idPesananWisata);
            }
            if (pembayaranData.idBooking) {
              params.append("idBooking", pembayaranData.idBooking);
            }
            if (pembayaranData.idPesananResto) {
              params.append("idResto", pembayaranData.idPesananResto);
            }

            navigate(`/loket/cetaktiket?${params.toString()}`);
          } else {
            // Otherwise use the existing redirect logic for partial payments
            if (pembayaranData.idPesananWisata) {
              navigate(
                `/loket/reservasi?id=${encodeURIComponent(
                  pembayaranData.idPesananWisata
                )}`
              );
            } else if (pembayaranData.idBooking) {
              navigate(
                `/loket/transaksibooking?id=${encodeURIComponent(
                  pembayaranData.idBooking
                )}`
              );
            } else if (pembayaranData.idPesananResto) {
              navigate(
                `/loket/transaksiresto?id=${encodeURIComponent(
                  pembayaranData.idPesananResto
                )}`
              );
            } else {
              navigate("/loket/dashboard");
            }
          }
        }, 1500);
      }
    } catch (error) {
      console.error("Error submitting payment:", error);
      setError(`Gagal menyimpan pembayaran: ${error.message}`);
    }
  };

  // FIX: Add function to display history of payments
  const renderPaymentHistory = () => {
    if (!detailPembayaranData || detailPembayaranData.length === 0) {
      return (
        <div className="p-4 bg-gray-100 rounded-md mb-4">
          <p className="text-gray-600">
            Belum ada riwayat pembayaran sebelumnya
          </p>
        </div>
      );
    }

    return (
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-2">
          Riwayat Pembayaran Sebelumnya
        </h3>
        <div className="bg-gray-50 rounded-md overflow-hidden">
          <table className="w-full border-collapse">
            <thead className="bg-gray-100">
              <tr>
                <th className="py-2 px-4 text-left text-sm">No</th>
                <th className="py-2 px-4 text-left text-sm">Tanggal</th>
                <th className="py-2 px-4 text-left text-sm">Metode</th>
                <th className="py-2 px-4 text-right text-sm">Nominal</th>
              </tr>
            </thead>
            <tbody>
              {detailPembayaranData.map((detail, index) => (
                <tr key={index} className="border-t">
                  <td className="py-2 px-4 text-sm">{index + 1}</td>
                  <td className="py-2 px-4 text-sm">
                    {detail.tanggalPembayaran
                      ? new Date(detail.tanggalPembayaran).toLocaleDateString(
                          "id-ID"
                        )
                      : new Date(detail.createdAt).toLocaleDateString("id-ID")}
                  </td>
                  <td className="py-2 px-4 text-sm">
                    {detail.metodePembayaran}
                  </td>
                  <td className="py-2 px-4 text-right text-sm font-medium">
                    Rp. {parseFloat(detail.nominalBayar).toLocaleString()}
                  </td>
                </tr>
              ))}
              <tr className="border-t bg-gray-100">
                <td colSpan="3" className="py-2 px-4 text-sm font-medium">
                  Total Pembayaran
                </td>
                <td className="py-2 px-4 text-right text-sm font-bold">
                  Rp. {bayarSebelumnya.toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar tetap */}
      <Sidebar />

      {/* Kontainer kanan */}
      <div className="flex-1 flex flex-col">
        {/* Header tetap */}
        <div className="bg-sky-100 shadow-md z-10">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              PELUNASAN PEMBAYARAN
            </div>
            <div className="flex items-center space-x-4">
              {/* Notifikasi */}
              <div
                className="relative cursor-pointer"
                onClick={toggleNotifications}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-gray-700"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 17h5l-1.405-1.405M18 14.158V11a6 6 0 00-4-5.659V5a2 2 0 10-4 0v.341A6 6 0 006 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border rounded-md shadow-lg z-10">
                    <div className="p-3 border-b">
                      <h3 className="font-semibold">Notifikasi</h3>
                    </div>
                    <div className="p-3">
                      <p className="text-sm text-gray-600">
                        Tidak ada notifikasi baru
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Profil */}
              <div className="flex items-center">
                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-gray-700"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                </div>
                <div className="ml-2">
                  <div className="text-sm font-semibold">Loket</div>
                  <div className="text-xs text-gray-500">
                    {formatDate(currentDate)}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">
              PELUNASAN PEMBAYARAN
            </h2>
          </div>
        </div>

        {/* Konten scrollable */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
          <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-6">
            {loading ? (
              <div className="flex justify-center items-center p-8">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            ) : error ? (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
                {/* FIX: Add back button if already paid */}
                {error.includes("sudah lunas") && (
                  <div className="mt-4">
                    <button
                      onClick={() => navigate(-1)}
                      className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600"
                    >
                      Kembali
                    </button>
                  </div>
                )}
              </div>
            ) : success ? (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                Pelunasan pembayaran berhasil disimpan. Anda akan dialihkan ke
                halaman Rincian Pesanan.
              </div>
            ) : (
              <>
                <div className="mb-8 text-center">
                  <h1 className="text-2xl font-bold text-gray-800 mb-2">
                    PELUNASAN PEMBAYARAN
                  </h1>
                  <div className="text-3xl font-bold text-blue-500">
                    Rp.{sisaBayar ? sisaBayar.toLocaleString() : "0"}
                  </div>
                </div>

                {/* FIX: Add payment history section */}
                {renderPaymentHistory()}

                <div className="mb-8">
                  <h2 className="text-xl font-semibold mb-4 text-center">
                    DETAIL PELUNASAN
                  </h2>

                  <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 gap-6">
                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          ID PEMBAYARAN
                        </label>
                        <input
                          type="text"
                          value={newPayment.idPembayaran}
                          className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                          readOnly
                        />
                      </div>

                      {idPesanan && (
                        <div className="form-group">
                          <label className="block text-gray-700 mb-2">
                            ID PESANAN
                          </label>
                          <input
                            type="text"
                            value={idPesanan}
                            className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                            readOnly
                          />
                        </div>
                      )}

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          JENIS PEMBAYARAN
                        </label>
                        <input
                          type="text"
                          value={newPayment.jenisPembayaran}
                          className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                          readOnly
                        />
                      </div>

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          TOTAL TAGIHAN
                        </label>
                        <input
                          type="text"
                          value={`Rp. ${totalBayar.toLocaleString()}`}
                          className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                          readOnly
                        />
                      </div>

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          PEMBAYARAN SEBELUMNYA
                        </label>
                        <input
                          type="text"
                          value={`Rp. ${bayarSebelumnya.toLocaleString()}`}
                          className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                          readOnly
                        />
                      </div>

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          SISA TAGIHAN
                        </label>
                        <input
                          type="text"
                          value={`Rp. ${sisaBayar.toLocaleString()}`}
                          className="w-full border border-gray-300 rounded-md p-2 bg-gray-100"
                          readOnly
                        />
                      </div>

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          METODE PEMBAYARAN
                        </label>
                        <select
                          name="metodePembayaran"
                          value={newPayment.metodePembayaran}
                          onChange={handleInputChange}
                          className="w-full border border-gray-300 rounded-md p-2"
                        >
                          <option value="Cash">CASH</option>
                          <option value="QRIS">QRIS</option>
                    
                        </select>
                      </div>

                      <div className="form-group">
                        <label className="block text-gray-700 mb-2">
                          NOMINAL PELUNASAN
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                            Rp.
                          </span>
                          <input
                            type="text"
                            name="nominalBayar"
                            value={newPayment.nominalBayar}
                            onChange={handleInputChange}
                            className="w-full border border-gray-300 rounded-md p-2 pl-10"
                          />
                        </div>
                      </div>

                      {newPayment.kembalian > 0 && (
                        <div className="form-group">
                          <label className="block text-gray-700 mb-2">
                            KEMBALIAN
                          </label>
                          <input
                            type="text"
                            value={`Rp. ${newPayment.kembalian.toLocaleString()}`}
                            className="w-full border border-gray-300 rounded-md p-2 bg-gray-100 text-green-600 font-bold"
                            readOnly
                          />
                        </div>
                      )}

                      <div className="mt-6 flex space-x-4">
                        <button
                          type="button"
                          onClick={() => navigate(-1)}
                          className="w-1/2 bg-gray-500 text-white py-3 px-4 rounded-md font-semibold hover:bg-gray-600"
                        >
                          BATAL
                        </button>
                        <button
                          type="submit"
                          className="w-1/2 bg-green-500 text-white py-3 px-4 rounded-md font-semibold hover:bg-green-600"
                        >
                          PROSES PELUNASAN
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PelunasanPembayaran;

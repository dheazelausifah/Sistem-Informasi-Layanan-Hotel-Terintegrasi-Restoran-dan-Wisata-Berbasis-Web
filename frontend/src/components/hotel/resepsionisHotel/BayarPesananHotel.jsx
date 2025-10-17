import React, { useState, useEffect } from "react";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { format } from "date-fns";
import CustomAlert from "./CustomAlert";

const BayarPesananHotel = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { idBooking: paramIdBooking } = useParams();

  // State untuk semua data yang diperlukan
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookingData, setBookingData] = useState(null);
  const [pesananWisataData, setPesananWisataData] = useState(null);
  const [pesananRestoData, setPesananRestoData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State untuk form pembayaran
  const [idPembayaran, setIdPembayaran] = useState("");
  const [jenisPembayaran, setJenisPembayaran] = useState("penuh");
  const [metodePembayaran, setMetodePembayaran] = useState("");
  const [nominalBayar, setNominalBayar] = useState("");
  const [kembalian, setKembalian] = useState(0);
  const [sisaBayar, setSisaBayar] = useState(0);
  const [totalBayar, setTotalBayar] = useState(0);
  const [jenisTransaksi, setJenisTransaksi] = useState("hotel");

  // State untuk tracking pesanan
  const [orderType, setOrderType] = useState("hotel");
  const [pembayaranData, setPembayaranData] = useState({
    idPesananWisata: "",
    idPesananResto: "",
    idBooking: "",
  });

  // State untuk alert
  const [showAlert, setShowAlert] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    title: "",
    message: "",
    icon: "",
    confirmText: "OK",
  });

  // Generate ID Pembayaran otomatis
  useEffect(() => {
    const today = new Date();
    setIdPembayaran(`PMB${format(today, "yyyyMMddHHmmss")}`);
  }, []);

  // Helper function to safely get customer name
  const getCustomerName = (data) => {
    if (!data) return "-";

    // Check various possible properties for customer name
    const possibleNames = [
      data.namaPelanggan,
      data.namaTamu,
      data.namaCustomer,
      data.pelanggan?.namaPelanggan,
      data.pelanggan?.nama,
      data.customer?.nama,
      data.customer?.namaPelanggan,
      data.tamu?.nama,
      data.tamu?.namaPelanggan,
    ];

    for (const name of possibleNames) {
      if (name && name.trim() !== "") {
        return name;
      }
    }

    return "-";
  };

  // PERBAIKAN: Fetch data pesanan saat komponen dimuat dengan prioritas dari state DetailPesananWisata
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // PRIORITAS 1: Data dari DetailPesananWisata (melalui state)
        if (location.state && location.state.idPesananWisata) {
          console.log(
            "Processing pesanan wisata from DetailPesananWisata state:",
            location.state
          );

          const {
            idPesananWisata,
            idPelanggan,
            totalBayar: totalFromState,
            pesananWisataData: wisataData,
            pesananDetail,
            jenisTransaksi: jenisFromState,
          } = location.state;

          // Set data pesanan wisata langsung dari state
          const pesananWisataInfo = {
            idPesananWisata,
            idPelanggan,
            totalBayar: totalFromState || 0,
            ...wisataData,
            namaPelanggan:
              getCustomerName(pesananDetail) || getCustomerName(wisataData),
            detail: pesananDetail?.detail || [],
          };

          setPesananWisataData(pesananWisataInfo);
          setOrderType("wisata");
          setJenisTransaksi("hotel");

          setPembayaranData({
            idBooking: "",
            idPesananWisata: idPesananWisata,
            idPesananResto: "",
          });

          const totalAmount = totalFromState || 0;
          setTotalBayar(totalAmount);
          setNominalBayar(totalAmount.toString());
          setSisaBayar(0);

          console.log("Pesanan wisata data processed:", pesananWisataInfo);

          setLoading(false);
          return;
        }

        // PRIORITAS 2-4: Fallback ke method lama untuk backward compatibility
        console.log("No direct state data, falling back to URL/sessionStorage");

        // Get IDs from URL parameters atau state
        const queryParams = new URLSearchParams(location.search);
        const idBookingFromUrl =
          queryParams.get("idBooking") || queryParams.get("id");
        const idWisataFromUrl = queryParams.get("idPesananWisata");
        const idRestoFromUrl = queryParams.get("idPesananResto");

        const idBookingFromState = location.state?.bookingId || paramIdBooking;
        const idWisataFromState = location.state?.idPesananWisata;
        const idRestoFromState = location.state?.idPesananResto;

        const idBookingFromStorage = sessionStorage.getItem(
          "latestBookingHotelId"
        );
        const idWisataFromStorage = sessionStorage.getItem("latestPesananId");
        const idRestoFromStorage = sessionStorage.getItem(
          "latestPesananRestoId"
        );

        const idBooking =
          idBookingFromUrl || idBookingFromState || idBookingFromStorage || "";
        const idPesananWisata =
          idWisataFromUrl || idWisataFromState || idWisataFromStorage || "";
        const idPesananResto =
          idRestoFromUrl || idRestoFromState || idRestoFromStorage || "";

        console.log("ID Booking:", idBooking);
        console.log("ID Pesanan Wisata:", idPesananWisata);
        console.log("ID Pesanan Resto:", idPesananResto);

        if (!idBooking && !idPesananWisata && !idPesananResto) {
          setError("Tidak ada ID pesanan yang ditemukan");
          setLoading(false);
          return;
        }

        // Determine order type and transaction type
        const hasMultiplePesanan =
          [idBooking, idPesananWisata, idPesananResto].filter((id) => id)
            .length > 1;

        if (hasMultiplePesanan) {
          setOrderType("layanan tambahan");
          setJenisTransaksi("layanan tambahan");
        } else if (idBooking) {
          setOrderType("hotel");
          setJenisTransaksi("hotel");
        } else if (idPesananWisata) {
          setOrderType("wisata");
          setJenisTransaksi("hotel");
        }

        setPembayaranData({
          idBooking: idBooking,
          idPesananWisata: idPesananWisata,
          idPesananResto: idPesananResto,
        });

        let totalAmount = 0;
        const apiCalls = [];

        // Fetch hotel booking data if available
        if (idBooking) {
          const fetchBookingData = async () => {
            try {
              console.log("Fetching hotel booking data for ID:", idBooking);
              const response = await axios.get(
                `${process.env.REACT_APP_API_URL}/booking/${idBooking}`
              );

              if (response.status === 200) {
                const data = response.data.data || response.data;
                console.log("Hotel booking data received:", data);

                // Process booking data with proper name extraction
                const processedBookingData = {
                  ...data,
                  namaPelanggan: getCustomerName(data),
                };

                setBookingData(processedBookingData);

                const hotelTotal = parseFloat(data.totalBayar || 0);
                totalAmount += hotelTotal;
                console.log("Updated total amount with hotel:", totalAmount);
              }
              return true;
            } catch (error) {
              console.error("Error fetching hotel booking data:", error);
              return false;
            }
          };
          apiCalls.push(fetchBookingData());
        }

        // Fetch wisata data if available
        if (idPesananWisata) {
          const fetchPesananWisata = async () => {
            try {
              console.log(
                "Fetching wisata order data for ID:",
                idPesananWisata
              );
              const response = await axios.get(
                `${
                  process.env.REACT_APP_API_URL
                }/pesananWisata/${encodeURIComponent(idPesananWisata)}`
              );

              if (response.status === 200) {
                const data = response.data.data;
                console.log("Wisata order data received:", data);

                // Process wisata data with proper name extraction
                const processedWisataData = {
                  ...data,
                  namaPelanggan: getCustomerName(data),
                };

                setPesananWisataData(processedWisataData);

                totalAmount += parseFloat(data.totalBayar || 0);
                console.log("Updated total amount with wisata:", totalAmount);
              }
              return true;
            } catch (error) {
              console.error("Error fetching wisata order data:", error);
              return false;
            }
          };
          apiCalls.push(fetchPesananWisata());
        }

        // Fetch resto data if available
        if (idPesananResto) {
          const fetchPesananResto = async () => {
            try {
              console.log("Fetching resto order data for ID:", idPesananResto);
              const response = await axios.get(
                `${
                  process.env.REACT_APP_API_URL
                }/pesananResto/${encodeURIComponent(idPesananResto)}`
              );

              const data = response.data?.data || response.data;
              if (data && data.totalBayar) {
                console.log("Resto order data received:", data);

                // Process resto data with proper name extraction
                const processedRestoData = {
                  ...data,
                  namaPelanggan: getCustomerName(data),
                };

                setPesananRestoData(processedRestoData);

                totalAmount += parseFloat(data.totalBayar || 0);
                console.log("Updated total amount with resto:", totalAmount);
              }
              return true;
            } catch (error) {
              console.error("Error fetching resto order data:", error);
              return false;
            }
          };
          apiCalls.push(fetchPesananResto());
        }

        // Wait for all API calls to complete
        Promise.all(apiCalls).then((results) => {
          const anyFailed = results.includes(false);

          if (anyFailed) {
            setError("Gagal mengambil data pesanan");
          } else {
            setTotalBayar(totalAmount);
            setNominalBayar(totalAmount.toString());
            setSisaBayar(0);
            console.log("Final total amount:", totalAmount);
          }

          setLoading(false);
        });
      } catch (err) {
        console.error("Error saat mengambil data pesanan:", err);
        setError("Gagal mengambil data pesanan dari server");
        showErrorAlert("Gagal mengambil data pesanan dari server");
        setLoading(false);
      }
    };

    fetchData();
  }, [location, paramIdBooking]);

  // Handle jenis pembayaran change
  const handleJenisPembayaranChange = (e) => {
    const jenisValue = e.target.value;
    setJenisPembayaran(jenisValue);

    let nominalBayarValue = totalBayar;
    let sisaBayarValue = 0;

    if (jenisValue === "DP") {
      nominalBayarValue = Math.ceil(totalBayar / 2);
      sisaBayarValue = totalBayar - nominalBayarValue;
    }

    setNominalBayar(nominalBayarValue.toString());
    setSisaBayar(sisaBayarValue);
    setKembalian(0);
  };

  // Handle nominal bayar change
  const handleNominalChange = (e) => {
    const value = e.target.value;

    if (metodePembayaran !== "Cash") return;
    if (!/^\d*$/.test(value)) return;

    const numericValue = value === "" ? 0 : parseInt(value, 10);

    let sisaBayarValue = 0;
    let kembalianValue = 0;

    if (jenisPembayaran === "penuh") {
      if (numericValue >= totalBayar) {
        sisaBayarValue = 0;
        kembalianValue = numericValue - totalBayar;
      } else {
        sisaBayarValue = totalBayar - numericValue;
        kembalianValue = 0;
      }
    } else {
      const minDP = Math.ceil(totalBayar / 2);
      if (numericValue >= totalBayar) {
        sisaBayarValue = 0;
        kembalianValue = numericValue - totalBayar;
      } else if (numericValue >= minDP) {
        sisaBayarValue = totalBayar - numericValue;
        kembalianValue = 0;
      } else {
        sisaBayarValue = totalBayar - minDP;
        return;
      }
    }

    setNominalBayar(value);
    setSisaBayar(sisaBayarValue);
    setKembalian(kembalianValue);
  };

  // Function untuk menampilkan alert sukses
  const showSuccessAlert = (message) => {
    console.log("=== DEBUG showSuccessAlert ===");

    // Jika ada pesanan wisata, tampilkan pilihan untuk cetak tiket
    if (pembayaranData.idPesananWisata && pesananWisataData) {
      console.log("✅ Setting alert with cetak tiket option");
      setAlertConfig({
        title: "Pembayaran Berhasil",
        message: message + "\n\nTiket wisata akan dicetak otomatis.",
        icon: "success",
        confirmText: "OK & Cetak Tiket",
      });
    } else {
      console.log("❌ Setting normal alert");
      setAlertConfig({
        title: "Berhasil",
        message: message,
        icon: "success",
        confirmText: "OK",
      });
    }
    setShowAlert(true);
  };

  // Function untuk menampilkan alert error
  const showErrorAlert = (message) => {
    setAlertConfig({
      title: "Gagal",
      message: message,
      icon: "error",
      confirmText: "OK",
    });
    setShowAlert(true);
  };

  // Handler untuk tombol OK pada alert sukses
  const handleSuccessConfirm = () => {
    console.log("=== DEBUG handleSuccessConfirm ===");
    console.log("pembayaranData:", pembayaranData);
    console.log("pesananWisataData:", pesananWisataData);
    console.log("idPesananWisata:", pembayaranData.idPesananWisata);

    // TAMBAHAN: Jika ada pesanan wisata, navigate ke cetak tiket
    if (pembayaranData.idPesananWisata && pesananWisataData) {
      console.log("✅ Kondisi terpenuhi - Navigating to cetak tiket");
      navigate("/resepsionis/cetak-wisata-hotel", {
        state: {
          idPesananWisata: pembayaranData.idPesananWisata,
          pesananWisataData: pesananWisataData,
          pesananDetail: {
            namaPelanggan: pesananWisataData.namaPelanggan,
            totalBayar: pesananWisataData.totalBayar,
            tanggalKunjungan: pesananWisataData.tanggalKunjungan,
            detail: pesananWisataData.detailPesanan || [],
          },
        },
      });
    } else {
      console.log("❌ Kondisi tidak terpenuhi - Navigating to booking status");
      console.log("Reason: idPesananWisata =", pembayaranData.idPesananWisata);
      console.log("Reason: pesananWisataData =", !!pesananWisataData);

      // Jika tidak ada pesanan wisata, kembali ke booking status
      navigate("/resepsionis/hotel/booking-status");
    }
  };

  // Determine if nominalBayar should be read-only
  const isNominalReadOnly =
    jenisPembayaran === "DP" || metodePembayaran !== "Cash";

  // Improved function untuk fetch restaurant orders berdasarkan booking ID
  const fetchRestaurantOrdersByBooking = async (idBooking) => {
    try {
      console.log("🔍 Fetching restaurant orders for booking:", idBooking);
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/pesanan-resto/by-booking/${idBooking}`
      );

      if (response.data && response.data.data) {
        console.log(
          "✅ Restaurant orders fetched successfully:",
          response.data.data.length,
          "orders found"
        );
        return response.data.data;
      }

      return [];
    } catch (error) {
      console.error(
        "❌ Error fetching restaurant orders:",
        error.response?.data || error.message
      );
      return [];
    }
  };

  // Enhanced handleSubmit function
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const tanggalPembayaran = format(new Date(), "yyyy-MM-dd");

      // Step 1: Ambil idBooking
      let idBooking = null;
      if (pembayaranData?.idBooking && pembayaranData.idBooking !== "") {
        idBooking = pembayaranData.idBooking;
      } else {
        idBooking =
          sessionStorage.getItem("latestBookingHotelId") ||
          localStorage.getItem("latestBookingHotelId");
      }

      console.log("=== PAYMENT INITIALIZATION ===");
      console.log("idBooking found:", idBooking);
      console.log("================================");

      // Step 2: AUTO-DETECT restaurant orders jika ada booking
      let idPesananResto = null;
      let pesananRestoList = [];
      let hasRestaurantOrder = false;

      if (idBooking && idBooking !== "null" && idBooking !== "") {
        console.log("🔍 Checking for restaurant orders...");
        pesananRestoList = await fetchRestaurantOrdersByBooking(idBooking);

        if (pesananRestoList.length > 0) {
          console.log(
            `📋 Found ${pesananRestoList.length} restaurant order(s)`
          );

          // Cari pesanan resto yang belum dibayar/selesai
          const unpaidResto = pesananRestoList.find(
            (order) =>
              order.status &&
              order.status !== "selesai" &&
              order.status !== "dibayar" &&
              order.status !== "cancelled"
          );

          if (unpaidResto) {
            idPesananResto = unpaidResto.idPesananResto;
            hasRestaurantOrder = true;
            console.log(
              "✅ Found unpaid restaurant order:",
              idPesananResto,
              "with status:",
              unpaidResto.status
            );
          } else {
            // Jika semua sudah dibayar, ambil yang terbaru
            const latestResto = pesananRestoList[0]; // sudah diurutkan DESC di backend
            if (latestResto) {
              idPesananResto = latestResto.idPesananResto;
              hasRestaurantOrder = true;
              console.log(
                "ℹ️ All restaurant orders paid, using latest:",
                idPesananResto
              );
            }
          }
        } else {
          console.log("ℹ️ No restaurant orders found for this booking");
        }
      }

      // Step 3: Fallback untuk idPesananResto dari storage (jika tidak ada dari booking)
      if (!idPesananResto) {
        if (
          pembayaranData?.idPesananResto &&
          pembayaranData.idPesananResto !== ""
        ) {
          idPesananResto = pembayaranData.idPesananResto;
          hasRestaurantOrder = true;
          console.log(
            "🔄 Using restaurant order from pembayaranData:",
            idPesananResto
          );
        } else {
          const sessionResto = sessionStorage.getItem("latestPesananRestoId");
          const localResto = localStorage.getItem("latestPesananRestoId");
          if (sessionResto || localResto) {
            idPesananResto = sessionResto || localResto;
            hasRestaurantOrder = true;
            console.log(
              "🔄 Using restaurant order from storage:",
              idPesananResto
            );
          }
        }
      }

      console.log("=== PAYMENT DATA SUMMARY ===");
      console.log("idBooking:", idBooking);
      console.log("idPesananResto:", idPesananResto);
      console.log("hasRestaurantOrder:", hasRestaurantOrder);
      console.log("Restaurant orders found:", pesananRestoList.length);
      console.log("============================");

      // Step 4: Mapping metode pembayaran
      let backendMetodePembayaran;
      switch (metodePembayaran) {
        case "tunai":
          backendMetodePembayaran = "Cash";
          break;
        case "qris":
          backendMetodePembayaran = "QRIS";
          break;
        case "transfer":
          backendMetodePembayaran = "TransferBank";
          break;
        default:
          backendMetodePembayaran = "Cash";
      }

      // Step 5: Generate ID pembayaran unik
      const idPembayaranGenerated = `PMB${Date.now()}${Math.floor(
        Math.random() * 1000
      )}`;

      // Step 6: Tentukan jenis transaksi secara dinamis
      let jenisTransaksi = "hotel"; // default
      if (hasRestaurantOrder && idBooking) {
        jenisTransaksi = "hotel";
      } else if (hasRestaurantOrder && !idBooking) {
        jenisTransaksi = "layanan tambahan";
      }

      // Step 7: Buat payload dengan validasi
      const paymentData = {
        idPembayaran: idPembayaranGenerated,
        idBooking:
          idBooking && idBooking !== "" && idBooking !== "null"
            ? idBooking
            : null,
        idPesananWisata:
          pembayaranData?.idPesananWisata &&
          pembayaranData.idPesananWisata !== ""
            ? pembayaranData.idPesananWisata
            : null,
        idPesananResto:
          idPesananResto && idPesananResto !== "" && idPesananResto !== "null"
            ? idPesananResto
            : null,
        jenisTransaksi: jenisTransaksi,
        tanggalPembayaran,
        jenisPembayaran: jenisPembayaran === "penuh" ? "Penuh" : "DP",
        metodePembayaran: backendMetodePembayaran,
        nominalBayar: parseInt(nominalBayar),
      };

      console.log("=== FINAL PAYMENT PAYLOAD ===");
      console.log("paymentData:", JSON.stringify(paymentData, null, 2));
      console.log("Has booking:", !!paymentData.idBooking);
      console.log("Has restaurant:", !!paymentData.idPesananResto);
      console.log("Has wisata:", !!paymentData.idPesananWisata);
      console.log("Transaction type:", paymentData.jenisTransaksi);
      console.log("=============================");

      // Step 8: Validasi sebelum kirim
      const hasValidOrder =
        paymentData.idBooking ||
        paymentData.idPesananWisata ||
        paymentData.idPesananResto;
      if (!hasValidOrder) {
        showErrorAlert(
          "Error: Tidak ada ID pesanan yang valid untuk pembayaran. Pastikan Anda memiliki booking hotel, pesanan wisata, atau pesanan resto yang aktif."
        );
        return;
      }

      // Step 9: Kirim ke backend
      console.log("📤 Sending payment to backend...");
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/pembayaran`,
        paymentData,
        {
          headers: {
            "Content-Type": "application/json",
          },
          timeout: 15000, // increased timeout
        }
      );

      if (response.status === 201) {
        showSuccessAlert("Pembayaran berhasil disimpan!");
        console.log("✅ Payment created successfully");
        console.log("Response:", response.data);

        // Show success details if available
        if (response.data.data?.debug) {
          console.log("=== PAYMENT SUCCESS DETAILS ===");
          console.log(
            "Saved idBooking:",
            response.data.data.debug.savedIdBooking
          );
          console.log(
            "Saved idPesananResto:",
            response.data.data.debug.savedIdPesananResto
          );
          console.log(
            "Includes Booking:",
            response.data.data.debug.includeBooking
          );
          console.log(
            "Includes Restaurant:",
            response.data.data.debug.includeResto
          );
          console.log("===============================");
        }

        // Clear storage after successful payment
        setTimeout(() => {
          sessionStorage.removeItem("latestBookingHotelId");
          sessionStorage.removeItem("latestPesananId");
          sessionStorage.removeItem("latestPesananRestoId");
          localStorage.removeItem("latestBookingHotelId");
          localStorage.removeItem("latestPesananRestoId");
          console.log("✅ Session storage cleared");
        }, 1000);

        // Optional: Redirect atau refresh halaman
        // setTimeout(() => {
        //   window.location.reload();
        // }, 2000);
      } else {
        showErrorAlert(`Unexpected response status: ${response.status}`);
      }
    } catch (error) {
      console.error("❌ Gagal menyimpan pembayaran:", error);

      if (error.response) {
        let errorMessage = `Error ${error.response.status}`;
        if (error.response.data?.msg) {
          errorMessage += `: ${error.response.data.msg}`;
        } else if (error.response.data?.error) {
          errorMessage += `: ${error.response.data.error}`;
        }
        showErrorAlert(errorMessage);

        // Debug info
        console.log("Error response data:", error.response.data);
      } else if (error.request) {
        showErrorAlert(
          "Tidak ada respons dari server. Periksa koneksi jaringan atau pastikan server berjalan."
        );
      } else {
        showErrorAlert(`Terjadi kesalahan: ${error.message}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseAlert = () => {
    setShowAlert(false);
  };

  return (
    <div className="flex h-screen bg-gray-100 text-sm">
      <SidebarResepsionis />
      <div className="flex-1 overflow-auto">
        <Header />
        <div className="max-w-4xl mx-auto mt-24 p-6 rounded-lg shadow-lg bg-white border-t-4 border-blue-400">
          <h2 className="text-xl font-semibold mb-6">Pembayaran</h2>

          {error && (
            <div
              className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4"
              role="alert"
            >
              <p>{error}</p>
            </div>
          )}

          {!bookingData &&
            !pesananWisataData &&
            !pesananRestoData &&
            !loading &&
            !error && (
              <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mb-4">
                <p>
                  Tidak ada data pesanan yang dipilih. Silakan kembali ke daftar
                  pesanan.
                </p>
                <button
                  onClick={() => navigate(-1)}
                  className="mt-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-1 rounded text-sm"
                >
                  Kembali
                </button>
              </div>
            )}

          {(bookingData || pesananWisataData || pesananRestoData) && (
            <>
              {/* PERBAIKAN: Display informasi pesanan yang sedang dibayar */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="text-lg font-semibold mb-3">
                  Informasi Pesanan
                </h3>

                {/* Info Pesanan Wisata */}
                {pesananWisataData && (
                  <div className="mb-4">
                    <h4 className="font-medium text-blue-600 mb-2">
                      📍 Pesanan Wisata
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">ID Pesanan:</span>
                        <p className="font-medium">
                          {pesananWisataData.idPesananWisata}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-600">Nama Pelanggan:</span>
                        <p className="font-medium">
                          {pesananWisataData.namaPelanggan ||
                            pesananWisataData.pelanggan?.namaPelanggan ||
                            "-"}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-600">
                          Tanggal Kunjungan:
                        </span>
                        <p className="font-medium">
                          {pesananWisataData.tanggalKunjungan
                            ? new Date(
                                pesananWisataData.tanggalKunjungan
                              ).toLocaleDateString("id-ID")
                            : "-"}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-600">Total Tiket:</span>
                        <p className="font-medium">
                          {pesananWisataData.totalTiketKeseluruhan || 0} tiket
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Info Hotel Booking */}
                {bookingData && (
                  <div className="mb-4">
                    <h4 className="font-medium text-green-600 mb-2">
                      🏨 Booking Hotel
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">ID Booking:</span>
                        <p className="font-medium">{bookingData.idBooking}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Nama Tamu:</span>
                        <span className="ml-2">
                          {getCustomerName(bookingData)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Info Pesanan Resto */}
                {pesananRestoData && (
                  <div className="mb-4">
                    <h4 className="font-medium text-orange-600 mb-2">
                      🍴 Pesanan Resto
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">ID Pesanan:</span>
                        <p className="font-medium">
                          {pesananRestoData.idPesananResto}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Display Total Amount */}
                <div className="text-center mt-4 pt-4 border-t">
                  <h3 className="text-lg font-semibold mb-2">
                    Total Pembayaran
                  </h3>
                  <div className="text-2xl font-bold text-blue-500">
                    Rp {totalBayar.toLocaleString("id-ID")}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Jenis:{" "}
                    {orderType === "wisata"
                      ? "Pesanan Wisata"
                      : orderType === "layanan tambahan"
                      ? "Multiple pesanan - Layanan Tambahan"
                      : "Hotel"}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block mb-1">ID Pembayaran</label>
                  <input
                    type="text"
                    value={idPembayaran}
                    readOnly
                    className="w-full border rounded px-3 py-2 bg-gray-100"
                  />
                </div>

                {/* Display Hotel ID if available */}
                {pembayaranData.idBooking && (
                  <div>
                    <label className="block mb-1">ID Pesanan Hotel</label>
                    <input
                      type="text"
                      value={pembayaranData.idBooking}
                      readOnly
                      className="w-full border rounded px-3 py-2 bg-gray-100"
                    />
                  </div>
                )}

                {/* Display Wisata ID if available */}
                {pembayaranData.idPesananWisata && (
                  <div>
                    <label className="block mb-1">ID Pesanan Wisata</label>
                    <input
                      type="text"
                      value={pembayaranData.idPesananWisata}
                      readOnly
                      className="w-full border rounded px-3 py-2 bg-gray-100"
                    />
                  </div>
                )}

                {/* Display Resto ID if available */}
                {pembayaranData.idPesananResto && (
                  <div>
                    <label className="block mb-1">ID Pesanan Resto</label>
                    <input
                      type="text"
                      value={pembayaranData.idPesananResto}
                      readOnly
                      className="w-full border rounded px-3 py-2 bg-gray-100"
                    />
                  </div>
                )}

                {/* Jenis Transaksi */}
                <div>
                  <label className="block mb-1">Jenis Transaksi</label>
                  <input
                    type="text"
                    value={
                      orderType === "wisata" ? "Pesanan Wisata" : orderType
                    }
                    readOnly
                    className="w-full border rounded px-3 py-2 bg-gray-100"
                  />
                  {orderType === "layanan tambahan" && (
                    <div className="text-xs text-gray-500 mt-1">
                      *Saat ini tersimpan sebagai "hotel" di database
                    </div>
                  )}
                </div>

                <div>
                  <label className="block mb-1">Jenis Pembayaran</label>
                  <select
                    value={jenisPembayaran}
                    onChange={handleJenisPembayaranChange}
                    className="w-full border rounded px-3 py-2"
                    required
                  >
                    <option value="penuh">Bayar Penuh</option>
                    <option value="DP">DP (Down Payment)</option>
                  </select>
                </div>

                <div>
                  <label className="block mb-1">Metode Pembayaran</label>
                  <select
                    value={metodePembayaran}
                    onChange={(e) => setMetodePembayaran(e.target.value)}
                    className="w-full border rounded px-3 py-2"
                    required
                  >
                    <option value="">Pilih Metode</option>
                    <option value="qris">QRIS</option>
                    <option value="tunai">Cash</option>
                    <option value="transfer">Transfer Bank</option>
                  </select>
                </div>

                <div>
                  <label className="block mb-1">Nominal Bayar</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                      Rp
                    </span>
                    <input
                      type="text"
                      value={nominalBayar}
                      onChange={handleNominalChange}
                      className={`w-full border rounded px-3 py-2 pl-8 ${
                        isNominalReadOnly ? "bg-gray-100" : ""
                      }`}
                      readOnly={isNominalReadOnly}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block mb-1">Sisa Bayar</label>
                  <input
                    type="text"
                    value={`Rp ${sisaBayar.toLocaleString("id-ID")}`}
                    readOnly
                    className="w-full border rounded px-3 py-2 bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block mb-1">Kembalian</label>
                  <input
                    type="text"
                    value={`Rp ${kembalian.toLocaleString("id-ID")}`}
                    readOnly
                    className={`w-full border rounded px-3 py-2 bg-gray-100 ${
                      kembalian > 0 ? "text-green-600 font-bold" : ""
                    }`}
                  />
                </div>

                <div className="col-span-2 flex justify-between items-center mt-4">
                  <div>
                    {orderType === "layanan tambahan" && (
                      <p className="text-xs text-gray-600">
                        Pembayaran untuk{" "}
                        {[
                          pembayaranData.idBooking ? "Hotel" : "",
                          pembayaranData.idPesananWisata ? "Wisata" : "",
                          pembayaranData.idPesananResto ? "Resto" : "",
                        ]
                          .filter(Boolean)
                          .join(" + ")}
                      </p>
                    )}
                  </div>
                  <div className="space-x-3">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`${
                        isSubmitting
                          ? "bg-blue-400"
                          : "bg-blue-600 hover:bg-blue-700"
                      } text-white px-6 py-2 rounded`}
                    >
                      {isSubmitting ? "Memproses..." : "Bayar"}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(-1)}
                      disabled={isSubmitting}
                      className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}

          {/* CustomAlert Component */}
          <CustomAlert
            isOpen={showAlert}
            onClose={handleCloseAlert}
            title={alertConfig.title}
            message={alertConfig.message}
            icon={alertConfig.icon}
            confirmText={alertConfig.confirmText}
            onConfirm={
              alertConfig.icon === "success"
                ? handleSuccessConfirm
                : handleCloseAlert
            }
          />
        </div>
      </div>
    </div>
  );
};

export default BayarPesananHotel;

import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import Sidebar from "../sidebar/sidebarLoket";
import logoUgul from "../../../assets/img/logo_ugul.png";

const CetakTiket = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [transaksiData, setTransaksiData] = useState(null);
  const [restoData, setRestoData] = useState(null);
  const [hotelData, setHotelData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dataLoaded, setDataLoaded] = useState({
    wisata: false,
    resto: false,
    hotel: false,
  });

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  // Wait for all resources to load before printing
  const handlePrintClick = () => {
    // Check if images are loaded
    const images = document.querySelectorAll("img");
    for (const img of images) {
      if (!img.complete) {
        setTimeout(handlePrintClick, 200);
        return;
      }
    }

    setTimeout(() => {
      window.print();
    }, 300);
  };

  const formatDate = (date) => {
    if (!date) return "-";
    try {
      const options = {
        day: "numeric",
        month: "numeric",
        year: "numeric",
      };
      return new Date(date).toLocaleDateString("id-ID", options);
    } catch (error) {
      return "-";
    }
  };

  const formatFullDate = (date) => {
    if (!date) return "-";
    try {
      const options = {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      };
      return new Date(date).toLocaleDateString("id-ID", options);
    } catch (error) {
      return "-";
    }
  };

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
  };

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const idPesananWisata =
      queryParams.get("id") || sessionStorage.getItem("latestPesananId");
    const idPesananResto =
      queryParams.get("idResto") ||
      sessionStorage.getItem("latestPesananRestoId");
    const idBooking =
      queryParams.get("idBooking") || sessionStorage.getItem("latestBookingId");

    // Determine what needs to be fetched
    const fetchWisata = !!idPesananWisata;
    const fetchResto = !!idPesananResto;
    const fetchHotel = !!idBooking;

    console.log("ID Pesanan Wisata:", idPesananWisata);
    console.log("ID Pesanan Resto:", idPesananResto);
    console.log("ID Booking:", idBooking);

    if (!fetchWisata && !fetchResto && !fetchHotel) {
      setError("ID Pesanan tidak ditemukan");
      setLoading(false);
      console.error("Error: ID Pesanan tidak ditemukan");
      return;
    }

    const checkAllDataLoaded = () => {
      const allDataLoaded =
        (!fetchWisata || dataLoaded.wisata) &&
        (!fetchResto || dataLoaded.resto) &&
        (!fetchHotel || dataLoaded.hotel);

      if (allDataLoaded) {
        setLoading(false);
        console.log("Semua data berhasil dimuat.");

        // Auto-print after all data is loaded (optional)
        setTimeout(() => {
          window.print();
        }, 1000);
      }
    };

    // Fetch tourism data if needed
    if (fetchWisata) {
      console.log("Memulai pengambilan data pesanan wisata...");
      fetchWisataPesananData(idPesananWisata)
        .then(() => {
          console.log("Data pesanan wisata berhasil diambil");
          setDataLoaded((prev) => ({ ...prev, wisata: true }));
          checkAllDataLoaded();
        })
        .catch((err) => {
          console.error("Error saat mengambil data wisata:", err.message);
          setError((prev) =>
            prev
              ? `${prev}; Error wisata: ${err.message}`
              : `Error wisata: ${err.message}`
          );
          setDataLoaded((prev) => ({ ...prev, wisata: true })); // Mark as done even if error
          checkAllDataLoaded();
        });
    }

    // Fetch restaurant data if needed
    if (fetchResto) {
      console.log("Memulai pengambilan data pesanan resto...");
      fetchRestoPesananData(idPesananResto)
        .then((success) => {
          if (success) {
            console.log("Data pesanan resto berhasil diambil");
          } else {
            console.log(
              "Tidak ada data pesanan resto atau data tidak valid, melanjutkan proses"
            );
          }
          setDataLoaded((prev) => ({ ...prev, resto: true }));
          checkAllDataLoaded();
        })
        .catch((err) => {
          console.error(
            "Error tidak tertangani saat mengambil data resto:",
            err.message
          );
          setError((prev) => {
            const newError = `Error resto: ${err.message || "Unknown error"}`;
            return prev ? `${prev}; ${newError}` : newError;
          });
          setDataLoaded((prev) => ({ ...prev, resto: true })); // Mark as done even if error
          checkAllDataLoaded();
        });
    }

    // Fetch hotel data if needed
    if (fetchHotel) {
      console.log("Memulai pengambilan data pesanan hotel...");
      fetchHotelPesananData(idBooking)
        .then((response) => {
          if (response && response.data) {
            console.log("Data pesanan hotel berhasil diambil");
          } else {
            console.log("Tidak ada data hotel yang valid ditemukan");
          }
          setDataLoaded((prev) => ({ ...prev, hotel: true }));
          checkAllDataLoaded();
        })
        .catch((err) => {
          console.error("Error saat mengambil data hotel:", err.message);
          setError((prev) => {
            const newError = `Error hotel: ${err.message || "Unknown error"}`;
            return prev ? `${prev}; ${newError}` : newError;
          });
          setDataLoaded((prev) => ({ ...prev, hotel: true })); // Mark as done even if error
          checkAllDataLoaded();
        });
    }

    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    return () => clearInterval(intervalId);
  }, [location.search]);

  const fetchWisataPesananData = async (idPesananWisata) => {
    try {
      console.log("Mengambil data wisata dengan ID:", idPesananWisata);
      const encodedId = encodeURIComponent(idPesananWisata);
      const pesananResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/pesananWisata/${encodedId}`
      );

      if (!pesananResponse.data || !pesananResponse.data.data) {
        throw new Error("Data pesanan tidak valid");
      }

      const pesananData = pesananResponse.data.data;
      console.log("Data pesanan wisata diterima:", pesananData);

      // Extract pelanggan data
      let namaPelanggan = "-";
      if (pesananData.pelanggan && pesananData.pelanggan.namaPelanggan) {
        namaPelanggan = pesananData.pelanggan.namaPelanggan;
      }

      // Process detailPesanan
      let detailPesananLengkap = [];
      if (Array.isArray(pesananData.detailPesanan)) {
        console.log(
          "detailPesanan berupa array dengan",
          pesananData.detailPesanan.length,
          "item"
        );
        detailPesananLengkap = pesananData.detailPesanan.map((detail) => {
          let namaWisata = "-";

          if (detail.wisata && detail.wisata.namaWisata) {
            namaWisata = detail.wisata.namaWisata;
          }

          return {
            ...detail,
            namaWisata: namaWisata,
          };
        });
      } else if (pesananData.detailPesanan) {
        // If it's a single object, convert to array
        console.log(
          "detailPesanan berupa objek tunggal, mengkonversi ke array"
        );
        let detail = pesananData.detailPesanan;
        let namaWisata = "-";

        if (detail.wisata && detail.wisata.namaWisata) {
          namaWisata = detail.wisata.namaWisata;
        }

        detailPesananLengkap = [
          {
            ...detail,
            namaWisata: namaWisata,
          },
        ];
      }

      setTransaksiData({
        ...pesananData,
        detailPesanan: detailPesananLengkap,
        namaPelanggan: namaPelanggan,
      });

      console.log("Data wisata berhasil diproses dan disimpan");
      return true;
    } catch (error) {
      console.error("Error saat mengambil data transaksi wisata:", error);
      throw error;
    }
  };

  const fetchRestoPesananData = async (idPesananResto) => {
    try {
      console.log("Mengambil data resto dengan ID:", idPesananResto);
      const encodedId = encodeURIComponent(idPesananResto);

      // Add error handling for empty or invalid ID
      if (!idPesananResto || idPesananResto.trim() === "") {
        console.log("ID pesanan resto kosong atau tidak valid");
        setRestoData(null); // Set data to null to indicate no data
        return false;
      }

      // Wrap API call in try/catch to handle network errors
      let pesananResponse;
      try {
        pesananResponse = await axios.get(
          `${process.env.REACT_APP_API_URL}/pesananResto/${encodedId}`
        );
      } catch (apiError) {
        console.log("API error saat mengambil data resto:", apiError.message);
        // Check if it's a 404 error, which might be expected if there's no reservation
        if (apiError.response && apiError.response.status === 404) {
          console.log(
            "Pesanan resto tidak ditemukan, ini mungkin normal jika hanya ada pesanan wisata"
          );
          setRestoData(null);
          return false;
        }
        throw apiError;
      }

      // Check if response exists but is empty or missing data
      if (!pesananResponse || !pesananResponse.data) {
        console.log("Respons API kosong atau tidak valid");
        setRestoData(null);
        return false;
      }

      // More lenient data validation - try to work with whatever data is available
      const pesananData = pesananResponse.data.data || pesananResponse.data;

      if (!pesananData) {
        console.log("Data pesanan resto kosong");
        setRestoData(null);
        return false;
      }

      console.log("Data pesanan resto diterima:", pesananData);

      // Extract pelanggan data with better error handling
      let namaPelanggan = "-";
      if (pesananData.pelanggan && pesananData.pelanggan.namaPelanggan) {
        namaPelanggan = pesananData.pelanggan.namaPelanggan;
      } else if (pesananData.namaPelanggan) {
        // Alternative data structure
        namaPelanggan = pesananData.namaPelanggan;
      }

      // Extract pelayan data with better error handling
      let namaPetugas = "-";
      if (pesananData.petugas && pesananData.petugas?.namaPetugas) {
        namaPetugas = pesananData.petugas.namaPetugas;
      } else if (pesananData.namaPetugas) {
        // Alternative data structure
        namaPetugas = pesananData.namaPetugas;
      }

      // Process detailPesanan for restaurant with improved error handling
      let detailPesananLengkap = [];

      // Check for detailPesananResto property first (based on your console logs)
      const detailProperty = pesananData.detailPesananResto
        ? "detailPesananResto"
        : "detailPesanan";

      if (
        Array.isArray(pesananData[detailProperty]) &&
        pesananData[detailProperty].length > 0
      ) {
        console.log(
          `${detailProperty} resto berupa array dengan`,
          pesananData[detailProperty].length,
          "item"
        );
        detailPesananLengkap = pesananData[detailProperty]
          .map((detail) => {
            if (!detail) return null;

            let namaMenu = "-";
            let hargaMenu = 0;

            if (detail.menu && detail.menu.namaMenu) {
              namaMenu = detail.menu.namaMenu;
            } else if (detail.namaMenu) {
              namaMenu = detail.namaMenu;
            }

            if (detail.menu && detail.menu.hargaMenu !== undefined) {
              hargaMenu = detail.menu.hargaMenu;
            } else if (detail.hargaMenu !== undefined) {
              hargaMenu = detail.hargaMenu;
            }

            return {
              ...detail,
              namaMenu: namaMenu,
              hargaMenu: hargaMenu,
            };
          })
          .filter((item) => item !== null); // Remove any null items from the mapping
      } else if (pesananData[detailProperty]) {
        // If it's a single object, convert to array
        console.log(
          `${detailProperty} resto berupa objek tunggal, mengkonversi ke array`
        );
        let detail = pesananData[detailProperty];
        detailPesananLengkap = [processDetailItem(detail)];
      } else {
        // Check if we need to explicitly look for detailPesananResto
        if (
          detailProperty === "detailPesanan" &&
          pesananData.detailPesananResto
        ) {
          console.log("Ditemukan detailPesananResto sebagai gantinya");
          if (Array.isArray(pesananData.detailPesananResto)) {
            detailPesananLengkap = pesananData.detailPesananResto.map(
              (detail) => {
                return processDetailItem(detail);
              }
            );
          } else {
            detailPesananLengkap = [
              processDetailItem(pesananData.detailPesananResto),
            ];
          }
        } else {
          // No detail found in any expected property
          console.log("Tidak ada detail pesanan resto");
          detailPesananLengkap = [];
        }
      }

      // Helper function to process detail items consistently
      function processDetailItem(detail) {
        if (!detail) return null;

        let namaMenu = "-";
        let hargaMenu = 0;

        if (detail.menu && detail.menu.namaMenu) {
          namaMenu = detail.menu.namaMenu;
        } else if (detail.namaMenu) {
          namaMenu = detail.namaMenu;
        }

        if (detail.menu && detail.menu.hargaMenu !== undefined) {
          hargaMenu = detail.menu.hargaMenu;
        } else if (detail.hargaMenu !== undefined) {
          hargaMenu = detail.hargaMenu;
        } else if (detail.hargaPermenu !== undefined) {
          hargaMenu = detail.hargaPermenu;
        }

        return {
          ...detail,
          namaMenu: namaMenu,
          hargaMenu: hargaMenu,
        };
      }

      // Clean up the detail array to remove any null values
      detailPesananLengkap = detailPesananLengkap.filter(
        (item) => item !== null
      );

      // Log what we found for debugging
      console.log(
        `Ditemukan ${detailPesananLengkap.length} detail pesanan resto valid`
      );

      // Calculate subtotalBayar from detailPesananResto items
      const subtotalBayar = detailPesananLengkap.reduce((total, item) => {
        const itemPrice = (item.jumlah || 1) * (item.hargaMenu || 0);
        return total + itemPrice;
      }, 0);

      let metodePembayaran = "-";

      // Check if there are payments and detailPembayaran
      if (
        Array.isArray(pesananData.pembayarans) &&
        pesananData.pembayarans.length > 0 &&
        Array.isArray(pesananData.pembayarans[0].detailPembayaran) &&
        pesananData.pembayarans[0].detailPembayaran.length > 0
      ) {
        metodePembayaran =
          pesananData.pembayarans[0].detailPembayaran[0].metodePembayaran ||
          pesananData.pembayarans[0].detailPembayaran[0].jenisPembayaran ||
          "-";
      } else if (pesananData.metodePembayaran) {
        metodePembayaran = pesananData.metodePembayaran;
      } else if (pesananData.jenisPembayaran) {
        metodePembayaran = pesananData.jenisPembayaran;
      }

      console.log("Metode Pembayaran Ditemukan:", metodePembayaran);

      console.log("Calculated subtotalBayar:", subtotalBayar);
      console.log("Found metodePembayaran:", metodePembayaran);

      // Create object with properly named detail property
      const restoDataToSet = {
        ...pesananData,
        namaPelanggan: namaPelanggan,
        namaPetugas: namaPetugas,
        subtotalBayar: subtotalBayar, // Add calculated subtotal
        metodePembayaran: metodePembayaran, // Add payment method
      };

      // Always use detailPesanan property in the final object, regardless of source
      restoDataToSet.detailPesanan = detailPesananLengkap;

      // Remove the original property to avoid duplication
      if (restoDataToSet.detailPesananResto) {
        delete restoDataToSet.detailPesananResto;
      }

      setRestoData(restoDataToSet);

      // Log details for debugging
      if (detailPesananLengkap.length > 0) {
        console.log(
          "Contoh item detail pesanan pertama:",
          detailPesananLengkap[0]
        );
      }

      // Log more detailed information about where metodePembayaran was found
      console.log("detailPembayaran data:", pesananData.detailPembayaran);
      console.log("metodePembayaran found:", metodePembayaran);

      console.log("Data resto berhasil diproses dan disimpan");
      return true;
    } catch (error) {
      console.error("Error saat mengambil data resto:", error);
      // Instead of throwing the error, handle it gracefully
      console.log(
        "Menangani error pada pesanan resto, melanjutkan dengan data null"
      );
      setRestoData(null);
      return false; // Return false instead of throwing
    }
  };

  const fetchHotelPesananData = async (idBooking) => {
    try {
      console.log(
        "Mengambil data pesanan hotel dari API dengan ID:",
        idBooking
      );

      if (!idBooking || idBooking.trim() === "") {
        console.log("ID booking hotel kosong atau tidak valid");
        return null;
      }

      const encodedId = encodeURIComponent(idBooking);
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/booking/${encodedId}`
      );
      console.log("Response data dari API hotel:", response.data);

      const hotelData = response.data;

      if (!hotelData || !hotelData.idBooking) {
        console.log("Data hotel dari API tidak valid");
        return null;
      }

      console.log("Data hotel lengkap dari API:", hotelData);

      // Hitung durasi malam
      const checkin = new Date(hotelData.tanggalCheckin);
      const checkout = new Date(hotelData.tanggalCheckout);
      const durasiMalam = Math.round(
        (checkout - checkin) / (1000 * 60 * 60 * 24)
      );

      // Ambil data pembayaran
      const pembayaran =
        hotelData.pembayarans && hotelData.pembayarans.length > 0
          ? hotelData.pembayarans[0]
          : null;

      const detailPembayaran =
        pembayaran &&
        pembayaran.detailPembayaran &&
        pembayaran.detailPembayaran.length > 0
          ? pembayaran.detailPembayaran[0]
          : null;

      // Hitung subtotal untuk setiap detailBooking dan total keseluruhan
      let totalHarga = 0;
      if (hotelData.detailBooking && hotelData.detailBooking.length > 0) {
        hotelData.detailBooking.forEach((item) => {
          const jumlah = item.jumlahPesanKamar || 1;
          const harga = parseFloat(item.hargaPerUnitKamar || 0);
          const subtotal = jumlah * durasiMalam * harga;
          item.subtotal = subtotal;
          totalHarga += subtotal;
        });
      } else {
        totalHarga = parseFloat(hotelData.totalBayar || 0);
      }

      // Proses data
      const processedData = {
        idBooking: hotelData.idBooking,
        namaPelanggan:
          hotelData.pelanggan?.namaPelanggan ||
          `Pelanggan ${hotelData.idPelanggan || "-"}`,
        tanggalBooking: hotelData.tanggalBooking,
        email: hotelData.pelanggan?.email || "-",
        telepon: hotelData.pelanggan?.nomorTelepon || "-",
        jumlahTamu: hotelData.jumlahTamu || 2,
        pembayarans: {
          idPembayaran: pembayaran?.idPembayaran || "",
          metodePembayaran: detailPembayaran?.metodePembayaran || "-",
          status: detailPembayaran?.statusBayar || "-",
        },
        originalDetailBooking: hotelData.detailBooking || [],
        detailBooking: {
          durasi: `${durasiMalam} malam`,
          tipeKamar:
            hotelData.detailBooking && hotelData.detailBooking.length > 0
              ? hotelData.detailBooking[0].typeKamar.namaTypeKamar
              : "Suite Su",
          fasilitasKamar:
            hotelData.detailBooking && hotelData.detailBooking.length > 0
              ? `${hotelData.detailBooking[0].typeKamar.namaTypeKamar}, ${hotelData.jumlahTamu} dewasa`
              : "Suite Supe",
          jumlah: hotelData.jumlahPesanKamar || 1,
          hargaPerMalam:
            hotelData.detailBooking && hotelData.detailBooking.length > 0
              ? parseFloat(hotelData.detailBooking[0].hargaPerUnitKamar)
              : 0,
          totalHarga: totalHarga,
        },
        subtotal: totalHarga,
      };

      setHotelData(processedData);
      console.log("Data hotel berhasil diproses:", processedData);
      return { data: processedData };
    } catch (error) {
      console.error("Error fetching pesanan hotel data from API:", error);
      throw error;
    }
  };

  // Function to format a number as currency (Rupiah)
  const formatRupiah = (number) => {
    if (number === null || number === undefined || isNaN(number)) return "0";
    const rounded = Math.floor(Number(number)); // Remove decimals
    return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  // Format date in DD/MM/YYYY format
  const formatDateDMY = (date) => {
    if (!date) return "-";
    try {
      const d = new Date(date);
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}/${month}/${year}`;
    } catch (error) {
      return "-";
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 print:h-auto print:overflow-visible">
      {/* Sidebar - hidden during print */}
      <div className="w-64 flex-shrink-0 print:hidden">
        <Sidebar />
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col h-screen print:h-auto print:overflow-visible">
        {/* Header - hidden during print */}
        <div className="bg-sky-100 shadow-md z-10 print:hidden">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              CETAK TIKET DAN NOTA
            </div>
            <div className="flex items-center space-x-4">
              {/* Notifications */}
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

              {/* Profile */}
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
                  <div className="text-sm font-semibold">Loket Wisata</div>
                  <div className="text-xs text-gray-500">
                    {formatFullDate(currentDate)}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-sky-300 p-4 shadow-inner">
            <h2 className="font-semibold text-gray-800">
              CETAK TIKET DAN NOTA
            </h2>
          </div>
        </div>

        {/* Scrollable content area */}
        <div className="flex-1 overflow-y-auto p-6 bg-gray-50 print:overflow-visible print:p-0">
          {error && (
            <div className="max-w-4xl mx-auto mb-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 print:hidden">
              <p>{error}</p>
            </div>
          )}

          {/* Web view header - hidden during print */}
          <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-6 print:hidden">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                CETAK TIKET DAN NOTA
              </h1>
            </div>
          </div>

          {/* PRINT CONTENT */}
          <div className="print-container">
            {/* TIKET WISATA - Each ticket on its own page */}
            {transaksiData &&
              transaksiData.detailPesanan?.length > 0 &&
              transaksiData.detailPesanan.map((item, index) => (
                <div key={`ticket-${index}`} className="print-page-item">
                  <div className="page-content p-4">
                    <h2 className="text-xl font-bold mb-4">Tiket Wisata</h2>
                    <div className="tiket-container bg-white border border-gray-300 rounded p-4">
                      <div className="flex border-b border-gray-300">
                        <div className="flex-1 p-4 flex items-center">
                          <div className="mr-3">
                            <img
                              src={logoUgul}
                              alt="Logo"
                              className="h-10 w-10"
                            />
                          </div>
                          <div>
                            <div className="font-bold text-sm">
                              Tiket Masuk Wahana The Ugul-Ugul Kepurun
                            </div>
                            <div className="uppercase font-bold text-lg">
                              {item.namaWisata}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex">
                        <div className="flex-1 p-4">
                          <div className="flex mb-2">
                            <div className="w-28">Kode Tiket</div>
                            <div>: {item.idDetailPesanan || "-"}</div>
                          </div>
                          <div className="flex mb-2">
                            <div className="w-28">Nama Pemesan</div>
                            <div>: {transaksiData.namaPelanggan}</div>
                          </div>
                          <div className="flex mb-2">
                            <div className="w-28">Tanggal Pesan</div>
                            <div>
                              : {formatDate(transaksiData.tanggalPesan)}
                            </div>
                          </div>
                          <div className="flex mb-2">
                            <div className="w-28">Tgl Kunjung</div>
                            <div>
                              :{" "}
                              {formatDate(
                                transaksiData.tanggalKunjungan ||
                                  item.tanggalKunjungan
                              )}
                            </div>
                          </div>
                          <div className="flex mb-2">
                            <div className="w-28">Tiket Untuk</div>
                            <div>: {item.jumlahTiket} Orang</div>
                          </div>
                          <div className="text-xs mt-2 italic">
                            *Tiket hanya berlaku sesuai tanggal tertera
                          </div>
                        </div>
                        <div className="w-32 border-l border-gray-300 p-2 flex flex-col items-center justify-center">
                          <div className="transform rotate-90 whitespace-nowrap text-xs text-center">
                            <div>{item.namaWisata}</div>
                            <div>
                              Tanggal :{" "}
                              {formatDate(
                                transaksiData.tanggalKunjungan ||
                                  item.tanggalKunjungan
                              )}
                            </div>
                            <div>Tiket Untuk : {item.jumlahTiket} Orang</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

            {/* NOTA RESTO */}
            {restoData && (
              <div className="print-page-item">
                <div className="page-content p-4">
                  <h2 className="text-xl font-bold mb-2">Nota Resto</h2>
                  <div className="bg-white rounded border border-gray-300 p-3 nota-container">
                    <div className="text-center mb-2">
                      <div className="flex justify-center mb-1">
                        <img src={logoUgul} alt="Logo" className="h-12 w-12" />
                      </div>
                      <h2 className="font-bold text-lg">
                        Resto The Ugul-Ugul Kepurun
                      </h2>
                      <p className="text-xs">Jl Pasar Butuh Baturan Kepurun</p>
                      <p className="text-xs">Manisrenggo Klaten Jawa Tengah</p>
                      <div className="border-b border-dashed my-1"></div>
                    </div>

                    <div className="mb-2">
                      <div className="flex justify-between mb-1 text-sm">
                        <span>Tanggal Pesan</span>
                        <span>
                          {formatDateDMY(restoData.tanggalPesanResto)}
                        </span>
                      </div>
                      <div className="flex justify-between mb-1 text-sm">
                        <span>No Nota</span>
                        <span>{restoData.idPesananResto || "-"}</span>
                      </div>
                      <div className="flex justify-between mb-1 text-sm">
                        <span>Jenis Pesanan</span>
                        <span>{restoData.jenisPesanan || "-"}</span>
                      </div>
                      <div className="flex justify-between mb-1 text-sm">
                        <span>Nama Pelanggan</span>
                        <span>{restoData.namaPelanggan}</span>
                      </div>
                      <div className="flex justify-between mb-1 text-sm">
                        <span>Nama Pelayan</span>
                        <span>{restoData.namaPetugas}</span>
                      </div>
                      <div className="border-b border-dashed my-1"></div>
                    </div>

                    <div className="mb-2">
                      {restoData.detailPesanan?.map((item, index) => (
                        <div key={index} className="mb-1">
                          <div className="flex justify-between text-sm">
                            <div>
                              <span>
                                {index + 1}. {item.namaMenu}
                              </span>
                              <div className="text-xs text-gray-600 pl-2">
                                ({item.jumlahPesan || 1}x Rp{" "}
                                {formatRupiah(item.hargaMenu)})
                              </div>
                            </div>
                            <span className="font-medium">
                              {formatRupiah(
                                (item.jumlahPesan || 1) * item.hargaMenu
                              )}
                            </span>
                          </div>
                        </div>
                      ))}
                      <div className="border-b border-dashed my-1"></div>
                    </div>

                    <div className="mb-2">
                      <div className="flex justify-between mb-1 text-sm">
                        <span className="font-medium">Subtotal</span>
                        <span className="font-medium">
                          Rp {formatRupiah(restoData.subtotalBayar || 0)}
                        </span>
                      </div>
                      <div className="flex justify-between mb-1 text-sm">
                        <span className="font-medium">Bayar</span>
                        <span className="font-medium">
                          Rp{" "}
                          {formatRupiah(
                            restoData.totalBayar || restoData.totalHarga || 0
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between mb-1 text-sm">
                        <span className="font-medium">Pembayaran</span>
                        <span className="font-medium">
                          {restoData.metodePembayaran || "-"}
                        </span>
                      </div>
                      {/* <div className="flex justify-between mb-1 text-sm">
                        <span className="font-medium">Kembalian</span>
                        <span className="font-medium">
                          Rp {formatRupiah((restoData.totalBayar || 0) - (restoData.subtotalBayar || 0))}
                        </span>
                      </div> */}
                      <div className="border-b border-dashed my-1"></div>
                    </div>

                    <div className="text-center">
                      <p className="text-xs">
                        TERIMA KASIH ATAS KUNJUNGAN ANDA
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* NOTA HOTEL */}
            {hotelData && (
              <div className="print-page-item">
                <div className="page-content p-4">
                  <h2 className="text-xl font-bold mb-2">Nota Pesanan Hotel</h2>
                  <div className="border border-gray-300 rounded p-3 hotel-container bg-white">
                    <div className="flex items-center mb-2">
                      <div className="mr-2">
                        <img src={logoUgul} alt="Logo" className="h-8 w-8" />
                      </div>
                      <div>
                        <div className="font-bold text-md">
                          Hotel Ugul-Ugul Kepurun
                        </div>
                        <div className="text-xs">
                          Jl. Butuh Keboagung Sleman, DIY 55583
                        </div>
                        <div className="text-xs">
                          Telepon: {hotelData.telepon || "(021) 2970700"}
                        </div>
                      </div>
                    </div>

                    <div className="mb-2">
                      <div className="text-md font-bold mb-1">NOTA PESANAN</div>
                      <div className="flex mb-1 text-sm">
                        <div className="w-20">ID Order</div>
                        <div>: {hotelData.idBooking || "-"}</div>
                      </div>
                      <div className="flex mb-1 text-sm">
                        <div className="w-20">Date</div>
                        <div>: {formatDateDMY(hotelData.tanggalBooking)}</div>
                      </div>
                    </div>

                    <div className="mb-2">
                      <div className="text-sm font-semibold mb-1">
                        Customer Detail
                      </div>
                      <div className="ml-2">
                        <div className="flex mb-0 text-sm">
                          <div className="w-20">Name:</div>
                          <div>{hotelData.namaPelanggan || "-"}</div>
                        </div>
                        <div className="flex mb-0 text-sm">
                          <div className="w-20">Email:</div>
                          <div>{hotelData.email || "-"}</div>
                        </div>
                        <div className="flex mb-0 text-sm">
                          <div className="w-20">Telephone:</div>
                          <div>{hotelData.telepon || "-"}</div>
                        </div>
                      </div>
                    </div>

                    {/* Payment Detail - modern look */}
                    <div className="mb-4">
                      <h2 className="text-sm font-semibold text-gray-700 mb-2">
                        Payment Detail
                      </h2>
                      <div className="overflow-x-auto rounded-lg shadow-sm border border-gray-200 bg-white">
                        <table className="min-w-full text-xs text-gray-700">
                          <thead className="bg-gray-100 text-gray-600 uppercase text-[11px] tracking-wide">
                            <tr>
                              <th className="px-4 py-2 text-left border-b border-gray-200">
                                ID Pembayaran
                              </th>
                              <th className="px-4 py-2 text-left border-b border-gray-200">
                                Metode Pembayaran
                              </th>
                              <th className="px-4 py-2 text-center border-b border-gray-200">
                                Status
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="hover:bg-gray-50 transition">
                              <td className="px-4 py-2 border-b border-gray-100">
                                {hotelData.pembayarans?.idPembayaran || "-"}
                              </td>
                              <td className="px-4 py-2 border-b border-gray-100">
                                {hotelData.pembayarans?.metodePembayaran ||
                                  "Cash"}
                              </td>
                              <td className="px-4 py-2 text-center border-b border-gray-100 font-medium">
                                <span
                                  className={`inline-block px-2 py-1 rounded text-xs ${
                                    hotelData.pembayarans?.status === "-"
                                      ? "bg-green-100 text-green-700"
                                      : "bg-green-100 text-green-700"
                                  }`}
                                >
                                  {hotelData.pembayarans?.status || ""}
                                </span>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Detail Order */}
                    <div className="mt-6 border p-4 rounded-lg shadow">
                      <h2 className="text-lg font-semibold mb-2">
                        Detail Order
                      </h2>
                      <div className="mb-4">
                        <strong>Durasi:</strong>{" "}
                        {hotelData.detailBooking?.durasi || "2 malam"}
                      </div>

                      <div className="overflow-x-auto">
                        <table className="table-auto w-full text-sm border-collapse">
                          <thead className="bg-gray-100">
                            <tr>
                              <th className="border px-2 py-1">No</th>
                              <th className="border px-2 py-1">ID Kamar</th>
                              <th className="border px-2 py-1">Tipe Kamar</th>
                              <th className="border px-2 py-1">Deskripsi</th>
                              <th className="border px-2 py-1">Jml</th>
                              <th className="border px-2 py-1">Satuan Rp</th>
                              <th className="border px-2 py-1">Subtotal Rp</th>
                            </tr>
                          </thead>
                          <tbody>
                            {hotelData.originalDetailBooking &&
                              hotelData.originalDetailBooking.map(
                                (item, index) => (
                                  <tr key={index}>
                                    <td className="border px-2 py-1 text-center">
                                      {index + 1}
                                    </td>
                                    <td className="border px-2 py-1 text-center">
                                      {item.idDetailBooking || "-"}
                                    </td>
                                    <td className="border px-2 py-1 text-center">
                                      {item.typeKamar?.namaTypeKamar || "-"}
                                    </td>
                                    <td className="border px-2 py-1 text-center">
                                      {`${
                                        item.typeKamar?.namaTypeKamar || "-"
                                      }, ${hotelData.jumlahTamu} dewasa`}
                                    </td>
                                    <td className="border px-2 py-1 text-center">
                                      {item.jumlahPesanKamar || 1}
                                    </td>
                                    <td className="border px-2 py-1 text-right">
                                      Rp.
                                      {formatRupiah(
                                        item.hargaPerUnitKamar || 0
                                      )}
                                    </td>
                                    <td className="border px-2 py-1 text-right">
                                      Rp.{formatRupiah(item.subtotal || 0)}
                                    </td>
                                  </tr>
                                )
                              )}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex justify-end mt-4">
                        <div className="text-right">
                          <strong>Total:</strong> Rp.
                          {formatRupiah(hotelData.subtotal || 0)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* No data state */}
          {!loading && !transaksiData && !restoData && !hotelData && !error && (
            <div className="max-w-4xl mx-auto text-center py-10 print:hidden">
              <p>Tidak ada data tersedia untuk dicetak</p>
            </div>
          )}

          {/* Print buttons - only visible on web */}
          <div className="flex justify-center gap-4 mt-6 print:hidden mx-auto">
            <button
              onClick={handlePrintClick}
              className="bg-green-500 text-white py-2 px-6 rounded-md font-semibold hover:bg-green-600"
            >
              CETAK SEMUA
            </button>
            <button
              onClick={() => navigate("/loket/dashboard")}
              className="bg-gray-500 text-white py-2 px-6 rounded-md font-semibold hover:bg-gray-600"
            >
              KEMBALI
            </button>
          </div>
        </div>
      </div>

      {/* CSS for print handling */}
      <style jsx global>{`
        /* Base styles */
        .print-container {
          max-width: 800px;
          margin: 0 auto;
        }

        /* Screen display styles */
        @media screen {
          .print-page-item {
            border: 1px dashed #ccc;
            padding: 15px;
            margin-bottom: 30px;
            background-color: #f9f9f9;
            box-shadow: 0 0 5px rgba(0, 0, 0, 0.1);
            border-radius: 5px;
            position: relative;
          }

          .print-page-item::after {
            content: "Halaman Baru";
            position: absolute;
            bottom: -20px;
            left: 50%;
            transform: translateX(-50%);
            background: #e2e2e2;
            padding: 2px 10px;
            border-radius: 3px;
            font-size: 11px;
            color: #666;
          }
        }

        /* Print styles */
        @media print {
          /* Basic page setup */
          @page {
            size: A4;
            margin: 10mm;
          }

          /* Reset body styles for print */
          html,
          body {
            width: 100%;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
            overflow: visible !important;
          }

          /* Hide non-printable elements */
          .print\\:hidden {
            display: none !important;
          }

          /* Remove standard margins/padding */
          .print-container {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          /* CRITICAL: Force each print-page-item to be on a separate page */
          .print-page-item {
            display: block !important;
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            page-break-after: always !important;
            break-after: page !important;
            position: relative !important;
            overflow: hidden !important;
            box-decoration-break: clone !important;
          }

          /* Ensure the last page doesn't have a page break after */
          .print-page-item:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }

          /* Ensure content doesn't break across pages */
          .page-content {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            width: 100% !important;
            height: auto !important;
            max-height: none !important;
            overflow: visible !important;
          }

          /* Make sure container elements don't break */
          .tiket-container,
          .nota-container,
          .hotel-container {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            width: 100% !important;
            height: auto !important;
          }

          /* Tables shouldn't break */
          table {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }

          /* Make sure headers/footers are visible */
          h2,
          .border-b {
            page-break-after: avoid !important;
            break-after: avoid !important;
          }

          /* Ensure reasonable text size for print */
          .text-xs {
            font-size: 8pt !important;
          }
          .text-sm {
            font-size: 10pt !important;
          }
          .text-lg {
            font-size: 14pt !important;
          }
          .text-xl {
            font-size: 16pt !important;
          }
        }
      `}</style>
    </div>
  );
};

export default CetakTiket;

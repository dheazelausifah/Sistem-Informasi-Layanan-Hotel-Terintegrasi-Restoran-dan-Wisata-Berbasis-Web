import React, { useEffect, useState } from "react";
import Sidebar from "../sidebar/sidebarLoket";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";

const TransaksiPesanan = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [pesananRestoData, setPesananRestoData] = useState(null);
  const [pesananHotelData, setPesananHotelData] = useState(null);
  const [transaksiData, setTransaksiData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [debugInfo, setDebugInfo] = useState(null);

  // Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  const formatDate = (date) => {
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
    // Reset states when component mounts or location changes
    setTransaksiData(null);
    setPesananRestoData(null);
    setPesananHotelData(null);
    setError(null);
    setLoading(true);
    setDebugInfo(null);

    // FIXED VERSION: Extract IDs with consistent parameter names from URL
    const queryParams = new URLSearchParams(location.search);

    // Get IDs from URL with proper fallbacks
    let idPesananWisata = queryParams.get("idPesananWisata") || "";
    let idPesananResto = queryParams.get("idResto") || "";
    let idBookingHotel =
      queryParams.get("idBooking") ||
      queryParams.get("idHotel") ||
      queryParams.get("idBookingHotel") ||
      "";

    console.log("ID Pesanan Wisata:", idPesananWisata);
    console.log("ID Pesanan Resto:", idPesananResto);
    console.log("ID Pesanan Hotel:", idBookingHotel);

    // Determine if we have valid IDs to fetch
    if (!idPesananWisata && !idPesananResto && !idBookingHotel) {
      setError("ID Pesanan tidak ditemukan");
      setLoading(false);
      return;
    }

    const fetchTransaksiData = async () => {
      try {
        // Arrays to track API call completions and data
        let pesananData = null;
        let pembayaranData = null;
        let restaurantData = null;
        let hotelData = null;

        // Fetch tourism order data if ID exists
        if (idPesananWisata) {
          const encodedId = encodeURIComponent(idPesananWisata);
          console.log("Fetching tourism order data for ID:", encodedId);

          const pesananResponse = await axios.get(
            `${process.env.REACT_APP_API_URL}/pesananWisata/${encodedId}`,
            {
              // Add cache busting parameter to prevent caching
              params: { _: new Date().getTime() },
            }
          );
          console.log("Tourism order response:", pesananResponse.data);

          if (pesananResponse.data && pesananResponse.data.data) {
            pesananData = pesananResponse.data.data;
            setTransaksiData(pesananData);
          } else {
            console.warn("Invalid tourism order data format");
          }
        }

        // IMPROVED PAYMENT DATA FETCHING - Check all possible payment sources sequentially
        // Starting with the most important order type based on priority

        // Create an array of payment fetch operations to attempt
        const paymentFetchOperations = [];

        // 1. Try to fetch payment data for tourism order
        if (idPesananWisata) {
          paymentFetchOperations.push(async () => {
            try {
              console.log(
                "Attempting to fetch tourism payment for ID:",
                idPesananWisata
              );
              const pembayaranWisataResponse = await axios.get(
                `${
                  process.env.REACT_APP_API_URL
                }/pembayaran/wisata/${encodeURIComponent(idPesananWisata)}`,
                { params: { _: new Date().getTime() } }
              );

              console.log(
                "Tourism payment response:",
                pembayaranWisataResponse.data
              );

              if (
                pembayaranWisataResponse.data &&
                pembayaranWisataResponse.data.data
              ) {
                return pembayaranWisataResponse.data.data;
              }
              return null;
            } catch (err) {
              console.error("Error fetching tourism payment:", err);
              return null;
            }
          });
        }

        // 2. Try to fetch payment data for restaurant order
        if (idPesananResto) {
          paymentFetchOperations.push(async () => {
            try {
              console.log(
                "Attempting to fetch restaurant payment for ID:",
                idPesananResto
              );
              const pembayaranRestoResponse = await axios.get(
                `${
                  process.env.REACT_APP_API_URL
                }/pembayaran/pesananresto/${encodeURIComponent(
                  idPesananResto
                )}`,
                { params: { _: new Date().getTime() } }
              );

              console.log(
                "Restaurant payment response:",
                pembayaranRestoResponse.data
              );

              if (
                pembayaranRestoResponse.data &&
                pembayaranRestoResponse.data.data
              ) {
                return pembayaranRestoResponse.data.data;
              }
              return null;
            } catch (err) {
              console.error("Error fetching restaurant payment:", err);
              return null;
            }
          });
        }

        // 3. Try to fetch payment data for hotel booking
        if (idBookingHotel) {
          paymentFetchOperations.push(async () => {
            try {
              console.log(
                "Attempting to fetch hotel payment for ID:",
                idBookingHotel
              );
              const pembayaranHotelResponse = await axios.get(
                `${
                  process.env.REACT_APP_API_URL
                }/pembayaran/pesananhotel/${encodeURIComponent(
                  idBookingHotel
                )}`,
                { params: { _: new Date().getTime() } }
              );

              console.log(
                "Hotel payment response:",
                pembayaranHotelResponse.data
              );

              if (
                pembayaranHotelResponse.data &&
                pembayaranHotelResponse.data.data
              ) {
                return pembayaranHotelResponse.data.data;
              }
              return null;
            } catch (err) {
              console.error("Error fetching hotel payment:", err);
              return null;
            }
          });
        }

        // Execute all payment fetch operations and use the first successful result
        for (const operation of paymentFetchOperations) {
          const paymentResult = await operation();
          if (paymentResult) {
            pembayaranData = paymentResult;
            console.log("Found payment data:", pembayaranData);
            break;
          }
        }

        // ADDED: Check for tourism order ID in payment data
        if (pembayaranData && pembayaranData.idPesananWisata) {
          console.log(
            "ID Pesanan Wisata ditemukan dari pembayaran:",
            pembayaranData.idPesananWisata
          );
          // Use tourism ID from payment if none in URL
          if (!idPesananWisata) {
            // Update the original idPesananWisata variable directly
            idPesananWisata = pembayaranData.idPesananWisata;
            console.log(
              "Menggunakan ID Pesanan Wisata dari pembayaran:",
              idPesananWisata
            );
          }
        }
        // Add this new code right here - after setting idPesananWisata from payment
        if (pembayaranData && pembayaranData.idPesananWisata && !pesananData) {
          try {
            const encodedId = encodeURIComponent(
              pembayaranData.idPesananWisata
            );
            console.log(
              "Memanggil data pesanan wisata menggunakan ID dari pembayaran:",
              encodedId
            );

            const pesananWisataResponse = await axios.get(
              `${process.env.REACT_APP_API_URL}/pesananWisata/${encodedId}`,
              {
                params: { _: new Date().getTime() },
              }
            );

            if (pesananWisataResponse.data && pesananWisataResponse.data.data) {
              pesananData = pesananWisataResponse.data.data;
              console.log(
                "Berhasil mendapatkan data pesanan wisata dari ID pembayaran:",
                pesananData
              );

              // Extract customer name
              if (pesananData.pelanggan) {
                if (
                  typeof pesananData.pelanggan === "object" &&
                  pesananData.pelanggan !== null
                ) {
                  namaPelanggan =
                    pesananData.pelanggan.namaPelanggan || namaPelanggan;
                } else if (typeof pesananData.pelanggan === "string") {
                  namaPelanggan = pesananData.pelanggan;
                }
              } else if (pesananData.namaPelanggan) {
                namaPelanggan = pesananData.namaPelanggan;
              }
            }
          } catch (wisataError) {
            console.error(
              "Error saat mengambil data pesanan wisata dari ID pembayaran:",
              wisataError
            );
          }
        }

        // ADDED: Check for hotel booking ID in payment data
        if (pembayaranData && pembayaranData.idBooking) {
          console.log(
            "ID Hotel ditemukan dari pembayaran:",
            pembayaranData.idBooking
          );
          // Use hotel ID from payment if none in URL
          if (!idBookingHotel) {
            // Update the original variable directly
            idBookingHotel = pembayaranData.idBooking;
            console.log(
              "Menggunakan ID Hotel dari pembayaran:",
              idBookingHotel
            );
          }
        }

        // ADDED: Check for restaurant order ID in payment data
        if (pembayaranData && pembayaranData.idPesananResto) {
          console.log(
            "ID Resto ditemukan dari pembayaran:",
            pembayaranData.idPesananResto
          );
          // Use restaurant ID from payment if none in URL
          if (!idPesananResto) {
            // Update the original variable directly
            idPesananResto = pembayaranData.idPesananResto;
            console.log(
              "Menggunakan ID Resto dari pembayaran:",
              idPesananResto
            );
          }
        }

        // MODIFIED: Use correct IDs for restaurant orders with payment fallback
        const restoIdToUse =
          idPesananResto || (pesananData && pesananData.idPesananResto) || "";

        if (restoIdToUse) {
          try {
            const encodedRestoId = encodeURIComponent(restoIdToUse);
            console.log(
              "Fetching restaurant order data for ID:",
              encodedRestoId
            );

            const restoResponse = await axios.get(
              `${process.env.REACT_APP_API_URL}/pesananResto/${encodedRestoId}`,
              {
                // Add cache busting parameter
                params: { _: new Date().getTime() },
              }
            );
            console.log("Restaurant order response:", restoResponse.data);

            // Handle the API response correctly
            if (restoResponse.data) {
              restaurantData = restoResponse.data.data || restoResponse.data;
              setPesananRestoData(restaurantData);
            } else {
              console.warn(
                "Invalid restaurant order response - No data received"
              );
            }
          } catch (restoError) {
            console.error("Error fetching restaurant order:", restoError);
          }
        }

        // MODIFIED: Use correct IDs for hotel bookings with payment fallback
        const hotelIdToUse =
          idBookingHotel || (pesananData && pesananData.idBookingHotel) || "";

        console.log("ID Hotel yang digunakan:", hotelIdToUse);
        if (hotelIdToUse) {
          try {
            const encodedHotelId = encodeURIComponent(hotelIdToUse);
            console.log("Fetching hotel order data for ID:", encodedHotelId);

            const hotelResponse = await axios.get(
              `${process.env.REACT_APP_API_URL}/booking/${encodedHotelId}`,
              {
                // Add cache busting parameter
                params: { _: new Date().getTime() },
              }
            );
            console.log("Hotel order response:", hotelResponse.data);

            if (hotelResponse.data) {
              hotelData = hotelResponse.data.data || hotelResponse.data;
              setPesananHotelData(hotelData);
            } else {
              console.warn("Invalid hotel order response - No data received");
            }
          } catch (hotelError) {
            console.error("Error fetching hotel order:", hotelError);
          }
        }

        // Process tourism order details
        let detailPesananLengkap = [];
        let namaPelanggan = "-";

        if (pesananData) {
          // Extract customer name with proper null checks
          if (pesananData.pelanggan) {
            if (
              typeof pesananData.pelanggan === "object" &&
              pesananData.pelanggan !== null
            ) {
              namaPelanggan = pesananData.pelanggan.namaPelanggan || "-";
            } else if (typeof pesananData.pelanggan === "string") {
              namaPelanggan = pesananData.pelanggan;
            }
          } else if (pesananData.namaPelanggan) {
            namaPelanggan = pesananData.namaPelanggan;
          }

          // Force refresh of pelanggan data if name is still not found
          if (namaPelanggan === "-" && idPesananWisata) {
            try {
              const pelangganResponse = await axios.get(
                `${process.env.REACT_APP_API_URL}/pesananWisata/${idPesananWisata}/pelanggan`,
                { params: { _: new Date().getTime() } }
              );

              if (
                pelangganResponse.data &&
                pelangganResponse.data.namaPelanggan
              ) {
                namaPelanggan = pelangganResponse.data.namaPelanggan;
              }
            } catch (pelangganError) {
              console.error(
                "Failed to fetch pelanggan data separately:",
                pelangganError
              );
            }
          }

          // Process tourism order details
          if (Array.isArray(pesananData.detailPesanan)) {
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
        }

        // Process restaurant order details
        let detailPesananResto = [];

        if (restaurantData) {
          // Check all possible structures for restaurant order details
          let detailSource = [];

          if (Array.isArray(restaurantData.detailPesanan)) {
            detailSource = restaurantData.detailPesanan;
          } else if (Array.isArray(restaurantData.detailPesananResto)) {
            detailSource = restaurantData.detailPesananResto;
          } else if (restaurantData.detailPesanan) {
            detailSource = [restaurantData.detailPesanan];
          } else if (restaurantData.detailPesananResto) {
            detailSource = [restaurantData.detailPesananResto];
          }

          if (detailSource.length > 0) {
            detailPesananResto = detailSource.map((detail) => {
              let namaMenu = "-";
              let hargaMenu = parseFloat(
                detail.hargaPermenu || detail.hargaMenu || 0
              );
              let jumlahMenu = parseFloat(
                detail.jumlahItemPesan || detail.jumlahMenu || 0
              );

              if (detail.menu && detail.menu.namaMenu) {
                namaMenu = detail.menu.namaMenu;
              } else if (detail.namaMenu) {
                namaMenu = detail.namaMenu;
              }

              return {
                ...detail,
                namaMenu: namaMenu,
                hargaMenu: hargaMenu,
                jumlahMenu: jumlahMenu,
                subtotal: hargaMenu * jumlahMenu,
              };
            });
          }
        }

        // Process hotel booking details
        let detailPesananHotel = [];

        if (hotelData) {
          if (typeof hotelData === "object" && hotelData !== null) {
            // Extract all relevant hotel data
            const checkInDate = hotelData.tanggalCheckin || "-";
            const checkOutDate = hotelData.tanggalCheckout || "-";
            const jumlahTamu = parseFloat(hotelData.jumlahTamu || 0);
          const jumlahPesanKamar = parseFloat(hotelData.detailBooking?.[0]?.jumlahPesanKamar || 0);

            const statusBooking = hotelData.statusBooking || "-";
            const totalBayar = parseFloat(hotelData.totalBayar || 0);

            // Get customer information
            let namaPelangganHotel = "-";
            if (hotelData.pelanggan && hotelData.pelanggan.namaPelanggan) {
              namaPelangganHotel = hotelData.pelanggan.namaPelanggan;
            }

            // Process room details
            let jenisKamar = "-";
            let hargaPerUnitKamar = 0;
            let subtotal = 0;

            if (
              hotelData.detailBooking &&
              Array.isArray(hotelData.detailBooking) &&
              hotelData.detailBooking.length > 0
            ) {
              const detailBooking = hotelData.detailBooking[0];

              hargaPerUnitKamar = parseFloat(
                detailBooking.hargaPerUnitKamar || 0
              );
              subtotal = parseFloat(detailBooking.subtotal || 0);

              if (
                detailBooking.typeKamar &&
                detailBooking.typeKamar.namaTypeKamar
              ) {
                jenisKamar = detailBooking.typeKamar.namaTypeKamar;
              }
            }

            // Try alternate paths if room type not found
            if (
              jenisKamar === "-" &&
              hotelData.typeKamar &&
              hotelData.typeKamar.namaTypeKamar
            ) {
              jenisKamar = hotelData.typeKamar.namaTypeKamar;
            }

            // Try alternate paths if price not found
            if (
              hargaPerUnitKamar === 0 &&
              hotelData.typeKamar &&
              hotelData.typeKamar.hargaKamar
            ) {
              hargaPerUnitKamar = parseFloat(
                hotelData.typeKamar.hargaKamar || 0
              );
            }

            // Create hotel booking information object
           detailPesananHotel = hotelData.detailBooking.map((detailBooking) => {
  const jenisKamar = detailBooking.typeKamar?.namaTypeKamar || "-";
  const hargaPerUnitKamar = parseFloat(detailBooking.hargaPerUnitKamar || 0);
  const jumlahPesanKamar = parseFloat(detailBooking.jumlahPesanKamar || 0);
  const subtotal = parseFloat(detailBooking.subtotal || 0);

  return {
    idBookingHotel: hotelData.idBooking || "-",
    namaTypeKamar: jenisKamar,
    tanggalCheckin: hotelData.tanggalCheckin || "-",
    tanggalCheckout: hotelData.tanggalCheckout || "-",
    jumlahTamu: parseFloat(hotelData.jumlahTamu || 0),
    jumlahPesanKamar,
    hargaPerUnitKamar,
    subtotal: subtotal || hargaPerUnitKamar * jumlahPesanKamar,
    totalBayar: parseFloat(hotelData.totalBayar || 0),
    statusBooking: hotelData.statusBooking || "-",
    namaPelanggan:
      hotelData.pelanggan?.namaPelanggan || "-",
    asalBooking: hotelData.asalBooking || "-",
    fasilitasKamar:
      detailBooking.typeKamar?.fasilitasKamar || "-",
  };
});


            // Add facilities information if available
            if (
              hotelData.detailBooking &&
              Array.isArray(hotelData.detailBooking) &&
              hotelData.detailBooking.length > 0 &&
              hotelData.detailBooking[0].typeKamar &&
              hotelData.detailBooking[0].typeKamar.fasilitasKamar
            ) {
              detailPesananHotel[0].fasilitasKamar =
                hotelData.detailBooking[0].typeKamar.fasilitasKamar;
            }
          }
        }

        // Calculate total amounts
        const totalBayarWisata = pesananData
          ? parseFloat(pesananData.totalBayar || 0)
          : 0;
        const totalBayarResto = restaurantData
          ? parseFloat(restaurantData.totalBayar || 0)
          : 0;
        const totalBayarHotel = hotelData
          ? parseFloat(hotelData.totalBayar || 0)
          : 0;
        const grandTotal = totalBayarWisata + totalBayarResto + totalBayarHotel;

        // Set debug info for troubleshooting
        setDebugInfo({
          idPesananWisata:
            idPesananWisata ||
            (pembayaranData && pembayaranData.idPesananWisata) ||
            "-",
          idPesananResto: restoIdToUse,
          idBookingHotel:
            hotelIdToUse || (pembayaranData && pembayaranData.idBooking) || "-",
          pesananData: pesananData,
          restaurantData: restaurantData,
          hotelData: hotelData,
          pembayaranData: pembayaranData,
          processedPembayaran: pembayaranData,
          pelangganName: namaPelanggan,
          detailPesananLengkap: detailPesananLengkap,
          detailPesananResto: detailPesananResto,
          detailPesananHotel: detailPesananHotel,
        });

        // Set all transaction data
        setTransaksiData({
          ...(pesananData || {}),
          idPesananWisata: idPesananWisata || "-",
          idPesananResto: restoIdToUse || "-",
          idBookingHotel: hotelIdToUse || "-",
          detailPesanan: detailPesananLengkap,
          detailPesananResto: detailPesananResto,
          detailPesananHotel: detailPesananHotel,
          pesananResto: restaurantData,
          pesananHotel: hotelData,
          pembayaran: pembayaranData, // Use the payment data we found
          namaPelanggan: namaPelanggan,
          totalBayarWisata: totalBayarWisata,
          totalBayarResto: totalBayarResto,
          totalBayarHotel: totalBayarHotel,
          grandTotal: grandTotal,
        });

        setLoading(false);
      } catch (error) {
        console.error("Error fetching transaction data:", error);

        const fallbackData = {
          idPesananWisata: idPesananWisata || "-",
          idPesananResto: idPesananResto || "-",
          idBookingHotel: idBookingHotel || "-",
          tanggalPesan: new Date().toISOString(),
          namaPelanggan: "-",
          totalBayar: 0,
          totalBayarWisata: 0,
          totalBayarResto: 0,
          totalBayarHotel: 0,
          grandTotal: 0,
          detailPesanan: [
            {
              namaWisata: "-",
              jumlahTiket: 0,
              hargaPertiket: 0,
            },
          ],
          detailPesananResto: [],
          detailPesananHotel: [],
          pembayaran: {
            idPembayaran: "-",
            jenisPembayaran: "DP (DOWN PAYMENT)",
            metodePembayaran: "-",
            nominalBayar: 0,
            tanggalPembayaran: new Date().toISOString(),
          },
        };

        setTransaksiData(fallbackData);
        setError("Error: " + error.message);
        setLoading(false);
      }
    };

    fetchTransaksiData();

    const intervalId = setInterval(() => {
      setCurrentDate(new Date());
    }, 60000);

    // Clear localStorage when component unmounts to prevent data persistence
    return () => {
      clearInterval(intervalId);
      // Remove any stored IDs when component unmounts
      sessionStorage.removeItem("latestPesananId");
      sessionStorage.removeItem("latestPesananRestoId");
      sessionStorage.removeItem("latestBookingHotelId");
    };
  }, [location.search]);

  // Modified to navigate to the CetakTiket component
  const cetakNota = () => {
    // Create query parameters object
    const queryParams = new URLSearchParams();

    // Check and add wisata ID
    if (
      transaksiData &&
      transaksiData.idPesananWisata &&
      transaksiData.idPesananWisata !== "-"
    ) {
      queryParams.append("id", transaksiData.idPesananWisata);
      console.log(
        "ID Pesanan Wisata ditambahkan:",
        transaksiData.idPesananWisata
      );
    }

    // Check and add resto ID
    if (
      transaksiData &&
      transaksiData.idPesananResto &&
      transaksiData.idPesananResto !== "-"
    ) {
      queryParams.append("idResto", transaksiData.idPesananResto);
      console.log(
        "ID Pesanan Resto ditambahkan:",
        transaksiData.idPesananResto
      );
    }

    // Check and add hotel ID - use consistent parameter name
    if (
      transaksiData &&
      ((transaksiData.idBookingHotel && transaksiData.idBookingHotel !== "-") ||
        (transaksiData.pembayaran && transaksiData.pembayaran.idBooking))
    ) {
      // FIXED: Use parameter name consistent with other components
      queryParams.append("idBooking", transaksiData.idBookingHotel);
      console.log(
        "ID Booking Hotel ditambahkan:",
        transaksiData.idBookingHotel
      );
    }

    // Navigate if we have parameters
    if (queryParams.toString()) {
      navigate(`/loket/cetaktiket?${queryParams.toString()}`);
      console.log(
        "Navigasi ke halaman cetak dengan parameter:",
        queryParams.toString()
      );
    } else {
      alert(
        "Data pesanan tidak lengkap, tidak dapat mencetak tiket atau nota."
      );
      console.error("Error: Tidak ada ID pesanan yang valid ditemukan");
    }
  };

  const parseNumber = (val) => {
    const num = parseFloat(val);
    return isNaN(num) ? 0 : num;
  };

  const formatCurrency = (val) => {
    const num = parseNumber(val);
    return `Rp.${num.toLocaleString("id-ID")}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4">Memuat data transaksi...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center p-8 bg-red-50 rounded-lg">
          <h2 className="text-2xl font-semibold text-red-600">
            Terjadi Kesalahan
          </h2>
          <p className="mt-2">{error}</p>
        </div>
      </div>
    );
  }

  // Helper function to determine payment status
  const getStatusPembayaran = () => {
    if (!transaksiData || !transaksiData.pembayaran) return "Belum Dibayar";

    const pembayaran = transaksiData.pembayaran;

    if (pembayaran.jenisPembayaran === "LUNAS") return "LUNAS";

    // Check if payment nominal matches grand total
    const nominalBayar = parseFloat(pembayaran.nominalBayar || 0);
    const grandTotal = transaksiData.grandTotal || 0;

    if (nominalBayar >= grandTotal) return "LUNAS";
    if (nominalBayar > 0) return "DP (DOWN PAYMENT)";

    return "Belum Dibayar";
  };

  // Helper function to calculate remaining payment
  const getSisaBayar = () => {
    if (!transaksiData) return 0;

    const grandTotal = transaksiData.grandTotal || 0;
    const pembayaran = transaksiData.pembayaran || {};
    const nominalBayar = parseFloat(pembayaran.nominalBayar || 0);

    return Math.max(0, grandTotal - nominalBayar);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gradient-to-b from-sky-50 to-blue-50">
      {/* Sidebar tetap */}
      <div className="w-64 flex-shrink-0">
        <Sidebar />
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col h-screen">
        {/* Header tetap */}
        <div className="bg-gradient-to-r from-sky-200 to-blue-200 shadow-md z-10">
          <div className="flex justify-between items-center p-4 border-b">
            <div className="text-xl font-bold text-gray-800">
              RINCIAN PESANAN
            </div>
            <div className="flex items-center space-x-4">
              {/* Notifikasi */}
              <div
                className="relative cursor-pointer"
                onClick={toggleNotifications}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-gray-700 hover:text-blue-600 transition-colors"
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
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg z-10 border border-blue-100">
                    <div className="p-3 border-b bg-blue-50">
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
                <div className="h-8 w-8 rounded-full bg-blue-200 flex items-center justify-center shadow-sm">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-blue-700"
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
                    {formatDate(currentDate)}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-gradient-to-r from-blue-400 to-sky-400 p-4 shadow-inner">
            <h2 className="font-semibold text-white">TRANSAKSI PESANAN</h2>
          </div>
        </div>

        {/* Scrollable content area */}
        <div className="flex-1 overflow-y-auto p-6 bg-gradient-to-b from-sky-50 to-blue-50">
          {error && (
            <div className="max-w-4xl mx-auto mb-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 rounded-md shadow-sm">
              <p>{error}</p>
            </div>
          )}

          <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-6 border border-blue-100">
            <div className="mb-6 text-center">
              <h1 className="text-2xl font-bold text-blue-800 mb-2">
                TRANSAKSI PESANAN
              </h1>
              <div className="w-32 h-1 bg-blue-500 mx-auto rounded-full"></div>
            </div>

            {transaksiData && (
              <div className="space-y-6">
                {/* Data Transaksi */}
                <div className="border-b pb-4">
                  <h2 className="text-xl font-semibold mb-4 text-blue-700 flex items-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 mr-2"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      />
                    </svg>
                    DATA TRANSAKSI
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Tanggal Pesanan
                      </label>
                      <input
                        type="text"
                        value={formatDate(transaksiData.tanggalPesan)}
                        className="w-full border border-gray-300 rounded-md p-2 bg-gray-50"
                        readOnly
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Nomor Pesanan Wisata
                      </label>
                      <input
                        type="text"
                        value={transaksiData.idPesananWisata || "-"}
                        className="w-full border border-gray-300 rounded-md p-2 bg-gray-50"
                        readOnly
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Nomor Pesanan Resto
                      </label>
                      <input
                        type="text"
                        value={transaksiData.idPesananResto || "-"}
                        className="w-full border border-gray-300 rounded-md p-2 bg-gray-50"
                        readOnly
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Nomor Booking Hotel
                      </label>
                      <input
                        type="text"
                        value={transaksiData.idBookingHotel || "-"}
                        className="w-full border border-gray-300 rounded-md p-2 bg-gray-50"
                        readOnly
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Nomor Pembayaran
                      </label>
                      <input
                        type="text"
                        value={transaksiData.pembayaran?.idPembayaran || "-"}
                        className="w-full border border-gray-300 rounded-md p-2 bg-gray-50"
                        readOnly
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Nama Pelanggan
                      </label>
                      <input
                        type="text"
                        value={transaksiData.namaPelanggan || "-"}
                        className="w-full border border-gray-300 rounded-md p-2 bg-gray-50"
                        readOnly
                      />
                    </div>
                  </div>
                </div>

                {/* Pesanan Wisata */}
                <div className="border-b pb-4">
                  <h2 className="text-xl font-semibold mb-4 text-blue-700 flex items-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 mr-2"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 22V12h6v10"
                      />
                    </svg>
                    PESANAN WISATA
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-blue-200 rounded-lg overflow-hidden">
                      <thead>
                        <tr className="bg-gradient-to-r from-blue-100 to-sky-100">
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            No.
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Jenis Tiket
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Jumlah
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Harga
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Subtotal
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {transaksiData.detailPesanan &&
                        transaksiData.detailPesanan.length > 0 ? (
                          transaksiData.detailPesanan.map((item, index) => {
                            const hargaTiket = parseNumber(item.hargaPertiket);
                            const jumlahTiket = parseNumber(item.jumlahTiket);
                            const subtotal = hargaTiket * jumlahTiket;

                            return (
                              <tr
                                key={index}
                                className={
                                  index % 2 === 0 ? "bg-white" : "bg-blue-50"
                                }
                              >
                                <td className="border border-blue-200 px-4 py-2 text-center">
                                  {index + 1}
                                </td>
                                <td className="border border-blue-200 px-4 py-2">
                                  {item.namaWisata || "-"}
                                </td>
                                <td className="border border-blue-200 px-4 py-2 text-center">
                                  {jumlahTiket}
                                </td>
                                <td className="border border-blue-200 px-4 py-2 text-right">
                                  {formatCurrency(hargaTiket)}
                                </td>
                                <td className="border border-blue-200 px-4 py-2 text-right">
                                  {formatCurrency(subtotal)}
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td
                              colSpan="5"
                              className="border border-blue-200 px-4 py-2 text-center"
                            >
                              Tidak ada detail pesanan wisata
                            </td>
                          </tr>
                        )}
                        {transaksiData.detailPesanan &&
                          transaksiData.detailPesanan.length > 0 && (
                            <tr className="font-semibold bg-blue-100">
                              <td
                                colSpan="4"
                                className="border border-blue-200 px-4 py-2 text-right"
                              >
                                Total Wisata:
                              </td>
                              <td className="border border-blue-200 px-4 py-2 text-right">
                                {formatCurrency(
                                  transaksiData.totalBayarWisata || 0
                                )}
                              </td>
                            </tr>
                          )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Pesanan Restoran */}
                <div className="border-b pb-4">
                  <h2 className="text-xl font-semibold mb-4 text-blue-700 flex items-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 mr-2"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    PESANAN RESTORAN
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-blue-200 rounded-lg overflow-hidden">
                      <thead>
                        <tr className="bg-gradient-to-r from-blue-100 to-sky-100">
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            No.
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Nama Menu
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Jumlah
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Harga
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Subtotal
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {transaksiData.detailPesananResto &&
                        transaksiData.detailPesananResto.length > 0 ? (
                          transaksiData.detailPesananResto.map(
                            (item, index) => {
                              // Fleksibel dalam mengambil data harga dan jumlah dari berbagai kemungkinan properti
                              const hargaMenu = parseNumber(
                                item.hargaMenu ||
                                  item.hargaPermenu ||
                                  (item.menu && item.menu.hargaMenu) ||
                                  0
                              );
                              const jumlahMenu = parseNumber(
                                item.jumlahMenu || item.jumlahItemPesan || 0
                              );
                              const subtotal = parseNumber(
                                item.subtotal ||
                                  item.subtotalBayar ||
                                  hargaMenu * jumlahMenu
                              );

                              // Fleksibel dalam mengambil nama menu
                              const namaMenu =
                                item.namaMenu ||
                                (item.menu && item.menu.namaMenu) ||
                                "-";

                              return (
                                <tr
                                  key={index}
                                  className={
                                    index % 2 === 0 ? "bg-white" : "bg-blue-50"
                                  }
                                >
                                  <td className="border border-blue-200 px-4 py-2 text-center">
                                    {index + 1}
                                  </td>
                                  <td className="border border-blue-200 px-4 py-2">
                                    {namaMenu}
                                  </td>
                                  <td className="border border-blue-200 px-4 py-2 text-center">
                                    {jumlahMenu}
                                  </td>
                                  <td className="border border-blue-200 px-4 py-2 text-right">
                                    {formatCurrency(hargaMenu)}
                                  </td>
                                  <td className="border border-blue-200 px-4 py-2 text-right">
                                    {formatCurrency(subtotal)}
                                  </td>
                                </tr>
                              );
                            }
                          )
                        ) : (
                          <tr>
                            <td
                              colSpan="5"
                              className="border border-blue-200 px-4 py-2 text-center"
                            >
                              Tidak ada pesanan restoran
                            </td>
                          </tr>
                        )}
                        {transaksiData.detailPesananResto &&
                          transaksiData.detailPesananResto.length > 0 && (
                            <tr className="font-semibold bg-blue-100">
                              <td
                                colSpan="4"
                                className="border border-blue-200 px-4 py-2 text-right"
                              >
                                Total Restoran:
                              </td>
                              <td className="border border-blue-200 px-4 py-2 text-right">
                                {formatCurrency(
                                  transaksiData.totalBayarResto || 0
                                )}
                              </td>
                            </tr>
                          )}
                      </tbody>
                    </table>
                  </div>
                </div>
                {/* Pesanan Hotel */}
                <div className="border-b pb-4">
                  <h2 className="text-xl font-semibold mb-4 text-blue-700 flex items-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 mr-2"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    PESANAN HOTEL
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse border border-blue-200 rounded-lg overflow-hidden">
                      <thead>
                        <tr className="bg-gradient-to-r from-blue-100 to-sky-100">
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            No.
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Nama Type Kamar
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Jumlah Kamar
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Jumlah Tamu
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Harga
                          </th>
                          <th className="border border-blue-200 px-4 py-2 text-blue-800">
                            Subtotal
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {transaksiData.detailPesananHotel &&
                        transaksiData.detailPesananHotel.length > 0 ? (
                          transaksiData.detailPesananHotel.map(
                            (item, index) => {
                              // Use the correct property names from detailPesananHotel
                              const hargaPerUnitKamar = parseNumber(
                                item.hargaPerUnitKamar || 0
                              );
                             const jumlahPesanKamar = parseNumber(item.jumlahPesanKamar);

                              const jumlahTamu = parseNumber(
                                item.jumlahTamu || 0
                              );
                              const subtotal = parseNumber(
                                item.subtotal ||
                                  hargaPerUnitKamar * jumlahPesanKamar
                              );

                              // Get the room type name
                              const namaTypeKamar = item.namaTypeKamar || "-";

                              return (
                                <tr
                                  key={index}
                                  className={
                                    index % 2 === 0 ? "bg-white" : "bg-blue-50"
                                  }
                                >
                                  <td className="border border-blue-200 px-4 py-2 text-center">
                                    {index + 1}
                                  </td>
                                  <td className="border border-blue-200 px-4 py-2">
                                    {namaTypeKamar}
                                  </td>
                                  <td className="border border-blue-200 px-4 py-2 text-center">
                                    {jumlahPesanKamar}
                                  </td>
                                  <td className="border border-blue-200 px-4 py-2 text-center">
                                    {jumlahTamu}
                                  </td>
                                  <td className="border border-blue-200 px-4 py-2 text-right">
                                    {formatCurrency(hargaPerUnitKamar)}
                                  </td>
                                  <td className="border border-blue-200 px-4 py-2 text-right">
                                    {formatCurrency(subtotal)}
                                  </td>
                                </tr>
                              );
                            }
                          )
                        ) : (
                          <tr>
                            <td
                              colSpan="6"
                              className="border border-blue-200 px-4 py-2 text-center"
                            >
                              Tidak ada pesanan hotel
                            </td>
                          </tr>
                        )}
                        {transaksiData.detailPesananHotel &&
                          transaksiData.detailPesananHotel.length > 0 && (
                            <tr className="font-semibold bg-blue-100">
                              <td
                                colSpan="5"
                                className="border border-blue-200 px-4 py-2 text-right"
                              >
                                Total Hotel:
                              </td>
                              <td className="border border-blue-200 px-4 py-2 text-right">
                                {formatCurrency(
                                  transaksiData.totalBayarHotel || 0
                                )}
                              </td>
                            </tr>
                          )}
                      </tbody>
                    </table>
                  </div>
                </div>
                {/* Data Pembayaran - FIXED */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h2 className="text-xl font-semibold mb-4 text-blue-700 flex items-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 mr-2"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2z"
                      />
                    </svg>
                    DATA PEMBAYARAN
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Total Wisata
                      </label>
                      <input
                        type="text"
                        value={formatCurrency(
                          transaksiData.totalBayarWisata || 0
                        )}
                        className="w-full border border-gray-300 rounded-md p-2 bg-white"
                        readOnly
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Total Restoran
                      </label>
                      <input
                        type="text"
                        value={formatCurrency(
                          transaksiData.totalBayarResto || 0
                        )}
                        className="w-full border border-gray-300 rounded-md p-2 bg-white"
                        readOnly
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Total Hotel
                      </label>
                      <input
                        type="text"
                        value={formatCurrency(
                          transaksiData.totalBayarHotel || 0
                        )}
                        className="w-full border border-gray-300 rounded-md p-2 bg-white"
                        readOnly
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Total Bayar
                      </label>
                      <input
                        type="text"
                        value={formatCurrency(
                          transaksiData.grandTotal ||
                            transaksiData.totalBayar ||
                            0
                        )}
                        className="w-full border border-gray-300 rounded-md p-2 bg-white font-bold text-lg text-blue-800"
                        readOnly
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Nominal Bayar
                      </label>
                      <input
                        type="text"
                        value={formatCurrency(
                          transaksiData.pembayaran?.detailPembayaran?.[0]
                            ?.nominalBayar ||
                            (transaksiData.pembayaran?.nominalBayar !==
                            undefined
                              ? transaksiData.pembayaran.nominalBayar
                              : 0)
                        )}
                        className="w-full border border-gray-300 rounded-md p-2 bg-white font-semibold text-green-700"
                        readOnly
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Jenis Pembayaran
                      </label>
                      <input
                        type="text"
                        value={
                          transaksiData.pembayaran?.jenisPembayaran ||
                          "DP (DOWN PAYMENT)"
                        }
                        className="w-full border border-gray-300 rounded-md p-2 bg-white"
                        readOnly
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Sisa Bayar
                      </label>
                      {(() => {
                        const totalBayar = parseNumber(
                          transaksiData.grandTotal ||
                            transaksiData.totalBayar ||
                            0
                        );
                        const nominalBayar = parseNumber(
                          transaksiData.pembayaran?.detailPembayaran?.[0]
                            ?.nominalBayar ||
                            (transaksiData.pembayaran?.nominalBayar !==
                            undefined
                              ? transaksiData.pembayaran.nominalBayar
                              : 0)
                        );
                        const sisaBayar = Math.max(
                          0,
                          totalBayar - nominalBayar
                        );
                        return (
                          <input
                            type="text"
                            value={formatCurrency(sisaBayar)}
                            className={`w-full border border-gray-300 rounded-md p-2 bg-white font-semibold ${
                              sisaBayar > 0 ? "text-red-600" : "text-green-600"
                            }`}
                            readOnly
                          />
                        );
                      })()}
                    </div>
                    <div>
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Metode Pembayaran
                      </label>
                      <input
                        type="text"
                        value={
                          transaksiData.pembayaran?.detailPembayaran?.[0]
                            ?.metodePembayaran ||
                          transaksiData.pembayaran?.metodePembayaran ||
                          "-"
                        }
                        className="w-full border border-gray-300 rounded-md p-2 bg-white"
                        readOnly
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-gray-700 text-sm font-medium mb-1">
                        Status Pembayaran
                      </label>
                      {(() => {
                        const totalBayar = parseNumber(
                          transaksiData.grandTotal ||
                            transaksiData.totalBayar ||
                            0
                        );
                        const nominalBayar = parseNumber(
                          transaksiData.pembayaran?.detailPembayaran?.[0]
                            ?.nominalBayar ||
                            (transaksiData.pembayaran?.nominalBayar !==
                            undefined
                              ? transaksiData.pembayaran.nominalBayar
                              : 0)
                        );
                        // Juga cek status pembayaran secara eksplisit
                        const statusBayar =
                          transaksiData.pembayaran?.detailPembayaran?.[0]
                            ?.statusBayar ||
                          transaksiData.pembayaran?.statusPembayaran;
                        const isPaid =
                          nominalBayar >= totalBayar ||
                          statusBayar === "lunas" ||
                          statusBayar === "selesai";

                        return (
                          <div
                            className={`w-full rounded-md p-3 text-center ${
                              isPaid
                                ? "bg-green-100 text-green-800 border border-green-300"
                                : "bg-red-100 text-red-800 border border-red-300"
                            }`}
                          >
                            <span className="font-bold text-lg">
                              {isPaid ? "LUNAS" : "BELUM LUNAS"}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex justify-center space-x-4 mt-8">
                  <button
                    onClick={cetakNota}
                    className="bg-blue-500 text-white py-3 px-8 rounded-md font-semibold hover:bg-blue-600 flex items-center transition-colors shadow-md"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 mr-2"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                      />
                    </svg>
                    CETAK PESANAN
                  </button>
                  <button
                    onClick={() => navigate("/loket/rincianpesanan")}
                    className="bg-gray-500 text-white py-3 px-8 rounded-md font-semibold hover:bg-gray-600 transition-colors shadow-md"
                  >
                    KEMBALI
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default TransaksiPesanan;

// components/kasirResto/KasirRestoNotif.jsx
import React, { useEffect, useState, useRef } from "react";
import ModalLihatPesanan from "./modalsKasir/ModalLihatPesanan";

const KasirRestoNotif = () => {
  const [notifications, setNotifications] = useState([]);
  const [prasmanNotifications, setPrasmanNotifications] = useState([]);
  const [roomServiceNotifications, setRoomServiceNotifications] = useState([]);
  const [warningNotifications, setWarningNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const [prasmanConnectionStatus, setPrasmanConnectionStatus] =
    useState("connecting");
  const [roomServiceConnectionStatus, setRoomServiceConnectionStatus] =
    useState("connecting");
  const [warningConnectionStatus, setWarningConnectionStatus] =
    useState("connecting");
  const [confirmingOrder, setConfirmingOrder] = useState(null);
  const [lastConnectedTime, setLastConnectedTime] = useState(null);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [selectedNotificationData, setSelectedNotificationData] =
    useState(null);

  const eventSourceRef = useRef(null);
  const prasmanEventSourceRef = useRef(null);
  const roomServiceEventSourceRef = useRef(null);
  const warningEventSourceRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const prasmanReconnectTimeoutRef = useRef(null);
  const roomServiceReconnectTimeoutRef = useRef(null);
  const warningReconnectTimeoutRef = useRef(null);
  const reconnectAttempts = useRef(0);
  const prasmanReconnectAttempts = useRef(0);
  const roomServiceReconnectAttempts = useRef(0);
  const warningReconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  // Keys untuk sessionStorage
  const NOTIFICATIONS_KEY = "kasir_notifications";
  const PRASMAN_NOTIFICATIONS_KEY = "kasir_prasman_notifications";
  const ROOM_SERVICE_NOTIFICATIONS_KEY = "kasir_room_service_notifications";
  const WARNING_NOTIFICATIONS_KEY = "kasir_warning_notifications";
  const LAST_CONNECTED_KEY = "kasir_last_connected";

  // Debug function
  const debugLog = (message, data = null) => {
    console.log(`[KasirRestoNotif] ${message}`, data);
  };

  // Save and load last connected time
  const saveLastConnectedTime = () => {
    const now = new Date().toISOString();
    sessionStorage.setItem(LAST_CONNECTED_KEY, now);
    setLastConnectedTime(now);
  };

  const loadLastConnectedTime = () => {
    try {
      const stored = sessionStorage.getItem(LAST_CONNECTED_KEY);
      if (stored) {
        setLastConnectedTime(stored);
        return stored;
      }
    } catch (error) {
      console.error("Error loading last connected time:", error);
    }
    return null;
  };

  // Fungsi untuk load notifikasi dari sessionStorage
  const loadNotificationsFromStorage = () => {
    try {
      const stored = sessionStorage.getItem(NOTIFICATIONS_KEY);
      if (stored) {
        const parsedNotifications = JSON.parse(stored);
        const validNotifications = parsedNotifications.filter((notif) => {
          const notifTime = new Date(notif.timestamp);
          const now = new Date();
          const hoursDiff = (now - notifTime) / (1000 * 60 * 60);
          return hoursDiff < 24;
        });

        if (validNotifications.length !== parsedNotifications.length) {
          sessionStorage.setItem(
            NOTIFICATIONS_KEY,
            JSON.stringify(validNotifications)
          );
        }

        debugLog(
          "Loaded notifications from storage:",
          validNotifications.length
        );
        return validNotifications;
      }
    } catch (error) {
      console.error("Error loading notifications from storage:", error);
      sessionStorage.removeItem(NOTIFICATIONS_KEY);
    }
    return [];
  };

  // Fungsi untuk load notifikasi prasmanan dari sessionStorage
  const loadPrasmanNotificationsFromStorage = () => {
    try {
      const stored = sessionStorage.getItem(PRASMAN_NOTIFICATIONS_KEY);
      if (stored) {
        const parsedNotifications = JSON.parse(stored);
        const validNotifications = parsedNotifications.filter((notif) => {
          const notifTime = new Date(notif.timestamp);
          const now = new Date();
          const hoursDiff = (now - notifTime) / (1000 * 60 * 60);
          return hoursDiff < 24;
        });

        if (validNotifications.length !== parsedNotifications.length) {
          sessionStorage.setItem(
            PRASMAN_NOTIFICATIONS_KEY,
            JSON.stringify(validNotifications)
          );
        }

        debugLog(
          "Loaded prasman notifications from storage:",
          validNotifications.length
        );
        return validNotifications;
      }
    } catch (error) {
      console.error("Error loading prasman notifications from storage:", error);
      sessionStorage.removeItem(PRASMAN_NOTIFICATIONS_KEY);
    }
    return [];
  };

  // Fungsi untuk load notifikasi room service dari sessionStorage
  const loadRoomServiceNotificationsFromStorage = () => {
    try {
      const stored = sessionStorage.getItem(ROOM_SERVICE_NOTIFICATIONS_KEY);
      if (stored) {
        const parsedNotifications = JSON.parse(stored);
        const validNotifications = parsedNotifications.filter((notif) => {
          const notifTime = new Date(notif.timestamp);
          const now = new Date();
          const hoursDiff = (now - notifTime) / (1000 * 60 * 60);
          return hoursDiff < 24;
        });

        if (validNotifications.length !== parsedNotifications.length) {
          sessionStorage.setItem(
            ROOM_SERVICE_NOTIFICATIONS_KEY,
            JSON.stringify(validNotifications)
          );
        }

        debugLog(
          "Loaded room service notifications from storage:",
          validNotifications.length
        );
        return validNotifications;
      }
    } catch (error) {
      console.error(
        "Error loading room service notifications from storage:",
        error
      );
      sessionStorage.removeItem(ROOM_SERVICE_NOTIFICATIONS_KEY);
    }
    return [];
  };

  // Fungsi untuk load notifikasi peringatan dari sessionStorage
  const loadWarningNotificationsFromStorage = () => {
    try {
      const stored = sessionStorage.getItem(WARNING_NOTIFICATIONS_KEY);
      if (stored) {
        const parsedNotifications = JSON.parse(stored);
        const validNotifications = parsedNotifications.filter((notif) => {
          const notifTime = new Date(notif.timestamp);
          const now = new Date();
          const hoursDiff = (now - notifTime) / (1000 * 60 * 60);
          return hoursDiff < 12;
        });

        if (validNotifications.length !== parsedNotifications.length) {
          sessionStorage.setItem(
            WARNING_NOTIFICATIONS_KEY,
            JSON.stringify(validNotifications)
          );
        }

        debugLog(
          "Loaded warning notifications from storage:",
          validNotifications.length
        );
        return validNotifications;
      }
    } catch (error) {
      console.error("Error loading warning notifications from storage:", error);
      sessionStorage.removeItem(WARNING_NOTIFICATIONS_KEY);
    }
    return [];
  };

  // Fungsi untuk save notifikasi ke sessionStorage
  const saveNotificationsToStorage = (notifications) => {
    try {
      sessionStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
      debugLog("Saved notifications to storage:", notifications.length);
    } catch (error) {
      console.error("Error saving notifications to storage:", error);
    }
  };

  // Fungsi untuk save notifikasi prasmanan ke sessionStorage
  const savePrasmanNotificationsToStorage = (notifications) => {
    try {
      sessionStorage.setItem(
        PRASMAN_NOTIFICATIONS_KEY,
        JSON.stringify(notifications)
      );
      debugLog("Saved prasman notifications to storage:", notifications.length);
    } catch (error) {
      console.error("Error saving prasman notifications to storage:", error);
    }
  };

  // Fungsi untuk save notifikasi room service ke sessionStorage
  const saveRoomServiceNotificationsToStorage = (notifications) => {
    try {
      sessionStorage.setItem(
        ROOM_SERVICE_NOTIFICATIONS_KEY,
        JSON.stringify(notifications)
      );
      debugLog(
        "Saved room service notifications to storage:",
        notifications.length
      );
    } catch (error) {
      console.error(
        "Error saving room service notifications to storage:",
        error
      );
    }
  };

  // Fungsi untuk save notifikasi peringatan ke sessionStorage
  const saveWarningNotificationsToStorage = (notifications) => {
    try {
      sessionStorage.setItem(
        WARNING_NOTIFICATIONS_KEY,
        JSON.stringify(notifications)
      );
      debugLog("Saved warning notifications to storage:", notifications.length);
    } catch (error) {
      console.error("Error saving warning notifications to storage:", error);
    }
  };

  // Helper function untuk mendapatkan icon jenis pesanan
  const getOrderTypeIcon = (jenisPesanan) => {
    if (!jenisPesanan) return "🍽️";

    const type = jenisPesanan.toLowerCase();
    if (type.includes("prasmanan")) return "🍛";
    if (type.includes("take away") || type.includes("takeaway")) return "🥡";
    if (type.includes("wisata")) return "🗺️";
    if (type.includes("dine in")) return "🍽️";
    if (type.includes("room service") || type.includes("hotel")) return "🏨";
    return "🍽️";
  };

  // Validasi notifikasi layanan tambahan (non-prasmanan, non-room service)
  const isValidNotification = (data) => {
    debugLog("🔍 Validating notification data:", data);

    const isValid =
      data.jenisTransaksi === "layanan tambahan" &&
      data.statusPembayaran === "selesai" &&
      data.idPesanan &&
      data.namaPelanggan &&
      data.jenisPesanan &&
      data.totalBayar !== undefined &&
      !data.jenisPesanan.toLowerCase().includes("prasmanan") &&
      !data.jenisPesanan.toLowerCase().includes("room service") &&
      !data.jenisPesanan.toLowerCase().includes("hotel");

    debugLog("✅ Validation result:", isValid);
    return isValid;
  };

  // Validasi notifikasi prasmanan dari SSE baru
  const isValidPrasmanNotification = (data) => {
    debugLog("🔍 Validating prasman notification data:", data);

    const isValid =
      data.jenisTransaksi === "resto" &&
      data.statusPembayaran &&
      data.idPesananResto &&
      data.namaPelanggan &&
      data.jenisPesanan &&
      data.jenisPesanan.toLowerCase().includes("prasmanan") &&
      data.totalBayar !== undefined;

    debugLog("✅ Prasman validation result:", isValid);
    return isValid;
  };

  // Validasi notifikasi room service
  const isValidRoomServiceNotification = (data) => {
    debugLog("🔍 Validating room service notification data:", data);

    const isValid =
      data.idPesananResto &&
      data.namaPelanggan &&
      data.jenisPesanan &&
      (data.jenisPesanan.toLowerCase().includes("room service") ||
        data.jenisPesanan.toLowerCase().includes("hotel")) &&
      data.totalBayar !== undefined &&
      data.namaTypeKamar &&
      data.nomorKamar &&
      data.statusBooking === "CheckIn" &&
      data.statusPembayaran;

    debugLog("✅ Room service validation result:", isValid);
    return isValid;
  };

  // Fungsi validasi notifikasi peringatan
  const isValidWarningNotification = (data) => {
    debugLog("🔍 Validating warning notification data:", data);

    if (data.type === "connection" || data.type === "ping") {
      debugLog("⏭️ Skipping connection/ping message");
      return false;
    }

    const isValid = data.idPesanan && data.jenisPesanan && data.pesan;

    debugLog("✅ Warning validation result:", isValid);
    return isValid;
  };

  // Fungsi untuk menentukan waktu peringatan berdasarkan jenis pesanan
  const getWarningTimes = (jenisPesanan) => {
    const type = jenisPesanan?.toLowerCase() || "";

    if (type.includes("prasmanan")) {
      return {
        early: 3 * 60,
        urgent: 1 * 60,
        critical: 60,
        overdue: -60,
        name: "prasmanan",
      };
    } else if (type.includes("room service") || type.includes("hotel")) {
      return {
        early: 2 * 60,
        urgent: 1 * 60,
        critical: 30,
        overdue: -30,
        name: "room service",
      };
    } else {
      return {
        early: 1 * 60,
        urgent: 30,
        critical: 15,
        overdue: -60,
        name: jenisPesanan,
      };
    }
  };

  // Fungsi untuk check pesanan yang perlu warning notification
  const checkForImmediateWarning = async (orderId) => {
    try {
      debugLog("🔍 Checking for immediate warning for order:", orderId);

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/resto/pesanan/detail/${orderId}`
      );
      if (!response.ok) {
        debugLog("❌ Failed to fetch order detail, status:", response.status);
        return;
      }

      const result = await response.json();
      if (!result.success) {
        debugLog("❌ API response not successful:", result);
        return;
      }

      const orderDetail = result.data;
      debugLog("📋 Order detail fetched:", orderDetail);

      const now = new Date();
      const orderTime = new Date(orderDetail.tanggalKehadiran);
      const timeDiff = orderTime - now;
      const minutesDiff = timeDiff / (1000 * 60);
      const hoursDiff = minutesDiff / 60;

      debugLog("⏰ Time comparison:", {
        orderTime: orderTime.toISOString(),
        now: now.toISOString(),
        timeDiff: timeDiff,
        hoursDiff: hoursDiff,
        minutesDiff: minutesDiff,
        status: orderDetail.statusPesananResto,
        jenisPesanan: orderDetail.jenisPesanan,
      });

      if (orderDetail.statusPesananResto === "dijadwalkan") {
        const warningTimes = getWarningTimes(orderDetail.jenisPesanan);
        let notificationData = null;

        // Cek kondisi warning berdasarkan waktu - Untuk PRASMANAN
        if (orderDetail.jenisPesanan?.toLowerCase().includes("prasmanan")) {
          if (minutesDiff <= warningTimes.overdue) {
            notificationData = {
              id: `warning_overdue_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `🚨 OVERDUE: Prasmanan sudah melewati waktu kehadiran ${Math.abs(
                  Math.round(minutesDiff)
                )} menit!`,
                type: "overdue",
                waktuSisa: Math.round(minutesDiff),
                priority: "critical",
              },
            };
          } else if (
            minutesDiff <= warningTimes.critical &&
            minutesDiff > warningTimes.overdue
          ) {
            notificationData = {
              id: `warning_critical_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `🚨 CRITICAL: Prasmanan dimulai dalam ${Math.round(
                  minutesDiff
                )} menit! Persiapkan segera!`,
                type: "critical",
                waktuSisa: Math.round(minutesDiff),
                priority: "critical",
              },
            };
          } else if (
            minutesDiff <= warningTimes.urgent &&
            minutesDiff > warningTimes.critical
          ) {
            notificationData = {
              id: `warning_urgent_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `🚨 URGENT: Prasmanan akan dimulai dalam 1 jam! Mulai persiapan`,
                type: "urgent",
                waktuSisa: Math.round(minutesDiff),
                priority: "high",
              },
            };
          } else if (
            minutesDiff <= warningTimes.early &&
            minutesDiff > warningTimes.urgent
          ) {
            notificationData = {
              id: `warning_early_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `⚠️ Siap-siap: Prasmanan akan dimulai dalam ${Math.round(
                  hoursDiff
                )} jam`,
                type: "early",
                waktuSisa: Math.round(minutesDiff),
                priority: "medium",
              },
            };
          }
        } else if (
          orderDetail.jenisPesanan?.toLowerCase().includes("room service") ||
          orderDetail.jenisPesanan?.toLowerCase().includes("hotel")
        ) {
          if (minutesDiff <= warningTimes.overdue) {
            notificationData = {
              id: `warning_overdue_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `🚨 OVERDUE: Room Service sudah melewati waktu ${Math.abs(
                  Math.round(minutesDiff)
                )} menit!`,
                type: "overdue",
                waktuSisa: Math.round(minutesDiff),
                priority: "critical",
              },
            };
          } else if (
            minutesDiff <= warningTimes.critical &&
            minutesDiff > warningTimes.overdue
          ) {
            notificationData = {
              id: `warning_critical_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `🚨 CRITICAL: Room Service harus segera disiapkan! ${Math.round(
                  minutesDiff
                )} menit lagi`,
                type: "critical",
                waktuSisa: Math.round(minutesDiff),
                priority: "critical",
              },
            };
          } else if (
            minutesDiff <= warningTimes.urgent &&
            minutesDiff > warningTimes.critical
          ) {
            notificationData = {
              id: `warning_urgent_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `🚨 URGENT: Room Service akan dimulai dalam 1 jam! Mulai persiapan`,
                type: "urgent",
                waktuSisa: Math.round(minutesDiff),
                priority: "high",
              },
            };
          } else if (
            minutesDiff <= warningTimes.early &&
            minutesDiff > warningTimes.urgent
          ) {
            notificationData = {
              id: `warning_early_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `⚠️ Siap-siap: Room Service akan dimulai dalam ${Math.round(
                  hoursDiff
                )} jam`,
                type: "early",
                waktuSisa: Math.round(minutesDiff),
                priority: "medium",
              },
            };
          }
        } else {
          if (minutesDiff <= warningTimes.overdue) {
            notificationData = {
              id: `warning_overdue_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `🚨 OVERDUE: Pesanan ${
                  warningTimes.name
                } sudah melewati waktu kehadiran ${Math.abs(
                  Math.round(minutesDiff)
                )} menit!`,
                type: "overdue",
                waktuSisa: Math.round(minutesDiff),
                priority: "critical",
              },
            };
          } else if (
            minutesDiff <= warningTimes.urgent &&
            minutesDiff > warningTimes.overdue
          ) {
            notificationData = {
              id: `warning_urgent_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `🚨 URGENT: Pesanan ${
                  warningTimes.name
                } akan dimulai dalam ${Math.round(minutesDiff)} menit!`,
                type: "urgent",
                waktuSisa: Math.round(minutesDiff),
                priority: "high",
              },
            };
          } else if (
            minutesDiff <= warningTimes.early &&
            minutesDiff > warningTimes.urgent
          ) {
            notificationData = {
              id: `warning_early_${orderId}_${Date.now()}`,
              timestamp: new Date().toISOString(),
              data: {
                idPesanan: orderId,
                jenisPesanan: orderDetail.jenisPesanan,
                tanggalKehadiran: orderDetail.tanggalKehadiran,
                pesan: `⚠️ Siap-siap: Pesanan ${
                  warningTimes.name
                } akan dimulai dalam ${Math.round(hoursDiff)} jam`,
                type: "early",
                waktuSisa: Math.round(minutesDiff),
                priority: "medium",
              },
            };
          }
        }

        if (notificationData) {
          debugLog("✅ Creating warning notification:", notificationData);

          setWarningNotifications((prev) => {
            const exists = prev.some(
              (notif) =>
                notif.data.idPesanan === orderId &&
                notif.data.type === notificationData.data.type
            );

            if (exists) {
              debugLog(
                "⚠️ Warning notification already exists for this order and type, skipping"
              );
              return prev;
            }

            const updated = [notificationData, ...prev];
            saveWarningNotificationsToStorage(updated);
            debugLog("💾 Warning notification saved to storage");
            return updated;
          });
        } else {
          debugLog("ℹ️ No warning notification needed at this time");
        }
      } else {
        debugLog(
          'ℹ️ Order status is not "dijadwalkan":',
          orderDetail.statusPesananResto
        );
      }
    } catch (error) {
      console.error("❌ Error checking for immediate warning:", error);
    }
  };

  // Setup SSE connection untuk notifikasi prasmanan
  const setupPrasmanSSEConnection = () => {
    debugLog("🚀 Setting up Prasman SSE connection...");
    setPrasmanConnectionStatus("connecting");

    try {
      if (prasmanEventSourceRef.current) {
        prasmanEventSourceRef.current.close();
      }

      const eventSource = new EventSource(
        `${process.env.REACT_APP_API_URL}/stream/notifikasi/layanan/prasmanan`
      );

      eventSource.onopen = () => {
        debugLog("✅ Prasman SSE Connection opened");
        setPrasmanConnectionStatus("connected");
        prasmanReconnectAttempts.current = 0;
        saveLastConnectedTime();
      };

      eventSource.onmessage = (event) => {
        debugLog("📨 Prasman SSE message received:", event.data);
        try {
          const data = JSON.parse(event.data);
          debugLog("📋 Parsed Prasman SSE data:", data);

          if (isValidPrasmanNotification(data)) {
            debugLog("✅ Data is valid for prasman notification");

            const notification = createPrasmanNotificationStructure(data);

            if (notification) {
              debugLog(
                "💾 Adding prasman notification to state:",
                notification
              );
              setPrasmanNotifications((prev) => {
                const exists = prev.some(
                  (notif) => notif.data.idPesanan === data.idPesananResto
                );
                if (exists) {
                  debugLog("⚠️ Prasman notification already exists, skipping");
                  return prev;
                }

                const updated = [notification, ...prev];
                savePrasmanNotificationsToStorage(updated);
                debugLog(
                  "🎉 Prasman notification added successfully! Total:",
                  updated.length
                );
                return updated;
              });
            } else {
              debugLog("❌ Failed to create prasman notification structure");
            }
          } else {
            debugLog("❌ Data is not valid for prasman notification, skipping");
          }
        } catch (error) {
          console.error("❌ Error parsing Prasman SSE message:", error);
        }
      };

      eventSource.onerror = (error) => {
        console.error("❌ Prasman SSE connection error:", error);
        setPrasmanConnectionStatus("error");

        if (prasmanReconnectAttempts.current < maxReconnectAttempts) {
          const delay = Math.min(
            1000 * Math.pow(2, prasmanReconnectAttempts.current),
            30000
          );
          prasmanReconnectTimeoutRef.current = setTimeout(() => {
            prasmanReconnectAttempts.current++;
            debugLog(
              `🔄 Attempting to reconnect prasman... (${prasmanReconnectAttempts.current}/${maxReconnectAttempts})`
            );
            setupPrasmanSSEConnection();
          }, delay);
        } else {
          setPrasmanConnectionStatus("disconnected");
          console.error("💀 Max prasman reconnect attempts reached");
        }
      };

      prasmanEventSourceRef.current = eventSource;
    } catch (error) {
      console.error("❌ Error setting up Prasman SSE connection:", error);
      setPrasmanConnectionStatus("error");
    }
  };

  // Setup SSE connection untuk notifikasi room service
  const setupRoomServiceSSEConnection = () => {
    debugLog("🚀 Setting up Room Service SSE connection...");
    setRoomServiceConnectionStatus("connecting");

    try {
      if (roomServiceEventSourceRef.current) {
        roomServiceEventSourceRef.current.close();
      }

      const eventSource = new EventSource(
        `${process.env.REACT_APP_API_URL}/stream/notifikasi/room/service`
      );

      eventSource.onopen = () => {
        debugLog("✅ Room Service SSE Connection opened");
        setRoomServiceConnectionStatus("connected");
        roomServiceReconnectAttempts.current = 0;
        saveLastConnectedTime();
      };

      eventSource.onmessage = (event) => {
        debugLog("📨 Room Service SSE message received:", event.data);
        try {
          const data = JSON.parse(event.data);
          debugLog("📋 Parsed Room Service SSE data:", data);

          if (isValidRoomServiceNotification(data)) {
            debugLog("✅ Data is valid for room service notification");

            const notification = createRoomServiceNotificationStructure(data);

            if (notification) {
              debugLog(
                "💾 Adding room service notification to state:",
                notification
              );
              setRoomServiceNotifications((prev) => {
                const exists = prev.some(
                  (notif) => notif.data.idPesanan === data.idPesananResto
                );
                if (exists) {
                  debugLog(
                    "⚠️ Room service notification already exists, skipping"
                  );
                  return prev;
                }

                const updated = [notification, ...prev];
                saveRoomServiceNotificationsToStorage(updated);
                debugLog(
                  "🎉 Room service notification added successfully! Total:",
                  updated.length
                );
                return updated;
              });
            } else {
              debugLog(
                "❌ Failed to create room service notification structure"
              );
            }
          } else {
            debugLog(
              "❌ Data is not valid for room service notification, skipping"
            );
          }
        } catch (error) {
          console.error("❌ Error parsing Room Service SSE message:", error);
        }
      };

      eventSource.onerror = (error) => {
        console.error("❌ Room Service SSE connection error:", error);
        setRoomServiceConnectionStatus("error");

        if (roomServiceReconnectAttempts.current < maxReconnectAttempts) {
          const delay = Math.min(
            1000 * Math.pow(2, roomServiceReconnectAttempts.current),
            30000
          );
          roomServiceReconnectTimeoutRef.current = setTimeout(() => {
            roomServiceReconnectAttempts.current++;
            debugLog(
              `🔄 Attempting to reconnect room service... (${roomServiceReconnectAttempts.current}/${maxReconnectAttempts})`
            );
            setupRoomServiceSSEConnection();
          }, delay);
        } else {
          setRoomServiceConnectionStatus("disconnected");
          console.error("💀 Max room service reconnect attempts reached");
        }
      };

      roomServiceEventSourceRef.current = eventSource;
    } catch (error) {
      console.error("❌ Error setting up Room Service SSE connection:", error);
      setRoomServiceConnectionStatus("error");
    }
  };

  // Setup SSE connection untuk notifikasi peringatan
  const setupWarningSSEConnection = () => {
    debugLog("Setting up Warning SSE connection...");
    setWarningConnectionStatus("connecting");

    try {
      if (warningEventSourceRef.current) {
        warningEventSourceRef.current.close();
      }

      const eventSource = new EventSource(
        `${process.env.REACT_APP_API_URL}/stream/notifikasi/peringatan`
      );

      eventSource.onopen = () => {
        debugLog("Warning SSE Connection opened");
        setWarningConnectionStatus("connected");
        warningReconnectAttempts.current = 0;
        setReconnectAttempt(0);
        saveLastConnectedTime();
      };

      eventSource.onmessage = async (event) => {
        debugLog("Warning SSE message received:", event.data);
        try {
          const data = JSON.parse(event.data);
          debugLog("Parsed Warning SSE data:", data);

          if (isValidWarningNotification(data)) {
            debugLog("Data is valid for warning notification");

            const notification = createWarningNotificationStructure(data);

            if (notification) {
              debugLog("Adding warning notification to state:", notification);
              setWarningNotifications((prev) => {
                const exists = prev.some((notif) => {
                  const timeDiff = Math.abs(
                    new Date(notif.timestamp) - new Date(notification.timestamp)
                  );
                  return (
                    notif.data.idPesanan === data.idPesanan && timeDiff < 30000
                  );
                });

                if (exists) {
                  debugLog(
                    "Warning notification already exists or too close in time, skipping"
                  );
                  return prev;
                }

                const updated = [notification, ...prev];
                saveWarningNotificationsToStorage(updated);
                return updated;
              });
            }
          } else {
            debugLog("Data is not valid for warning notification, skipping");
          }
        } catch (error) {
          console.error("Error parsing Warning SSE message:", error);
        }
      };

      eventSource.onerror = (error) => {
        console.error("Warning SSE connection error:", error);
        setWarningConnectionStatus("error");

        if (warningReconnectAttempts.current < maxReconnectAttempts) {
          setReconnectAttempt(warningReconnectAttempts.current + 1);
          const delay = Math.min(
            1000 * Math.pow(2, warningReconnectAttempts.current),
            30000
          );
          warningReconnectTimeoutRef.current = setTimeout(() => {
            warningReconnectAttempts.current++;
            debugLog(
              `Attempting to reconnect warning... (${warningReconnectAttempts.current}/${maxReconnectAttempts})`
            );
            setupWarningSSEConnection();
          }, delay);
        } else {
          setWarningConnectionStatus("disconnected");
          console.error("Max warning reconnect attempts reached");
        }
      };

      warningEventSourceRef.current = eventSource;
    } catch (error) {
      console.error("Error setting up Warning SSE connection:", error);
      setWarningConnectionStatus("error");
    }
  };

  // Fungsi untuk membuat struktur notifikasi peringatan
  const createWarningNotificationStructure = (sseData) => {
    try {
      const notification = {
        id: `warning_${sseData.idPesanan}_${Date.now()}`,
        timestamp: sseData.timestamp || new Date().toISOString(),
        data: {
          idPesanan: sseData.idPesanan,
          jenisPesanan: sseData.jenisPesanan,
          tanggalKehadiran: sseData.tanggalKehadiran,
          pesan: sseData.pesan,
          type: sseData.type || "warning",
          waktuSisa: sseData.waktuSisa,
          priority: sseData.priority || "medium",
        },
      };

      debugLog("Created warning notification structure:", notification);
      return notification;
    } catch (error) {
      console.error("Error creating warning notification structure:", error);
      return null;
    }
  };

  // Fungsi untuk membuat struktur notifikasi layanan tambahan (non-prasmanan, non-room service)
  const createNotificationStructure = (sseData) => {
    try {
      debugLog("🏗️ Creating notification from SSE data:", sseData);

      const notification = {
        id: `notif_${sseData.idPesanan}_${Date.now()}`,
        timestamp: sseData.waktu || new Date().toISOString(),
        data: {
          idPesanan: sseData.idPesanan,
          jenisPesanan: sseData.jenisPesanan,
          statusPesananResto: "menunggu konfirmasi",
          statusPembayaran: sseData.statusPembayaran,
          namaPelanggan: sseData.namaPelanggan,
          total: sseData.totalBayar,
          pesan: sseData.pesan,
          jenisTransaksi: sseData.jenisTransaksi,
          noMeja: null,
          items: [],
        },
      };

      debugLog("✅ Created notification structure:", notification);
      return notification;
    } catch (error) {
      console.error("❌ Error creating notification structure:", error);
      return null;
    }
  };

  // Fungsi untuk membuat struktur notifikasi prasmanan
  const createPrasmanNotificationStructure = (sseData) => {
    try {
      debugLog("🏗️ Creating prasman notification from SSE data:", sseData);

      const notification = {
        id: `prasman_${sseData.idPesananResto}_${Date.now()}`,
        timestamp: sseData.waktu || new Date().toISOString(),
        data: {
          idPesanan: sseData.idPesananResto,
          jenisPesanan: sseData.jenisPesanan,
          statusPesananResto: "menunggu konfirmasi",
          statusPembayaran: sseData.statusPembayaran,
          namaPelanggan: sseData.namaPelanggan,
          total: sseData.totalBayar,
          pesan: sseData.pesan,
          jenisTransaksi: sseData.jenisTransaksi,
          noMeja: null,
          items: [],
        },
      };

      debugLog("✅ Created prasman notification structure:", notification);
      return notification;
    } catch (error) {
      console.error("❌ Error creating prasman notification structure:", error);
      return null;
    }
  };

  // Fungsi untuk membuat struktur notifikasi room service
  const createRoomServiceNotificationStructure = (sseData) => {
    try {
      debugLog("🏗️ Creating room service notification from SSE data:", sseData);

      const notification = {
        id: `room_service_${sseData.idPesananResto}_${Date.now()}`,
        timestamp: sseData.waktu || new Date().toISOString(),
        data: {
          idPesanan: sseData.idPesananResto,
          jenisPesanan: sseData.jenisPesanan,
          statusPesananResto: "menunggu konfirmasi",
          statusPembayaran: sseData.statusPembayaran,
          namaPelanggan: sseData.namaPelanggan,
          total: sseData.totalBayar,
          pesan: sseData.pesan,
          nomorKamar: sseData.nomorKamar,
          namaTypeKamar: sseData.namaTypeKamar,
          statusBooking: sseData.statusBooking,
          noMeja: null,
          items: [],
        },
      };

      debugLog("✅ Created room service notification structure:", notification);
      return notification;
    } catch (error) {
      console.error(
        "❌ Error creating room service notification structure:",
        error
      );
      return null;
    }
  };

  // Setup SSE connection untuk notifikasi biasa (layanan tambahan non-prasmanan, non-room service)
  const setupSSEConnection = () => {
    debugLog("🚀 Setting up SSE connection...");
    setConnectionStatus("connecting");

    try {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      const eventSource = new EventSource(
        `${process.env.REACT_APP_API_URL}/stream/notifikasi/layanan/tambahan`
      );

      eventSource.onopen = () => {
        debugLog("✅ SSE Connection opened");
        setConnectionStatus("connected");
        reconnectAttempts.current = 0;
        setReconnectAttempt(0);
        saveLastConnectedTime();
      };

      eventSource.onmessage = (event) => {
        debugLog("📨 SSE message received:", event.data);
        try {
          const data = JSON.parse(event.data);
          debugLog("📋 Parsed SSE data:", data);

          if (isValidNotification(data)) {
            debugLog("✅ Data is valid for resto notification");

            const notification = createNotificationStructure(data);

            if (notification) {
              debugLog("💾 Adding notification to state:", notification);
              setNotifications((prev) => {
                const exists = prev.some(
                  (notif) => notif.data.idPesanan === data.idPesanan
                );
                if (exists) {
                  debugLog("⚠️ Notification already exists, skipping");
                  return prev;
                }

                const updated = [notification, ...prev];
                saveNotificationsToStorage(updated);
                debugLog(
                  "🎉 Notification added successfully! Total:",
                  updated.length
                );
                return updated;
              });
            } else {
              debugLog("❌ Failed to create notification structure");
            }
          } else {
            debugLog("❌ Data is not valid for resto notification, skipping");
          }
        } catch (error) {
          console.error("❌ Error parsing SSE message:", error);
        }
      };

      eventSource.onerror = (error) => {
        console.error("❌ SSE connection error:", error);
        setConnectionStatus("error");

        if (reconnectAttempts.current < maxReconnectAttempts) {
          setReconnectAttempt(reconnectAttempts.current + 1);
          const delay = Math.min(
            1000 * Math.pow(2, reconnectAttempts.current),
            30000
          );
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectAttempts.current++;
            debugLog(
              `🔄 Attempting to reconnect... (${reconnectAttempts.current}/${maxReconnectAttempts})`
            );
            setupSSEConnection();
          }, delay);
        } else {
          setConnectionStatus("disconnected");
          console.error("💀 Max reconnect attempts reached");
        }
      };

      eventSourceRef.current = eventSource;
    } catch (error) {
      console.error("❌ Error setting up SSE connection:", error);
      setConnectionStatus("error");
    }
  };

  // Fungsi untuk konfirmasi pesanan
  const confirmOrder = async (notificationId, notificationType = "regular") => {
    debugLog("Confirming order:", notificationId, "type:", notificationType);
    try {
      let notification;
      if (notificationType === "prasman") {
        notification = prasmanNotifications.find(
          (notif) => notif.id === notificationId
        );
      } else if (notificationType === "roomService") {
        notification = roomServiceNotifications.find(
          (notif) => notif.id === notificationId
        );
      } else {
        notification = notifications.find(
          (notif) => notif.id === notificationId
        );
      }

      if (!notification || !notification.data?.idPesanan) {
        throw new Error("Order ID not found");
      }

      const orderId = notification.data.idPesanan;

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/resto/pesanan/konfirmasi/${orderId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            statusPesananResto: "dijadwalkan",
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      debugLog("Confirm order response:", result);

      // Check warning langsung setelah konfirmasi
      setTimeout(() => {
        debugLog("🚀 Starting immediate warning check after confirmation...");
        checkForImmediateWarning(orderId);
      }, 1000);

      return result;
    } catch (error) {
      console.error("Error confirming order:", error);
      throw error;
    }
  };

  // Fungsi untuk mendapatkan detail pesanan
  const getOrderDetail = async (
    notificationId,
    notificationType = "regular"
  ) => {
    try {
      let notification;
      if (notificationType === "prasman") {
        notification = prasmanNotifications.find(
          (notif) => notif.id === notificationId
        );
      } else if (notificationType === "roomService") {
        notification = roomServiceNotifications.find(
          (notif) => notif.id === notificationId
        );
      } else {
        notification = notifications.find(
          (notif) => notif.id === notificationId
        );
      }

      if (!notification || !notification.data?.idPesanan) {
        throw new Error("Order ID not found");
      }

      const orderId = notification.data.idPesanan;

      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/resto/pesanan/detail/${orderId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        debugLog("API fetch failed, using broadcast data:", notification.data);
        return {
          ...notification.data,
          id: notification.data.idPesanan,
          nama: notification.data.namaPelanggan,
          tanggalKehadiran: null,
          items: notification.data.items || [],
        };
      }

      const result = await response.json();
      debugLog("API response for order detail:", result);

      if (result.success) {
        return {
          ...result.data,
          total: notification.data.total,
          namaPelanggan: notification.data.namaPelanggan,
          statusPembayaran: notification.data.statusPembayaran,
          pesan: notification.data.pesan,
          nomorKamar: notification.data.nomorKamar,
          namaTypeKamar: notification.data.namaTypeKamar,
          statusBooking: notification.data.statusBooking,
        };
      } else {
        return {
          ...notification.data,
          id: notification.data.idPesanan,
          nama: notification.data.namaPelanggan,
          tanggalKehadiran: null,
          items: notification.data.items || [],
        };
      }
    } catch (error) {
      console.error("Error fetching order detail:", error);

      let notification;
      if (notificationType === "prasman") {
        notification = prasmanNotifications.find(
          (notif) => notif.id === notificationId
        );
      } else if (notificationType === "roomService") {
        notification = roomServiceNotifications.find(
          (notif) => notif.id === notificationId
        );
      } else {
        notification = notifications.find(
          (notif) => notif.id === notificationId
        );
      }

      if (notification) {
        return {
          ...notification.data,
          id: notification.data.idPesanan,
          nama: notification.data.namaPelanggan,
          tanggalKehadiran: null,
          items: notification.data.items || [],
        };
      }

      throw error;
    }
  };

  // Fungsi untuk dismiss warning notification
  const dismissWarningNotification = (notificationId) => {
    debugLog("Dismissing warning notification:", notificationId);
    const updatedWarningNotifications = warningNotifications.filter(
      (notif) => notif.id !== notificationId
    );
    setWarningNotifications(updatedWarningNotifications);
    saveWarningNotificationsToStorage(updatedWarningNotifications);
  };

  const manualReconnect = () => {
    debugLog("Manual reconnect triggered");
    reconnectAttempts.current = 0;
    prasmanReconnectAttempts.current = 0;
    roomServiceReconnectAttempts.current = 0;
    warningReconnectAttempts.current = 0;
    setReconnectAttempt(0);
    setupSSEConnection();
    setupPrasmanSSEConnection();
    setupRoomServiceSSEConnection();
    setupWarningSSEConnection();
  };

  // Setup SSE connection dan load data dari storage
  useEffect(() => {
    debugLog("🚀 Component mounting...");

    const storedNotifications = loadNotificationsFromStorage();
    const storedPrasmanNotifications = loadPrasmanNotificationsFromStorage();
    const storedRoomServiceNotifications =
      loadRoomServiceNotificationsFromStorage();
    const storedWarningNotifications = loadWarningNotificationsFromStorage();
    const lastConnected = loadLastConnectedTime();

    setNotifications(storedNotifications);
    setPrasmanNotifications(storedPrasmanNotifications);
    setRoomServiceNotifications(storedRoomServiceNotifications);
    setWarningNotifications(storedWarningNotifications);

    setupSSEConnection();
    setupPrasmanSSEConnection();
    setupRoomServiceSSEConnection();
    setupWarningSSEConnection();

    return () => {
      debugLog("💀 Component unmounting, cleaning up...");
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      if (prasmanEventSourceRef.current) {
        prasmanEventSourceRef.current.close();
      }
      if (roomServiceEventSourceRef.current) {
        roomServiceEventSourceRef.current.close();
      }
      if (warningEventSourceRef.current) {
        warningEventSourceRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (prasmanReconnectTimeoutRef.current) {
        clearTimeout(prasmanReconnectTimeoutRef.current);
      }
      if (roomServiceReconnectTimeoutRef.current) {
        clearTimeout(roomServiceReconnectTimeoutRef.current);
      }
      if (warningReconnectTimeoutRef.current) {
        clearTimeout(warningReconnectTimeoutRef.current);
      }
    };
  }, []);

  // Handle click outside untuk close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      const dropdown = document.getElementById("notification-dropdown");
      const button = document.getElementById("notification-button");

      if (
        dropdown &&
        button &&
        !dropdown.contains(event.target) &&
        !button.contains(event.target)
      ) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLihatPesanan = async (
    notificationId,
    notificationType = "regular"
  ) => {
    debugLog(
      "Opening modal for notification:",
      notificationId,
      "type:",
      notificationType
    );

    try {
      setIsLoading(true);
      const orderDetail = await getOrderDetail(
        notificationId,
        notificationType
      );

      if (!orderDetail) {
        alert("Gagal mengambil detail pesanan");
        setIsLoading(false);
        return;
      }

      debugLog("Order detail fetched:", orderDetail);

      setSelectedNotificationData({ ...orderDetail, notificationType });
      setSelectedOrderId(notificationId);
      setShowModal(true);
      setShowDropdown(false);
    } catch (error) {
      console.error("Error fetching order detail:", error);
      alert("Gagal mengambil detail pesanan. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmOrder = async (
    notificationId,
    notificationType = "regular"
  ) => {
    debugLog(
      "🎯 Handling confirm order:",
      notificationId,
      "type:",
      notificationType
    );
    setConfirmingOrder(notificationId);
    try {
      await confirmOrder(notificationId, notificationType);

      let notification;
      if (notificationType === "prasman") {
        notification = prasmanNotifications.find(
          (n) => n.id === notificationId
        );
        if (notification?.data?.idPesanan) {
          const confirmedOrders = JSON.parse(
            sessionStorage.getItem("confirmed_orders") || "[]"
          );
          if (!confirmedOrders.includes(notification.data.idPesanan)) {
            confirmedOrders.push(notification.data.idPesanan);
            sessionStorage.setItem(
              "confirmed_orders",
              JSON.stringify(confirmedOrders)
            );
            debugLog(
              "💾 Saved confirmed prasman order to tracking:",
              notification.data.idPesanan
            );
          }
        }

        const updatedNotifications = prasmanNotifications.filter(
          (notif) => notif.id !== notificationId
        );
        setPrasmanNotifications(updatedNotifications);
        savePrasmanNotificationsToStorage(updatedNotifications);
      } else if (notificationType === "roomService") {
        notification = roomServiceNotifications.find(
          (n) => n.id === notificationId
        );
        if (notification?.data?.idPesanan) {
          const confirmedOrders = JSON.parse(
            sessionStorage.getItem("confirmed_orders") || "[]"
          );
          if (!confirmedOrders.includes(notification.data.idPesanan)) {
            confirmedOrders.push(notification.data.idPesanan);
            sessionStorage.setItem(
              "confirmed_orders",
              JSON.stringify(confirmedOrders)
            );
            debugLog(
              "💾 Saved confirmed room service order to tracking:",
              notification.data.idPesanan
            );
          }
        }

        const updatedNotifications = roomServiceNotifications.filter(
          (notif) => notif.id !== notificationId
        );
        setRoomServiceNotifications(updatedNotifications);
        saveRoomServiceNotificationsToStorage(updatedNotifications);
      } else {
        notification = notifications.find((n) => n.id === notificationId);
        if (notification?.data?.idPesanan) {
          const confirmedOrders = JSON.parse(
            sessionStorage.getItem("confirmed_orders") || "[]"
          );
          if (!confirmedOrders.includes(notification.data.idPesanan)) {
            confirmedOrders.push(notification.data.idPesanan);
            sessionStorage.setItem(
              "confirmed_orders",
              JSON.stringify(confirmedOrders)
            );
            debugLog(
              "💾 Saved confirmed order to tracking:",
              notification.data.idPesanan
            );
          }
        }

        const updatedNotifications = notifications.filter(
          (notif) => notif.id !== notificationId
        );
        setNotifications(updatedNotifications);
        saveNotificationsToStorage(updatedNotifications);
      }

      if (showModal && selectedOrderId === notificationId) {
        setShowModal(false);
        setSelectedOrderId(null);
      }

      alert(
        `Pesanan #${notification?.data?.idPesanan} berhasil dikonfirmasi dan dijadwalkan!`
      );
    } catch (error) {
      console.error("Error confirming order:", error);
      alert("Gagal mengkonfirmasi pesanan. Silakan coba lagi.");
    } finally {
      setConfirmingOrder(null);
    }
  };

  // Format functions
  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now - time;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Baru saja";
    if (diffMins < 60) return `${diffMins} menit lalu`;
    if (diffHours < 24) return `${diffHours} jam lalu`;
    return `${diffDays} hari lalu`;
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getConnectionInfo = (status) => {
    switch (status) {
      case "connected":
        return {
          text: "Terhubung",
          color: "bg-green-500",
          textColor: "text-green-600",
        };
      case "connecting":
        return {
          text: "Menghubungkan...",
          color: "bg-yellow-500",
          textColor: "text-yellow-600",
        };
      case "error":
        return {
          text: "Mencoba ulang...",
          color: "bg-orange-500",
          textColor: "text-orange-600",
        };
      case "disconnected":
        return {
          text: "Terputus",
          color: "bg-red-500",
          textColor: "text-red-600",
        };
      default:
        return {
          text: "Tidak diketahui",
          color: "bg-gray-500",
          textColor: "text-gray-600",
        };
    }
  };

  // Helper function untuk mendapatkan style berdasarkan priority
  const getWarningStyle = (notification) => {
    const priority = notification.data?.priority || "medium";

    switch (priority) {
      case "critical":
        return {
          borderColor: "border-red-700",
          bgColor: "bg-red-100",
          textColor: "text-red-900",
          badgeColor: "bg-red-600 text-white",
          icon: "🚨",
        };
      case "high":
        return {
          borderColor: "border-red-500",
          bgColor: "bg-red-50",
          textColor: "text-red-800",
          badgeColor: "bg-red-500 text-white",
          icon: "🚨",
        };
      case "medium":
        return {
          borderColor: "border-orange-500",
          bgColor: "bg-orange-50",
          textColor: "text-orange-800",
          badgeColor: "bg-orange-500 text-white",
          icon: "⚠️",
        };
      default:
        return {
          borderColor: "border-yellow-500",
          bgColor: "bg-yellow-50",
          textColor: "text-yellow-800",
          badgeColor: "bg-yellow-500 text-white",
          icon: "⏰",
        };
    }
  };

  const totalNotifications =
    notifications.length +
    prasmanNotifications.length +
    roomServiceNotifications.length +
    warningNotifications.length;
  const urgentCount = warningNotifications.filter(
    (notif) =>
      notif.data?.priority === "critical" || notif.data?.priority === "high"
  ).length;

  return (
    <div className="relative">
      {/* Notification Button */}
      <button
        id="notification-button"
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-3 text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 rounded-xl transition-all duration-200 shadow-sm hover:shadow-md"
        aria-label="Notifications"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {totalNotifications > 0 && (
          <span
            className={`absolute -top-2 -right-2 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold text-white rounded-full shadow-lg ${
              urgentCount > 0
                ? "bg-gradient-to-r from-red-500 to-red-600 animate-pulse"
                : "bg-gradient-to-r from-blue-500 to-blue-600"
            }`}
          >
            {totalNotifications > 99 ? "99+" : totalNotifications}
          </span>
        )}

        <div className="absolute -bottom-1 -right-1 flex space-x-0.5">
          <div
            className={`w-2.5 h-2.5 rounded-full shadow-sm ${
              getConnectionInfo(connectionStatus).color
            }`}
            title={`Layanan Tambahan: ${
              getConnectionInfo(connectionStatus).text
            }`}
          ></div>
          <div
            className={`w-2.5 h-2.5 rounded-full shadow-sm ${
              getConnectionInfo(prasmanConnectionStatus).color
            }`}
            title={`Prasmanan: ${
              getConnectionInfo(prasmanConnectionStatus).text
            }`}
          ></div>
          <div
            className={`w-2.5 h-2.5 rounded-full shadow-sm ${
              getConnectionInfo(roomServiceConnectionStatus).color
            }`}
            title={`Room Service: ${
              getConnectionInfo(roomServiceConnectionStatus).text
            }`}
          ></div>
          <div
            className={`w-2.5 h-2.5 rounded-full shadow-sm ${
              getConnectionInfo(warningConnectionStatus).color
            }`}
            title={`Peringatan: ${
              getConnectionInfo(warningConnectionStatus).text
            }`}
          ></div>
        </div>
      </button>

      {/* Dropdown Notifikasi */}
      {showDropdown && (
        <div
          id="notification-dropdown"
          className="absolute right-0 mt-3 w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden backdrop-blur-sm flex flex-col"
          style={{ maxHeight: "520px" }}
        >
          {/* Header */}
          <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 flex-shrink-0">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold text-gray-800 flex items-center">
                <span className="mr-2">🔔</span>
                Notifikasi ({totalNotifications})
                {urgentCount > 0 && (
                  <span className="ml-3 inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-red-100 to-red-50 text-red-700 border border-red-200">
                    <span className="w-2 h-2 bg-red-500 rounded-full mr-1.5 animate-pulse"></span>
                    {urgentCount} Urgent
                  </span>
                )}
              </h3>
              {(connectionStatus === "error" ||
                prasmanConnectionStatus === "error" ||
                roomServiceConnectionStatus === "error" ||
                warningConnectionStatus === "error" ||
                connectionStatus === "disconnected" ||
                prasmanConnectionStatus === "disconnected" ||
                roomServiceConnectionStatus === "disconnected" ||
                warningConnectionStatus === "disconnected") && (
                <button
                  onClick={manualReconnect}
                  className="text-xs px-3 py-1.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-sm hover:shadow-md font-medium"
                >
                  🔄 Hubungkan Ulang
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between bg-white rounded-lg px-3 py-2 shadow-sm">
                <span className="text-gray-600 font-medium">Layanan:</span>
                <div className="flex items-center space-x-1.5">
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      getConnectionInfo(connectionStatus).color
                    } shadow-sm`}
                  ></div>
                  <span
                    className={`${
                      getConnectionInfo(connectionStatus).textColor
                    } font-medium`}
                  >
                    {getConnectionInfo(connectionStatus).text}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white rounded-lg px-3 py-2 shadow-sm">
                <span className="text-gray-600 font-medium">Prasmanan:</span>
                <div className="flex items-center space-x-1.5">
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      getConnectionInfo(prasmanConnectionStatus).color
                    } shadow-sm`}
                  ></div>
                  <span
                    className={`${
                      getConnectionInfo(prasmanConnectionStatus).textColor
                    } font-medium`}
                  >
                    {getConnectionInfo(prasmanConnectionStatus).text}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white rounded-lg px-3 py-2 shadow-sm">
                <span className="text-gray-600 font-medium">Room Service:</span>
                <div className="flex items-center space-x-1.5">
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      getConnectionInfo(roomServiceConnectionStatus).color
                    } shadow-sm`}
                  ></div>
                  <span
                    className={`${
                      getConnectionInfo(roomServiceConnectionStatus).textColor
                    } font-medium`}
                  >
                    {getConnectionInfo(roomServiceConnectionStatus).text}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between bg-white rounded-lg px-3 py-2 shadow-sm">
                <span className="text-gray-600 font-medium">Peringatan:</span>
                <div className="flex items-center space-x-1.5">
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      getConnectionInfo(warningConnectionStatus).color
                    } shadow-sm`}
                  ></div>
                  <span
                    className={`${
                      getConnectionInfo(warningConnectionStatus).textColor
                    } font-medium`}
                  >
                    {getConnectionInfo(warningConnectionStatus).text}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Content - Scrollable */}
          <div className="flex-1 overflow-y-auto min-h-0">
            {totalNotifications === 0 ? (
              <div className="px-6 py-12 text-center">
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-8">
                  <svg
                    className="w-16 h-16 mx-auto mb-4 text-gray-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                  <p className="text-gray-600 font-medium">
                    Tidak ada notifikasi
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    Notifikasi akan tersimpan otomatis
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2 p-2">
                {/* Warning Notifications - Prioritas tinggi */}
                {warningNotifications
                  .sort((a, b) => {
                    const priorityOrder = {
                      critical: 0,
                      high: 1,
                      medium: 2,
                      low: 3,
                    };
                    return (
                      priorityOrder[a.data?.priority || "medium"] -
                      priorityOrder[b.data?.priority || "medium"]
                    );
                  })
                  .map((notif) => {
                    const style = getWarningStyle(notif);
                    return (
                      <div
                        key={notif.id}
                        className={`rounded-xl p-4 hover:shadow-md transition-all duration-200 border-l-4 ${style.borderColor} ${style.bgColor} backdrop-blur-sm`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-3">
                                <span
                                  className={`inline-flex items-center px-3 py-1.5 text-xs font-semibold rounded-full ${style.badgeColor} shadow-sm`}
                                >
                                  {style.icon}{" "}
                                  {notif.data?.type?.toUpperCase() || "WARNING"}
                                </span>
                                <span className="text-xs text-gray-500 font-mono bg-gray-100 px-2 py-1 rounded-md">
                                  #{notif.data.idPesanan}
                                </span>
                              </div>
                              <button
                                onClick={() =>
                                  dismissWarningNotification(notif.id)
                                }
                                className="text-gray-400 hover:text-gray-600 hover:bg-white hover:bg-opacity-50 rounded-full p-1 transition-all duration-200"
                              >
                                <svg
                                  className="w-4 h-4"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                  />
                                </svg>
                              </button>
                            </div>
                            <p
                              className={`text-sm font-semibold mb-3 ${style.textColor} leading-relaxed`}
                            >
                              {notif.data.pesan}
                            </p>
                            <div className="flex items-center justify-between text-xs">
                              <span className="flex items-center text-gray-600 bg-white bg-opacity-50 px-2 py-1 rounded-md">
                                {getOrderTypeIcon(notif.data.jenisPesanan)}
                                <span className="ml-1.5 font-medium">
                                  {notif.data.jenisPesanan}
                                </span>
                              </span>
                              <span className="text-gray-500 font-medium">
                                {formatTimeAgo(notif.timestamp)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                {/* Room Service Notifications */}
                {roomServiceNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className="rounded-xl p-4 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 transition-all duration-200 border border-blue-200 shadow-sm hover:shadow-md"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <span className="inline-flex items-center px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-full shadow-sm">
                            🏨 Room Service
                          </span>
                          <span className="text-xs text-gray-500 font-mono bg-white px-2 py-1 rounded-md">
                            #{notif.data.idPesanan}
                          </span>
                        </div>
                        <p className="text-sm text-gray-800 font-bold mb-3">
                          {notif.data.namaPelanggan}
                        </p>
                        <div className="text-xs text-gray-600 mb-4 space-y-2">
                          <div className="flex items-center bg-white bg-opacity-70 px-3 py-1.5 rounded-lg">
                            <span className="font-medium text-gray-700">
                              Type Kamar:
                            </span>
                            <span className="ml-2">
                              {notif.data.namaTypeKamar}
                            </span>
                          </div>
                          <div className="flex items-center bg-white bg-opacity-70 px-3 py-1.5 rounded-lg">
                            <span className="font-medium text-gray-700">
                              Kamar:
                            </span>
                            <span className="ml-2 font-semibold">
                              {notif.data.nomorKamar}
                            </span>
                          </div>
                          <div className="flex items-center bg-white bg-opacity-70 px-3 py-1.5 rounded-lg">
                            <span className="font-medium text-gray-700">
                              Total:
                            </span>
                            <span className="ml-2 font-bold text-green-600">
                              {formatCurrency(notif.data.total)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs text-gray-500 font-medium">
                            {formatTimeAgo(notif.timestamp)}
                          </span>
                        </div>
                        <div className="flex space-x-3">
                          <button
                            onClick={() =>
                              handleLihatPesanan(notif.id, "roomService")
                            }
                            className="flex-1 px-4 py-2 text-xs font-medium bg-white text-blue-700 border border-blue-300 rounded-lg hover:bg-blue-50 transition-all duration-200 shadow-sm hover:shadow-md"
                          >
                            📋 Detail
                          </button>
                          <button
                            onClick={() =>
                              handleConfirmOrder(notif.id, "roomService")
                            }
                            disabled={confirmingOrder === notif.id}
                            className="flex-1 px-4 py-2 text-xs font-medium bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
                          >
                            {confirmingOrder === notif.id
                              ? "⏳ Proses..."
                              : "✅ Konfirmasi"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Prasmanan Notifications */}
                {prasmanNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className="rounded-xl p-4 bg-gradient-to-r from-orange-50 to-amber-50 hover:from-orange-100 hover:to-amber-100 transition-all duration-200 border border-orange-200 shadow-sm hover:shadow-md"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <span className="inline-flex items-center px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-full shadow-sm">
                            🍛 Prasmanan
                          </span>
                          <span className="text-xs text-gray-500 font-mono bg-white px-2 py-1 rounded-md">
                            #{notif.data.idPesanan}
                          </span>
                        </div>
                        <p className="text-sm text-gray-800 font-bold mb-3">
                          {notif.data.namaPelanggan}
                        </p>
                        <div className="text-xs text-gray-600 mb-4">
                          <div className="flex items-center bg-white bg-opacity-70 px-3 py-1.5 rounded-lg">
                            <span className="font-medium text-gray-700">
                              Total:
                            </span>
                            <span className="ml-2 font-bold text-green-600">
                              {formatCurrency(notif.data.total)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs text-gray-500 font-medium">
                            {formatTimeAgo(notif.timestamp)}
                          </span>
                        </div>
                        <div className="flex space-x-3">
                          <button
                            onClick={() =>
                              handleLihatPesanan(notif.id, "prasman")
                            }
                            className="flex-1 px-4 py-2 text-xs font-medium bg-white text-orange-700 border border-orange-300 rounded-lg hover:bg-orange-50 transition-all duration-200 shadow-sm hover:shadow-md"
                          >
                            📋 Detail
                          </button>
                          <button
                            onClick={() =>
                              handleConfirmOrder(notif.id, "prasman")
                            }
                            disabled={confirmingOrder === notif.id}
                            className="flex-1 px-4 py-2 text-xs font-medium bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
                          >
                            {confirmingOrder === notif.id
                              ? "⏳ Proses..."
                              : "✅ Konfirmasi"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Regular Notifications (Layanan Tambahan) */}
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className="rounded-xl p-4 bg-gradient-to-r from-blue-50 to-cyan-50 hover:from-blue-100 hover:to-cyan-100 transition-all duration-200 border border-blue-200 shadow-sm hover:shadow-md"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <span className="inline-flex items-center px-3 py-1.5 text-xs font-semibold bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-full shadow-sm">
                            📋 Pesanan Baru
                          </span>
                          <span className="text-xs text-gray-500 font-mono bg-white px-2 py-1 rounded-md">
                            #{notif.data.idPesanan}
                          </span>
                        </div>
                        <p className="text-sm text-gray-800 font-bold mb-3">
                          {notif.data.namaPelanggan}
                        </p>
                        <div className="text-xs text-gray-600 mb-4 space-y-2">
                          <div className="flex items-center bg-white bg-opacity-70 px-3 py-1.5 rounded-lg">
                            <span className="mr-2">
                              {getOrderTypeIcon(notif.data.jenisPesanan)}
                            </span>
                            <span className="font-medium">
                              {notif.data.jenisPesanan}
                            </span>
                          </div>
                          <div className="flex items-center bg-white bg-opacity-70 px-3 py-1.5 rounded-lg">
                            <span className="font-medium text-gray-700">
                              Total:
                            </span>
                            <span className="ml-2 font-bold text-green-600">
                              {formatCurrency(notif.data.total)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs text-gray-500 font-medium">
                            {formatTimeAgo(notif.timestamp)}
                          </span>
                        </div>
                        <div className="flex space-x-3">
                          <button
                            onClick={() =>
                              handleLihatPesanan(notif.id, "regular")
                            }
                            className="flex-1 px-4 py-2 text-xs font-medium bg-white text-blue-700 border border-blue-300 rounded-lg hover:bg-blue-50 transition-all duration-200 shadow-sm hover:shadow-md"
                          >
                            📋 Detail
                          </button>
                          <button
                            onClick={() =>
                              handleConfirmOrder(notif.id, "regular")
                            }
                            disabled={confirmingOrder === notif.id}
                            className="flex-1 px-4 py-2 text-xs font-medium bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
                          >
                            {confirmingOrder === notif.id
                              ? "⏳ Proses..."
                              : "✅ Konfirmasi"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer - Fixed */}
          {totalNotifications > 0 && (
            <div className="px-6 py-3 bg-gradient-to-r from-gray-50 to-white border-t border-gray-100 flex-shrink-0">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 font-medium">
                  Total:{" "}
                  <span className="font-bold text-gray-800">
                    {totalNotifications}
                  </span>{" "}
                  notifikasi
                </span>
                <button
                  onClick={() => setShowDropdown(false)}
                  className="px-4 py-2 text-blue-600 hover:text-white hover:bg-blue-600 rounded-lg transition-all duration-200 font-medium"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Lihat Pesanan */}
      {showModal && selectedOrderId && selectedNotificationData && (
        <ModalLihatPesanan
          isOpen={showModal}
          onClose={() => {
            setShowModal(false);
            setSelectedOrderId(null);
            setSelectedNotificationData(null);
          }}
          notificationId={selectedOrderId}
          orderData={selectedNotificationData}
          onConfirmOrder={(id) =>
            handleConfirmOrder(id, selectedNotificationData.notificationType)
          }
          isConfirming={confirmingOrder === selectedOrderId}
        />
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 flex items-center space-x-4 shadow-2xl">
            <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-200 border-t-blue-600"></div>
            <span className="text-gray-700 font-medium">Memuat...</span>
          </div>
        </div>
      )}

      {/* Connection Status Toast */}
      {(connectionStatus === "error" ||
        prasmanConnectionStatus === "error" ||
        roomServiceConnectionStatus === "error" ||
        warningConnectionStatus === "error" ||
        connectionStatus === "disconnected" ||
        prasmanConnectionStatus === "disconnected" ||
        roomServiceConnectionStatus === "disconnected" ||
        warningConnectionStatus === "disconnected") && (
        <div className="fixed bottom-6 right-6 bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-4 rounded-2xl shadow-2xl z-50 max-w-sm border border-red-400">
          <div className="flex items-start space-x-3">
            <div className="p-1 bg-white bg-opacity-20 rounded-full">
              <svg
                className="w-5 h-5 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold">Koneksi Bermasalah</p>
              <p className="text-xs mt-1 opacity-90">
                {reconnectAttempt > 0
                  ? `Mencoba ulang (${reconnectAttempt}/${maxReconnectAttempts})...`
                  : "Koneksi terputus"}
              </p>
              {(connectionStatus === "disconnected" ||
                prasmanConnectionStatus === "disconnected" ||
                roomServiceConnectionStatus === "disconnected" ||
                warningConnectionStatus === "disconnected") && (
                <button
                  onClick={manualReconnect}
                  className="text-xs bg-white bg-opacity-20 hover:bg-opacity-30 px-3 py-1 rounded-lg mt-2 transition-all duration-200 font-medium"
                >
                  🔄 Hubungkan ulang
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Success reconnection toast */}
      {connectionStatus === "connected" &&
        prasmanConnectionStatus === "connected" &&
        roomServiceConnectionStatus === "connected" &&
        warningConnectionStatus === "connected" &&
        reconnectAttempt > 0 && (
          <div className="fixed bottom-6 right-6 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-6 py-4 rounded-2xl shadow-2xl z-50 max-w-sm animate-fade-in border border-green-400">
            <div className="flex items-center space-x-3">
              <div className="p-1 bg-white bg-opacity-20 rounded-full">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <div>
                <p className="text-sm font-bold">Koneksi Dipulihkan</p>
                <p className="text-xs opacity-90">Notifikasi real-time aktif</p>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default KasirRestoNotif;

import { Sequelize } from 'sequelize';
import Booking from '../../models/hotel/bookingModel.js';
import DetailBooking from '../../models/hotel/detailBookingModel.js';
import Kamar from '../../models/hotel/kamarModel.js';
import Pembayaran from '../../models/umum/pembayaranModel.js';
import DetailPembayaran from '../../models/umum/detailPembayaranModel.js';
import TypeKamar from '../../models/hotel/typeKamarModel.js';
import Pelanggan from '../../models/umum/pelangganModel.js';

// in getAllRiwayatPesanan function
export const getAllRiwayatPesanan = async (req, res) => {
    try {
        // Get query parameters with defaults
        const statusPembayaran = req.query.statusPembayaran || 'selesai';
        
        // Include both check-in and check-out statuses
        const statusBookingValid = ['Checkin', 'Checkout'];
        
        console.log(`Fetching riwayat pesanan with statusPembayaran: ${statusPembayaran}`);

        // Using the original approach from the code but with fixed relationships
        const detailList = await DetailBooking.findAll({
            include: [
                {
                    model: Booking,
                    as: 'booking',
                    include: [
                        {
                            model: Pelanggan,
                            as: 'pelanggan',
                            attributes: ['namaPelanggan', 'email', 'nomorTelepon'],
                        },
                        {
                            model: Pembayaran,
                            as: 'pembayarans',
                            where: { statusPembayaran },
                            attributes: ['statusPembayaran', 'idPembayaran'],
                            include: [
                                {
                                    model: DetailPembayaran,
                                    as: 'detailPembayaran',
                                    attributes: ['metodePembayaran', 'idDetailPembayaran', 'nominalBayar', 'statusBayar'] 
                                }
                            ],
                            required: true,
                        },
                    ],
                    attributes: [
                        'idBooking',
                        'tanggalBooking',
                        'tanggalCheckin',
                        'tanggalCheckout',
                        'jumlahTamu',
                        'asalBooking',
                        'totalBayar',
                        'statusBooking',
                    ],
                    where: {
                        statusBooking: {
                            [Sequelize.Op.in]: statusBookingValid,
                        },
                    },
                    required: true,
                },
                {
                    model: TypeKamar,
                    as: 'typeKamar',
                    attributes: ['namaTypeKamar', 'hargaKamar'],
                    include: [
                        {
                            model: Kamar,
                            as: 'kamar',
                            attributes: ['idKamar', 'nomorKamar', 'statusKamar'],
                        }
                    ]
                }
            ],
            order: [['createdAt', 'DESC']],
        });

        console.log(`Found ${detailList.length} detail booking records`);

        const ringkasan = detailList.map((item, index) => {
            try {
                // Get booking data safely
                const booking = item.booking || {};
                const pelanggan = booking.pelanggan || {};
                
                // Get payment data with improved handling
                const pembayarans = booking.pembayarans || [];
                const pembayaran = pembayarans.length > 0 ? pembayarans[0] : null;
                
                // Extract metodePembayaran directly with better debugging
                let metodePembayaran = '-';
                let idDetailPembayaran = '-';
                
                if (pembayaran) {
                    console.log(`Processing payment for booking ${booking.idBooking}:`);
                    console.log(JSON.stringify(pembayaran, null, 2));
                    
                    // Check if detailPembayaran is an array or object
                    if (Array.isArray(pembayaran.detailPembayaran) && pembayaran.detailPembayaran.length > 0) {
                        // It's an array, take the first one
                        metodePembayaran = pembayaran.detailPembayaran[0].metodePembayaran || '-';
                        idDetailPembayaran = pembayaran.detailPembayaran[0].idDetailPembayaran || '-';
                        console.log(`Found metodePembayaran in array: ${metodePembayaran}`);
                    } else if (pembayaran.detailPembayaran) {
                        // It's an object
                        metodePembayaran = pembayaran.detailPembayaran.metodePembayaran || '-';
                        idDetailPembayaran = pembayaran.detailPembayaran.idDetailPembayaran || '-';
                        console.log(`Found metodePembayaran in object: ${metodePembayaran}`);
                    }
                    
                    // Log to verify we're getting payment methods
                    console.log(`Final payment method for booking ${booking.idBooking}: ${metodePembayaran}`);
                }
        
                // Calculate duration safely
                let durasi = 0;
                try {
                    if (booking.tanggalCheckin && booking.tanggalCheckout) {
                        const checkin = new Date(booking.tanggalCheckin);
                        const checkout = new Date(booking.tanggalCheckout);
                        if (!isNaN(checkin.getTime()) && !isNaN(checkout.getTime())) {
                            durasi = Math.ceil((checkout - checkin) / (1000 * 60 * 60 * 24));
                        }
                    }
                } catch (dateError) {
                    console.error("Error calculating duration:", dateError);
                    durasi = 0;
                }
        
                // Get room type and room data safely
                const typeKamar = item.typeKamar || {};
                const hargaKamar = typeKamar.hargaKamar || 0;
                
                // Get room quantity from detailBooking
                const jumlahKamar = item.jumlahPesanKamar || 0;
                
                // Get room number and status safely - handle both array and object
                const kamar = typeKamar.kamar || [];
                const firstKamar = Array.isArray(kamar) && kamar.length > 0 ? kamar[0] : kamar;
                const nomorKamar = firstKamar?.nomorKamar || '-';
                const statusKamar = firstKamar?.statusKamar || '-';
        
                // Create payment object for response with clearer structure
                const pembayaranData = pembayaran ? {
                    idPembayaran: pembayaran.idPembayaran || '-',
                    statusPembayaran: pembayaran.statusPembayaran || '-',
                    metodePembayaran, // Include this at top level of pembayaran
                    detailPembayaran: {
                        idDetailPembayaran,
                        metodePembayaran // Duplicate it here to ensure it's accessible in both places
                    }
                } : null;
        
                // Return formatted data with metodePembayaran at ALL levels to ensure visibility
                const result = {
                    no: index + 1,
                    idDetail: item.idDetailBooking || '-',
                    idPesanan: booking.idBooking || '-',
                    namaTamu: pelanggan.namaPelanggan || '-',
                    tipeKamar: typeKamar.namaTypeKamar || '-',
                    nomorKamar,
                    statusKamar,
                    tanggalCheckin: booking.tanggalCheckin || '-',
                    tanggalCheckout: booking.tanggalCheckout || '-',
                    durasi: `${durasi} malam`,
                    asalBooking: booking.asalBooking || '-',
                    metodePembayaran, // At top level
                    subtotal: `Rp${Number(item.subtotal || 0).toLocaleString('id-ID')}`,
                    totalBayar: `Rp${Number(booking.totalBayar || 0).toLocaleString('id-ID')}`,
                    hargaKamar: `Rp${Number(hargaKamar).toLocaleString('id-ID')}`,
                    jumlahKamar,
                    fullData: {
                        idDetailBooking: item.idDetailBooking || '-',
                        namaTypeKamar: typeKamar.namaTypeKamar || '-',
                        nomorKamar,
                        statusKamar,
                        subtotal: item.subtotal || 0,
                        jumlahPesanKamar: item.jumlahPesanKamar || 0,
                        idBooking: booking.idBooking || '-',
                        tanggalBooking: booking.tanggalBooking || '-',
                        tanggalCheckin: booking.tanggalCheckin || '-',
                        tanggalCheckout: booking.tanggalCheckout || '-',
                        jumlahTamu: booking.jumlahTamu || 0,
                        asalBooking: booking.asalBooking || '-',
                        totalBayar: booking.totalBayar || 0,
                        statusBooking: booking.statusBooking || '-',
                        metodePembayaran, // Include it here as well
                        pelanggan: {
                            namaPelanggan: pelanggan.namaPelanggan || '-',
                            email: pelanggan.email || '-',
                            nomorTelepon: pelanggan.nomorTelepon || '-'
                        },
                        pembayarans: pembayaranData ? [pembayaranData] : []
                    },
                };
                
                return result;
            } catch (itemError) {
                console.error(`Error processing item at index ${index}:`, itemError);
                // Return a minimal object for items that fail processing
                return {
                    no: index + 1,
                    idDetail: item?.idDetailBooking || 'unknown',
                    error: 'Data processing error',
                    errorMessage: itemError.message,
                    metodePembayaran: '-' // Ensure this exists even on error
                };
            }
        });

        // Debug logs to verify metodePembayaran is present
        if (ringkasan.length > 0) {
            console.log("Sample entry metodePembayaran:", ringkasan[0].metodePembayaran);
            console.log("Sample entry structure:", JSON.stringify({
                topLevel: ringkasan[0].metodePembayaran,
                inFullData: ringkasan[0].fullData.metodePembayaran,
                inPembayarans: ringkasan[0].fullData.pembayarans[0]?.metodePembayaran || 'N/A'
            }, null, 2));
        }

        return res.status(200).json(ringkasan);
    } catch (error) {
        console.error('Gagal ambil riwayat pesanan:', error);
        return res.status(500).json({ 
            message: 'Gagal mengambil data riwayat pesanan', 
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};

// Add to your controllers (e.g., controllers/pembayaranController.js)
export const getMetodePembayaranRiwayat = (req, res) => {
    try {
        const metodePembayaran = [
            { id: 'Cash', metodePembayaran: 'Cash' },
            { id: 'TransferBank', metodePembayaran: 'Transfer Bank' },
            { id: 'QRIS', metodePembayaran: 'QRIS' },
        ];
        res.status(200).json(metodePembayaran);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
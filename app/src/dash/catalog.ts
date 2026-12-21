/* Katalog tabel dataset: jenis dan isinya. */
export const TABEL: Record<string, [string, string]> = {
  customers: ["Master", "Pelanggan, tipe kontrak, potensi pendapatan"],
  facilities: ["Master", "Gudang, terminal, pusat distribusi"],
  routes: ["Master", "Koridor asal–tujuan, jarak, tarif, waktu transit"],
  drivers: ["Master", "Sopir, pengalaman, status kerja"],
  trucks: ["Master", "Truk, tahun model, status"],
  trailers: ["Master", "Trailer dan jenisnya"],
  loads: ["Transaksi", "Muatan: tanggal, jenis, berat, pendapatan"],
  trips: ["Transaksi", "Perjalanan: sopir, truk, jarak aktual, BBM"],
  delivery_events: ["Kejadian", "Jadwal vs waktu aktual muat/bongkar"],
  fuel_purchases: ["Kejadian", "Pembelian BBM per perjalanan"],
  maintenance_records: ["Kejadian", "Perawatan, biaya, downtime"],
  safety_incidents: ["Kejadian", "Insiden keselamatan dan klaim"],
};

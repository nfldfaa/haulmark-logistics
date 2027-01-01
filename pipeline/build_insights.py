"""
Pipeline analisis Intelligent Logistics Dashboard.

Alur:  CSV mentah (data/raw)  ->  pembersihan & penggabungan  ->  KPI & agregasi
       ->  model cerdas (prediksi keterlambatan, peramalan volume, deteksi anomali
       BBM, segmentasi rute)  ->  mesin rekomendasi  ->  app/public/data/insights.json

Sumber data utama: Kaggle "Logistics Operations Database" (yogape), 3 tahun
operasional truk 2022-2024. Jika folder data/raw berisi file _SAMPLE_DATA.txt,
hasilnya ditandai sebagai DATA CONTOH.

Jalankan:  python -I pipeline/build_insights.py --raw data/raw --out app/public/data/insights.json
"""
import argparse
import json
import os
from datetime import datetime, timezone

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, precision_score,
                             recall_score, roc_auc_score)
from sklearn.preprocessing import StandardScaler

MI_TO_KM = 1.609344
LB_TO_KG = 0.45359237
MPG_TO_KML = 0.425144  # mil per galon AS -> km per liter
GAL_TO_L = 3.785411784

# ---------------------------------------------------------------------------
# Pemetaan kolom. Kiri: nama kanonik yang dipakai skrip. Kanan: kemungkinan nama
# di file CSV. Jika nama kolom di dataset asli berbeda, cukup tambahkan di sini.
# ---------------------------------------------------------------------------
COLUMNS = {
    "routes": {
        "route_id": ["route_id"], "origin_city": ["origin_city"], "origin_state": ["origin_state"],
        "destination_city": ["destination_city"], "destination_state": ["destination_state"],
        "distance_mi": ["typical_distance_miles", "distance_miles", "distance"],
        "transit_days": ["typical_transit_days", "transit_days"],
    },
    "loads": {
        "load_id": ["load_id"], "customer_id": ["customer_id"], "route_id": ["route_id"],
        "load_date": ["load_date", "pickup_date", "date"], "load_type": ["load_type", "equipment_type"],
        "weight_lb": ["weight_lbs", "weight"], "revenue": ["revenue", "total_revenue"],
        "fuel_surcharge": ["fuel_surcharge"], "accessorial": ["accessorial_charges"],
        "booking_type": ["booking_type"],
    },
    "trips": {
        "trip_id": ["trip_id"], "load_id": ["load_id"], "driver_id": ["driver_id"],
        "truck_id": ["truck_id"], "dispatch_date": ["dispatch_date", "trip_date"],
        "distance_mi": ["actual_distance_miles", "distance_miles"],
        "duration_h": ["actual_duration_hours", "duration_hours"],
        "fuel_gal": ["fuel_gallons_used", "fuel_used_gallons"], "mpg": ["average_mpg", "mpg"],
        "idle_h": ["idle_time_hours", "idle_hours"],
    },
    "delivery_events": {
        "event_id": ["event_id"], "trip_id": ["trip_id"], "load_id": ["load_id"],
        "event_type": ["event_type"], "facility_id": ["facility_id"],
        "scheduled": ["scheduled_datetime", "scheduled_time"], "actual": ["actual_datetime", "actual_time"],
        "detention_min": ["detention_minutes"], "on_time": ["on_time_flag", "on_time"],
        "city": ["location_city", "city"], "state": ["location_state", "state"],
    },
    "drivers": {"driver_id": ["driver_id"], "first_name": ["first_name"], "last_name": ["last_name"],
                "experience": ["years_experience", "experience_years"], "status": ["employment_status", "status"]},
    "trucks": {"truck_id": ["truck_id"], "unit": ["unit_number", "truck_id"], "make": ["make"],
               "model_year": ["model_year", "year"], "status": ["status"]},
    "customers": {"customer_id": ["customer_id"], "customer_name": ["customer_name", "name"],
                  "customer_type": ["customer_type"]},
    "facilities": {"facility_id": ["facility_id"], "facility_name": ["facility_name", "name"],
                   "city": ["city"], "state": ["state"]},
    "fuel_purchases": {"trip_id": ["trip_id"], "truck_id": ["truck_id"], "date": ["purchase_date", "date"],
                       "gallons": ["gallons"], "price": ["price_per_gallon"], "total": ["total_cost"]},
    "maintenance_records": {"truck_id": ["truck_id"], "date": ["maintenance_date", "date"],
                            "type": ["maintenance_type"], "total": ["total_cost"],
                            "downtime_h": ["downtime_hours"]},
    "safety_incidents": {"incident_id": ["incident_id"], "driver_id": ["driver_id"], "truck_id": ["truck_id"],
                         "date": ["incident_date", "date"], "type": ["incident_type"],
                         "claim": ["claim_amount"], "preventable": ["preventable_flag"]},
}
OPTIONAL = {("loads", "fuel_surcharge"), ("loads", "accessorial"), ("loads", "booking_type"),
            ("trips", "idle_h"), ("trips", "duration_h"), ("delivery_events", "detention_min"),
            ("delivery_events", "facility_id"), ("delivery_events", "load_id"),
            ("drivers", "first_name"), ("drivers", "last_name"), ("drivers", "status"),
            ("trucks", "make"), ("trucks", "status"), ("customers", "customer_type"),
            ("safety_incidents", "preventable"), ("maintenance_records", "downtime_h"),
            ("maintenance_records", "type")}

MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
DAYS_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
LOAD_TYPE_ID = {"Dry Van": "Dry Van (kering)", "Refrigerated": "Refrigerated (berpendingin)", "Flatbed": "Flatbed (terbuka)"}



BULAN_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]


def bulan_id(k) -> str:
    """'2024-12' menjadi 'Desember 2024'."""
    k = str(k)
    return f"{BULAN_ID[int(k[5:7]) - 1]} {k[:4]}"


def fdec(v: float, n: int = 1) -> str:
    """Desimal gaya Indonesia: koma untuk pecahan, titik untuk ribuan."""
    return f"{v:,.{n}f}".replace(",", "_").replace(".", ",").replace("_", ".")


def idr(v: float) -> str:
    """Angka bulat dengan pemisah ribuan gaya Indonesia (titik)."""
    return f"{v:,.0f}".replace(",", ".")

def load_table(raw, name, quality):
    path = os.path.join(raw, f"{name}.csv")
    if not os.path.exists(path):
        raise SystemExit(f"File {path} tidak ditemukan.")
    df = pd.read_csv(path, low_memory=False)
    original_cols = list(df.columns)
    lower = {c.lower(): c for c in df.columns}
    out = pd.DataFrame(index=df.index)
    for canon, cands in COLUMNS[name].items():
        src = next((lower[c] for c in cands if c in lower), None)
        if src is None:
            if (name, canon) in OPTIONAL:
                out[canon] = np.nan
                continue
            raise SystemExit(f"Kolom '{canon}' tidak ditemukan di {name}.csv. Kolom tersedia: {original_cols}. "
                             f"Tambahkan nama yang benar ke COLUMNS['{name}']['{canon}'].")
        out[canon] = df[src]
    key = list(COLUMNS[name])[0]
    quality.append({
        "tabel": name, "baris": int(len(df)), "kolom": len(original_cols),
        "sel_kosong_pct": round(float(df.isna().mean().mean() * 100), 2),
        "duplikat_kunci": int(out[key].duplicated().sum()) if key.endswith("_id") else 0,
    })
    return out


def to_bool(s):
    if s.dtype == bool:
        return s
    return s.astype(str).str.strip().str.lower().isin(["true", "1", "yes", "y", "t"])


STATE_NAME = {
    "AL": "Alabama", "AZ": "Arizona", "AR": "Arkansas", "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware",
    "FL": "Florida", "GA": "Georgia", "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky",
    "LA": "Louisiana", "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi",
    "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada", "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico",
    "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon", "PA": "Pennsylvania",
    "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont",
    "VA": "Virginia", "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming", "DC": "District of Columbia",
}
# wilayah sensus AS
STATE_REGION = {**{k: "Timur Laut" for k in ["CT", "ME", "MA", "NH", "RI", "VT", "NJ", "NY", "PA"]},
                **{k: "Tengah Barat" for k in ["IL", "IN", "MI", "OH", "WI", "IA", "KS", "MN", "MO", "NE", "ND", "SD"]},
                **{k: "Selatan" for k in ["DE", "FL", "GA", "MD", "NC", "SC", "VA", "DC", "WV", "AL", "KY", "MS", "TN", "AR", "LA", "OK", "TX"]},
                **{k: "Barat" for k in ["AZ", "CO", "ID", "MT", "NV", "NM", "UT", "WY", "AK", "CA", "HI", "OR", "WA"]}}


def r(x, n=2):
    if x is None or (isinstance(x, float) and (np.isnan(x) or np.isinf(x))):
        return None
    return round(float(x), n)


def month_key(s):
    return s.dt.to_period("M").astype(str)


def main(raw, out):
    quality = []
    T = {name: load_table(raw, name, quality) for name in COLUMNS}
    is_sample = os.path.exists(os.path.join(raw, "_SAMPLE_DATA.txt"))

    routes, loads, trips, ev = T["routes"], T["loads"], T["trips"], T["delivery_events"]
    drivers, trucks, customers, fac = T["drivers"], T["trucks"], T["customers"], T["facilities"]
    fuel, maint, safety = T["fuel_purchases"], T["maintenance_records"], T["safety_incidents"]

    # ------------------------------------------------------------------ cleaning
    loads["load_date"] = pd.to_datetime(loads["load_date"], errors="coerce")
    trips["dispatch_date"] = pd.to_datetime(trips["dispatch_date"], errors="coerce")
    for c in ["scheduled", "actual"]:
        ev[c] = pd.to_datetime(ev[c], errors="coerce")
    fuel["date"] = pd.to_datetime(fuel["date"], errors="coerce")
    maint["date"] = pd.to_datetime(maint["date"], errors="coerce")
    safety["date"] = pd.to_datetime(safety["date"], errors="coerce")
    for c in ["revenue", "fuel_surcharge", "accessorial", "weight_lb"]:
        loads[c] = pd.to_numeric(loads[c], errors="coerce")
    loads[["fuel_surcharge", "accessorial"]] = loads[["fuel_surcharge", "accessorial"]].fillna(0)
    ev["delay_min"] = (ev["actual"] - ev["scheduled"]).dt.total_seconds() / 60
    if ev["on_time"].isna().all():
        ev["on_time"] = ev["delay_min"] <= 0
    ev["on_time"] = to_bool(ev["on_time"])

    route_label = routes.assign(
        label=routes["origin_city"].astype(str) + " → " + routes["destination_city"].astype(str))
    routes["label"] = route_label["label"]
    routes["distance_km"] = pd.to_numeric(routes["distance_mi"], errors="coerce") * MI_TO_KM

    # integritas relasi (data monitoring)
    orphan = {
        "trips tanpa load": int((~trips["load_id"].isin(loads["load_id"])).sum()),
        "loads tanpa route": int((~loads["route_id"].isin(routes["route_id"])).sum()),
        "events tanpa trip": int((~ev["trip_id"].isin(trips["trip_id"])).sum()),
        "trips tanpa truk": int((~trips["truck_id"].isin(trucks["truck_id"])).sum()),
        "trips tanpa sopir": int((~trips["driver_id"].isin(drivers["driver_id"])).sum()),
    }

    # ------------------------------------------------------------- fact table
    deliv = ev[ev["event_type"].astype(str).str.lower().str.contains("deliver")].copy()
    deliv = deliv.sort_values("actual").drop_duplicates("trip_id", keep="last")
    fuel_trip = fuel.groupby("trip_id").agg(fuel_cost=("total", "sum"), fuel_gal_bought=("gallons", "sum"))
    f = (trips.merge(loads, on="load_id", how="inner", suffixes=("", "_load"))
         .merge(routes[["route_id", "label", "origin_city", "origin_state", "destination_city",
                        "destination_state", "distance_km", "transit_days"]], on="route_id", how="left")
         .merge(deliv[["trip_id", "scheduled", "actual", "delay_min", "on_time", "detention_min",
                       "facility_id", "city", "state"]], on="trip_id", how="left")
         .merge(fuel_trip, on="trip_id", how="left")
         .merge(drivers[["driver_id", "experience"]], on="driver_id", how="left")
         .merge(trucks[["truck_id", "model_year", "unit"]], on="truck_id", how="left"))
    f["date"] = f["load_date"].fillna(f["dispatch_date"])
    f = f[f["date"].notna()].copy()
    f["month"] = month_key(f["date"])
    f["km"] = pd.to_numeric(f["distance_mi"], errors="coerce") * MI_TO_KM
    f["weight_kg"] = f["weight_lb"] * LB_TO_KG
    f["total_revenue"] = f["revenue"] + f["fuel_surcharge"] + f["accessorial"]
    f["fuel_cost"] = f["fuel_cost"].fillna(0)
    f["kml"] = pd.to_numeric(f["mpg"], errors="coerce") * MPG_TO_KML
    f["truck_age"] = (f["date"].dt.year - pd.to_numeric(f["model_year"], errors="coerce")).clip(lower=0)
    f["late"] = (~f["on_time"].astype(bool)) & f["on_time"].notna()
    f["has_delivery"] = f["delay_min"].notna()
    f["booking_type"] = f["booking_type"].fillna("Tidak diketahui")
    f["experience"] = pd.to_numeric(f["experience"], errors="coerce")

    start, end = f["date"].min(), f["date"].max()
    months = sorted(f["month"].unique())
    last_m = months[-1]
    # bulan terakhir bisa belum lengkap; pakai bulan lengkap terakhir untuk KPI bulanan
    if f.loc[f["month"] == last_m, "date"].dt.day.max() < 25 and len(months) > 1:
        last_m = months[-2]
    prev_m = months[months.index(last_m) - 1]
    last_year = int(pd.Period(last_m).year)

    dv = f[f["has_delivery"]]

    # --------------------------------------------------------------- monthly
    mon = f.groupby("month").agg(
        muatan=("trip_id", "count"), pendapatan=("total_revenue", "sum"), km=("km", "sum"),
        biaya_bbm=("fuel_cost", "sum"), kml=("kml", "mean"), berat=("weight_kg", "sum"))
    mon_dv = dv.groupby("month").agg(tepat_waktu=("on_time", "mean"), detensi=("detention_min", "mean"),
                                     telat_rata=("delay_min", lambda s: s[s > 0].mean()))
    mon = mon.join(mon_dv)
    mon["pendapatan_per_km"] = mon["pendapatan"] / mon["km"]
    mon["bbm_per_km"] = mon["biaya_bbm"] / mon["km"]
    act_trucks = f.groupby("month")["truck_id"].nunique()
    mon["km_per_truk"] = mon["km"] / act_trucks
    inc_m = safety.assign(month=month_key(safety["date"])).groupby("month")["incident_id"].count()
    mon["insiden_per_juta_km"] = (inc_m.reindex(mon.index).fillna(0) / mon["km"] * 1e6)
    maint_m = maint.assign(month=month_key(maint["date"])).groupby("month")["total"].sum()
    mon["perawatan_per_km"] = maint_m.reindex(mon.index).fillna(0) / mon["km"]
    mon["margin_bbm_pct"] = (mon["pendapatan"] - mon["biaya_bbm"] - maint_m.reindex(mon.index).fillna(0)) / mon["pendapatan"] * 100

    def series(col, n=2, mult=1):
        return [{"bulan": m, "label": f"{MONTHS_ID[int(m[5:]) - 1]} {m[2:4]}", "nilai": r(v * mult, n)}
                for m, v in mon[col].items()]

    # ---------------------------------------------------------------- overview
    def period_stats(df):
        d = df[df["has_delivery"]]
        return {
            "muatan": int(len(df)), "pendapatan": r(df["total_revenue"].sum(), 0),
            "km": r(df["km"].sum(), 0), "tepat_waktu_pct": r(d["on_time"].mean() * 100, 1),
            "truk_aktif": int(df["truck_id"].nunique()), "sopir_aktif": int(df["driver_id"].nunique()),
            "rute_aktif": int(df["route_id"].nunique()), "pelanggan_aktif": int(df["customer_id"].nunique()),
        }

    overview = {
        "total": period_stats(f),
        "bulan_ini": {"bulan": last_m, **period_stats(f[f["month"] == last_m])},
        "bulan_lalu": {"bulan": prev_m, **period_stats(f[f["month"] == prev_m])},
        "tren_bulanan": [
            {"bulan": m, "label": f"{MONTHS_ID[int(m[5:]) - 1]} {m[2:4]}", "muatan": int(row.muatan),
             "pendapatan": r(row.pendapatan, 0), "tepat_waktu_pct": r(row.tepat_waktu * 100, 1)}
            for m, row in mon.iterrows()],
        "per_tahun": [
            {"tahun": int(y), **period_stats(g)} for y, g in f.groupby(f["date"].dt.year)],
    }

    # -------------------------------------------------------------------- KPI
    base_months = [m for m in mon.index if not m.startswith(str(last_year))]

    def kpi(id_, nama, col, satuan, target, arah, n=1, mult=1, desc=""):
        cur, prev = mon.loc[last_m, col] * mult, mon.loc[prev_m, col] * mult
        target_note = "Target tetap (acuan industri)."
        if target is None:  # target berbasis data: rata-rata tahun-tahun sebelumnya diperbaiki 5%
            base = mon.loc[base_months, col].mean() * mult if base_months else mon[col].mean() * mult
            target = r(base * (1.05 if arah == "naik" else 0.95), n)
            target_note = f"Target = rata-rata {base_months[0][:4]}–{base_months[-1][:4]} diperbaiki 5%." if base_months else "Target = rata-rata periode diperbaiki 5%."
        yr = mon[[m.startswith(str(last_year)) for m in mon.index]][col].mean() * mult
        ok = cur >= target if arah == "naik" else cur <= target
        warn = (cur >= target * 0.95) if arah == "naik" else (cur <= target * 1.05)
        return {"id": id_, "nama": nama, "nilai": r(cur, n), "sebelumnya": r(prev, n), "rata_tahun": r(yr, n),
                "satuan": satuan, "target": target, "arah_baik": arah,
                "status": "aman" if ok else ("waspada" if warn else "kritis"),
                "deskripsi": desc, "catatan_target": target_note, "seri": series(col, n, mult)}

    kpis = [
        kpi("otd", "Ketepatan Waktu Kirim (OTD)", "tepat_waktu", "%", 90, "naik", 1, 100,
            "Persentase pengiriman yang tiba sebelum atau tepat pada jadwal."),
        kpi("rev_km", "Pendapatan per km", "pendapatan_per_km", "$/km", None, "naik", 2, 1,
            "Total pendapatan (tarif + fuel surcharge + biaya tambahan) dibagi jarak tempuh."),
        kpi("fuel_km", "Biaya BBM per km", "bbm_per_km", "$/km", None, "turun", 3, 1,
            "Total pembelian BBM dibagi jarak tempuh."),
        kpi("kml", "Efisiensi BBM armada", "kml", "km/L", None, "naik", 2, 1,
            "Rata-rata efisiensi bahan bakar per perjalanan (dikonversi dari MPG)."),
        kpi("det", "Waktu tunggu bongkar", "detensi", "menit", None, "turun", 0, 1,
            "Detention: lama truk menunggu di fasilitas pelanggan saat pengiriman."),
        kpi("util", "Utilisasi armada", "km_per_truk", "km/truk/bulan", None, "naik", 0, 1,
            "Jarak tempuh rata-rata per truk aktif dalam sebulan."),
        kpi("safety", "Insiden per 1 juta km", "insiden_per_juta_km", "insiden", None, "turun", 2, 1,
            "Jumlah insiden keselamatan dinormalisasi terhadap jarak tempuh."),
        kpi("margin", "Margin operasional", "margin_bbm_pct", "%", None, "naik", 1, 1,
            "Pendapatan dikurangi biaya BBM dan perawatan, dibagi pendapatan. Belum termasuk gaji sopir."),
    ]

    # ------------------------------------------------------------ visualisasi
    lt = f.groupby(["month", "load_type"])["total_revenue"].sum().unstack(fill_value=0)
    rev_by_type = [{"bulan": m, "label": f"{MONTHS_ID[int(m[5:]) - 1]} {m[2:4]}",
                    **{str(k): r(v, 0) for k, v in row.items()}} for m, row in lt.iterrows()]
    route_perf = dv.groupby(["route_id", "label"]).agg(
        pengiriman=("trip_id", "count"), tepat_waktu=("on_time", "mean"),
        telat_menit=("delay_min", lambda s: s[s > 0].median()), jarak_km=("km", "mean"),
        pendapatan=("total_revenue", "sum"), km=("km", "sum"), bbm=("fuel_cost", "sum")).reset_index()
    route_perf["pendapatan_per_km"] = route_perf["pendapatan"] / route_perf["km"]
    route_perf["bbm_per_km"] = route_perf["bbm"] / route_perf["km"]
    hm = dv.assign(dow=dv["date"].dt.dayofweek, m=dv["date"].dt.month).groupby(["dow", "m"])["late"].mean()
    heat = [{"hari": DAYS_ID[d], "bulan": MONTHS_ID[m - 1], "telat_pct": r(v * 100, 1)} for (d, m), v in hm.items()]
    late_only = dv.loc[dv["delay_min"] > 0, "delay_min"]
    bins = [0, 30, 60, 120, 240, 480, 1e9]
    labels = ["≤30 mnt", "30–60 mnt", "1–2 jam", "2–4 jam", "4–8 jam", ">8 jam"]
    hist = pd.cut(late_only, bins=bins, labels=labels).value_counts().reindex(labels).fillna(0)
    fuel_price = fuel.assign(month=month_key(fuel["date"])).groupby("month")["price"].mean()
    cust = f.groupby("customer_id")["total_revenue"].sum().nlargest(8).reset_index().merge(
        customers[["customer_id", "customer_name", "customer_type"]], on="customer_id", how="left")
    st = dv.groupby("state").agg(
        pengiriman=("trip_id", "count"), tepat_waktu=("on_time", "mean"), kota=("city", "nunique"),
        pendapatan=("total_revenue", "sum"), jarak=("distance_km", "mean"), detensi=("detention_min", "mean"),
        telat_menit=("delay_min", lambda s: s[s > 0].median())).reset_index()
    st["kota_utama"] = st["state"].map(dv.groupby("state")["city"].agg(lambda s: s.value_counts().index[0]))
    viz = {
        "pendapatan_per_jenis": rev_by_type,
        "jenis_muatan": sorted(lt.columns.astype(str).tolist()),
        "porsi_jenis_muatan": [{"jenis": str(k), "label": LOAD_TYPE_ID.get(str(k), str(k)), "muatan": int(v)}
                               for k, v in f["load_type"].value_counts().items()],
        "rute_terburuk": [{"rute": row.label, "tepat_waktu_pct": r(row.tepat_waktu * 100, 1),
                           "pengiriman": int(row.pengiriman)}
                          for row in route_perf.nsmallest(10, "tepat_waktu").itertuples()],
        "rute_terbaik": [{"rute": row.label, "tepat_waktu_pct": r(row.tepat_waktu * 100, 1),
                          "pengiriman": int(row.pengiriman)}
                         for row in route_perf.nlargest(5, "tepat_waktu").itertuples()],
        "heatmap_telat": heat,
        "distribusi_telat": [{"rentang": k, "jumlah": int(v)} for k, v in hist.items()],
        "harga_bbm": [{"bulan": m, "label": f"{MONTHS_ID[int(m[5:]) - 1]} {m[2:4]}", "usd_per_liter": r(v / GAL_TO_L, 3)}
                      for m, v in fuel_price.items()],
        "pelanggan_teratas": [{"nama": str(row.customer_name), "tipe": str(row.customer_type),
                               "pendapatan": r(row.total_revenue, 0)} for row in cust.itertuples()],
        "per_negara_bagian": [{"state": str(row.state), "nama": STATE_NAME.get(str(row.state), str(row.state)),
                               "wilayah": STATE_REGION.get(str(row.state), "Lainnya"),
                               "pengiriman": int(row.pengiriman), "porsi_pct": r(row.pengiriman / st["pengiriman"].sum() * 100, 1),
                               "tepat_waktu_pct": r(row.tepat_waktu * 100, 1), "kota": int(row.kota), "kota_utama": str(row.kota_utama),
                               "pendapatan": r(row.pendapatan, 0), "jarak_km": r(row.jarak, 0),
                               "detensi_menit": r(row.detensi, 0), "telat_median_menit": r(row.telat_menit, 0)}
                              for row in st.sort_values("pengiriman", ascending=False).itertuples()],
        "sebaran_rute": [{"rute": row.label, "jarak_km": r(row.jarak_km, 0),
                          "tepat_waktu_pct": r(row.tepat_waktu * 100, 1),
                          "pendapatan_per_km": r(row.pendapatan_per_km, 2), "pengiriman": int(row.pengiriman)}
                         for row in route_perf.itertuples()],
    }

    # ---------------------------------------------------------------- monitoring
    # hanya kiriman yang sudah tiba sampai akhir periode data, supaya sesuai jendela pemantauan
    recent = dv[dv["actual"] < pd.Timestamp(end).normalize() + pd.Timedelta(days=1)].sort_values("actual", ascending=False).head(60)
    recent_rows = [{
        "trip": row.trip_id, "rute": row.label, "truk": str(row.unit), "sopir": row.driver_id,
        "jenis": str(row.load_type), "jadwal": row.scheduled.strftime("%Y-%m-%d %H:%M"),
        "aktual": row.actual.strftime("%Y-%m-%d %H:%M"), "selisih_menit": r(row.delay_min, 0),
        "status": "Tepat waktu" if row.on_time else "Terlambat", "berat_kg": r(row.weight_kg, 0),
        "detensi_menit": r(row.detention_min, 0)} for row in recent.itertuples()]
    last_pos = (ev.sort_values("actual").merge(trips[["trip_id", "truck_id"]], on="trip_id", how="left")
                .dropna(subset=["truck_id"]).groupby("truck_id").tail(1)
                .merge(trucks[["truck_id", "unit", "status"]], on="truck_id", how="left"))
    fleet_pos = [{"truk": str(row.unit), "kota": str(row.city), "state": str(row.state),
                  "waktu": row.actual.strftime("%Y-%m-%d %H:%M") if pd.notna(row.actual) else None,
                  "aktivitas": str(row.event_type), "status_unit": str(row.status)}
                 for row in last_pos.sort_values("actual", ascending=False).itertuples()]
    window = end - pd.Timedelta(days=30)
    recent30 = dv[dv["date"] >= window]
    alerts = []
    sev = recent30[recent30["delay_min"] > 240]
    if len(sev):
        alerts.append({"level": "kritis", "judul": f"{len(sev)} pengiriman terlambat lebih dari 4 jam dalam 30 hari terakhir",
                       "detail": "Rute terbanyak: " + ", ".join(sev["label"].value_counts().head(3).index)})
    det_hi = recent30.groupby("label")["detention_min"].mean().nlargest(3)
    alerts.append({"level": "waspada", "judul": "Waktu tunggu bongkar tertinggi (30 hari)",
                   "detail": ", ".join(f"{k} {v:.0f} mnt" for k, v in det_hi.items())})
    if trucks["status"].notna().any():
        mt = trucks["status"].astype(str).str.lower().str.contains("maint").sum()
        alerts.append({"level": "info", "judul": f"{mt} truk berstatus perawatan",
                       "detail": "Status diambil dari tabel trucks."})
    monitoring = {
        "pengiriman_terbaru": recent_rows, "posisi_armada": fleet_pos[:40],
        "peringatan": alerts,
        "kualitas_data": quality, "integritas_relasi": [{"cek": k, "jumlah": v} for k, v in orphan.items()],
        "status_armada": [{"status": str(k), "jumlah": int(v)} for k, v in trucks["status"].value_counts().items()],
        "jendela_30_hari": {"dari": window.strftime("%Y-%m-%d"), "sampai": end.strftime("%Y-%m-%d"),
                            "pengiriman": int(len(recent30)),
                            "tepat_waktu_pct": r(recent30["on_time"].mean() * 100, 1)},
    }

    # ================================================== ANALISIS CERDAS
    # 1) Prediksi keterlambatan (regresi logistik), split berdasarkan waktu
    md = dv.dropna(subset=["km", "weight_kg"]).copy()
    md["bulan"] = md["date"].dt.month
    md["musim_dingin"] = md["bulan"].isin([12, 1, 2]).astype(int)
    md["hari_jumat"] = (md["date"].dt.dayofweek == 4).astype(int)
    md["akhir_pekan"] = (md["date"].dt.dayofweek >= 5).astype(int)
    md["truck_age"] = md["truck_age"].fillna(md["truck_age"].median())
    md["experience"] = md["experience"].fillna(md["experience"].median())
    split_date = pd.Timestamp(f"{last_year}-01-01")
    train, test = md[md["date"] < split_date], md[md["date"] >= split_date]
    if len(test) < 200 or len(train) < 500:
        cut = md["date"].quantile(0.75)
        train, test = md[md["date"] < cut], md[md["date"] >= cut]
    # target encoding rute dihitung HANYA dari data latih (mencegah kebocoran)
    prior = train["late"].mean()
    rstat = train.groupby("route_id")["late"].agg(["sum", "count"])
    route_rate = ((rstat["sum"] + 20 * prior) / (rstat["count"] + 20)).to_dict()
    for d in (train, test, md):
        d["riwayat_telat_rute"] = d["route_id"].map(route_rate).fillna(prior)
    types = sorted(md["load_type"].astype(str).unique())
    books = sorted(md["booking_type"].astype(str).unique())
    num_feats = ["km", "weight_kg", "truck_age", "experience", "riwayat_telat_rute"]
    bin_feats = ["musim_dingin", "hari_jumat", "akhir_pekan"]
    cat_feats = [f"jenis={t}" for t in types[1:]] + [f"booking={b}" for b in books[1:]]

    def design(d):
        X = d[num_feats + bin_feats].astype(float).copy()
        for t in types[1:]:
            X[f"jenis={t}"] = (d["load_type"].astype(str) == t).astype(float)
        for b in books[1:]:
            X[f"booking={b}"] = (d["booking_type"].astype(str) == b).astype(float)
        return X

    Xtr, Xte = design(train), design(test)
    scaler = StandardScaler().fit(Xtr)
    clf = LogisticRegression(max_iter=2000).fit(scaler.transform(Xtr), train["late"])
    p_te = clf.predict_proba(scaler.transform(Xte))[:, 1]
    thr = 0.5
    yhat = (p_te >= thr).astype(int)
    y = test["late"].astype(int).values
    cm = confusion_matrix(y, yhat, labels=[0, 1])
    base_acc = max(y.mean(), 1 - y.mean())
    feat_names = list(Xtr.columns)
    nice = {"km": "Jarak rute (km)", "weight_kg": "Berat muatan (kg)", "truck_age": "Umur truk (tahun)",
            "experience": "Pengalaman sopir (tahun)", "riwayat_telat_rute": "Riwayat telat rute",
            "musim_dingin": "Musim dingin (Des–Feb)", "hari_jumat": "Berangkat hari Jumat",
            "akhir_pekan": "Berangkat akhir pekan"}
    for t in types[1:]:
        nice[f"jenis={t}"] = f"Jenis muatan: {t} (vs {types[0]})"
    for b in books[1:]:
        nice[f"booking={b}"] = f"Booking: {b} (vs {books[0]})"
    coefs = sorted([{"fitur": fn, "nama": nice.get(fn, fn), "koefisien": r(c, 4),
                     "odds_ratio": r(np.exp(c), 3)} for fn, c in zip(feat_names, clf.coef_[0])],
                   key=lambda x: -abs(x["koefisien"]))
    md["p_telat"] = clf.predict_proba(scaler.transform(design(md)))[:, 1]
    test = test.assign(p_telat=p_te)
    risk_route = test.groupby(["route_id", "label"]).agg(
        prediksi=("p_telat", "mean"), aktual=("late", "mean"), n=("trip_id", "count"),
        jarak_km=("km", "mean"), telat_median=("delay_min", lambda s: s[s > 0].median())).reset_index()
    # kalibrasi: desil probabilitas vs aktual
    dec = pd.qcut(test["p_telat"], 10, labels=False, duplicates="drop")
    calib = [{"prediksi": r(g["p_telat"].mean() * 100, 1), "aktual": r(g["late"].mean() * 100, 1)}
             for _, g in test.groupby(dec)]
    delay_model = {
        "metode": "Regresi logistik (scikit-learn), fitur distandardisasi, split berdasarkan waktu",
        "data_latih": {"dari": train["date"].min().strftime("%Y-%m-%d"), "sampai": train["date"].max().strftime("%Y-%m-%d"), "n": int(len(train))},
        "data_uji": {"dari": test["date"].min().strftime("%Y-%m-%d"), "sampai": test["date"].max().strftime("%Y-%m-%d"), "n": int(len(test))},
        "metrik": {"akurasi": r(accuracy_score(y, yhat) * 100, 1), "presisi": r(precision_score(y, yhat, zero_division=0) * 100, 1),
                   "recall": r(recall_score(y, yhat, zero_division=0) * 100, 1), "f1": r(f1_score(y, yhat, zero_division=0) * 100, 1),
                   "auc": r(roc_auc_score(y, p_te), 3), "akurasi_baseline": r(base_acc * 100, 1),
                   "ambang": thr},
        "matriks_konfusi": {"tn": int(cm[0, 0]), "fp": int(cm[0, 1]), "fn": int(cm[1, 0]), "tp": int(cm[1, 1])},
        "koefisien": coefs,
        "kalibrasi": calib,
        "risiko_rute": [{"rute": row.label, "route_id": row.route_id, "prediksi_pct": r(row.prediksi * 100, 1),
                         "aktual_pct": r(row.aktual * 100, 1), "pengiriman": int(row.n), "jarak_km": r(row.jarak_km, 0)}
                        for row in risk_route.sort_values("prediksi", ascending=False).itertuples()],
    }
    km_route = md.groupby("route_id")["km"].mean().to_dict()
    simulator = {
        "intercept": r(clf.intercept_[0], 6), "fitur": feat_names,
        "mean": [r(v, 6) for v in scaler.mean_], "scale": [r(v, 6) for v in scaler.scale_],
        "coef": [r(v, 6) for v in clf.coef_[0]],
        "jenis_muatan": types, "booking": books,
        "rute": [{"route_id": row.route_id, "label": row.label, "jarak_km": r(row.distance_km, 0),
                  # model dilatih dengan jarak tempuh aktual per perjalanan, jadi simulator memakai rata-ratanya per rute
                  "km_model": r(km_route.get(row.route_id, row.distance_km), 1),
                  "riwayat_telat_rute": r(route_rate.get(row.route_id, prior), 4)}
                 for row in routes.sort_values("label").itertuples()],
        "default": {"weight_kg": r(md["weight_kg"].median(), 0), "truck_age": r(md["truck_age"].median(), 0),
                    "experience": r(md["experience"].median(), 0)},
        "rentang": {k: [r(md[k].quantile(0.01), 0), r(md[k].quantile(0.99), 0)] for k in ("weight_kg", "truck_age", "experience")},
    }

    # 2) Peramalan volume muatan bulanan: tren linear + musiman (dummy bulan), OLS
    ms = f.groupby("month")["trip_id"].count()
    ms = ms[ms.index <= last_m]
    idx = pd.PeriodIndex(ms.index, freq="M")

    def X_of(periods, t0):
        t = np.array([(p - t0).n for p in periods], dtype=float)
        M = np.zeros((len(periods), 11))
        for i, p in enumerate(periods):
            if p.month > 1:
                M[i, p.month - 2] = 1
        return np.column_stack([np.ones(len(periods)), t, M])

    t0 = idx[0]
    hold = 6 if len(ms) >= 24 else max(1, len(ms) // 4)
    beta_h, *_ = np.linalg.lstsq(X_of(idx[:-hold], t0), ms.values[:-hold], rcond=None)
    pred_h = X_of(idx[-hold:], t0) @ beta_h
    mape = float(np.mean(np.abs(pred_h - ms.values[-hold:]) / ms.values[-hold:]) * 100)
    beta, *_ = np.linalg.lstsq(X_of(idx, t0), ms.values, rcond=None)
    resid_sd = float(np.std(ms.values - X_of(idx, t0) @ beta, ddof=1))
    fut = pd.period_range(idx[-1] + 1, periods=6, freq="M")
    pred_f = X_of(fut, t0) @ beta
    forecast = {
        "metode": "Regresi linear (tren + musiman bulanan) dengan kuadrat terkecil",
        "mape_uji_pct": r(mape, 1), "bulan_uji": hold, "tren_per_bulan": r(beta[1], 2),
        "aktual": [{"bulan": str(p), "label": f"{MONTHS_ID[p.month - 1]} {str(p.year)[2:]}", "aktual": int(v),
                    "fit": r(fv, 0)} for p, v, fv in zip(idx, ms.values, X_of(idx, t0) @ beta)],
        "prediksi": [{"bulan": str(p), "label": f"{MONTHS_ID[p.month - 1]} {str(p.year)[2:]}", "prediksi": r(v, 0),
                      "bawah": r(v - 1.96 * resid_sd, 0), "atas": r(v + 1.96 * resid_sd, 0)} for p, v in zip(fut, pred_f)],
    }

    # 3) Deteksi anomali efisiensi BBM per truk (robust z-score: median & MAD)
    tk = f.groupby(["truck_id", "unit"]).agg(kml=("kml", "mean"), km=("km", "sum"), trip=("trip_id", "count"),
                                            umur=("truck_age", "max"), liter=("fuel_gal", lambda s: s.sum() * GAL_TO_L)).reset_index()
    tk = tk[tk["trip"] >= 20]
    med = tk["kml"].median()
    mad = (tk["kml"] - med).abs().median() * 1.4826
    tk["z"] = (tk["kml"] - med) / (mad if mad > 0 else 1)
    mcost = maint.groupby("truck_id").agg(biaya_perawatan=("total", "sum"), downtime=("downtime_h", "sum"))
    tk = tk.merge(mcost, on="truck_id", how="left")
    price_l = (fuel["total"].sum() / (fuel["gallons"].sum() * GAL_TO_L))
    years = max((end - start).days / 365.25, 0.5)
    tk["liter_berlebih_per_tahun"] = (tk["liter"] - tk["km"] / med).clip(lower=0) / years
    tk["biaya_berlebih_per_tahun"] = tk["liter_berlebih_per_tahun"] * price_l
    anomalies = tk[tk["z"] <= -2.5].sort_values("z")
    mpg_anom = {
        "metode": "Robust z-score efisiensi BBM per truk (median dan MAD), ambang z ≤ −2,5",
        "median_kml": r(med, 3), "mad_kml": r(mad, 3), "harga_bbm_usd_per_liter": r(price_l, 3),
        "truk": [{"truk": str(row.unit), "truck_id": row.truck_id, "kml": r(row.kml, 2), "z": r(row.z, 2),
                  "umur": r(row.umur, 0), "trip": int(row.trip), "biaya_perawatan": r(row.biaya_perawatan, 0),
                  "downtime_jam": r(row.downtime, 0), "anomali": bool(row.z <= -2.5),
                  "biaya_berlebih_per_tahun": r(row.biaya_berlebih_per_tahun, 0)}
                 for row in tk.sort_values("z").itertuples()],
        "jumlah_anomali": int(len(anomalies)),
    }

    # 4) Segmentasi rute (K-Means, k=4)
    seg = route_perf.dropna(subset=["jarak_km", "tepat_waktu", "pendapatan_per_km"]).copy()
    seg["telat_menit"] = seg["telat_menit"].fillna(0)
    feats = ["jarak_km", "tepat_waktu", "pendapatan_per_km", "bbm_per_km"]
    k = 4 if len(seg) >= 8 else max(2, len(seg) // 2)
    Z = StandardScaler().fit_transform(seg[feats])
    km_model = KMeans(n_clusters=k, n_init=20, random_state=7).fit(Z)
    seg["klaster"] = km_model.labels_
    cent = seg.groupby("klaster")[feats].mean()
    names = {}
    worst = cent["tepat_waktu"].idxmin()
    names[worst] = "Rawan terlambat"
    rest = cent.drop(worst)
    best_val = rest["pendapatan_per_km"].idxmax()
    names[best_val] = "Bernilai tinggi"
    rest = rest.drop(best_val)
    # sisa klaster diberi nama dari ciri yang benar-benar menonjol, supaya label tidak menyesatkan
    if len(rest):
        reliable = rest["tepat_waktu"].idxmax()
        names[reliable] = "Paling tepat waktu"
        rest = rest.drop(reliable)
    if len(rest):
        cheap = rest["pendapatan_per_km"].idxmin()
        names[cheap] = "Pendapatan rendah"
        rest = rest.drop(cheap)
    for c in rest.index:
        names[c] = "Standar"
    segments = {
        "metode": f"K-Means (k={k}) pada fitur rute yang distandardisasi: jarak, ketepatan waktu, pendapatan/km, biaya BBM/km",
        "klaster": [{"id": int(c), "nama": names[c], "jumlah_rute": int((seg["klaster"] == c).sum()),
                     "jarak_km": r(cent.loc[c, "jarak_km"], 0), "tepat_waktu_pct": r(cent.loc[c, "tepat_waktu"] * 100, 1),
                     "pendapatan_per_km": r(cent.loc[c, "pendapatan_per_km"], 2), "bbm_per_km": r(cent.loc[c, "bbm_per_km"], 3)}
                    for c in cent.index],
        "rute": [{"rute": row.label, "klaster": names[row.klaster], "jarak_km": r(row.jarak_km, 0),
                  "tepat_waktu_pct": r(row.tepat_waktu * 100, 1), "pendapatan_per_km": r(row.pendapatan_per_km, 2)}
                 for row in seg.itertuples()],
    }

    # ================================================== REKOMENDASI
    recs = []
    months_test = max(1, test["month"].nunique())
    rr = risk_route[risk_route["n"] >= 30].sort_values("prediksi", ascending=False).head(4)
    for row in rr.itertuples():
        med_delay = 60.0 if pd.isna(row.telat_median) else float(row.telat_median)
        buf_h = max(1, int(np.ceil(med_delay / 60)))
        late_pm = row.aktual * row.n / months_test
        recs.append({
            "kategori": "Jadwal & rute", "target": row.label,
            "judul": f"Tambah buffer {buf_h} jam pada jadwal rute {row.label}",
            "alasan": f"Model memprediksi peluang telat {row.prediksi * 100:.0f}% (aktual {row.aktual * 100:.0f}% di data uji). "
                      f"Median keterlambatan {med_delay:.0f} menit.",
            "tindakan": f"Majukan jam berangkat atau janjikan ETA {buf_h} jam lebih longgar ke pelanggan, dan prioritaskan sopir berpengalaman.",
            "dampak": f"Sasaran: ±{late_pm:.0f} pengiriman telat per bulan di rute ini",
            "skor": float(late_pm * 2)})
    for row in anomalies.head(4).itertuples():
        recs.append({
            "kategori": "Armada & BBM", "target": f"Truk {row.unit}",
            "judul": f"Inspeksi mesin truk {row.unit}",
            "alasan": f"Efisiensi {fdec(row.kml, 2)} km/L, jauh di bawah median armada {fdec(med, 2)} km/L (skor z {fdec(row.z, 1)}). "
                      f"Downtime perawatan {0 if pd.isna(row.downtime) else row.downtime:.0f} jam.",
            "tindakan": "Jadwalkan pemeriksaan injektor, ban, dan aerodinamika; pertimbangkan penggantian unit jika umur sudah tinggi.",
            "dampak": f"Potensi hemat ±${idr(row.biaya_berlebih_per_tahun)} per tahun",
            "skor": float(row.biaya_berlebih_per_tahun / 200)})
    q = route_perf["pendapatan_per_km"].quantile(0.2)
    medr = route_perf["pendapatan_per_km"].median()
    low = route_perf[(route_perf["pendapatan_per_km"] <= q) & (route_perf["pengiriman"] >= 30)].nsmallest(3, "pendapatan_per_km")
    for row in low.itertuples():
        gain = (medr - row.pendapatan_per_km) * row.km / years
        recs.append({
            "kategori": "Harga & margin", "target": row.label,
            "judul": f"Tinjau ulang tarif rute {row.label}",
            "alasan": f"Pendapatan ${fdec(row.pendapatan_per_km, 2)}/km, di bawah median ${fdec(medr, 2)}/km; biaya BBM ${fdec(row.bbm_per_km, 3)}/km.",
            "tindakan": "Negosiasikan tarif dasar atau fuel surcharge, atau gabungkan muatan balik agar truk tidak kosong.",
            "dampak": f"Potensi tambahan ±${idr(gain)} per tahun",
            "skor": float(gain / 300)})
    peak = max(forecast["prediksi"], key=lambda x: x["prediksi"])
    loads_per_truck = mon.loc[last_m, "muatan"] / max(1, act_trucks.loc[last_m])
    need = int(np.ceil(peak["prediksi"] / max(loads_per_truck, 1)))
    fleet = int(trucks["truck_id"].nunique()) if "truck_id" in trucks else int(len(trucks))
    gap = need - fleet
    peak_name = bulan_id(peak["bulan"])
    recs.append({
        "kategori": "Kapasitas", "target": peak_name,
        "judul": f"Siapkan ±{need} truk aktif untuk puncak {peak_name}",
        "alasan": f"Peramalan volume {peak['prediksi']:.0f} muatan (rentang {peak['bawah']:.0f}–{peak['atas']:.0f}); "
                  f"produktivitas saat ini {fdec(loads_per_truck, 1)} muatan per truk per bulan, dengan {int(act_trucks.loc[last_m])} truk aktif pada {bulan_id(last_m)}. "
                  + (f"Armada tercatat {fleet} truk, jadi kurang ±{gap} truk." if gap > 0 else f"Armada tercatat {fleet} truk, jadi masih cukup bila ±{need} di antaranya siap jalan."),
        "tindakan": ("Sewa atau kontrak mitra truk untuk menutup kekurangan, dan atur jadwal perawatan di luar bulan puncak."
                     if gap > 0 else "Atur jadwal perawatan di luar bulan puncak supaya truk yang dibutuhkan siap jalan."),
        "dampak": "Mengurangi risiko muatan ditolak saat permintaan naik",
        "skor": 12.0})
    drv = dv.groupby("driver_id").agg(n=("trip_id", "count"), telat=("late", "mean"))
    inc = safety.groupby("driver_id")["incident_id"].count()
    drv = drv.join(inc.rename("insiden")).fillna({"insiden": 0})
    drv = drv[drv["n"] >= 40]
    hi = drv[(drv["telat"] >= drv["telat"].quantile(0.9))].sort_values("telat", ascending=False).head(3)
    if len(hi):
        recs.append({
            "kategori": "Sopir", "target": ", ".join(hi.index),
            "judul": f"Pendampingan untuk {len(hi)} sopir dengan tingkat telat tertinggi",
            "alasan": "Tingkat telat " + ", ".join(f"{i}: {v * 100:.0f}%" for i, v in hi["telat"].items())
                      + f" (rata-rata armada {dv['late'].mean() * 100:.0f}%).",
            "tindakan": "Pasangkan dengan rute berisiko rendah sementara, lakukan coaching perencanaan istirahat dan rute.",
            "dampak": "Menurunkan variasi keterlambatan antar-sopir",
            "skor": float(hi["n"].sum() * (hi["telat"].mean() - dv["late"].mean()) / 6)})
    fstat = dv.groupby("facility_id")["detention_min"].agg(["mean", "count"])
    fdet = fstat[fstat["count"] >= 30]["mean"].nlargest(2)
    fname = fac.set_index("facility_id")["facility_name"].to_dict()
    for fid, v in fdet.items():
        recs.append({
            "kategori": "Fasilitas", "target": str(fname.get(fid, fid)),
            "judul": f"Atur slot bongkar di {fname.get(fid, fid)}",
            "alasan": f"Rata-rata waktu tunggu bongkar {v:.0f} menit, tertinggi di jaringan.",
            "tindakan": "Terapkan janji temu (appointment) bongkar dan kirim ETA otomatis ke penerima.",
            "dampak": "Waktu tunggu lebih pendek, truk lebih cepat kembali beroperasi",
            "skor": float(v / 15)})
    # skor prioritas = bobot kategori x (dampak / dampak terbesar dalam kategori) x 100
    bobot = {"Jadwal & rute": 1.0, "Armada & BBM": 0.9, "Harga & margin": 0.85, "Kapasitas": 0.8,
             "Sopir": 0.7, "Fasilitas": 0.6}
    mx = {}
    for rec in recs:
        mx[rec["kategori"]] = max(mx.get(rec["kategori"], 0), rec["skor"])
    for rec in recs:
        rec["skor"] = bobot[rec["kategori"]] * (rec["skor"] / mx[rec["kategori"]] if mx[rec["kategori"]] else 1) * 100
    recs.sort(key=lambda x: -x["skor"])
    for i, rec in enumerate(recs):
        rec["id"] = f"R{i + 1:02d}"
        rec["prioritas"] = "Tinggi" if i < 4 else ("Sedang" if i < 9 else "Rendah")
        rec["skor"] = r(rec["skor"], 1)

    result = {
        "meta": {
            "dataset": "Logistics Operations Database (Kaggle, yogape) — 3-Year Trucking Operations 2022–2024",
            "sumber_url": "https://www.kaggle.com/datasets/yogape/logistics-operations-database",
            "data_contoh": is_sample,
            "dibuat": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
            "periode": {"dari": start.strftime("%Y-%m-%d"), "sampai": end.strftime("%Y-%m-%d")},
            "bulan_kpi": last_m, "bulan_pembanding": prev_m,
            "satuan": "Jarak dikonversi dari mil ke km, berat dari lb ke kg, BBM dari galon ke liter. Uang dalam dolar AS ($) sesuai dataset.",
        },
        "overview": overview, "kpi": kpis, "visualisasi": viz, "monitoring": monitoring,
        "analisis": {"prediksi_telat": delay_model, "peramalan": forecast, "anomali_bbm": mpg_anom,
                     "segmentasi_rute": segments},
        "rekomendasi": recs, "simulator": simulator,
    }
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(result, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"OK -> {out} ({os.path.getsize(out) / 1024:.0f} KB)")
    print("Model telat:", delay_model["metrik"])
    print("Peramalan MAPE:", forecast["mape_uji_pct"], "| anomali BBM:", mpg_anom["jumlah_anomali"])
    print("Rekomendasi:", len(recs))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", default="data/raw")
    ap.add_argument("--out", default="app/public/data/insights.json")
    a = ap.parse_args()
    main(a.raw, a.out)

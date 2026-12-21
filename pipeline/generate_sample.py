"""
Generator DATA CONTOH (simulasi) untuk dashboard Intelligent Logistics.

Tujuan: dashboard bisa dibangun dan diuji sebelum file CSV asli dari Kaggle
(yogape/logistics-operations-database) tersedia. Struktur tabel meniru dataset
tersebut (14 tabel operasional truk, 2022-2024). Nama kolom adalah ASUMSI dan
harus dicek ulang terhadap file asli; build_insights.py punya pemetaan alias
kolom agar mudah disesuaikan.

Sinyal yang sengaja ditanam (supaya analisis punya pola yang bisa ditemukan):
- peluang terlambat naik untuk rute jauh, bulan musim dingin (Des-Feb),
  hari Jumat, muatan Refrigerated, truk tua, dan sopir yang kurang pengalaman;
- konsumsi BBM (MPG) lebih buruk untuk truk tua dan beberapa unit "bermasalah";
- volume muatan tumbuh pelan per tahun dengan pola musiman (puncak Q4).

Jalankan:  python -I pipeline/generate_sample.py --out data/raw
"""
import argparse
import os

import numpy as np
import pandas as pd

SEED = 42

CITIES = [
    ("Chicago", "IL"), ("Dallas", "TX"), ("Atlanta", "GA"), ("Los Angeles", "CA"),
    ("Houston", "TX"), ("Memphis", "TN"), ("Denver", "CO"), ("Phoenix", "AZ"),
    ("Columbus", "OH"), ("Kansas City", "MO"), ("Charlotte", "NC"), ("Seattle", "WA"),
    ("Indianapolis", "IN"), ("Nashville", "TN"), ("Salt Lake City", "UT"), ("Miami", "FL"),
]
COORD = {
    "Chicago": (41.88, -87.63), "Dallas": (32.78, -96.80), "Atlanta": (33.75, -84.39),
    "Los Angeles": (34.05, -118.24), "Houston": (29.76, -95.37), "Memphis": (35.15, -90.05),
    "Denver": (39.74, -104.99), "Phoenix": (33.45, -112.07), "Columbus": (39.96, -83.00),
    "Kansas City": (39.10, -94.58), "Charlotte": (35.23, -80.84), "Seattle": (47.61, -122.33),
    "Indianapolis": (39.77, -86.16), "Nashville": (36.16, -86.78),
    "Salt Lake City": (40.76, -111.89), "Miami": (25.76, -80.19),
}


def haversine_miles(a, b):
    lat1, lon1 = np.radians(COORD[a])
    lat2, lon2 = np.radians(COORD[b])
    d = np.sin((lat2 - lat1) / 2) ** 2 + np.cos(lat1) * np.cos(lat2) * np.sin((lon2 - lon1) / 2) ** 2
    return 3958.8 * 2 * np.arcsin(np.sqrt(d)) * 1.18  # faktor jalan raya


def main(out):
    rng = np.random.default_rng(SEED)
    os.makedirs(out, exist_ok=True)

    # customers
    n_cust = 120
    customers = pd.DataFrame({
        "customer_id": [f"CUST{i:05d}" for i in range(1, n_cust + 1)],
        "customer_name": [f"Pelanggan {i:03d}" for i in range(1, n_cust + 1)],
        "customer_type": rng.choice(["Dedicated", "Contract", "Spot"], n_cust, p=[0.25, 0.45, 0.30]),
        "primary_freight_type": rng.choice(["General", "Retail", "Food", "Industrial", "Automotive"], n_cust),
        "account_status": rng.choice(["Active", "Inactive"], n_cust, p=[0.9, 0.1]),
        "annual_revenue_potential": rng.integers(80_000, 2_500_000, n_cust),
    })

    # facilities
    facilities = pd.DataFrame([
        {"facility_id": f"FAC{i:05d}", "facility_name": f"{c} {t}", "facility_type": t,
         "city": c, "state": s, "latitude": COORD[c][0], "longitude": COORD[c][1],
         "dock_doors": int(rng.integers(8, 60))}
        for i, ((c, s), t) in enumerate(
            zip(CITIES, ["Terminal", "Distribution Center", "Warehouse", "Cross-Dock"] * 4), start=1)
    ])

    # routes: 40 lanes
    pairs = set()
    while len(pairs) < 40:
        a, b = rng.choice(len(CITIES), 2, replace=False)
        pairs.add((int(a), int(b)))
    routes = []
    for i, (a, b) in enumerate(sorted(pairs), start=1):
        (oc, os_), (dc, ds) = CITIES[a], CITIES[b]
        dist = round(float(haversine_miles(oc, dc)), 0)
        routes.append({
            "route_id": f"RTE{i:05d}", "origin_city": oc, "origin_state": os_,
            "destination_city": dc, "destination_state": ds,
            "typical_distance_miles": dist,
            "base_rate_per_mile": round(float(rng.uniform(1.9, 2.9)), 2),
            "fuel_surcharge_rate": round(float(rng.uniform(0.25, 0.45)), 2),
            "typical_transit_days": int(max(1, np.ceil(dist / 550))),
        })
    routes = pd.DataFrame(routes)
    route_risk = rng.normal(0, 0.35, len(routes))  # kondisi lane yang tidak teramati

    # drivers
    n_drv = 150
    hire = pd.to_datetime("2010-01-01") + pd.to_timedelta(rng.integers(0, 365 * 14, n_drv), unit="D")
    drivers = pd.DataFrame({
        "driver_id": [f"DRV{i:05d}" for i in range(1, n_drv + 1)],
        "first_name": [f"Sopir{i:03d}" for i in range(1, n_drv + 1)],
        "last_name": ["-"] * n_drv,
        "hire_date": hire.date,
        "years_experience": rng.integers(1, 30, n_drv),
        "home_terminal": rng.choice([c for c, _ in CITIES[:6]], n_drv),
        "employment_status": rng.choice(["Active", "Terminated"], n_drv, p=[0.92, 0.08]),
        "cdl_class": "A",
    })

    # trucks
    n_trk = 110
    model_year = rng.integers(2012, 2024, n_trk)
    trucks = pd.DataFrame({
        "truck_id": [f"TRK{i:05d}" for i in range(1, n_trk + 1)],
        "unit_number": [f"U{i:04d}" for i in range(1, n_trk + 1)],
        "make": rng.choice(["Freightliner", "Kenworth", "Peterbilt", "Volvo", "International"], n_trk),
        "model_year": model_year,
        "fuel_type": "Diesel",
        "tank_capacity_gallons": rng.choice([150, 200, 250], n_trk),
        "status": rng.choice(["Active", "Maintenance", "Inactive"], n_trk, p=[0.86, 0.09, 0.05]),
        "home_terminal": rng.choice([c for c, _ in CITIES[:6]], n_trk),
    })
    bad_units = set(rng.choice(trucks["truck_id"], 7, replace=False))

    trailers = pd.DataFrame({
        "trailer_id": [f"TRL{i:05d}" for i in range(1, 141)],
        "trailer_type": rng.choice(["Dry Van", "Refrigerated", "Flatbed"], 140, p=[0.6, 0.25, 0.15]),
        "model_year": rng.integers(2010, 2024, 140),
        "status": "Active",
    })

    # loads (volume musiman + tren)
    days = pd.date_range("2022-01-01", "2024-12-31", freq="D")
    base = 10.5
    lam = base * (1 + 0.09 * (days.year - 2022)) * (1 + 0.18 * np.sin((days.dayofyear - 200) / 365 * 2 * np.pi)) \
        * np.where(days.dayofweek >= 5, 0.45, 1.0)
    per_day = rng.poisson(lam)
    load_dates = np.repeat(days.values, per_day)
    n = len(load_dates)
    load_dates = pd.to_datetime(load_dates)
    r_idx = rng.integers(0, len(routes), n)
    ltype = rng.choice(["Dry Van", "Refrigerated", "Flatbed"], n, p=[0.6, 0.25, 0.15])
    weight = np.clip(rng.normal(30000, 9000, n), 4000, 45000).round(0)
    dist = routes["typical_distance_miles"].values[r_idx]
    rate = routes["base_rate_per_mile"].values[r_idx]
    revenue = (dist * rate * rng.uniform(0.9, 1.15, n) + (ltype == "Refrigerated") * 180).round(2)
    loads = pd.DataFrame({
        "load_id": [f"LOAD{i:07d}" for i in range(1, n + 1)],
        "customer_id": rng.choice(customers["customer_id"], n),
        "route_id": routes["route_id"].values[r_idx],
        "load_date": load_dates.date,
        "load_type": ltype,
        "weight_lbs": weight,
        "pieces": rng.integers(1, 30, n),
        "revenue": revenue,
        "fuel_surcharge": (dist * routes["fuel_surcharge_rate"].values[r_idx]).round(2),
        "accessorial_charges": np.where(rng.random(n) < 0.2, rng.integers(50, 400, n), 0),
        "load_status": "Completed",
        "booking_type": rng.choice(["Contract", "Spot", "Dedicated"], n, p=[0.5, 0.3, 0.2]),
    })

    # trips
    drv_idx = rng.integers(0, n_drv, n)
    trk_idx = rng.integers(0, n_trk, n)
    truck_age = (load_dates.year.values - model_year[trk_idx]).clip(0)
    bad = np.isin(trucks["truck_id"].values[trk_idx], list(bad_units))
    mpg = np.clip(rng.normal(6.9, 0.35, n) - 0.06 * truck_age - bad * 1.1
                  - (ltype == "Refrigerated") * 0.4 - weight / 45000 * 0.5, 3.5, 8.5)
    actual_dist = (dist * rng.uniform(0.98, 1.12, n)).round(1)
    fuel_gal = (actual_dist / mpg).round(1)
    trips = pd.DataFrame({
        "trip_id": [f"TRIP{i:07d}" for i in range(1, n + 1)],
        "load_id": loads["load_id"],
        "driver_id": drivers["driver_id"].values[drv_idx],
        "truck_id": trucks["truck_id"].values[trk_idx],
        "trailer_id": rng.choice(trailers["trailer_id"], n),
        "dispatch_date": load_dates.date,
        "actual_distance_miles": actual_dist,
        "actual_duration_hours": (actual_dist / rng.uniform(42, 52, n) + rng.uniform(1, 6, n)).round(1),
        "fuel_gallons_used": fuel_gal,
        "average_mpg": mpg.round(2),
        "idle_time_hours": rng.gamma(2, 1.2, n).round(1),
        "trip_status": "Completed",
    })

    # delivery events: pickup + delivery; keterlambatan dari model logistik tersembunyi
    exp = drivers["years_experience"].values[drv_idx]
    month = load_dates.month.values
    dow = load_dates.dayofweek.values
    logit = (-1.05 + 0.00085 * (dist - 900) + 0.55 * np.isin(month, [12, 1, 2])
             + 0.35 * (dow == 4) + 0.45 * (ltype == "Refrigerated") + 0.05 * truck_age
             - 0.035 * (exp - 12) + route_risk[r_idx] + 0.5 * bad)
    p_late = 1 / (1 + np.exp(-logit))
    late = rng.random(n) < p_late
    transit_days = routes["typical_transit_days"].values[r_idx]
    pick_sched = load_dates + pd.to_timedelta(rng.integers(6, 14, n), unit="h")
    pick_actual = pick_sched + pd.to_timedelta(rng.normal(20, 40, n).round(), unit="m")
    del_sched = pick_sched + pd.to_timedelta(transit_days * 24, unit="h")
    delay_min = np.where(late, rng.gamma(2.0, 140, n) + 30, -rng.uniform(0, 90, n)).round()
    del_actual = del_sched + pd.to_timedelta(delay_min, unit="m")
    org_fac = {c: f for c, f in zip(facilities["city"], facilities["facility_id"])}
    events = []
    eid = 1
    oc = routes["origin_city"].values[r_idx]
    os_ = routes["origin_state"].values[r_idx]
    dc = routes["destination_city"].values[r_idx]
    ds = routes["destination_state"].values[r_idx]
    det = np.where(late, rng.gamma(2, 35, n), rng.gamma(1.2, 18, n)).round()
    for i in range(n):
        events.append((f"EVT{eid:08d}", loads["load_id"].iat[i], trips["trip_id"].iat[i], "Pickup",
                       org_fac[oc[i]], pick_sched[i], pick_actual[i], int(rng.gamma(1.2, 15)),
                       bool(pick_actual[i] <= pick_sched[i] + pd.Timedelta(minutes=30)), oc[i], os_[i]))
        eid += 1
        events.append((f"EVT{eid:08d}", loads["load_id"].iat[i], trips["trip_id"].iat[i], "Delivery",
                       org_fac[dc[i]], del_sched[i], del_actual[i], int(det[i]),
                       bool(not late[i]), dc[i], ds[i]))
        eid += 1
    delivery_events = pd.DataFrame(events, columns=[
        "event_id", "load_id", "trip_id", "event_type", "facility_id", "scheduled_datetime",
        "actual_datetime", "detention_minutes", "on_time_flag", "location_city", "location_state"])

    # fuel purchases (1-3 per trip)
    k = rng.integers(1, 4, n)
    ti = np.repeat(np.arange(n), k)
    price = 3.4 + 0.9 * np.exp(-((load_dates.values[ti] - np.datetime64("2022-06-15")) / np.timedelta64(1, "D") / 200) ** 2) \
        + 0.15 * np.sin(np.arange(len(ti)) / 7000) + rng.normal(0, 0.12, len(ti))
    gal = (fuel_gal[ti] / k[ti]).round(1)
    fuel = pd.DataFrame({
        "fuel_purchase_id": [f"FUEL{i:08d}" for i in range(1, len(ti) + 1)],
        "trip_id": trips["trip_id"].values[ti], "truck_id": trips["truck_id"].values[ti],
        "driver_id": trips["driver_id"].values[ti], "purchase_date": load_dates.date[ti],
        "location_city": oc[ti], "location_state": os_[ti], "gallons": gal,
        "price_per_gallon": price.round(3), "total_cost": (gal * price).round(2),
    })

    # maintenance
    m_n = 2600
    mt = rng.choice(trucks["truck_id"], m_n)
    is_bad = np.isin(mt, list(bad_units))
    maint = pd.DataFrame({
        "maintenance_id": [f"MNT{i:06d}" for i in range(1, m_n + 1)],
        "truck_id": mt,
        "maintenance_date": (pd.to_datetime("2022-01-01") + pd.to_timedelta(rng.integers(0, 1095, m_n), unit="D")).date,
        "maintenance_type": rng.choice(["Preventive", "Repair", "Inspection", "Tire"], m_n, p=[0.45, 0.3, 0.15, 0.1]),
        "labor_hours": rng.gamma(2, 2, m_n).round(1),
        "labor_cost": (rng.gamma(2, 2, m_n) * 95).round(2),
        "parts_cost": (rng.gamma(1.5, 500, m_n) * (1 + is_bad)).round(2),
        "downtime_hours": (rng.gamma(2, 6, m_n) * (1 + is_bad)).round(1),
    })
    maint["total_cost"] = (maint["labor_cost"] + maint["parts_cost"]).round(2)

    # safety incidents
    s_n = 420
    si = rng.integers(0, n, s_n)
    safety = pd.DataFrame({
        "incident_id": [f"INC{i:05d}" for i in range(1, s_n + 1)],
        "trip_id": trips["trip_id"].values[si], "truck_id": trips["truck_id"].values[si],
        "driver_id": trips["driver_id"].values[si], "incident_date": load_dates.date[si],
        "incident_type": rng.choice(["Minor Collision", "Cargo Damage", "Moving Violation", "Equipment Failure"], s_n),
        "location_city": oc[si], "location_state": os_[si],
        "at_fault_flag": rng.random(s_n) < 0.45, "injury_flag": rng.random(s_n) < 0.06,
        "vehicle_damage_cost": rng.gamma(1.5, 1500, s_n).round(2),
        "cargo_damage_cost": rng.gamma(1.2, 900, s_n).round(2),
        "claim_amount": rng.gamma(1.4, 2200, s_n).round(2),
        "preventable_flag": rng.random(s_n) < 0.4,
    })

    tables = {
        "customers": customers, "facilities": facilities, "routes": routes, "drivers": drivers,
        "trucks": trucks, "trailers": trailers, "loads": loads, "trips": trips,
        "delivery_events": delivery_events, "fuel_purchases": fuel,
        "maintenance_records": maint, "safety_incidents": safety,
    }
    for name, df in tables.items():
        df.to_csv(os.path.join(out, f"{name}.csv"), index=False)
        print(f"{name:22s} {len(df):>8,d} baris")
    with open(os.path.join(out, "_SAMPLE_DATA.txt"), "w") as f:
        f.write("Data di folder ini adalah DATA CONTOH hasil simulasi (generate_sample.py), bukan dataset Kaggle asli.\n")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="data/raw")
    main(ap.parse_args().out)

# LEGEND TRAVELS — Full Stack Tourist Vehicle Rental & Booking Platform

**Cuddalore, Tamil Nadu, India** | Contact / WhatsApp: **6380997002**  
*"Your Journey, Our Responsibility."*  
**Live Website (Frontend)**: https://akash07khokho.github.io/legendtravels/

A complete production-ready tourist van, tempo traveller, mini bus, and tourist bus rental ecosystem featuring:

1. **Customer Website** (`frontend/`) — React.js + Vite + Tailwind CSS + Leaflet Interactive Route Map
2. **Backend REST API** (`backend/`) — Python Flask + SQLAlchemy ORM + JWT Auth
3. **Database** (`backend/database/legend_travels.db`) — SQLite (6 tables: `users`, `vehicles`, `bookings`, `pricing_settings`, `admin_users`, `destinations`)
4. **Automatic Road Distance & Fare Calculator** — Google Maps Routes API (when `GOOGLE_MAPS_API_KEY` is configured) with automatic OpenStreetMap Nominatim + OSRM real road-routing fallback (zero fabricated distances!)
5. **Admin Dashboard** — Secure login, KPI overview, full vehicle CRUD + image upload, booking status & final quotation management, global pricing settings
6. **Customer Mobile App** (`mobile/`) — React Native + Expo Router Android application reusing the same backend APIs

---

## Project Structure

```text
legend travels/
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── models.py
│   ├── seed.py
│   ├── requirements.txt
│   ├── database/
│   │   └── legend_travels.db   (auto-created & seeded on first run)
│   ├── uploads/                (admin uploaded vehicle images)
│   ├── routes/                 (auth, vehicles, bookings, distance, destinations, pricing, admin)
│   └── services/               (auth_service, maps_service, pricing_service)
├── frontend/
│   ├── public/images/          (hero-bus.png & vehicle images)
│   └── src/
│       ├── components/         (Navbar, Footer, WhatsAppFloat, LocationInput, RouteMap, BrandLogo)
│       ├── context/            (AuthContext)
│       ├── pages/              (HomePage, VehiclesPage, CalculatorPage, DestinationsPage, BookingPage, AccountPage, AdminPage)
│       └── services/           (api.js, whatsapp.js)
├── mobile/
│   ├── app/
│   │   ├── _layout.js
│   │   └── (tabs)/             (Home, Fare Calculator, Book, Trips, Profile)
│   ├── assets/hero-bus.jpg
│   ├── components/Theme.js
│   └── services/               (api.js, whatsapp.js)
├── .env.example
└── README.md
```

---

## Quick Start

### 1. Backend (Flask + SQLite)

```powershell
cd backend
pip install -r requirements.txt
python app.py
```

The API starts at `http://localhost:5000` and automatically creates & seeds `backend/database/legend_travels.db`.

- **Default Admin Login** (change via `.env` in production):
  - Username: `admin`
  - Password: `Legend@2026`

### 2. Customer Website (React + Vite + Tailwind)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` directly to `http://127.0.0.1:5000`.

To create a production build:

```powershell
npm run build
```

### 3. Mobile Application (React Native + Expo)

```powershell
cd mobile
npm install
npx expo start
```

- Press **`a`** to open on an Android emulator (`API_BASE` defaults to `http://10.0.2.2:5000`).
- On a physical Android phone, set `EXPO_PUBLIC_API_URL=http://<YOUR_PC_LAN_IP>:5000` before starting Expo.

---

## Replacing the Hero Bus Photograph

A clean, unbranded Navy Blue, White & Gold luxury tourist coach hero image is included at:
- `frontend/public/images/hero-bus.png`
- `mobile/assets/hero-bus.jpg`

To use your own tourist bus photograph, simply replace those files (keeping the same filenames) or upload new vehicle photos anytime inside the **Admin Dashboard → Vehicles** tab.

---

## Fare Calculation Formula

- **Default Rate**: `₹16 / km` (configurable per vehicle and globally by Admin)
- **One Way Fare**: `Road Distance × Rate per KM`
- **Round Trip Fare**: `(Road Distance × Round Trip Multiplier [default 2]) × Rate per KM`
- **Separate Charges**: Driver allowance, tolls, parking, and interstate permits are shown separately.
- **No Fake Distances**: If routing services are unreachable or a location cannot be found, the app displays an error and offers a manual booking enquiry.

---

## Key REST API Endpoints

| Method | Endpoint | Auth | Purpose |
| ------ | -------- | ---- | ------- |
| GET | `/api/health` | Public | Server & maps provider health |
| GET | `/api/vehicles` | Public | List/filter fleet |
| POST/PUT/DELETE | `/api/vehicles` | Admin | Manage vehicles |
| POST | `/api/vehicles/upload-image` | Admin | Upload vehicle photo |
| GET | `/api/distance/autocomplete?q=` | Public | Place autocomplete |
| POST | `/api/distance/calculate` | Public | Live road route & fare breakdown |
| GET | `/api/destinations` | Public | Popular South India destinations |
| POST | `/api/bookings` | Public / Customer | Submit booking enquiry |
| GET | `/api/bookings/track/:ref` | Public | Track booking by reference |
| GET | `/api/bookings/my-bookings` | Customer | Customer booking history |
| GET/PUT | `/api/bookings` | Admin | Manage bookings & final quotes |
| GET/PUT | `/api/pricing` | Public / Admin | Pricing settings |
| GET | `/api/admin/dashboard` | Admin | KPIs & revenue summary |
| POST | `/api/auth/register`, `/login` | Public | Customer auth |
| POST | `/api/auth/admin/login` | Public | Admin auth |

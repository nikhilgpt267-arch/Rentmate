# RentMate 🏠

> **Find Your Space. Make It Your Home.**

RentMate is a student-made web application that helps students find affordable PGs, hostels, and rental rooms. Property owners can list and manage their accommodations, and admins can manage locations and platform data — all powered by Firebase.

---

## 🚀 Live Features

### 👨‍🎓 Student
- Browse and search active property listings (by city, type, budget)
- View full property details with photo gallery
- Save properties to Favourites
- Send enquiries directly to property owners
- Track enquiry status (Pending / Contacted / Approved / Rejected)
- Edit personal profile

### 🏢 Property Owner
- Add new property listings with multi-image upload (via Cloudinary)
- Manage, edit, and delete properties
- View and respond to student enquiries
- Dashboard with live stats

### 🛡️ Admin
- Full location CRUD — Add, Edit, Delete cities and areas
- Manage all property listings (activate / deactivate / delete)
- View all registered users
- View all enquiries across the platform
- One-click sample data seeder (locations + properties)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite |
| Routing | React Router v6 |
| Backend / Database | Firebase Firestore |
| Authentication | Firebase Auth (Email & Password) |
| Image Upload | Cloudinary REST API |
| Styling | Vanilla CSS3 (custom) |

---

## 📁 Project Structure

```
RENTMATE-PROJECT/
├── src/
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── Footer.jsx
│   │   ├── ProtectedRoute.jsx
│   │   └── ImageViewerModal.jsx
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── PropertyDetails.jsx
│   │   ├── StudentDashboard.jsx
│   │   ├── OwnerDashboard.jsx
│   │   └── AdminDashboard.jsx
│   ├── services/
│   │   ├── firebase.js
│   │   └── cloudinary.js
│   ├── utils/
│   │   └── seedData.js
│   ├── App.jsx
│   └── main.jsx
├── style.css
├── index.html
├── vite.config.js
└── package.json
```

---

## ⚙️ Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/nikhilgpt267-arch/Rentmate.git
cd Rentmate
```

### 2. Install dependencies
```bash
npm install
```

### 3. Run the development server
```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔥 Firebase Setup

This project uses **Firebase** (`rentmate-c78de`).

The app uses these Firestore collections:
- `users` — Registered user profiles
- `properties` — Property listings
- `locations` — Cities and areas (managed by Admin)
- `enquiries` — Student enquiries to owners

> Make sure your **Firestore Security Rules** allow authenticated reads/writes.

---

## 🌱 Seed Sample Data

1. Register an **Admin** account on `/register`
2. Log in and go to the **Admin Dashboard**
3. Click the **🌱 Seed Sample Data** button
4. 6 locations and 6 sample properties will be added to Firestore automatically

---

## 👤 Account Roles

| Role | Register As | Dashboard |
|------|-------------|-----------|
| Student | Student / Tenant | `/student-dashboard` |
| Owner | Property Owner | `/owner-dashboard` |
| Admin | Admin | `/admin-dashboard` |

---

## 📸 Image Hosting

Property photos are uploaded to **Cloudinary** using an unsigned upload preset (`rentmate_upload`). Image URLs are stored in Firestore inside each property document.

---

## 🏗️ Build for Production

```bash
npm run build
```

Output is generated in the `dist/` folder — ready to deploy on **Vercel**, **Netlify**, or **Firebase Hosting**.

---

## 👨‍💻 Developer

Made with ❤️ by **Nikhil**

---

## 📄 License

This project is built for educational purposes.

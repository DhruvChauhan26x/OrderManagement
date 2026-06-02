# Stop-to-Shop: Production-Ready Inventory & Order Management System

Stop-to-Shop is a containerized full-stack application built for businesses to track products, manage customer databases, and process multi-item orders. It features a modern, responsive React frontend styled with a custom glassmorphic UI, a robust FastAPI backend, and a PostgreSQL database.

---

## 🚀 Key Features

- **Dashboard Panel**: Instantly view metrics for total products, customers, active orders, and live low-stock warnings.
- **Product Catalog Management**: Create, update, view, and delete products. Enforces unique SKUs and non-negative inventory levels.
- **Customer Database**: Register customers with unique email validations.
- **Dynamic Order Processing**: Order processing wizard allowing selection of a customer, addition of multiple product items with custom quantities, and real-time frontend/backend stock validation.
- **Inventory Safety Rules**: Automatically prevents orders if stock is insufficient and decreases inventory on purchase. Returns stock to inventory if an order is cancelled or deleted.
- **Transactional Safety**: Uses nested database transactions so that if a multi-product order fails due to one product's stock issue, the entire operation rolls back safely.

---

## 🛠️ Technology Stack

- **Frontend**: React (Vite, Axios, Lucide React, Custom Glassmorphism CSS)
- **Backend**: Python (FastAPI, SQLAlchemy ORM, Pydantic data validation)
- **Database**: PostgreSQL (v15-alpine)
- **Containerization**: Docker & Docker Compose

---

## 📦 Run Locally with Docker Compose

Ensure you have [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed on your machine.

1. **Clone or navigate** to the project directory:
   ```bash
   cd C:\Users\HP\OneDrive\Documents\Desktop\ordermanagement
   ```

2. **Launch all services** (Database, Backend API, Frontend Web App):
   ```bash
   docker-compose up --build
   ```

3. **Access the Applications**:
   - **Frontend UI**: [http://localhost:3000](http://localhost:3000)
   - **Backend API & Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
   - **PostgreSQL Database**: Port `5432`

---

## 🌍 Production Deployment Guide

Follow these steps to host your system online using free platforms:

### 1. Backend Deployment (Render or Railway)
FastAPI can be deployed easily on **Render** (free tier web services):
1. Create a free account on [Render](https://render.com).
2. Connect your GitHub repository.
3. Select **New** -> **Web Service**.
4. Configure:
   - **Runtime**: `Python`
   - **Build Command**: `pip install -r requirement.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port 8000`
5. Create a PostgreSQL Database on Render (under **New** -> **Database**) and copy the connection string.
6. Under the Web Service **Environment** variables, add:
   - `DATABASE_URL`: Your Render PostgreSQL database URL.
7. Render will automatically run the API and expose a public URL (e.g., `https://stop-to-shop-api.onrender.com`).

---

### 2. Frontend Deployment (Vercel or Netlify)
The static React app (Vite build) can be hosted on **Vercel**:
1. Create a free account on [Vercel](https://vercel.com).
2. Click **Add New** -> **Project** and import your GitHub repository.
3. Edit the project root directory setting to point to the `frontend` folder.
4. Set the Build configurations:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Set Environment Variables:
   - `VITE_API_URL`: The live public URL of your FastAPI backend (e.g. `https://stop-to-shop-api.onrender.com`).
6. Deploy. Vercel will build and serve your app with a public URL (e.g. `https://stop-to-shop.vercel.app`).

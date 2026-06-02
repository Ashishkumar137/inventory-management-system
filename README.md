# InventoryOS — Inventory & Order Management System

A production-ready, fully containerized Inventory & Order Management System built with **FastAPI**, **React**, and **PostgreSQL**, orchestrated with **Docker Compose**.

---

## 🚀 Quick Start (Local via Docker Compose)

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running

### Steps

```bash
# 1. Clone the repository
git clone <YOUR_GITHUB_REPO_URL>
cd inventory-management-system

# 2. Copy and configure environment variables
cp .env.example .env
# Edit .env and set your own POSTGRES_PASSWORD

# 3. Build and start all services
docker compose up --build

# 4. Access the application
# Frontend:  http://localhost:3000
# Backend API Docs:  http://localhost:8000/docs
```

---

## 🏗️ Architecture

```
┌──────────────────────┐     ┌──────────────────────┐     ┌──────────────────────┐
│   React Frontend     │────▶│   FastAPI Backend     │────▶│   PostgreSQL DB      │
│   (Nginx, Port 3000) │     │   (Uvicorn, Port 8000)│     │   (Port 5432)        │
└──────────────────────┘     └──────────────────────┘     └──────────────────────┘
```

## 📦 Tech Stack

| Layer       | Technology              |
|-------------|-------------------------|
| Frontend    | React 18 + Vite         |
| Backend     | Python 3.11 + FastAPI   |
| Database    | PostgreSQL 15           |
| ORM         | SQLAlchemy 2.0          |
| Containers  | Docker + Docker Compose |
| Web Server  | Nginx (frontend)        |

---

## 📁 Project Structure

```
inventory-management-system/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI entry point
│   │   ├── config.py        # Settings via pydantic-settings
│   │   ├── database.py      # DB engine & session
│   │   ├── models.py        # SQLAlchemy ORM models
│   │   ├── schemas.py       # Pydantic v2 schemas
│   │   ├── crud.py          # Business logic & DB operations
│   │   └── routers/
│   │       ├── products.py
│   │       ├── customers.py
│   │       └── orders.py
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── ProductList.jsx
│   │   │   ├── CustomerList.jsx
│   │   │   └── OrderList.jsx
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── hooks.js
│   │   └── index.css
│   ├── nginx.conf
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 🔌 API Reference

### Products
| Method | Endpoint            | Description              |
|--------|---------------------|--------------------------|
| GET    | /products           | List all products        |
| POST   | /products           | Create a product         |
| GET    | /products/{id}      | Get product by ID        |
| PUT    | /products/{id}      | Update a product         |
| DELETE | /products/{id}      | Delete a product         |

### Customers
| Method | Endpoint            | Description              |
|--------|---------------------|--------------------------|
| GET    | /customers          | List all customers       |
| POST   | /customers          | Create a customer        |
| GET    | /customers/{id}     | Get customer by ID       |
| DELETE | /customers/{id}     | Delete a customer        |

### Orders
| Method | Endpoint            | Description              |
|--------|---------------------|--------------------------|
| GET    | /orders             | List all orders          |
| POST   | /orders             | Create an order          |
| GET    | /orders/{id}        | Get order details        |
| DELETE | /orders/{id}        | Cancel an order          |

### Dashboard
| Method | Endpoint   | Description            |
|--------|------------|------------------------|
| GET    | /stats     | Get summary statistics |

---

## ⚙️ Business Rules

- ✅ Product SKU must be unique
- ✅ Customer email must be unique
- ✅ Product quantity cannot be negative
- ✅ Orders cannot be placed if stock is insufficient (HTTP 400)
- ✅ Placing an order automatically reduces product stock
- ✅ Cancelling an order restores product stock
- ✅ Order total is calculated automatically by the backend
- ✅ All transactions use row-level locking to prevent race conditions

---

## 🌐 Deployment

### Backend — Render

1. Create account at [render.com](https://render.com)
2. New → Web Service → connect GitHub repo
3. Settings:
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Add environment variables (DATABASE_URL from your PostgreSQL addon)

### Frontend — Vercel

1. Create account at [vercel.com](https://vercel.com)
2. Import GitHub repo → set **Root Directory** to `frontend`
3. Framework: Vite (auto-detected)
4. Add environment variable: `VITE_API_URL=<your-render-backend-url>`

### Docker Hub

```bash
# Build and tag the backend image
docker build -t <your-dockerhub-username>/inventory-backend:latest ./backend

# Push to Docker Hub
docker push <your-dockerhub-username>/inventory-backend:latest
```

---

## 📄 License

MIT

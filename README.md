# DentLinkAI 🦷
### Dental Practice & Laboratory Management Platform

DentLinkAI is a full-stack web application designed to connect dentists and dental laboratories through a centralized digital platform.

It simplifies dental practice workflows, laboratory collaboration, material management, order tracking, subscriptions, and invoice management.

**Live Demo:** https://65.0.179.50

**GitHub Repository:** https://github.com/avadhutpise80/DentLinkAI

---
## 📸 Application Screenshots

### Application Interface

![Screenshot 01](docs/screenshots/screenshot-01.png)
![Screenshot 02](docs/screenshots/screenshot-02.png)
![Screenshot 03](docs/screenshots/screenshot-03.png)
![Screenshot 04](docs/screenshots/screenshot-04.png)
![Screenshot 05](docs/screenshots/screenshot-05.png)
![Screenshot 06](docs/screenshots/screenshot-06.png)
![Screenshot 07](docs/screenshots/screenshot-07.png)
![Screenshot 08](docs/screenshots/screenshot-08.png)
![Screenshot 09](docs/screenshots/screenshot-09.png)
![Screenshot 10](docs/screenshots/screenshot-10.png)
![Screenshot 11](docs/screenshots/screenshot-11.png)
![Screenshot 12](docs/screenshots/screenshot-12.png)

## 🚀 Key Features

### Authentication & User Management
- JWT-based authentication.
- Role-based access control.
- Separate Admin, Dentist, and Lab accounts.
- User registration, login, and profile management.

### Dentist Features
- Dentist dashboard.
- Patient management.
- Discover and connect with dental laboratories.
- Browse dental materials and pricing.
- Create and manage laboratory orders.
- Track order status.
- Communicate with assigned laboratories.
- Generate and print invoices.

### Dental Laboratory Features
- Laboratory dashboard.
- Manage dental materials.
- Configure material pricing.
- Manage incoming orders.
- Update order status.
- Communicate with assigned dentists.

### Admin Features
- Admin dashboard.
- Manage users and account roles.
- Manage subscription plans.
- Monitor subscriptions and platform activity.

### Subscription & Payments
- Free, Basic, Pro, and Premium subscription plans.
- Subscription management.
- Razorpay payment gateway integration.
- Test Mode checkout and payment verification.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 7, JavaScript |
| Backend | Python, Django, Django REST Framework |
| Authentication | JWT |
| Database | PostgreSQL |
| Payments | Razorpay |
| Deployment | Docker, Docker Compose |
| Web Server | Nginx, Gunicorn |
| Cloud Infrastructure | AWS EC2, AWS RDS |
| Version Control | Git, GitHub |

---

## 🏗️ System Architecture

```text
              Users
        Dentist / Lab / Admin
                  |
                  v
          React Frontend
               |
               v
          Nginx Web Server
               |
               v
        Django REST API
          (Gunicorn)
               |
               v
          PostgreSQL
           (AWS RDS)

       External Integration
               |
        Razorpay Test Mode
```

### Deployment Architecture
- React frontend served through Nginx.
- Django REST API served through Gunicorn.
- Docker containers for application services.
- AWS EC2 for application hosting.
- AWS RDS for PostgreSQL database hosting.
- HTTPS configured using Let's Encrypt IP-based certificates.

---

## 📂 Project Structure

```text
DentLinkAI/
│
├── backend/
│   ├── accounts/
│   ├── patients/
│   ├── materials/
│   ├── orders/
│   ├── subscriptions/
│   ├── billing/
│   ├── config/
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml
├── .gitignore
├── .env.example
└── README.md
```

---

## ⚙️ Local Installation

### Prerequisites
- Python 3.12+
- Node.js 22+
- PostgreSQL
- Git

### 1. Clone Repository

```bash
git clone https://github.com/avadhutpise80/DentLinkAI.git
cd DentLinkAI
```

### 2. Backend Setup

```bash
cd backend

python -m venv venv
```

Activate the environment.

Windows:

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the environment variables using the provided `.env.example` template.

Create a PostgreSQL database and configure its credentials.

Run migrations:

```bash
python manage.py migrate
```

Create an administrator:

```bash
python manage.py createsuperuser
```

Start the backend:

```bash
python manage.py runserver
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Configure `frontend/.env` using `frontend/.env.example`.

Set the local API URL:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

Start the frontend:

```bash
npm run dev
```

---

## 🐳 Docker Deployment

The project includes Dockerfiles for both frontend and backend.

Start the application:

```bash
docker compose up -d --build
```

Check running containers:

```bash
docker compose ps
```

View logs:

```bash
docker compose logs -f
```

Stop containers:

```bash
docker compose down
```

Production deployment uses AWS EC2 and AWS RDS.

---

## 💳 Payment Integration

DentLinkAI integrates Razorpay for subscription payments.

Implemented payment workflow:
- Create subscription payment orders.
- Process Razorpay checkout.
- Verify payment signatures.
- Activate subscriptions after successful payment.
- Handle payment status verification.

**Current payment environment:** Razorpay Test Mode. Real payment activation and merchant production approval are pending.

---

## 🔐 Security

- Environment variables used for sensitive configuration.
- `.env` files excluded from Git.
- AWS private keys excluded from Git.
- JWT authentication.
- Role-based API permissions.
- Private Dentist/Lab order communication.
- HTTPS configured for the deployed website.

Never publish database credentials, API secrets, private keys, or production environment files.

---

## 🌐 Live Deployment

**Website:** https://65.0.179.50

**Admin Panel:** https://65.0.179.50/admin/

Infrastructure:
- AWS EC2
- AWS RDS PostgreSQL
- Docker
- Nginx
- Gunicorn
- Let's Encrypt HTTPS

Note: The website currently uses an IP-based HTTPS certificate rather than a custom domain. Production email and live payment activation remain pending.

---

## 🔮 Future Enhancements

- AI-powered dental workflow assistance.
- Automated email notifications.
- Production payment activation.
- Advanced analytics and reporting.
- Custom domain and enhanced production infrastructure.

AI functionality is planned for a future phase and is not currently implemented.

---

## 👨‍💻 Developer

**Avadhut Pise**

MCA | Full-Stack Python Developer

GitHub: https://github.com/avadhutpise80

---

## 📄 License

Add a license before permitting reuse or redistribution of this project.

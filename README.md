# DentLinkAI

React + Vite frontend and Django REST Framework + PostgreSQL backend.

## Included
- JWT authentication and Dentist/Lab/Admin roles
- Dentist and Lab dashboards
- Patient management, lab discovery, materials and lab pricing
- Dental lab order workflow and order status tracking
- Required cancellation reason in the order API
- Private Dentist/Lab order messaging
- Invoice generation for delivered orders and print-to-PDF
- Editable Dentist/Lab account profile
- Subscription plans and admin management

## Project structure
- `backend/` Django REST API
- `frontend/` React/Vite UI

## Local setup

### Backend
1. Create and activate a Python virtual environment.
2. Run `pip install -r requirements.txt` from `backend/`.
3. Copy `.env.example` to `.env` and fill in your local PostgreSQL credentials. Never commit `.env`.
4. Create the PostgreSQL database named in `DB_NAME`.
5. Run `python manage.py migrate`.
6. Run `python manage.py createsuperuser` if an admin account is needed.
7. Run `python manage.py runserver`.

### Frontend
1. Copy `frontend/.env.example` to `frontend/.env`.
2. Set `VITE_API_BASE_URL=http://127.0.0.1:8000/api`.
3. Run `npm install` then `npm run dev` from `frontend/`.

## Important notes
- Invoice generation is available for delivered orders. The invoice page uses the browser print dialog; choose **Save as PDF**.
- Payment status changes are restricted to Admin by the existing backend API.
- Order chat is available only to the Dentist and Lab assigned to that order.
- The project is a local-development submission build, not a production deployment. Before production, set `DEBUG=False`, configure secure hosts/HTTPS, rotate secrets, configure production email/storage, and run the full test suite.
- Existing database data is not included. Use your own PostgreSQL database and `.env` values.

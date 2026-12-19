
from datetime import timedelta
from decimal import Decimal

from django.utils import timezone

from rest_framework.test import APITestCase

from accounts.models import User
from patients.models import Patient
from orders.models import Order
from billing.models import Invoice


class BillingAPITestCase(APITestCase):

    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin@test.com",
            password="StrongPass123!@#",
            name="Admin",
            role=User.Role.ADMIN,
            is_staff=True,
            is_superuser=True,
        )

        self.dentist = User.objects.create_user(
            email="dentist@test.com",
            password="StrongPass123!@#",
            name="Dentist",
            role=User.Role.DENTIST,
        )

        self.lab = User.objects.create_user(
            email="lab@test.com",
            password="StrongPass123!@#",
            name="Lab",
            role=User.Role.LAB,
        )

        self.other_dentist = User.objects.create_user(
            email="otherdentist@test.com",
            password="StrongPass123!@#",
            name="Other Dentist",
            role=User.Role.DENTIST,
        )

        # Create patient for the dentist
        self.patient = Patient.objects.create(
            dentist=self.dentist,
            name="Test Patient",
            age=30,
            gender="Male",
            mobile="9876543210",
        )

        # Create delivered order
        self.order = Order.objects.create(
            dentist=self.dentist,
            lab=self.lab,
            patient=self.patient,
            status=Order.Status.DELIVERED,
            total_amount=Decimal("5000.00"),
            expected_delivery=timezone.localdate() + timedelta(days=5),
        )

        # Create pending order
        self.pending_order = Order.objects.create(
            dentist=self.dentist,
            lab=self.lab,
            patient=self.patient,
            status=Order.Status.PENDING,
            total_amount=Decimal("2000.00"),
            expected_delivery=timezone.localdate() + timedelta(days=5),
        )

        self.invoice_url = f"/api/billing/{self.order.id}/"
        self.pending_invoice_url = f"/api/billing/{self.pending_order.id}/"
        self.admin_invoices_url = "/api/billing/admin/all/"
        self.admin_summary_url = "/api/billing/admin/summary/"

    # INVOICE GENERATION AND ACCESS

    def test_dentist_can_view_delivered_order_invoice(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.invoice_url)

        self.assertEqual(response.status_code, 200)
        self.assertTrue(
            Invoice.objects.filter(order=self.order).exists()
        )

    def test_lab_can_view_assigned_order_invoice(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.get(self.invoice_url)

        self.assertEqual(response.status_code, 200)

    def test_unrelated_dentist_cannot_view_invoice(self):
        self.client.force_authenticate(user=self.other_dentist)

        response = self.client.get(self.invoice_url)

        self.assertEqual(response.status_code, 404)

    def test_unauthenticated_user_cannot_view_invoice(self):
        response = self.client.get(self.invoice_url)

        self.assertEqual(response.status_code, 401)

    def test_invoice_not_generated_for_undelivered_order(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.pending_invoice_url)

        self.assertEqual(response.status_code, 400)
        self.assertFalse(
            Invoice.objects.filter(order=self.pending_order).exists()
        )

    def test_invoice_is_not_duplicated(self):
        self.client.force_authenticate(user=self.dentist)

        first_response = self.client.get(self.invoice_url)
        second_response = self.client.get(self.invoice_url)

        self.assertEqual(first_response.status_code, 200)
        self.assertEqual(second_response.status_code, 200)
        self.assertEqual(
            Invoice.objects.filter(order=self.order).count(),
            1,
        )

    # ADMIN INVOICE LIST

    def test_admin_can_list_all_invoices(self):
        Invoice.objects.create(
            order=self.order,
            invoice_number=f"INV-{self.order.id:05d}",
            total_amount=self.order.total_amount,
            status=Invoice.Status.PENDING,
        )

        self.client.force_authenticate(user=self.admin)

        response = self.client.get(self.admin_invoices_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_non_admin_cannot_list_all_invoices(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.admin_invoices_url)

        self.assertEqual(response.status_code, 403)

    # ADMIN INVOICE STATUS

    def test_admin_can_mark_invoice_as_paid(self):
        invoice = Invoice.objects.create(
            order=self.order,
            invoice_number=f"INV-{self.order.id:05d}",
            total_amount=self.order.total_amount,
            status=Invoice.Status.PENDING,
        )

        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f"/api/billing/{invoice.id}/status/",
            {"status": Invoice.Status.PAID},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        invoice.refresh_from_db()
        self.assertEqual(invoice.status, Invoice.Status.PAID)

    def test_admin_cannot_set_invalid_invoice_status(self):
        invoice = Invoice.objects.create(
            order=self.order,
            invoice_number=f"INV-{self.order.id:05d}",
            total_amount=self.order.total_amount,
            status=Invoice.Status.PENDING,
        )

        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            f"/api/billing/{invoice.id}/status/",
            {"status": "INVALID"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_non_admin_cannot_update_invoice_status(self):
        invoice = Invoice.objects.create(
            order=self.order,
            invoice_number=f"INV-{self.order.id:05d}",
            total_amount=self.order.total_amount,
            status=Invoice.Status.PENDING,
        )

        self.client.force_authenticate(user=self.dentist)

        response = self.client.patch(
            f"/api/billing/{invoice.id}/status/",
            {"status": Invoice.Status.PAID},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_gets_404_for_nonexistent_invoice_status_update(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            "/api/billing/99999/status/",
            {"status": Invoice.Status.PAID},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    # ADMIN INVOICE SUMMARY

    def test_admin_can_view_invoice_summary(self):
        Invoice.objects.create(
            order=self.order,
            invoice_number=f"INV-{self.order.id:05d}",
            total_amount=Decimal("5000.00"),
            status=Invoice.Status.PAID,
        )

        self.client.force_authenticate(user=self.admin)

        response = self.client.get(self.admin_summary_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_invoices"], 1)
        self.assertEqual(response.data["paid_invoices"], 1)
        self.assertEqual(response.data["pending_invoices"], 0)
        self.assertEqual(
            Decimal(str(response.data["total_revenue"])),
            Decimal("5000.00"),
        )

    def test_non_admin_cannot_view_invoice_summary(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.admin_summary_url)

        self.assertEqual(response.status_code, 403)

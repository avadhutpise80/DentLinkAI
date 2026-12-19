
from datetime import timedelta

from django.urls import reverse
from django.utils import timezone

from rest_framework.test import APITestCase

from accounts.models import User
from patients.models import Patient
from materials.models import Material, LabMaterialPrice
from subscriptions.models import SubscriptionPlan, UserSubscription
from notifications.models import Notification
from .models import Order, OrderMessage


class OrdersAPITestCase(APITestCase):

    def setUp(self):
        self.password = "StrongPass123!@#"
        today = timezone.localdate()

        self.dentist = User.objects.create_user(
            email="dentist@test.com",
            password=self.password,
            name="Test Dentist",
            role=User.Role.DENTIST,
        )

        self.lab = User.objects.create_user(
            email="lab@test.com",
            password=self.password,
            name="Test Lab",
            role=User.Role.LAB,
        )

        self.other_dentist = User.objects.create_user(
            email="otherdentist@test.com",
            password=self.password,
            name="Other Dentist",
            role=User.Role.DENTIST,
        )

        self.other_lab = User.objects.create_user(
            email="otherlab@test.com",
            password=self.password,
            name="Other Lab",
            role=User.Role.LAB,
        )

        self.plan = SubscriptionPlan.objects.create(
            name="Test Plan",
            price="999.00",
            order_limit=10,
            duration_days=30,
            is_active=True,
        )

        for user in [self.dentist, self.lab]:
            UserSubscription.objects.create(
                user=user,
                plan=self.plan,
                start_date=today,
                end_date=today + timedelta(days=30),
                is_active=True,
            )

        self.patient = Patient.objects.create(
            dentist=self.dentist,
            name="Rahul Sharma",
            age=30,
            gender="Male",
            mobile="9876543210",
        )

        self.material = Material.objects.create(
            lab=self.lab,
            name="Zirconia",
            is_active=True,
        )

        LabMaterialPrice.objects.create(
            lab=self.lab,
            material=self.material,
            price="5000.00",
        )

        self.order_url = reverse("order-list-create")
        self.lab_orders_url = reverse("lab-order-list")

    def create_order(self, dentist=None, lab=None, status="PENDING"):
        return Order.objects.create(
            dentist=dentist or self.dentist,
            lab=lab or self.lab,
            patient=self.patient,
            status=status,
            total_amount="5000.00",
        )

    def order_payload(self):
        return {
            "patient": self.patient.id,
            "lab": self.lab.id,
            "note": "Please complete the crown.",
            "items": [
                {
                    "material": self.material.id,
                    "tooth_number": "16",
                    "quantity": 2,
                }
            ],
        }

    def test_dentist_can_create_order(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.post(
            self.order_url,
            self.order_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        order = Order.objects.get(id=response.data["id"])

        self.assertEqual(order.dentist, self.dentist)
        self.assertEqual(order.lab, self.lab)
        self.assertEqual(str(order.total_amount), "10000.00")
        self.assertEqual(order.items.count(), 1)

    def test_order_creation_sends_lab_notification(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.post(
            self.order_url,
            self.order_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            Notification.objects.filter(
                recipient=self.lab,
                notification_type=Notification.Type.NEW_ORDER,
            ).exists()
        )

    def test_lab_cannot_create_order(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.post(
            self.order_url,
            self.order_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_dentist_cannot_create_order_without_subscription(self):
        UserSubscription.objects.filter(
            user=self.dentist
        ).delete()

        self.client.force_authenticate(user=self.dentist)

        response = self.client.post(
            self.order_url,
            self.order_payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(Order.objects.count(), 0)

    def test_order_creation_rejects_other_dentist_patient(self):
        other_patient = Patient.objects.create(
            dentist=self.other_dentist,
            name="Other Patient",
            age=25,
            gender="Female",
            mobile="9876543211",
        )

        self.client.force_authenticate(user=self.dentist)

        payload = self.order_payload()
        payload["patient"] = other_patient.id

        response = self.client.post(
            self.order_url,
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    def test_order_creation_rejects_material_from_another_lab(self):
        other_material = Material.objects.create(
            lab=self.other_lab,
            name="Other Material",
        )

        self.client.force_authenticate(user=self.dentist)

        payload = self.order_payload()
        payload["items"][0]["material"] = other_material.id

        response = self.client.post(
            self.order_url,
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_order_creation_rejects_missing_material_price(self):
        material = Material.objects.create(
            lab=self.lab,
            name="Unpriced Material",
        )

        self.client.force_authenticate(user=self.dentist)

        payload = self.order_payload()
        payload["items"][0]["material"] = material.id

        response = self.client.post(
            self.order_url,
            payload,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_dentist_can_list_own_orders(self):
        self.create_order()

        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.order_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_lab_can_list_own_orders(self):
        self.create_order()

        self.client.force_authenticate(user=self.lab)

        response = self.client.get(self.lab_orders_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_other_lab_cannot_view_order(self):
        order = self.create_order()

        self.client.force_authenticate(user=self.other_lab)

        url = reverse(
            "lab-order-status",
            kwargs={"pk": order.id},
        )

        response = self.client.patch(
            url,
            {"status": "CANCELLED", "cancellation_reason": "Test"},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    def test_dentist_can_cancel_pending_order(self):
        order = self.create_order()

        self.client.force_authenticate(user=self.dentist)

        url = reverse(
            "dentist-order-cancel",
            kwargs={"pk": order.id},
        )

        response = self.client.patch(
            url,
            {"cancellation_reason": "Patient changed decision"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.CANCELLED)

    def test_lab_can_accept_pending_order(self):
        order = self.create_order()

        self.client.force_authenticate(user=self.lab)

        url = reverse(
            "lab-order-status",
            kwargs={"pk": order.id},
        )

        expected_date = (
            timezone.localdate() + timedelta(days=7)
        )

        response = self.client.patch(
            url,
            {
                "status": "ACCEPTED",
                "expected_delivery": str(expected_date),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        order.refresh_from_db()
        self.assertEqual(order.status, Order.Status.ACCEPTED)

    def test_lab_cannot_accept_order_without_subscription(self):
        UserSubscription.objects.filter(
            user=self.lab
        ).delete()

        order = self.create_order()

        self.client.force_authenticate(user=self.lab)

        url = reverse(
            "lab-order-status",
            kwargs={"pk": order.id},
        )

        response = self.client.patch(
            url,
            {
                "status": "ACCEPTED",
                "expected_delivery": str(
                    timezone.localdate() + timedelta(days=7)
                ),
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_invalid_order_status_transition_is_rejected(self):
        order = self.create_order()

        self.client.force_authenticate(user=self.lab)

        url = reverse(
            "lab-order-status",
            kwargs={"pk": order.id},
        )

        response = self.client.patch(
            url,
            {"status": "DELIVERED"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_dentist_and_lab_can_exchange_messages(self):
        order = self.create_order()

        self.client.force_authenticate(user=self.dentist)

        url = reverse(
            "order-messages",
            kwargs={"pk": order.id},
        )

        response = self.client.post(
            url,
            {"message": "Please confirm the order."},
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            OrderMessage.objects.filter(
                order=order,
                sender=self.dentist,
            ).exists()
        )

        self.assertTrue(
            Notification.objects.filter(
                recipient=self.lab,
                notification_type=Notification.Type.NEW_MESSAGE,
            ).exists()
        )

    def test_unrelated_user_cannot_access_order_messages(self):
        order = self.create_order()

        self.client.force_authenticate(user=self.other_dentist)

        url = reverse(
            "order-messages",
            kwargs={"pk": order.id},
        )

        response = self.client.get(url)

        self.assertEqual(response.status_code, 404)

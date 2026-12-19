
from datetime import timedelta

from django.utils import timezone

from rest_framework.test import APITestCase

from accounts.models import User
from patients.models import Patient
from orders.models import Order
from notifications.models import Notification


class NotificationAPITestCase(APITestCase):

    def setUp(self):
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

        self.patient = Patient.objects.create(
            dentist=self.dentist,
            name="Test Patient",
            age=30,
            gender="Male",
            mobile="9876543210",
        )

        self.order = Order.objects.create(
            dentist=self.dentist,
            lab=self.lab,
            patient=self.patient,
            status=Order.Status.PENDING,
            total_amount="2000.00",
            expected_delivery=timezone.localdate() + timedelta(days=5),
        )

        self.notifications_url = "/api/notifications/"
        self.unread_count_url = "/api/notifications/unread-count/"
        self.mark_all_read_url = "/api/notifications/mark-all-read/"

        self.notification = Notification.objects.create(
            recipient=self.dentist,
            order=self.order,
            title="New Order",
            message="A new order has been created.",
            notification_type=Notification.Type.NEW_ORDER,
        )

        self.read_notification = Notification.objects.create(
            recipient=self.dentist,
            order=self.order,
            title="Order Update",
            message="Your order has been updated.",
            notification_type=Notification.Type.ORDER_UPDATE,
            is_read=True,
        )

        self.other_user_notification = Notification.objects.create(
            recipient=self.other_dentist,
            order=None,
            title="Private Notification",
            message="This belongs to another user.",
            notification_type=Notification.Type.NEW_MESSAGE,
        )

    # NOTIFICATION LIST

    def test_authenticated_user_can_list_notifications(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.notifications_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)

    def test_user_cannot_see_other_users_notifications(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.notifications_url)

        notification_ids = [
            item["id"] for item in response.data
        ]

        self.assertIn(self.notification.id, notification_ids)
        self.assertNotIn(
            self.other_user_notification.id,
            notification_ids,
        )

    def test_unauthenticated_user_cannot_list_notifications(self):
        response = self.client.get(self.notifications_url)

        self.assertEqual(response.status_code, 401)

    # UNREAD NOTIFICATION COUNT

    def test_user_can_get_unread_notification_count(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.unread_count_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["unread_count"], 1)

    def test_unread_count_does_not_include_other_users_notifications(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.unread_count_url)

        self.assertEqual(response.data["unread_count"], 1)

    def test_unauthenticated_user_cannot_get_unread_count(self):
        response = self.client.get(self.unread_count_url)

        self.assertEqual(response.status_code, 401)

    # MARK ONE NOTIFICATION AS READ

    def test_user_can_mark_own_notification_as_read(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.patch(
            f"/api/notifications/{self.notification.id}/read/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.notification.refresh_from_db()
        self.assertTrue(self.notification.is_read)

    def test_user_cannot_mark_other_users_notification_as_read(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.patch(
            f"/api/notifications/{self.other_user_notification.id}/read/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    def test_marking_nonexistent_notification_returns_404(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.patch(
            "/api/notifications/99999/read/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    def test_unauthenticated_user_cannot_mark_notification_as_read(self):
        response = self.client.patch(
            f"/api/notifications/{self.notification.id}/read/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 401)

    # MARK ALL NOTIFICATIONS AS READ

    def test_user_can_mark_all_own_notifications_as_read(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.patch(
            self.mark_all_read_url,
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["updated_count"], 1)

        self.notification.refresh_from_db()
        self.read_notification.refresh_from_db()

        self.assertTrue(self.notification.is_read)
        self.assertTrue(self.read_notification.is_read)

    def test_mark_all_read_does_not_update_other_users_notifications(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.patch(
            self.mark_all_read_url,
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.other_user_notification.refresh_from_db()

        self.assertFalse(self.other_user_notification.is_read)

    def test_mark_all_read_when_no_unread_notifications(self):
        self.client.force_authenticate(user=self.other_dentist)

        response = self.client.patch(
            self.mark_all_read_url,
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["updated_count"], 1)

    def test_unauthenticated_user_cannot_mark_all_read(self):
        response = self.client.patch(
            self.mark_all_read_url,
            {},
            format="json",
        )

        self.assertEqual(response.status_code, 401)

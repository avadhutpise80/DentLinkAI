
from datetime import timedelta

from django.utils import timezone

from rest_framework.test import APITestCase

from accounts.models import User
from .models import SubscriptionPlan, UserSubscription


class SubscriptionAPITestCase(APITestCase):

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

        self.plan = SubscriptionPlan.objects.create(
            name="Basic",
            price="999.00",
            order_limit=10,
            duration_days=30,
            is_active=True,
        )

        self.free_plan = SubscriptionPlan.objects.create(
            name="Free",
            price="0.00",
            order_limit=2,
            duration_days=30,
            is_active=True,
        )

        self.plans_url = "/api/subscriptions/plans/"
        self.my_subscription_url = "/api/subscriptions/my/"
        self.assign_url = "/api/subscriptions/assign/"
        self.admin_plans_url = "/api/subscriptions/admin/plans/"
        self.admin_subscriptions_url = "/api/subscriptions/admin/all/"

    def test_authenticated_user_can_view_plans(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.plans_url)

        self.assertEqual(response.status_code, 200)

    def test_unauthenticated_user_cannot_view_plans(self):
        response = self.client.get(self.plans_url)

        self.assertEqual(response.status_code, 401)

    def test_dentist_can_view_own_subscription(self):
        today = timezone.localdate()

        subscription = UserSubscription.objects.create(
            user=self.dentist,
            plan=self.plan,
            start_date=today,
            end_date=today + timedelta(days=30),
            is_active=True,
        )

        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.my_subscription_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["id"], subscription.id)

    def test_user_without_subscription_gets_not_found(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.my_subscription_url)

        self.assertEqual(response.status_code, 404)

    def test_admin_can_assign_subscription(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.assign_url,
            {
                "user_id": self.dentist.id,
                "plan_id": self.plan.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            UserSubscription.objects.filter(
                user=self.dentist,
                plan=self.plan,
            ).exists()
        )

    def test_dentist_cannot_assign_subscription(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.post(
            self.assign_url,
            {
                "user_id": self.lab.id,
                "plan_id": self.plan.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_can_create_free_plan(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.admin_plans_url,
            {
                "name": "Starter",
                "price": "0.00",
                "order_limit": 2,
                "duration_days": 30,
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

    def test_admin_cannot_create_negative_price_plan(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.admin_plans_url,
            {
                "name": "Invalid",
                "price": "-100.00",
                "order_limit": 2,
                "duration_days": 30,
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_admin_cannot_create_plan_with_zero_order_limit(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.admin_plans_url,
            {
                "name": "Invalid",
                "price": "100.00",
                "order_limit": 0,
                "duration_days": 30,
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_admin_can_list_all_subscriptions(self):
        today = timezone.localdate()

        UserSubscription.objects.create(
            user=self.dentist,
            plan=self.plan,
            start_date=today,
            end_date=today + timedelta(days=30),
            is_active=True,
        )

        self.client.force_authenticate(user=self.admin)

        response = self.client.get(self.admin_subscriptions_url)

        self.assertEqual(response.status_code, 200)

    def test_dentist_cannot_list_all_subscriptions(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.admin_subscriptions_url)

        self.assertEqual(response.status_code, 403)

    def test_admin_can_assign_subscription_to_lab(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            self.assign_url,
            {
                "user_id": self.lab.id,
                "plan_id": self.plan.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        self.assertTrue(
            UserSubscription.objects.filter(
                user=self.lab
            ).exists()
        )

    def test_expired_subscription_is_not_returned_as_active(self):
        today = timezone.localdate()

        UserSubscription.objects.create(
            user=self.dentist,
            plan=self.plan,
            start_date=today - timedelta(days=60),
            end_date=today - timedelta(days=1),
            is_active=True,
        )

        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.my_subscription_url)

        self.assertEqual(response.status_code, 404)

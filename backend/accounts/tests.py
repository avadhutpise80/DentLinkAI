
from django.urls import reverse

from rest_framework.test import APITestCase

from .models import User, DentistProfile, LabProfile


class AccountsAPITestCase(APITestCase):

    def setUp(self):
        self.register_url = reverse("register")
        self.login_url = reverse("login")
        self.profile_url = reverse("profile")
        self.admin_users_url = reverse("admin-users")
        self.admin_dashboard_url = reverse("admin-dashboard")

        self.password = "StrongPass123!@#"

        self.admin = User.objects.create_user(
            email="admin@test.com",
            password=self.password,
            name="Test Admin",
            role=User.Role.ADMIN,
            is_staff=True,
            is_superuser=True,
        )

        self.dentist = User.objects.create_user(
            email="dentist@test.com",
            password=self.password,
            name="Test Dentist",
            role=User.Role.DENTIST,
        )

        DentistProfile.objects.create(
            user=self.dentist,
            clinic_name="Test Dental Clinic",
        )

        self.lab = User.objects.create_user(
            email="lab@test.com",
            password=self.password,
            name="Test Lab",
            role=User.Role.LAB,
        )

        LabProfile.objects.create(
            user=self.lab,
            lab_name="Test Dental Lab",
        )

    # REGISTRATION TESTS

    def test_dentist_registration_success(self):
        response = self.client.post(
            self.register_url,
            {
                "email": "newdentist@test.com",
                "password": self.password,
                "name": "New Dentist",
                "role": "DENTIST",
                "clinic_name": "New Clinic",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            User.objects.filter(email="newdentist@test.com").exists()
        )
        self.assertTrue(
            DentistProfile.objects.filter(
                user__email="newdentist@test.com"
            ).exists()
        )

    def test_lab_registration_success(self):
        response = self.client.post(
            self.register_url,
            {
                "email": "newlab@test.com",
                "password": self.password,
                "name": "New Lab",
                "role": "LAB",
                "lab_name": "New Dental Lab",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            LabProfile.objects.filter(
                user__email="newlab@test.com"
            ).exists()
        )

    def test_admin_registration_rejected(self):
        response = self.client.post(
            self.register_url,
            {
                "email": "newadmin@test.com",
                "password": self.password,
                "name": "New Admin",
                "role": "ADMIN",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(
            User.objects.filter(email="newadmin@test.com").exists()
        )

    def test_dentist_registration_requires_clinic_name(self):
        response = self.client.post(
            self.register_url,
            {
                "email": "missingclinic@test.com",
                "password": self.password,
                "name": "Dentist",
                "role": "DENTIST",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_lab_registration_requires_lab_name(self):
        response = self.client.post(
            self.register_url,
            {
                "email": "missinglab@test.com",
                "password": self.password,
                "name": "Lab",
                "role": "LAB",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    # LOGIN TESTS

    def test_login_success(self):
        response = self.client.post(
            self.login_url,
            {
                "email": self.dentist.email,
                "password": self.password,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(
            response.data["user"]["role"],
            "DENTIST",
        )

    def test_login_invalid_password(self):
        response = self.client.post(
            self.login_url,
            {
                "email": self.dentist.email,
                "password": "WrongPassword123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_login_inactive_user_rejected(self):
        self.dentist.is_active = False
        self.dentist.save()

        response = self.client.post(
            self.login_url,
            {
                "email": self.dentist.email,
                "password": self.password,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    # PROFILE TESTS

    def test_dentist_can_access_profile(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.profile_url)

        self.assertEqual(response.status_code, 200)

    def test_lab_cannot_access_dentist_profile(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.get(self.profile_url)

        self.assertEqual(response.status_code, 403)

    # ADMIN TESTS

    def test_admin_can_list_users(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get(self.admin_users_url)

        self.assertEqual(response.status_code, 200)
        self.assertGreaterEqual(len(response.data), 3)

    def test_dentist_cannot_list_users(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.admin_users_url)

        self.assertEqual(response.status_code, 403)

    def test_admin_can_activate_user(self):
        self.dentist.is_active = False
        self.dentist.save()

        self.client.force_authenticate(user=self.admin)

        url = reverse(
            "admin-user-status",
            kwargs={"pk": self.dentist.id},
        )

        response = self.client.patch(
            url,
            {"is_active": True},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.dentist.refresh_from_db()
        self.assertTrue(self.dentist.is_active)

    def test_admin_cannot_deactivate_own_account(self):
        self.client.force_authenticate(user=self.admin)

        url = reverse(
            "admin-user-status",
            kwargs={"pk": self.admin.id},
        )

        response = self.client.patch(
            url,
            {"is_active": False},
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_admin_status_requires_boolean(self):
        self.client.force_authenticate(user=self.admin)

        url = reverse(
            "admin-user-status",
            kwargs={"pk": self.dentist.id},
        )

        response = self.client.patch(
            url,
            {"is_active": "yes"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_admin_dashboard_access(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get(self.admin_dashboard_url)

        self.assertEqual(response.status_code, 200)

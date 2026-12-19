
from django.urls import reverse

from rest_framework.test import APITestCase

from accounts.models import User
from .models import Patient


class PatientAPITestCase(APITestCase):

    def setUp(self):
        self.password = "StrongPass123!@#"

        self.dentist = User.objects.create_user(
            email="dentist1@test.com",
            password=self.password,
            name="Dentist One",
            role=User.Role.DENTIST,
        )

        self.other_dentist = User.objects.create_user(
            email="dentist2@test.com",
            password=self.password,
            name="Dentist Two",
            role=User.Role.DENTIST,
        )

        self.lab = User.objects.create_user(
            email="lab@test.com",
            password=self.password,
            name="Test Lab",
            role=User.Role.LAB,
        )

        self.list_url = reverse("patient-list-create")

        self.patient = Patient.objects.create(
            dentist=self.dentist,
            name="Rahul Sharma",
            age=30,
            gender="Male",
            mobile="9876543210",
        )

        self.detail_url = reverse(
            "patient-detail",
            kwargs={"pk": self.patient.id},
        )

    def patient_data(self):
        return {
            "name": "Amit Sharma",
            "age": 28,
            "gender": "Male",
            "mobile": "9876543211",
        }

    def test_dentist_can_create_patient(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.post(
            self.list_url,
            self.patient_data(),
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            Patient.objects.filter(
                dentist=self.dentist,
                name="Amit Sharma",
            ).exists()
        )

    def test_dentist_can_list_own_patients(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_dentist_cannot_see_other_dentist_patients(self):
        self.client.force_authenticate(user=self.other_dentist)

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 0)

    def test_dentist_can_view_own_patient(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.detail_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Rahul Sharma")

    def test_dentist_cannot_view_other_dentist_patient(self):
        self.client.force_authenticate(user=self.other_dentist)

        response = self.client.get(self.detail_url)

        self.assertEqual(response.status_code, 404)

    def test_dentist_can_update_patient(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.patch(
            self.detail_url,
            {"name": "Updated Patient"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.patient.refresh_from_db()
        self.assertEqual(self.patient.name, "Updated Patient")

    def test_dentist_can_delete_patient(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.delete(self.detail_url)

        self.assertEqual(response.status_code, 200)
        self.assertFalse(
            Patient.objects.filter(id=self.patient.id).exists()
        )

    def test_lab_cannot_access_patient_list(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, 403)

    def test_unauthenticated_user_cannot_access_patients(self):
        response = self.client.get(self.list_url)

        self.assertEqual(response.status_code, 401)

    def test_invalid_age_is_rejected(self):
        self.client.force_authenticate(user=self.dentist)

        data = self.patient_data()
        data["age"] = 150

        response = self.client.post(
            self.list_url,
            data,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_invalid_mobile_is_rejected(self):
        self.client.force_authenticate(user=self.dentist)

        data = self.patient_data()
        data["mobile"] = "12345"

        response = self.client.post(
            self.list_url,
            data,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_invalid_gender_is_rejected(self):
        self.client.force_authenticate(user=self.dentist)

        data = self.patient_data()
        data["gender"] = "Unknown"

        response = self.client.post(
            self.list_url,
            data,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_empty_patient_name_is_rejected(self):
        self.client.force_authenticate(user=self.dentist)

        data = self.patient_data()
        data["name"] = "   "

        response = self.client.post(
            self.list_url,
            data,
            format="json",
        )

        self.assertEqual(response.status_code, 400)

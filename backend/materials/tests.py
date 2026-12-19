
from django.urls import reverse

from rest_framework.test import APITestCase

from accounts.models import User
from .models import Material, LabMaterialPrice


class MaterialsAPITestCase(APITestCase):

    def setUp(self):
        self.password = "StrongPass123!@#"

        self.lab = User.objects.create_user(
            email="lab@test.com",
            password=self.password,
            name="Test Lab",
            role=User.Role.LAB,
        )

        self.other_lab = User.objects.create_user(
            email="otherlab@test.com",
            password=self.password,
            name="Other Lab",
            role=User.Role.LAB,
        )

        self.dentist = User.objects.create_user(
            email="dentist@test.com",
            password=self.password,
            name="Test Dentist",
            role=User.Role.DENTIST,
        )

        self.admin = User.objects.create_user(
            email="admin@test.com",
            password=self.password,
            name="Test Admin",
            role=User.Role.ADMIN,
            is_staff=True,
            is_superuser=True,
        )

        self.material = Material.objects.create(
            lab=self.lab,
            name="Zirconia",
            description="Premium dental zirconia",
        )

        self.other_material = Material.objects.create(
            lab=self.other_lab,
            name="Ceramic",
        )

        self.price = LabMaterialPrice.objects.create(
            lab=self.lab,
            material=self.material,
            price="5000.00",
        )

        self.material_url = "/api/materials/"
        self.pricing_url = "/api/materials/pricing/"

    def test_authenticated_user_can_list_materials(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.material_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)

    def test_lab_can_create_material(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.post(
            self.material_url,
            {
                "name": "Dental Titanium",
                "description": "Titanium material",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            Material.objects.filter(
                lab=self.lab,
                name="Dental Titanium",
            ).exists()
        )

    def test_dentist_cannot_create_material(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.post(
            self.material_url,
            {"name": "New Material"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_empty_material_name_is_rejected(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.post(
            self.material_url,
            {"name": "   "},
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_lab_can_view_own_material(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.get(
            f"{self.material_url}{self.material.id}/"
        )

        self.assertEqual(response.status_code, 200)

    def test_lab_can_update_own_material(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.patch(
            f"{self.material_url}{self.material.id}/",
            {"name": "Updated Zirconia"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.material.refresh_from_db()
        self.assertEqual(self.material.name, "Updated Zirconia")

    def test_lab_cannot_update_another_labs_material(self):
        self.client.force_authenticate(user=self.other_lab)

        response = self.client.patch(
            f"{self.material_url}{self.material.id}/",
            {"name": "Changed Material"},
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_lab_can_deactivate_own_material(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.delete(
            f"{self.material_url}{self.material.id}/"
        )

        self.assertEqual(response.status_code, 200)

        self.material.refresh_from_db()
        self.assertFalse(self.material.is_active)

    def test_dentist_cannot_view_inactive_material(self):
        self.material.is_active = False
        self.material.save()

        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(
            f"{self.material_url}{self.material.id}/"
        )

        self.assertEqual(response.status_code, 404)

    def test_lab_can_create_material_price(self):
        self.client.force_authenticate(user=self.lab)

        new_material = Material.objects.create(
            lab=self.lab,
            name="New Ceramic",
        )

        response = self.client.post(
            self.pricing_url,
            {
                "material": new_material.id,
                "price": "3500.00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            LabMaterialPrice.objects.filter(
                lab=self.lab,
                material=new_material,
            ).exists()
        )

    def test_dentist_cannot_create_material_price(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.post(
            self.pricing_url,
            {
                "material": self.material.id,
                "price": "4000.00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 403)

    def test_lab_cannot_price_another_labs_material(self):
        self.client.force_authenticate(user=self.other_lab)

        response = self.client.post(
            self.pricing_url,
            {
                "material": self.material.id,
                "price": "4000.00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_duplicate_material_price_is_rejected(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.post(
            self.pricing_url,
            {
                "material": self.material.id,
                "price": "6000.00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_zero_material_price_is_rejected(self):
        new_material = Material.objects.create(
            lab=self.lab,
            name="New Material",
        )

        self.client.force_authenticate(user=self.lab)

        response = self.client.post(
            self.pricing_url,
            {
                "material": new_material.id,
                "price": "0.00",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_dentist_can_view_lab_prices(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(
            self.pricing_url,
            {"lab_id": self.lab.id},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_dentist_must_provide_lab_id(self):
        self.client.force_authenticate(user=self.dentist)

        response = self.client.get(self.pricing_url)

        self.assertEqual(response.status_code, 400)

    def test_lab_can_update_own_price(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.patch(
            f"{self.pricing_url}{self.price.id}/",
            {"price": "5500.00"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        self.price.refresh_from_db()
        self.assertEqual(str(self.price.price), "5500.00")

    def test_lab_can_delete_own_price(self):
        self.client.force_authenticate(user=self.lab)

        response = self.client.delete(
            f"{self.pricing_url}{self.price.id}/"
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(
            LabMaterialPrice.objects.filter(
                id=self.price.id
            ).exists()
        )

    def test_lab_cannot_update_another_labs_price(self):
        self.client.force_authenticate(user=self.other_lab)

        response = self.client.patch(
            f"{self.pricing_url}{self.price.id}/",
            {"price": "6000.00"},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

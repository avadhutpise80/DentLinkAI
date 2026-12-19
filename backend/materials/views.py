
from django.db import transaction

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .models import Material, LabMaterialPrice
from .serializers import (
    MaterialSerializer,
    LabMaterialPriceSerializer,
)

from accounts.models import User
from accounts.permissions import IsLab


# ==================================================
# MATERIAL LIST AND CREATE
# ==================================================

class MaterialListCreateView(APIView):

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsLab()]

        return [IsAuthenticated()]

    def get(self, request):
        materials = Material.objects.filter(
            is_active=True,
            lab__isnull=False
        ).select_related("lab")

        if request.user.role == User.Role.LAB:
            materials = materials.filter(lab=request.user)

        elif request.user.role == User.Role.DENTIST:
            pass

        else:
            return Response([])

        materials = materials.order_by("name")

        serializer = MaterialSerializer(materials, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = MaterialSerializer(data=request.data)

        if serializer.is_valid():
            material = serializer.save(lab=request.user)

            return Response(
                MaterialSerializer(material).data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# ==================================================
# MATERIAL DETAIL, UPDATE AND DELETE
# ==================================================

class MaterialDetailView(APIView):

    def get_permissions(self):
        if self.request.method == "GET":
            return [IsAuthenticated()]

        return [IsAuthenticated(), IsLab()]

    def get_material(self, pk):
        return (
            Material.objects
            .filter(id=pk, lab__isnull=False)
            .select_related("lab")
            .first()
        )

    def get(self, request, pk):
        material = self.get_material(pk)

        if not material:
            return Response(
                {"message": "Material not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if request.user.role == User.Role.LAB:
            if material.lab_id != request.user.id:
                return Response(
                    {"message": "Material not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

        elif request.user.role == User.Role.DENTIST:
            if not material.is_active:
                return Response(
                    {"message": "Material not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

        else:
            return Response(
                {"message": "Access denied."},
                status=status.HTTP_403_FORBIDDEN
            )

        return Response(MaterialSerializer(material).data)

    def put(self, request, pk):
        return self.update_material(request, pk)

    def patch(self, request, pk):
        return self.update_material(request, pk, partial=True)

    def update_material(self, request, pk, partial=False):
        # Fetch by ID first so unauthorized access returns 403,
        # rather than incorrectly returning 404.
        material = Material.objects.filter(id=pk).first()

        if not material:
            return Response(
                {"message": "Material not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if material.lab_id != request.user.id:
            return Response(
                {"message": "You cannot update another Lab's material."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = MaterialSerializer(
            material,
            data=request.data,
            partial=partial
        )

        if serializer.is_valid():
            serializer.save(lab=request.user)
            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def delete(self, request, pk):
        with transaction.atomic():
            material = (
                Material.objects
                .select_for_update()
                .filter(id=pk)
                .first()
            )

            if not material:
                return Response(
                    {"message": "Material not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            if material.lab_id != request.user.id:
                return Response(
                    {"message": "You cannot delete another Lab's material."},
                    status=status.HTTP_403_FORBIDDEN
                )

            # Soft delete preserves existing order references.
            material.is_active = False
            material.save(update_fields=["is_active"])

        return Response(
            {"message": "Material deleted successfully."},
            status=status.HTTP_200_OK
        )


# ==================================================
# MATERIAL PRICES
# ==================================================

class LabMaterialPriceView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role == User.Role.LAB:
            prices = LabMaterialPrice.objects.filter(
                lab=request.user,
                material__lab=request.user,
                material__is_active=True
            )

        elif request.user.role == User.Role.DENTIST:
            lab_id = request.query_params.get("lab_id")

            if not lab_id:
                return Response(
                    {"message": "lab_id is required."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if not lab_id.isdigit():
                return Response(
                    {"message": "Invalid lab_id."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            lab = User.objects.filter(
                id=int(lab_id),
                role=User.Role.LAB,
                is_active=True
            ).first()

            if not lab:
                return Response(
                    {"message": "Lab not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            prices = LabMaterialPrice.objects.filter(
                lab=lab,
                material__lab=lab,
                material__is_active=True
            )

        else:
            return Response(
                {"message": "Access denied."},
                status=status.HTTP_403_FORBIDDEN
            )

        prices = prices.select_related(
            "lab", "material"
        ).order_by("material__name")

        serializer = LabMaterialPriceSerializer(prices, many=True)
        return Response(serializer.data)

    def post(self, request):
        if request.user.role != User.Role.LAB:
            return Response(
                {"message": "Only Labs can create material prices."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = LabMaterialPriceSerializer(
            data=request.data,
            context={"request": request}
        )

        if serializer.is_valid():
            material = serializer.validated_data["material"]

            if (
                material.lab_id != request.user.id
                or not material.is_active
            ):
                return Response(
                    {
                        "message": (
                            "You can only set prices for "
                            "your own active materials."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            existing = LabMaterialPrice.objects.filter(
                lab=request.user,
                material=material
            ).exists()

            if existing:
                return Response(
                    {
                        "message": (
                            "A price already exists for this material. "
                            "Use the update endpoint."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            with transaction.atomic():
                price = serializer.save(lab=request.user)

            return Response(
                LabMaterialPriceSerializer(price).data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# ==================================================
# UPDATE AND DELETE OWN MATERIAL PRICES
# ==================================================

class LabMaterialPriceDetailView(APIView):

    permission_classes = [IsAuthenticated, IsLab]

    def patch(self, request, pk):
        with transaction.atomic():
            price = (
                LabMaterialPrice.objects
                .select_for_update()
                .filter(
                    id=pk,
                    lab=request.user,
                    material__lab=request.user
                )
                .first()
            )

            if not price:
                return Response(
                    {"message": "Price not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            serializer = LabMaterialPriceSerializer(
                price,
                data=request.data,
                partial=True,
                context={"request": request}
            )

            if not serializer.is_valid():
                return Response(
                    serializer.errors,
                    status=status.HTTP_400_BAD_REQUEST
                )

            material = serializer.validated_data.get(
                "material", price.material
            )

            if (
                material.lab_id != request.user.id
                or not material.is_active
            ):
                return Response(
                    {
                        "message": (
                            "You can only price your own "
                            "active materials."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            existing = LabMaterialPrice.objects.filter(
                lab=request.user,
                material=material
            ).exclude(id=price.id).exists()

            if existing:
                return Response(
                    {"message": "A price already exists for this material."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            serializer.save(lab=request.user)

        return Response(serializer.data)

    def delete(self, request, pk):
        with transaction.atomic():
            price = (
                LabMaterialPrice.objects
                .select_for_update()
                .filter(
                    id=pk,
                    lab=request.user,
                    material__lab=request.user
                )
                .first()
            )

            if not price:
                return Response(
                    {"message": "Price not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            price.delete()

        return Response(
            {"message": "Material price deleted successfully."},
            status=status.HTTP_200_OK
        )

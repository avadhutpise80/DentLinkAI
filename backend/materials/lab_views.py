
from collections import defaultdict
from decimal import Decimal

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from .models import Material, LabMaterialPrice
from accounts.models import User
from accounts.permissions import IsDentist
from collections import defaultdict
from decimal import Decimal


class BrowseLabsView(APIView):
    permission_classes = [IsAuthenticated, IsDentist]

    def get(self, request):
        labs = (
            User.objects
            .filter(
                role=User.Role.LAB,
                is_active=True
            )
            .order_by("name")
        )

        data = []

        for lab in labs:
            profile = getattr(lab, "lab_profile", None)

            data.append({
                "id": lab.id,
                "lab_name": (
                    profile.lab_name if profile else lab.name
                ),
                "contact_name": lab.name,
                "email": lab.email,
                "mobile": lab.mobile,
                "address": lab.address,
                "city": lab.city,
                "state": lab.state,
            })

        return Response(data)


class MatchLabsByMaterialsView(APIView):
    permission_classes = [IsAuthenticated, IsDentist]

    def post(self, request):
        items = request.data.get("items")

        if not isinstance(items, list) or not items:
            return Response(
                {"message": "At least one material item is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Aggregate quantities for repeated materials.
        material_quantities = defaultdict(int)

        for item in items:
            if not isinstance(item, dict):
                return Response(
                    {"message": "Each item must be an object."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            try:
                material_id = int(item.get("material"))
                quantity = int(item.get("quantity", 1))
            except (TypeError, ValueError):
                return Response(
                    {"message": "Invalid material or quantity."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if material_id <= 0 or quantity <= 0:
                return Response(
                    {"message": "Material and quantity must be positive."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            material_quantities[material_id] += quantity

        material_ids = list(material_quantities.keys())

        materials = Material.objects.filter(
            id__in=material_ids,
            is_active=True
        )

        if materials.count() != len(material_ids):
            return Response(
                {"message": "One or more materials are invalid or inactive."},
                status=status.HTTP_400_BAD_REQUEST
            )

        prices = (
            LabMaterialPrice.objects
            .filter(
                material_id__in=material_ids,
                material__is_active=True,
                lab__role=User.Role.LAB,
                lab__is_active=True
            )
            .select_related("lab", "material")
        )

        # Group valid material prices by lab.
        lab_prices = defaultdict(dict)

        for price in prices:
            # A lab can price global materials or its own materials.
            if (
                price.material.lab_id is not None
                and price.material.lab_id != price.lab_id
            ):
                continue

            lab_prices[price.lab_id][price.material_id] = price

        results = []

        for lab_id, price_map in lab_prices.items():

            # Lab must offer every selected material.
            if not all(
                material_id in price_map
                for material_id in material_ids
            ):
                continue

            lab = next(iter(price_map.values())).lab
            profile = getattr(lab, "lab_profile", None)

            matched_items = []
            total = Decimal("0.00")

            for material_id, quantity in material_quantities.items():
                price = price_map[material_id]
                line_total = price.price * quantity
                total += line_total

                matched_items.append({
                    "material_id": material_id,
                    "material_name": price.material.name,
                    "quantity": quantity,
                    "unit_price": str(price.price),
                    "line_total": str(line_total),
                })

            results.append({
                "lab_id": lab.id,
                "lab_name": (
                    profile.lab_name if profile else lab.name
                ),
                "contact_name": lab.name,
                "email": lab.email,
                "mobile": lab.mobile,
                "address": lab.address,
                "city": lab.city,
                "state": lab.state,
                "items": matched_items,
                "total_price": str(total),
            })

        # Cheapest matching lab appears first.
        results.sort(
            key=lambda lab: Decimal(lab["total_price"])
        )

        return Response({
            "count": len(results),
            "labs": results
        }, status=status.HTTP_200_OK)

# --------------------------------------------------
# DENTIST: FIND LABS BY SELECTED MATERIALS
# --------------------------------------------------

class MatchLabsByMaterialsView(APIView):

    permission_classes = [IsAuthenticated, IsDentist]

    def post(self, request):

        items = request.data.get("items")

        if not isinstance(items, list) or not items:
            return Response(
                {"message": "At least one material is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Combine quantities for repeated materials.
        quantities = defaultdict(int)

        for item in items:

            if not isinstance(item, dict):
                return Response(
                    {"message": "Invalid item format."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            material_id = item.get("material")
            quantity = item.get("quantity", 1)

            try:
                material_id = int(material_id)
                quantity = int(quantity)
            except (TypeError, ValueError):
                return Response(
                    {"message": "Material and quantity must be numbers."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if material_id <= 0 or quantity <= 0:
                return Response(
                    {"message": "Material and quantity must be positive."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            quantities[material_id] += quantity

        material_ids = list(quantities.keys())

        # Only active global materials are available to all labs.
        # Lab-owned materials are available only to their owner.
        materials = Material.objects.filter(
            id__in=material_ids,
            is_active=True
        )

        material_map = {
            material.id: material
            for material in materials
        }

        if len(material_map) != len(material_ids):
            return Response(
                {"message": "One or more materials are unavailable."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get prices offered by active laboratories.
        prices = (
            LabMaterialPrice.objects
            .select_related("lab", "material")
            .filter(
                lab__role=User.Role.LAB,
                lab__is_active=True,
                material_id__in=material_ids,
                material__is_active=True
            )
        )

        # Group prices by laboratory.
        lab_prices = defaultdict(dict)

        for price in prices:

            material = price.material

            # Do not expose another lab's private materials.
            if (
                material.lab_id is not None
                and material.lab_id != price.lab_id
            ):
                continue

            lab_prices[price.lab_id][material.id] = price

        results = []

        # A lab must offer every selected material.
        for lab_id, price_map in lab_prices.items():

            if not all(
                material_id in price_map
                for material_id in material_ids
            ):
                continue

            lab = next(
                (
                    price.lab
                    for price in price_map.values()
                ),
                None
            )

            if not lab:
                continue

            profile = getattr(lab, "lab_profile", None)

            lab_items = []
            total = Decimal("0.00")

            for material_id in material_ids:

                price = price_map[material_id]
                quantity = quantities[material_id]

                line_total = price.price * quantity
                total += line_total

                lab_items.append({
                    "material_id": material_id,
                    "material_name": price.material.name,
                    "quantity": quantity,
                    "unit_price": f"{price.price:.2f}",
                    "line_total": f"{line_total:.2f}"
                })

            results.append({
                "lab_id": lab.id,
                "lab_name": (
                    profile.lab_name
                    if profile else lab.name
                ),
                "contact_name": lab.name,
                "email": lab.email,
                "mobile": lab.mobile,
                "address": lab.address,
                "city": lab.city,
                "state": lab.state,
                "items": lab_items,
                "total_price": f"{total:.2f}"
            })

        # Cheapest matching lab appears first.
        results.sort(
            key=lambda lab: Decimal(lab["total_price"])
        )

        return Response({
            "labs": results,
            "count": len(results)
        })

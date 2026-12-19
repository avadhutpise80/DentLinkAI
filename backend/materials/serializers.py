
from rest_framework import serializers

from .models import Material, LabMaterialPrice


# --------------------------------------------------
# MATERIAL SERIALIZER
# --------------------------------------------------

class MaterialSerializer(serializers.ModelSerializer):

    lab_name = serializers.CharField(
        source="lab.name",
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = Material

        fields = [
            "id",
            "lab",
            "lab_name",
            "name",
            "description",
            "is_active",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "lab",
            "lab_name",
            "created_at",
        ]

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Material name cannot be empty."
            )

        return value.strip()


# --------------------------------------------------
# LAB MATERIAL PRICE SERIALIZER
# --------------------------------------------------

class LabMaterialPriceSerializer(serializers.ModelSerializer):

    lab = serializers.PrimaryKeyRelatedField(
        read_only=True
    )

    material_name = serializers.CharField(
        source="material.name",
        read_only=True
    )

    class Meta:
        model = LabMaterialPrice

        fields = [
            "id",
            "lab",
            "material",
            "material_name",
            "price",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "lab",
            "material_name",
            "created_at",
        ]

    def validate(self, attrs):

        material = attrs.get(
            "material",
            getattr(self.instance, "material", None)
        )

        request = self.context.get("request")

        if not request:
            raise serializers.ValidationError(
                "Request context is required."
            )

        if material and not material.is_active:
            raise serializers.ValidationError(
                "This material is inactive."
            )

        if (
            material
            and material.lab_id is not None
            and material.lab_id != request.user.id
        ):
            raise serializers.ValidationError(
                "You cannot manage another lab's materials."
            )

        return attrs

    def validate_price(self, value):

        if value <= 0:
            raise serializers.ValidationError(
                "Price must be greater than zero."
            )

        return value

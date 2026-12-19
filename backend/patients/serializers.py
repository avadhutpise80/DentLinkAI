
from rest_framework import serializers
from .models import Patient


class PatientSerializer(serializers.ModelSerializer):

    class Meta:
        model = Patient

        fields = [
            "id",
            "name",
            "age",
            "gender",
            "mobile",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Patient name cannot be empty."
            )
        return value.strip()

    def validate_age(self, value):
        if value < 1 or value > 120:
            raise serializers.ValidationError(
                "Age must be between 1 and 120."
            )
        return value

    def validate_mobile(self, value):
        value = value.strip()

        if not value.isdigit() or len(value) != 10:
            raise serializers.ValidationError(
                "Enter a valid 10-digit mobile number."
            )

        return value

    def validate_gender(self, value):
        allowed = ["Male", "Female", "Other"]

        if value not in allowed:
            raise serializers.ValidationError(
                "Gender must be Male, Female or Other."
            )

        return value

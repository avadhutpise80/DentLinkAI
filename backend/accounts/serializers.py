from django.db import transaction
from django.contrib.auth.password_validation import validate_password

from rest_framework import serializers

from .models import User, DentistProfile, LabProfile
from subscriptions.services import start_free_trial


class RegisterSerializer(serializers.ModelSerializer):

    clinic_name = serializers.CharField(
        required=False,
        allow_blank=False
    )

    lab_name = serializers.CharField(
        required=False,
        allow_blank=False
    )

    class Meta:
        model = User
        fields = [
            "email",
            "password",
            "name",
            "role",
            "mobile",
            "address",
            "city",
            "state",
            "clinic_name",
            "lab_name",
        ]

        extra_kwargs = {
            "password": {"write_only": True}
        }

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate(self, attrs):

        role = attrs.get("role")

        if role == User.Role.ADMIN:
            raise serializers.ValidationError(
                "Admin registration is not allowed."
            )

        if role == User.Role.DENTIST and not attrs.get("clinic_name"):
            raise serializers.ValidationError(
                {"clinic_name": "Clinic name is required."}
            )

        if role == User.Role.LAB and not attrs.get("lab_name"):
            raise serializers.ValidationError(
                {"lab_name": "Lab name is required."}
            )

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        clinic_name = validated_data.pop("clinic_name", None)
        lab_name = validated_data.pop("lab_name", None)
        password = validated_data.pop("password")

        user = User.objects.create_user(password=password, **validated_data)

        if user.role == User.Role.DENTIST:
            DentistProfile.objects.create(user=user, clinic_name=clinic_name)
        elif user.role == User.Role.LAB:
            LabProfile.objects.create(user=user, lab_name=lab_name)

        start_free_trial(user)
        return user


class LoginSerializer(serializers.Serializer):

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):

        email = data["email"]
        password = data["password"]

        user = User.objects.filter(email=email).first()

        if not user or not user.check_password(password):
            raise serializers.ValidationError(
                "Invalid email or password."
            )

        if not user.is_active:
            raise serializers.ValidationError(
                "User account is inactive."
            )

        data["user"] = user

        return data
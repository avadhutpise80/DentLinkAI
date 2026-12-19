
from rest_framework import serializers
from .models import Order, OrderItem, OrderMessage


class OrderItemSerializer(serializers.ModelSerializer):
    material_name = serializers.CharField(
        source="material.name",
        read_only=True
    )

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "tooth_number",
            "material",
            "material_name",
            "quantity",
            "price",
        ]
        read_only_fields = [
            "id",
            "price",
            "material_name",
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True)

    patient_name = serializers.CharField(
        source="patient.name",
        read_only=True
    )

    dentist_name = serializers.CharField(
        source="dentist.name",
        read_only=True
    )

    dentist_email = serializers.EmailField(
        source="dentist.email",
        read_only=True
    )

    lab_name = serializers.SerializerMethodField()

    lab_email = serializers.EmailField(
        source="lab.email",
        read_only=True
    )

    def get_lab_name(self, obj):
        try:
            return obj.lab.lab_profile.lab_name
        except (AttributeError, TypeError):
            return obj.lab.name

    class Meta:
        model = Order
        fields = [
            "id",
            "patient",
            "patient_name",
            "dentist",
            "dentist_name",
            "dentist_email",
            "lab",
            "lab_name",
            "lab_email",
            "status",
            "total_amount",
            "expected_delivery",
            "delay_reason",
            "delivered_at",
            "note",
            "cancellation_reason",
            "items",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "patient_name",
            "dentist",
            "dentist_name",
            "dentist_email",
            "lab_name",
            "lab_email",
            "status",
            "total_amount",
            "expected_delivery",
            "delay_reason",
            "delivered_at",
            "cancellation_reason",
            "created_at",
        ]


class OrderMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(
        source="sender.name",
        read_only=True
    )

    class Meta:
        model = OrderMessage
        fields = [
            "id",
            "sender",
            "sender_name",
            "message",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "sender",
            "sender_name",
            "created_at",
        ]

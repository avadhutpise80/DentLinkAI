from rest_framework import serializers
from .models import Invoice


class InvoiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Invoice
        fields = [
            "id",
            "invoice_number",
            "order",
            "total_amount",
            "status",
            "payment_method",
            "paid_at",
            "generated_at",
        ]
        read_only_fields = fields

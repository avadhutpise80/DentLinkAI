
from rest_framework import serializers

from orders.models import Order
from .models import SubscriptionPlan, UserSubscription, SubscriptionPayment


class SubscriptionPlanSerializer(serializers.ModelSerializer):

    class Meta:
        model = SubscriptionPlan
        fields = [
            "id",
            "name",
            "price",
            "order_limit",
            "duration_days",
            "is_active",
        ]
        read_only_fields = ["id"]

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError("Plan name cannot be empty.")
        return value.strip()

    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        return value

    def validate_order_limit(self, value):
        if value < 1:
            raise serializers.ValidationError("Order limit must be at least 1.")
        return value

    def validate_duration_days(self, value):
        if value < 1:
            raise serializers.ValidationError("Duration must be at least 1 day.")
        return value


class UserSubscriptionSerializer(serializers.ModelSerializer):

    plan = SubscriptionPlanSerializer(read_only=True)

    user_id = serializers.IntegerField(source="user.id", read_only=True)
    user_name = serializers.CharField(source="user.name", read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_role = serializers.CharField(source="user.role", read_only=True)

    orders_used = serializers.SerializerMethodField()
    orders_remaining = serializers.SerializerMethodField()
    is_exhausted = serializers.SerializerMethodField()

    class Meta:
        model = UserSubscription
        fields = [
            "id",
            "user_id",
            "user_name",
            "user_email",
            "user_role",
            "plan",
            "start_date",
            "end_date",
            "is_active",
            "orders_used",
            "orders_remaining",
            "is_exhausted",
        ]
        read_only_fields = fields

    def _used(self, obj):
        role_field = (
            "dentist"
            if obj.user.role == "DENTIST"
            else "lab"
        )

        filters = {
            role_field: obj.user,
            "created_at__date__lte": obj.end_date,
        }

        if obj.plan.price > 0:
            latest_payment = (
                SubscriptionPayment.objects.filter(
                    user=obj.user,
                    plan=obj.plan,
                    status=SubscriptionPayment.Status.PAID,
                    paid_at__isnull=False,
                )
                .order_by("-paid_at")
                .first()
            )

            if latest_payment:
                filters["created_at__gt"] = latest_payment.paid_at
            else:
                filters["created_at__date__gte"] = obj.start_date
        else:
            filters["created_at__date__gte"] = obj.start_date

        return (
            Order.objects.filter(**filters)
            .exclude(status=Order.Status.CANCELLED)
            .count()
        )

    def get_orders_used(self, obj):
        return self._used(obj)

    def get_orders_remaining(self, obj):
        used = self._used(obj)
        return max(0, obj.plan.order_limit - used)

    def get_is_exhausted(self, obj):
        return self._used(obj) >= obj.plan.order_limit

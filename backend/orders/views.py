
from decimal import Decimal

from django.db import models, transaction
from django.utils import timezone

from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsDentist, IsLab

from materials.models import Material, LabMaterialPrice
from subscriptions.models import UserSubscription
from subscriptions.services import get_subscription_orders_used

from notifications.models import Notification
from notifications.services import create_notification

from .models import Order, OrderItem
from .serializers import OrderSerializer, OrderMessageSerializer


# --------------------------------------------------
# INPUT VALIDATION
# --------------------------------------------------

class OrderItemInputSerializer(serializers.Serializer):
    material = serializers.IntegerField(min_value=1)
    tooth_number = serializers.CharField(
        max_length=20,
        allow_blank=False
    )
    quantity = serializers.IntegerField(
        min_value=1,
        default=1
    )


class OrderCreateInputSerializer(serializers.Serializer):
    patient = serializers.IntegerField(min_value=1)
    lab = serializers.IntegerField(min_value=1)
    note = serializers.CharField(
        required=False,
        allow_blank=True
    )
    items = OrderItemInputSerializer(
        many=True,
        allow_empty=False
    )


class DeliveryInputSerializer(serializers.Serializer):
    expected_delivery = serializers.DateField()
    delay_reason = serializers.CharField(
        required=False,
        allow_blank=True
    )


# --------------------------------------------------
# SUBSCRIPTION HELPERS
# --------------------------------------------------

def get_locked_subscription(user):
    return (
        UserSubscription.objects
        .select_for_update()
        .select_related("plan")
        .filter(
            user=user,
            is_active=True,
            end_date__gte=timezone.localdate()
        )
        .first()
    )


def count_subscription_orders(user, subscription, role):
    return get_subscription_orders_used(user, subscription)


# --------------------------------------------------
# NOTIFICATION HELPER
# --------------------------------------------------

def notify_user(recipient, title, message, notification_type, order):
    create_notification(
        recipient=recipient,
        title=title,
        message=message,
        notification_type=notification_type,
        order=order
    )


# --------------------------------------------------
# DENTIST: CREATE AND LIST ORDERS
# --------------------------------------------------

class OrderListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsDentist]

    def get(self, request):

        orders = (
            Order.objects
            .filter(dentist=request.user)
            .select_related("patient", "lab")
            .prefetch_related("items")
            .order_by("-created_at")
        )

        return Response(
            OrderSerializer(orders, many=True).data
        )

    def post(self, request):

        input_serializer = OrderCreateInputSerializer(
            data=request.data
        )

        if not input_serializer.is_valid():
            return Response(
                input_serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        data = input_serializer.validated_data

        try:
            with transaction.atomic():

                subscription = get_locked_subscription(request.user)

                if not subscription:
                    return Response(
                        {
                            "code": "SUBSCRIPTION_REQUIRED",
                            "message": "No active subscription found. Choose a plan to continue."
                        },
                        status=status.HTTP_403_FORBIDDEN
                    )

                current_count = count_subscription_orders(
                    request.user,
                    subscription,
                    "dentist"
                )

                if current_count >= subscription.plan.order_limit:
                    return Response(
                        {
                            "code": "SUBSCRIPTION_QUOTA_EXHAUSTED",
                            "message": "Your subscription order limit has been reached. Choose a plan to continue."
                        },
                        status=status.HTTP_403_FORBIDDEN
                    )

                patient = request.user.patients.filter(
                    id=data["patient"]
                ).first()

                if not patient:
                    return Response(
                        {"message": "Patient not found."},
                        status=status.HTTP_404_NOT_FOUND
                    )

                lab = User.objects.filter(
                    id=data["lab"],
                    role=User.Role.LAB,
                    is_active=True
                ).first()

                if not lab:
                    return Response(
                        {"message": "Lab not found."},
                        status=status.HTTP_404_NOT_FOUND
                    )

                order = Order.objects.create(
                    dentist=request.user,
                    lab=lab,
                    patient=patient,
                    note=data.get("note", "")
                )

                total = Decimal("0.00")

                for item in data["items"]:

                    material = Material.objects.filter(
                        id=item["material"],
                        is_active=True
                    ).filter(
                        models.Q(lab=lab) | models.Q(lab__isnull=True)
                    ).first()

                    if not material:
                        raise serializers.ValidationError({
                            "material": (
                                f"Material ID {item['material']} "
                                "is inactive, unavailable, or does "
                                "not belong to the selected lab."
                            )
                        })

                    lab_price = (
                        LabMaterialPrice.objects
                        .select_for_update()
                        .filter(
                            lab=lab,
                            material=material
                        )
                        .first()
                    )

                    if not lab_price:
                        raise serializers.ValidationError({
                            "price": (
                                f"No price found for material "
                                f"{material.name}."
                            )
                        })

                    quantity = item["quantity"]
                    item_total = lab_price.price * quantity

                    OrderItem.objects.create(
                        order=order,
                        tooth_number=item["tooth_number"],
                        material=material,
                        quantity=quantity,
                        price=lab_price.price
                    )

                    total += item_total

                order.total_amount = total
                order.save(update_fields=["total_amount"])

                notify_user(
                    recipient=lab,
                    title="New Order Received",
                    message=(
                        f"You received order #{order.id} "
                        f"from {request.user.name}."
                    ),
                    notification_type=Notification.Type.NEW_ORDER,
                    order=order
                )

            order.refresh_from_db()

            return Response(
                OrderSerializer(order).data,
                status=status.HTTP_201_CREATED
            )

        except serializers.ValidationError as exc:
            return Response(
                exc.detail,
                status=status.HTTP_400_BAD_REQUEST
            )


# --------------------------------------------------
# DENTIST: ORDER DETAILS
# --------------------------------------------------

class OrderDetailView(APIView):

    permission_classes = [IsAuthenticated, IsDentist]

    def get(self, request, pk):

        order = (
            Order.objects
            .filter(
                id=pk,
                dentist=request.user
            )
            .select_related("patient", "lab")
            .prefetch_related("items")
            .first()
        )

        if not order:
            return Response(
                {"message": "Order not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(OrderSerializer(order).data)


# --------------------------------------------------
# DENTIST: CANCEL ORDER
# --------------------------------------------------

class DentistOrderCancelView(APIView):

    permission_classes = [IsAuthenticated, IsDentist]

    def patch(self, request, pk):

        reason = request.data.get("cancellation_reason", "")

        if not isinstance(reason, str) or not reason.strip():
            return Response(
                {"message": "Cancellation reason is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():

            order = (
                Order.objects
                .select_for_update()
                .filter(
                    id=pk,
                    dentist=request.user
                )
                .first()
            )

            if not order:
                return Response(
                    {"message": "Order not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            if order.status != Order.Status.PENDING:
                return Response(
                    {
                        "message": (
                            "Only pending orders can be cancelled."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            order.status = Order.Status.CANCELLED
            order.cancellation_reason = reason.strip()

            order.save(
                update_fields=[
                    "status",
                    "cancellation_reason"
                ]
            )

            notify_user(
                recipient=order.lab,
                title="Order Cancelled",
                message=f"Dentist cancelled order #{order.id}.",
                notification_type=Notification.Type.ORDER_UPDATE,
                order=order
            )

        return Response(OrderSerializer(order).data)


# --------------------------------------------------
# DENTIST: DASHBOARD STATISTICS
# --------------------------------------------------

class DentistDashboardStatsView(APIView):

    permission_classes = [IsAuthenticated, IsDentist]

    def get(self, request):

        orders = (
            Order.objects
            .filter(dentist=request.user)
            .select_related("patient", "lab")
            .prefetch_related("items")
            .order_by("-created_at")
        )

        stats = {
            "total_patients": request.user.patients.count(),

            "total_orders": orders.count(),

            "pending_orders": orders.filter(
                status=Order.Status.PENDING
            ).count(),

            "accepted_orders": orders.filter(
                status=Order.Status.ACCEPTED
            ).count(),

            "in_progress_orders": orders.filter(
                status=Order.Status.IN_PROGRESS
            ).count(),

            "ready_orders": orders.filter(
                status=Order.Status.READY
            ).count(),

            "delivered_orders": orders.filter(
                status=Order.Status.DELIVERED
            ).count(),

            "cancelled_orders": orders.filter(
                status=Order.Status.CANCELLED
            ).count(),
        }

        return Response({
            "stats": stats,
            "recent_orders": OrderSerializer(
                orders[:5],
                many=True
            ).data
        })


# --------------------------------------------------
# LAB: DASHBOARD STATISTICS
# --------------------------------------------------

class LabDashboardStatsView(APIView):

    permission_classes = [IsAuthenticated, IsLab]

    def get(self, request):

        orders = Order.objects.filter(lab=request.user)

        stats = {
            "total_orders": orders.count(),

            "pending_orders": orders.filter(
                status=Order.Status.PENDING
            ).count(),

            "accepted_orders": orders.filter(
                status=Order.Status.ACCEPTED
            ).count(),

            "in_progress_orders": orders.filter(
                status=Order.Status.IN_PROGRESS
            ).count(),

            "ready_orders": orders.filter(
                status=Order.Status.READY
            ).count(),

            "delivered_orders": orders.filter(
                status=Order.Status.DELIVERED
            ).count(),

            "cancelled_orders": orders.filter(
                status=Order.Status.CANCELLED
            ).count(),
        }

        return Response(stats)


# --------------------------------------------------
# LAB: LIST OWN ORDERS
# --------------------------------------------------

class LabOrderListView(APIView):

    permission_classes = [IsAuthenticated, IsLab]

    def get(self, request):

        orders = (
            Order.objects
            .filter(lab=request.user)
            .select_related("patient", "dentist")
            .prefetch_related("items")
            .order_by("-created_at")
        )

        return Response(
            OrderSerializer(orders, many=True).data
        )


# --------------------------------------------------
# LAB: ACCEPT, CANCEL AND UPDATE STATUS
# --------------------------------------------------

class LabOrderStatusView(APIView):

    permission_classes = [IsAuthenticated, IsLab]

    def patch(self, request, pk):

        new_status = request.data.get("status")

        with transaction.atomic():

            order = (
                Order.objects
                .select_for_update()
                .filter(
                    id=pk,
                    lab=request.user
                )
                .first()
            )

            if not order:
                return Response(
                    {"message": "Order not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            # ACCEPT ORDER
            if new_status == Order.Status.ACCEPTED:

                if order.status != Order.Status.PENDING:
                    return Response(
                        {
                            "message": (
                                "Only pending orders can be accepted."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                subscription = get_locked_subscription(request.user)

                if not subscription:
                    return Response(
                        {
                            "code": "SUBSCRIPTION_REQUIRED",
                            "message": "No active subscription found. Choose a plan to continue."
                        },
                        status=status.HTTP_403_FORBIDDEN
                    )

                current_count = count_subscription_orders(
                    request.user,
                    subscription,
                    "lab"
                )

                if current_count >= subscription.plan.order_limit:
                    return Response(
                        {
                            "code": "SUBSCRIPTION_QUOTA_EXHAUSTED",
                            "message": "Your subscription order limit has been reached. Choose a plan to continue."
                        },
                        status=status.HTTP_403_FORBIDDEN
                    )

                try:
                    expected_date = serializers.DateField().run_validation(
                        request.data.get("expected_delivery")
                    )
                except serializers.ValidationError:
                    return Response(
                        {
                            "expected_delivery": (
                                "A valid expected delivery date is required."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                if expected_date < timezone.localdate():
                    return Response(
                        {
                            "message": (
                                "Expected delivery date cannot be in the past."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                order.status = Order.Status.ACCEPTED
                order.expected_delivery = expected_date

                order.save(
                    update_fields=[
                        "status",
                        "expected_delivery"
                    ]
                )

                notify_user(
                    recipient=order.dentist,
                    title="Order Accepted",
                    message=(
                        f"Lab accepted your order #{order.id}. "
                        f"Expected delivery: {expected_date}."
                    ),
                    notification_type=Notification.Type.ORDER_UPDATE,
                    order=order
                )

            # CANCEL ORDER
            elif new_status == Order.Status.CANCELLED:

                if order.status != Order.Status.PENDING:
                    return Response(
                        {
                            "message": (
                                "Only pending orders can be cancelled."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                reason = request.data.get("cancellation_reason", "")

                if not isinstance(reason, str) or not reason.strip():
                    return Response(
                        {"message": "Cancellation reason is required."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                order.status = Order.Status.CANCELLED
                order.cancellation_reason = reason.strip()

                order.save(
                    update_fields=[
                        "status",
                        "cancellation_reason"
                    ]
                )

                notify_user(
                    recipient=order.dentist,
                    title="Order Cancelled",
                    message=(
                        f"Lab cancelled order #{order.id}. "
                        f"Reason: {reason.strip()}"
                    ),
                    notification_type=Notification.Type.ORDER_UPDATE,
                    order=order
                )

            # OTHER STATUS TRANSITIONS
            else:

                allowed_transitions = {
                    Order.Status.ACCEPTED: Order.Status.IN_PROGRESS,
                    Order.Status.IN_PROGRESS: Order.Status.READY,
                    Order.Status.READY: Order.Status.DELIVERED,
                }

                expected_next_status = allowed_transitions.get(
                    order.status
                )

                if new_status != expected_next_status:
                    return Response(
                        {"message": "Invalid status transition."},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                order.status = new_status

                if new_status == Order.Status.DELIVERED:
                    order.delivered_at = timezone.now()

                order.save()

                notify_user(
                    recipient=order.dentist,
                    title="Order Status Updated",
                    message=(
                        f"Your order #{order.id} is now "
                        f"{new_status.replace('_', ' ').title()}."
                    ),
                    notification_type=Notification.Type.ORDER_UPDATE,
                    order=order
                )

        return Response(OrderSerializer(order).data)


# --------------------------------------------------
# LAB: UPDATE EXPECTED DELIVERY DATE
# --------------------------------------------------

class LabOrderDeliveryUpdateView(APIView):

    permission_classes = [IsAuthenticated, IsLab]

    def patch(self, request, pk):

        input_serializer = DeliveryInputSerializer(
            data=request.data
        )

        if not input_serializer.is_valid():
            return Response(
                input_serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        data = input_serializer.validated_data

        with transaction.atomic():

            order = (
                Order.objects
                .select_for_update()
                .filter(
                    id=pk,
                    lab=request.user
                )
                .first()
            )

            if not order:
                return Response(
                    {"message": "Order not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            if order.status not in [
                Order.Status.ACCEPTED,
                Order.Status.IN_PROGRESS,
                Order.Status.READY
            ]:
                return Response(
                    {
                        "message": (
                            "Delivery date can only be updated "
                            "for active orders."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            expected_date = data["expected_delivery"]

            if expected_date < timezone.localdate():
                return Response(
                    {
                        "message": (
                            "Expected delivery date cannot be in the past."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            delay_reason = data.get("delay_reason", "").strip()

            if not delay_reason:
                return Response(
                    {"message": "Delay reason is required."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            order.expected_delivery = expected_date
            order.delay_reason = delay_reason

            order.save(
                update_fields=[
                    "expected_delivery",
                    "delay_reason"
                ]
            )

            notify_user(
                recipient=order.dentist,
                title="Delivery Date Updated",
                message=(
                    f"Delivery date for order #{order.id} "
                    f"has changed to {expected_date}. "
                    f"Reason: {delay_reason}"
                ),
                notification_type=Notification.Type.ORDER_UPDATE,
                order=order
            )

        return Response(OrderSerializer(order).data)


# --------------------------------------------------
# DENTIST AND ASSIGNED LAB: ORDER MESSAGES
# --------------------------------------------------

class OrderMessageView(APIView):

    permission_classes = [IsAuthenticated]

    def get_order(self, request, pk):

        return (
            Order.objects
            .filter(id=pk)
            .filter(
                models.Q(dentist=request.user) |
                models.Q(lab=request.user)
            )
            .first()
        )

    def get(self, request, pk):

        order = self.get_order(request, pk)

        if not order:
            return Response(
                {"message": "Order not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        messages = order.messages.select_related(
            "sender"
        ).order_by("created_at")

        return Response(
            OrderMessageSerializer(messages, many=True).data
        )

    def post(self, request, pk):

        with transaction.atomic():

            order = self.get_order(request, pk)

            if not order:
                return Response(
                    {"message": "Order not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            serializer = OrderMessageSerializer(data=request.data)

            if not serializer.is_valid():
                return Response(
                    serializer.errors,
                    status=status.HTTP_400_BAD_REQUEST
                )

            message = serializer.save(
                order=order,
                sender=request.user
            )

            # Notify the other participant
            recipient = (
                order.lab
                if request.user.id == order.dentist_id
                else order.dentist
            )

            notify_user(
                recipient=recipient,
                title="New Order Message",
                message=(
                    f"{request.user.name} sent you a message "
                    f"for order #{order.id}."
                ),
                notification_type=Notification.Type.NEW_MESSAGE,
                order=order
            )

        return Response(
            OrderMessageSerializer(message).data,
            status=status.HTTP_201_CREATED
        )

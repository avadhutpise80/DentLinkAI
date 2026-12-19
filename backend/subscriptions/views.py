
import json
import uuid
from datetime import timedelta
from decimal import Decimal

import razorpay

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated

from .models import SubscriptionPlan, UserSubscription, SubscriptionPayment
from .serializers import (
    SubscriptionPlanSerializer,
    UserSubscriptionSerializer,
)

from accounts.models import User
from accounts.permissions import IsDentistOrLab, IsAdmin


# --------------------------------------------------
# DENTIST / LAB: VIEW AVAILABLE PLANS
# --------------------------------------------------

class SubscriptionPlanListView(APIView):

    permission_classes = [IsAuthenticated, IsDentistOrLab]

    def get(self, request):

        plans = SubscriptionPlan.objects.filter(
            is_active=True
        ).order_by("price")

        serializer = SubscriptionPlanSerializer(
            plans,
            many=True
        )

        return Response(serializer.data)


# --------------------------------------------------
# DENTIST / LAB: VIEW OWN SUBSCRIPTION
# --------------------------------------------------

class MySubscriptionView(APIView):

    permission_classes = [IsAuthenticated, IsDentistOrLab]

    def get(self, request):

        subscription = (
            UserSubscription.objects
            .filter(
                user=request.user,
                is_active=True,
                end_date__gte=timezone.localdate()
            )
            .select_related("plan")
            .first()
        )

        if not subscription:
            return Response(
                {
                    "code": "SUBSCRIPTION_REQUIRED",
                    "message": "No active subscription found. Choose a plan to continue."
                },
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = UserSubscriptionSerializer(subscription)

        return Response(serializer.data)


# --------------------------------------------------
# ADMIN: ASSIGN OR RENEW SUBSCRIPTION
# --------------------------------------------------

class AssignSubscriptionView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def post(self, request):

        user_id = request.data.get("user_id")
        plan_id = request.data.get("plan_id")

        if not user_id or not plan_id:
            return Response(
                {"message": "Both user_id and plan_id are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user_id = int(user_id)
            plan_id = int(plan_id)
        except (TypeError, ValueError):
            return Response(
                {"message": "Invalid user_id or plan_id."},
                status=status.HTTP_400_BAD_REQUEST
            )

        today = timezone.localdate()

        with transaction.atomic():

            user = (
                User.objects
                .select_for_update()
                .filter(
                    id=user_id,
                    role__in=[
                        User.Role.DENTIST,
                        User.Role.LAB,
                    ],
                    is_active=True
                )
                .first()
            )

            if not user:
                return Response(
                    {"message": "Active Dentist or Lab not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            plan = SubscriptionPlan.objects.filter(
                id=plan_id,
                is_active=True
            ).first()

            if not plan:
                return Response(
                    {"message": "Active subscription plan not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            subscription = (
                UserSubscription.objects
                .select_for_update()
                .filter(user=user)
                .first()
            )

            if (
                subscription
                and subscription.is_active
                and subscription.end_date >= today
            ):
                # Active subscription: extend after current expiry.
                start_date = subscription.start_date
                renewal_start_date = subscription.end_date
                end_date = renewal_start_date + timedelta(
                    days=plan.duration_days
                )

                subscription.plan = plan
                subscription.end_date = end_date
                subscription.is_active = True

                subscription.save(
                    update_fields=[
                        "plan",
                        "end_date",
                        "is_active",
                    ]
                )

                action = "extended"

            else:
                # First assignment or expired subscription:
                # start a new subscription from today.
                start_date = today
                end_date = today + timedelta(
                    days=plan.duration_days
                )

                if subscription:
                    subscription.plan = plan
                    subscription.start_date = start_date
                    subscription.end_date = end_date
                    subscription.is_active = True

                    subscription.save(
                        update_fields=[
                            "plan",
                            "start_date",
                            "end_date",
                            "is_active",
                        ]
                    )

                else:
                    subscription = UserSubscription.objects.create(
                        user=user,
                        plan=plan,
                        start_date=start_date,
                        end_date=end_date,
                        is_active=True
                    )

                action = "assigned"

        return Response(
            {
                "message": (
                    "Subscription extended successfully."
                    if action == "extended"
                    else "Subscription assigned successfully."
                ),
                "action": action,
                "user_id": user.id,
                "user_email": user.email,
                "plan_id": plan.id,
                "plan_name": plan.name,
                "start_date": start_date,
                "end_date": end_date,
                "is_active": subscription.is_active,
            },
            status=(
                status.HTTP_200_OK
                if action == "extended"
                else status.HTTP_201_CREATED
            )
        )


# --------------------------------------------------
# ADMIN: LIST AND CREATE PLANS
# --------------------------------------------------

class AdminSubscriptionPlanListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):

        plans = SubscriptionPlan.objects.all().order_by("id")

        serializer = SubscriptionPlanSerializer(
            plans,
            many=True
        )

        return Response(serializer.data)

    def post(self, request):

        serializer = SubscriptionPlanSerializer(
            data=request.data
        )

        if serializer.is_valid():
            plan = serializer.save()

            return Response(
                SubscriptionPlanSerializer(plan).data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# --------------------------------------------------
# ADMIN: VIEW, UPDATE AND DEACTIVATE PLANS
# --------------------------------------------------

class AdminSubscriptionPlanDetailView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def get_plan(self, pk):

        return SubscriptionPlan.objects.filter(
            id=pk
        ).first()

    def get(self, request, pk):

        plan = self.get_plan(pk)

        if not plan:
            return Response(
                {"message": "Subscription plan not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(
            SubscriptionPlanSerializer(plan).data
        )

    def patch(self, request, pk):

        plan = self.get_plan(pk)

        if not plan:
            return Response(
                {"message": "Subscription plan not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = SubscriptionPlanSerializer(
            plan,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def delete(self, request, pk):

        with transaction.atomic():

            plan = (
                SubscriptionPlan.objects
                .select_for_update()
                .filter(id=pk)
                .first()
            )

            if not plan:
                return Response(
                    {"message": "Subscription plan not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            plan.is_active = False

            plan.save(update_fields=["is_active"])

        return Response(
            {
                "message": "Subscription plan deactivated successfully."
            },
            status=status.HTTP_200_OK
        )


# --------------------------------------------------
# ADMIN: VIEW ALL USER SUBSCRIPTIONS
# --------------------------------------------------

class AdminSubscriptionListView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):

        subscriptions = (
            UserSubscription.objects
            .select_related("user", "plan")
            .order_by("-start_date")
        )

        serializer = UserSubscriptionSerializer(
            subscriptions,
            many=True
        )

        return Response(serializer.data)


# =====================================================
# RAZORPAY CLIENT
# =====================================================

def get_razorpay_client():
    key_id = settings.RAZORPAY_KEY_ID
    key_secret = settings.RAZORPAY_KEY_SECRET

    if not key_id or not key_secret:
        raise ValueError("Razorpay credentials are missing.")

    return razorpay.Client(auth=(key_id, key_secret))


# =====================================================
# ACTIVATE SUBSCRIPTION AFTER VERIFIED PAYMENT
# =====================================================

def activate_paid_subscription(payment, payment_id):
    """Activate a subscription once for a captured Razorpay payment."""
    with transaction.atomic():
        # Lock the user row to serialize subscription activations for this user.
        User.objects.select_for_update().get(id=payment.user_id)

        payment = (
            SubscriptionPayment.objects
            .select_for_update()
            .select_related("user", "plan")
            .get(id=payment.id)
        )

        if payment.status == SubscriptionPayment.Status.PAID:
            return False

        if SubscriptionPayment.objects.filter(
            razorpay_payment_id=payment_id
        ).exclude(id=payment.id).exists():
            raise ValueError("This Razorpay payment has already been used.")

        today = timezone.localdate()
        subscription = (
            UserSubscription.objects
            .select_for_update()
            .filter(user=payment.user)
            .first()
        )

        if subscription:
            # A paid purchase starts a fresh allowance. If a paid plan is
            # renewed early, preserve the unused time by extending its end.
            current_is_paid = subscription.plan.price > 0
            base_date = (
                max(subscription.end_date, today)
                if current_is_paid and subscription.is_active
                else today
            )
            subscription.plan = payment.plan
            subscription.start_date = today
            subscription.end_date = base_date + timedelta(
                days=payment.plan.duration_days
            )
            subscription.is_active = True
            subscription.orders_used = 0
            subscription.save(update_fields=[
                "plan",
                "start_date",
                "end_date",
                "is_active",
                "orders_used",
                "updated_at",
            ])
        else:
            UserSubscription.objects.create(
                user=payment.user,
                plan=payment.plan,
                start_date=today,
                end_date=today + timedelta(days=payment.plan.duration_days),
                is_active=True,
                orders_used=0,
            )

        payment.razorpay_payment_id = payment_id
        payment.status = SubscriptionPayment.Status.PAID
        payment.paid_at = timezone.now()
        payment.save(update_fields=[
            "razorpay_payment_id", "status", "paid_at"
        ])

        return True


# =====================================================
# CREATE SUBSCRIPTION PAYMENT
# =====================================================

class CreateSubscriptionPaymentView(APIView):
    permission_classes = [IsAuthenticated, IsDentistOrLab]

    def post(self, request):
        try:
            plan_id = int(request.data.get("plan_id"))
        except (TypeError, ValueError):
            return Response(
                {"message": "A valid plan_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        plan = SubscriptionPlan.objects.filter(
            id=plan_id,
            is_active=True,
        ).first()

        if not plan:
            return Response(
                {"message": "Active subscription plan not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        amount_paise = int(plan.price * Decimal("100"))
        if amount_paise <= 0:
            return Response(
                {"message": "Invalid subscription amount."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            client = get_razorpay_client()
            order = client.order.create({
                "amount": amount_paise,
                "currency": "INR",
                "receipt": f"DL-{uuid.uuid4().hex[:20]}",
            })

            payment = SubscriptionPayment.objects.create(
                user=request.user,
                plan=plan,
                amount_paise=amount_paise,
                currency="INR",
                razorpay_order_id=order["id"],
            )

            return Response({
                "message": "Payment order created.",
                "payment_id": payment.id,
                "razorpay_key_id": settings.RAZORPAY_KEY_ID,
                "razorpay_order_id": order["id"],
                "amount": amount_paise,
                "currency": "INR",
                "plan_name": plan.name,
            }, status=status.HTTP_201_CREATED)

        except Exception:
            return Response(
                {"message": "Unable to create payment order."},
                status=status.HTTP_502_BAD_GATEWAY,
            )


# =====================================================
# VERIFY SUBSCRIPTION PAYMENT
# =====================================================

class VerifySubscriptionPaymentView(APIView):
    permission_classes = [IsAuthenticated, IsDentistOrLab]

    def post(self, request):
        order_id = request.data.get("razorpay_order_id")
        payment_id = request.data.get("razorpay_payment_id")
        signature = request.data.get("razorpay_signature")

        if not all([order_id, payment_id, signature]):
            return Response(
                {"message": "Payment details are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment = SubscriptionPayment.objects.filter(
            razorpay_order_id=order_id,
            user=request.user,
        ).first()

        if not payment:
            return Response(
                {"message": "Payment order not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if payment.status == SubscriptionPayment.Status.PAID:
            return Response(
                {"message": "Payment already verified."},
                status=status.HTTP_200_OK,
            )

        try:
            client = get_razorpay_client()
            client.utility.verify_payment_signature({
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            })

            razorpay_payment = client.payment.fetch(payment_id)
            if (
                razorpay_payment.get("status") != "captured"
                or razorpay_payment.get("order_id") != order_id
                or razorpay_payment.get("amount") != payment.amount_paise
                or razorpay_payment.get("currency") != payment.currency
            ):
                return Response(
                    {"message": "Payment details do not match or payment is not captured."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            activated = activate_paid_subscription(payment, payment_id)
            return Response({
                "message": (
                    "Payment verified and subscription activated."
                    if activated else "Payment already verified."
                )
            }, status=status.HTTP_200_OK)

        except Exception:
            return Response(
                {"message": "Payment verification failed."},
                status=status.HTTP_400_BAD_REQUEST,
            )


# =====================================================
# RAZORPAY WEBHOOK
# =====================================================

class RazorpayWebhookView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        webhook_secret = settings.RAZORPAY_WEBHOOK_SECRET
        if not webhook_secret:
            return Response(
                {"message": "Webhook secret is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        signature = request.headers.get("X-Razorpay-Signature")
        if not signature:
            return Response(
                {"message": "Missing webhook signature."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            client = get_razorpay_client()
            body = request.body.decode("utf-8")
            client.utility.verify_webhook_signature(
                body, signature, webhook_secret
            )
            payload = json.loads(body)
            event = payload.get("event")

            if event == "payment.captured":
                entity = payload["payload"]["payment"]["entity"]
                order_id = entity.get("order_id")
                payment_id = entity.get("id")

                payment = SubscriptionPayment.objects.filter(
                    razorpay_order_id=order_id,
                ).first()

                if payment:
                    if (
                        entity.get("status") != "captured"
                        or entity.get("amount") != payment.amount_paise
                        or entity.get("currency") != payment.currency
                        or not payment_id
                    ):
                        return Response(
                            {"message": "Payment details do not match."},
                            status=status.HTTP_400_BAD_REQUEST,
                        )
                    activate_paid_subscription(payment, payment_id)

            elif event == "payment.failed":
                entity = payload["payload"]["payment"]["entity"]
                SubscriptionPayment.objects.filter(
                    razorpay_order_id=entity.get("order_id"),
                    status=SubscriptionPayment.Status.CREATED,
                ).update(status=SubscriptionPayment.Status.FAILED)

            # Unknown events are acknowledged so Razorpay does not retry them.
            return Response(
                {"message": "Webhook processed."},
                status=status.HTTP_200_OK,
            )

        except Exception:
            return Response(
                {"message": "Invalid or unprocessable webhook."},
                status=status.HTTP_400_BAD_REQUEST,
            )

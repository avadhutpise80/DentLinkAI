from django.db.models import Count, Sum, Q
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from accounts.models import User
from accounts.permissions import IsAdmin
from patients.models import Patient
from orders.models import Order
from billing.models import Invoice
from subscriptions.models import SubscriptionPlan, UserSubscription


class AdminDashboardView(APIView):

    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):

        users = User.objects.all()
        orders = Order.objects.all()
        invoices = Invoice.objects.all()

        order_counts = orders.values("status").annotate(
            total=Count("id")
        )

        order_status = {
            item["status"]: item["total"]
            for item in order_counts
        }

        invoice_totals = invoices.aggregate(
            revenue=Sum(
                "total_amount",
                filter=Q(status="PAID")
            ),
            pending=Count(
                "id",
                filter=Q(status="PENDING")
            ),
            paid=Count(
                "id",
                filter=Q(status="PAID")
            )
        )

        active_subscriptions = UserSubscription.objects.filter(
            is_active=True,
            end_date__gte=timezone.now().date()
        ).count()

        return Response({

            "users": {
                "total": users.count(),
                "dentists": users.filter(role="DENTIST").count(),
                "labs": users.filter(role="LAB").count(),
                "admins": users.filter(role="ADMIN").count(),
                "active": users.filter(is_active=True).count(),
                "inactive": users.filter(is_active=False).count()
            },

            "patients": {
                "total": Patient.objects.count()
            },

            "orders": {
                "total": orders.count(),
                "pending": order_status.get("PENDING", 0),
                "accepted": order_status.get("ACCEPTED", 0),
                "in_progress": order_status.get("IN_PROGRESS", 0),
                "ready": order_status.get("READY", 0),
                "delivered": order_status.get("DELIVERED", 0),
                "cancelled": order_status.get("CANCELLED", 0)
            },

            "invoices": {
                "total": invoices.count(),
                "paid": invoice_totals["paid"],
                "pending": invoice_totals["pending"],
                "revenue": str(invoice_totals["revenue"] or 0)
            },

            "subscriptions": {
                "total": UserSubscription.objects.count(),
                "active": active_subscriptions,
                "plans": SubscriptionPlan.objects.count()
            }

        })
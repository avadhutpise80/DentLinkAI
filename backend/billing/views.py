
from django.db import models, transaction
from django.db.models import Sum, Count, Q
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from orders.models import Order
from accounts.models import User
from accounts.permissions import IsAdmin
from .models import Invoice
from .serializers import InvoiceSerializer


class InvoiceView(APIView):
    """Dentist and assigned Lab can view/generate an invoice after delivery."""
    permission_classes = [IsAuthenticated]

    def get(self, request, order_id):
        order = (
            Order.objects
            .filter(id=order_id)
            .filter(
                models.Q(dentist=request.user) |
                models.Q(lab=request.user)
            )
            .first()
        )

        if not order:
            return Response(
                {"message": "Order not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if order.status != Order.Status.DELIVERED:
            return Response(
                {"message": "Invoice is available after the order is delivered."},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():
            invoice, _ = Invoice.objects.get_or_create(
                order=order,
                defaults={
                    "invoice_number": f"INV-{order.id:05d}",
                    "total_amount": order.total_amount,
                }
            )

        return Response(InvoiceSerializer(invoice).data)


class InvoiceStatusView(APIView):
    """Assigned Lab records offline payment; Admin can also update status."""
    permission_classes = [IsAuthenticated]

    def patch(self, request, invoice_id):
        invoice = (
            Invoice.objects
            .select_related("order")
            .filter(id=invoice_id)
            .first()
        )

        if not invoice:
            return Response(
                {"message": "Invoice not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if request.user.role == User.Role.LAB:
            if invoice.order.lab_id != request.user.id:
                return Response(
                    {"message": "You cannot update this invoice."},
                    status=status.HTTP_403_FORBIDDEN
                )
        elif request.user.role != User.Role.ADMIN:
            return Response(
                {"message": "Only the assigned Lab or Admin can update this invoice."},
                status=status.HTTP_403_FORBIDDEN
            )

        new_status = request.data.get("status")

        if new_status not in (
            Invoice.Status.PENDING,
            Invoice.Status.PAID
        ):
            return Response(
                {"message": "Invalid invoice status."},
                status=status.HTTP_400_BAD_REQUEST
            )

        payment_method = request.data.get("payment_method", "")
        allowed_methods = {
            choice[0] for choice in Invoice.PaymentMethod.choices
        }

        if new_status == Invoice.Status.PAID:
            if payment_method and payment_method not in allowed_methods:
                return Response(
                    {"message": "Invalid payment method."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if request.user.role == User.Role.LAB and not payment_method:
                return Response(
                    {"message": "Lab must select a payment method."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        with transaction.atomic():
            invoice = Invoice.objects.select_for_update().get(id=invoice_id)
            invoice.status = new_status

            if new_status == Invoice.Status.PAID:
                invoice.payment_method = payment_method
                invoice.paid_at = invoice.paid_at or timezone.now()
            else:
                invoice.payment_method = ""
                invoice.paid_at = None

            invoice.save(
                update_fields=["status", "payment_method", "paid_at"]
            )

        return Response(InvoiceSerializer(invoice).data)


class AdminInvoiceListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        invoices = (
            Invoice.objects
            .select_related(
                "order",
                "order__dentist",
                "order__lab",
                "order__patient"
            )
            .order_by("-generated_at")
        )

        return Response(InvoiceSerializer(invoices, many=True).data)


class AdminInvoiceSummaryView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        summary = Invoice.objects.aggregate(
            total_invoices=Count("id"),
            paid_invoices=Count(
                "id",
                filter=Q(status=Invoice.Status.PAID)
            ),
            pending_invoices=Count(
                "id",
                filter=Q(status=Invoice.Status.PENDING)
            ),
            total_revenue=Sum(
                "total_amount",
                filter=Q(status=Invoice.Status.PAID)
            )
        )

        summary["total_revenue"] = summary["total_revenue"] or 0

        return Response(summary)

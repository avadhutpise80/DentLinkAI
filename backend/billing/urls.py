
from django.urls import path

from .views import (
    InvoiceView,
    InvoiceStatusView,
    AdminInvoiceListView,
    AdminInvoiceSummaryView,
)

urlpatterns = [
    path("<int:order_id>/", InvoiceView.as_view(), name="invoice-detail"),
    path(
        "<int:invoice_id>/status/",
        InvoiceStatusView.as_view(),
        name="invoice-status"
    ),
    path(
        "admin/all/",
        AdminInvoiceListView.as_view(),
        name="admin-invoice-list"
    ),
    path(
        "admin/summary/",
        AdminInvoiceSummaryView.as_view(),
        name="admin-invoice-summary"
    ),
]

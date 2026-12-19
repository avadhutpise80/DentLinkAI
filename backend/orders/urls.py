
from django.urls import path

from .views import (
    OrderListCreateView,
    OrderDetailView,
    DentistOrderCancelView,
    DentistDashboardStatsView,
    LabOrderListView,
    LabOrderStatusView,
    LabOrderDeliveryUpdateView,
    OrderMessageView,
    LabDashboardStatsView,
)

urlpatterns = [
    path(
        "",
        OrderListCreateView.as_view(),
        name="order-list-create"
    ),

    path(
        "<int:pk>/",
        OrderDetailView.as_view(),
        name="order-detail"
    ),

    path(
        "<int:pk>/cancel/",
        DentistOrderCancelView.as_view(),
        name="dentist-order-cancel"
    ),

    path(
        "dentist/dashboard-stats/",
        DentistDashboardStatsView.as_view(),
        name="dentist-dashboard-stats"
    ),

    path(
        "lab/",
        LabOrderListView.as_view(),
        name="lab-order-list"
    ),

    path(
        "lab/dashboard-stats/",
        LabDashboardStatsView.as_view(),
        name="lab-dashboard-stats"
    ),

    path(
        "lab/<int:pk>/status/",
        LabOrderStatusView.as_view(),
        name="lab-order-status"
    ),

    path(
        "lab/<int:pk>/delivery/",
        LabOrderDeliveryUpdateView.as_view(),
        name="lab-order-delivery-update"
    ),

    path(
        "<int:pk>/messages/",
        OrderMessageView.as_view(),
        name="order-messages"
    ),
]

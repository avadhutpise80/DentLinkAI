from django.urls import path

from .views import (
    SubscriptionPlanListView,
    MySubscriptionView,
    AssignSubscriptionView,
    AdminSubscriptionPlanListCreateView,
    AdminSubscriptionPlanDetailView,
    AdminSubscriptionListView,
    CreateSubscriptionPaymentView,
    VerifySubscriptionPaymentView,
    RazorpayWebhookView,
)

urlpatterns = [
    path("payments/create/", CreateSubscriptionPaymentView.as_view(), name="subscription-payment-create"),
    path("payments/verify/", VerifySubscriptionPaymentView.as_view(), name="subscription-payment-verify"),
    path("payments/webhook/", RazorpayWebhookView.as_view(), name="razorpay-webhook"),
    path(
        "plans/",
        SubscriptionPlanListView.as_view(),
        name="subscription-plans"
    ),

    path(
        "my/",
        MySubscriptionView.as_view(),
        name="my-subscription"
    ),

    path(
        "assign/",
        AssignSubscriptionView.as_view(),
        name="assign-subscription"
    ),

    path(
        "admin/plans/",
        AdminSubscriptionPlanListCreateView.as_view(),
        name="admin-subscription-plans"
    ),

    path(
        "admin/plans/<int:pk>/",
        AdminSubscriptionPlanDetailView.as_view(),
        name="admin-subscription-plan-detail"
    ),

    path(
        "admin/all/",
        AdminSubscriptionListView.as_view(),
        name="admin-all-subscriptions"
    ),
]
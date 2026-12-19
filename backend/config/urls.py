
from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import TokenRefreshView


urlpatterns = [
    # Django Admin
    path("admin/", admin.site.urls),

    # Authentication
    path("api/auth/", include("accounts.urls")),

    # JWT Token Refresh
    path(
        "api/auth/token/refresh/",
        TokenRefreshView.as_view(),
        name="token-refresh",
    ),

    # Patients
    path("api/patients/", include("patients.urls")),

    # Materials
    path("api/materials/", include("materials.urls")),

    # Orders
    path("api/orders/", include("orders.urls")),

    # Subscriptions
    path("api/subscriptions/", include("subscriptions.urls")),

    # Billing
    path("api/billing/", include("billing.urls")),

    # Notifications
    path("api/notifications/", include("notifications.urls")),
]

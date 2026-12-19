from django.urls import path

from .views import (
    LabProfileView,
    RegisterView,
    LoginView,
    ProfileView,
    AdminUserListView,
    AdminUserStatusView,
    ForgotPasswordView,
    ResetPasswordView,
)
from .views import (
    LabProfileView,
    AdminProfileView,
    RegisterView,
    LoginView,
    ProfileView,
    AdminUserListView,
    AdminUserStatusView,
    ForgotPasswordView,
    ResetPasswordView,
)

from .dashboard import AdminDashboardView


urlpatterns = [
    path("forgot-password/", ForgotPasswordView.as_view(), name="forgot-password"),
    path("reset-password/", ResetPasswordView.as_view(), name="reset-password"),

    path(
        "register/",
        RegisterView.as_view(),
        name="register"
    ),

    path(
        "login/",
        LoginView.as_view(),
        name="login"
    ),

    path(
        "profile/",
        ProfileView.as_view(),
        name="profile"
    ),

    path(
        "admin/users/",
        AdminUserListView.as_view(),
        name="admin-users"
    ),

    path(
        "admin/users/<int:pk>/status/",
        AdminUserStatusView.as_view(),
        name="admin-user-status"
    ),

    path(
        "admin/dashboard/",
        AdminDashboardView.as_view(),
        name="admin-dashboard"
    ),

    path("lab-profile/", LabProfileView.as_view(), name="lab-profile"),

    path(
    "admin/profile/",
    AdminProfileView.as_view(),
    name="admin-profile"
),

]
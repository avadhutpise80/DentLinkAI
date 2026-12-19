
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from rest_framework_simplejwt.tokens import RefreshToken

from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.core.exceptions import ValidationError
from django.conf import settings
from django.core.mail import send_mail

from .serializers import RegisterSerializer, LoginSerializer
from .permissions import IsAdmin, IsDentist, IsLab
from .models import User


# =====================================================
# USER REGISTRATION
# =====================================================

class RegisterView(APIView):
    permission_classes = []

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()

            return Response({
                "message": "Registration successful",
                "user_id": user.id,
                "email": user.email,
                "role": user.role,
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# =====================================================
# USER LOGIN
# =====================================================

class LoginView(APIView):
    permission_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.validated_data["user"]
            refresh = RefreshToken.for_user(user)

            return Response({
                "message": "Login successful",
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": {
                    "id": user.id,
                    "email": user.email,
                    "name": user.name,
                    "role": user.role,
                }
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# =====================================================
# DENTIST PROFILE
# =====================================================

class ProfileView(APIView):
    permission_classes = [IsAuthenticated, IsDentist]

    def get(self, request):
        user = request.user

        return Response({
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "mobile": user.mobile,
            "address": user.address,
            "city": user.city,
            "state": user.state,
            "clinic_name": getattr(
                getattr(user, "dentist_profile", None), "clinic_name", ""
            ),
        })

    def patch(self, request):
        user = request.user
        allowed = ["name", "mobile", "address", "city", "state"]
        changed = []

        for field in allowed:
            if field in request.data:
                setattr(user, field, str(request.data[field]).strip())
                changed.append(field)

        if changed:
            user.save(update_fields=changed)

        if "clinic_name" in request.data:
            user.dentist_profile.clinic_name = str(
                request.data["clinic_name"]
            ).strip()
            user.dentist_profile.save(update_fields=["clinic_name"])

        return self.get(request)


# =====================================================
# LAB PROFILE
# =====================================================

class LabProfileView(APIView):
    permission_classes = [IsAuthenticated, IsLab]

    def get(self, request):
        user = request.user

        return Response({
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "mobile": user.mobile,
            "address": user.address,
            "city": user.city,
            "state": user.state,
            "lab_name": getattr(
                getattr(user, "lab_profile", None), "lab_name", ""
            ),
        })

    def patch(self, request):
        user = request.user
        allowed = ["name", "mobile", "address", "city", "state"]
        changed = []

        for field in allowed:
            if field in request.data:
                setattr(user, field, str(request.data[field]).strip())
                changed.append(field)

        if changed:
            user.save(update_fields=changed)

        if "lab_name" in request.data:
            user.lab_profile.lab_name = str(
                request.data["lab_name"]
            ).strip()
            user.lab_profile.save(update_fields=["lab_name"])

        return self.get(request)


# =====================================================
# ADMIN PROFILE
# =====================================================

class AdminProfileView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        user = request.user

        return Response({
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "role": user.role,
            "mobile": user.mobile,
            "address": user.address,
            "city": user.city,
            "state": user.state,
        })

# =====================================================
# ADMIN - USER LIST
# =====================================================

class AdminUserListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        users = User.objects.all().order_by("-date_joined")

        data = [{
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "mobile": user.mobile,
            "city": user.city,
            "is_active": user.is_active,
        } for user in users]

        return Response(data, status=status.HTTP_200_OK)


# =====================================================
# ADMIN - ACTIVATE / DEACTIVATE USER
# =====================================================

class AdminUserStatusView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def patch(self, request, pk):
        user = User.objects.filter(id=pk).first()

        if not user:
            return Response(
                {"message": "User not found"},
                status=status.HTTP_404_NOT_FOUND
            )

        is_active = request.data.get("is_active")

        if not isinstance(is_active, bool):
            return Response(
                {"message": "is_active must be true or false"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if user.id == request.user.id and not is_active:
            return Response(
                {"message": "You cannot deactivate your own account"},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.is_active = is_active
        user.save(update_fields=["is_active"])

        return Response({
            "message": "User status updated",
            "user_id": user.id,
            "is_active": user.is_active,
        }, status=status.HTTP_200_OK)


# =====================================================
# FORGOT PASSWORD
# =====================================================

class ForgotPasswordView(APIView):
    permission_classes = []

    def post(self, request):
        email = request.data.get("email", "")

        if not isinstance(email, str) or not email.strip():
            return Response(
                {"message": "Email is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        email = email.strip().lower()

        response_data = {
            "message": (
                "If the account exists, password reset instructions "
                "will be sent."
            )
        }

        user = User.objects.filter(email__iexact=email).first()

        if not user or not user.is_active:
            return Response(response_data, status=status.HTTP_200_OK)

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)

        frontend_url = getattr(
            settings,
            "FRONTEND_URL",
            "http://localhost:5173"
        ).rstrip("/")

        reset_link = (
            f"{frontend_url}/reset-password"
            f"?uid={uid}&token={token}"
        )

        send_mail(
            subject="Reset your DentLinkAI password",
            message=(
                f"Hello {user.name or 'User'},\n\n"
                "We received a request to reset your DentLinkAI password.\n\n"
                f"Reset your password using this link:\n{reset_link}\n\n"
                "If you did not request this, please ignore this email."
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )

        if settings.DEBUG:
            print("\nPASSWORD RESET LINK:")
            print(reset_link)
            print()

        return Response(response_data, status=status.HTTP_200_OK)


# =====================================================
# RESET PASSWORD
# =====================================================

class ResetPasswordView(APIView):
    permission_classes = []

    def post(self, request):
        uid = request.data.get("uid")
        token = request.data.get("token")
        new_password = request.data.get("new_password")

        if not all([uid, token, new_password]):
            return Response(
                {"message": "uid, token and new_password are required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not isinstance(uid, str) or not isinstance(token, str):
            return Response(
                {"message": "Invalid reset link"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not isinstance(new_password, str):
            return Response(
                {"message": "Invalid password"},
                status=status.HTTP_400_BAD_REQUEST
            )

        uid = uid.strip()
        token = token.strip()

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id, is_active=True)

        except (
            ValueError,
            TypeError,
            OverflowError,
            User.DoesNotExist
        ):
            return Response(
                {"message": "Invalid reset link"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"message": "Invalid or expired reset token"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_password(new_password, user)

        except ValidationError as error:
            return Response(
                {"password": error.messages},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(new_password)
        user.save(update_fields=["password"])

        return Response(
            {"message": "Password reset successful"},
            status=status.HTTP_200_OK
        )

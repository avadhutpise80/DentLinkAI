
from django.shortcuts import get_object_or_404
from django.db import transaction

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .models import Patient
from .serializers import PatientSerializer
from accounts.permissions import IsDentist


# --------------------------------------------------
# DENTIST: LIST AND CREATE PATIENTS
# --------------------------------------------------

class PatientListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsDentist]

    def get(self, request):

        patients = Patient.objects.filter(
            dentist=request.user
        ).order_by("-created_at")

        serializer = PatientSerializer(
            patients,
            many=True
        )

        return Response(serializer.data)

    def post(self, request):

        serializer = PatientSerializer(data=request.data)

        if serializer.is_valid():

            patient = serializer.save(
                dentist=request.user
            )

            return Response(
                PatientSerializer(patient).data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# --------------------------------------------------
# DENTIST: VIEW, UPDATE AND DELETE OWN PATIENTS
# --------------------------------------------------

class PatientDetailView(APIView):

    permission_classes = [IsAuthenticated, IsDentist]

    def get_patient(self, request, pk):

        return get_object_or_404(
            Patient,
            id=pk,
            dentist=request.user
        )

    def get(self, request, pk):

        patient = self.get_patient(request, pk)

        return Response(
            PatientSerializer(patient).data
        )

    def put(self, request, pk):

        patient = self.get_patient(request, pk)

        serializer = PatientSerializer(
            patient,
            data=request.data
        )

        if serializer.is_valid():

            serializer.save(
                dentist=request.user
            )

            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request, pk):

        patient = self.get_patient(request, pk)

        serializer = PatientSerializer(
            patient,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():

            serializer.save(
                dentist=request.user
            )

            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def delete(self, request, pk):

        with transaction.atomic():

            patient = (
                Patient.objects
                .select_for_update()
                .filter(
                    id=pk,
                    dentist=request.user
                )
                .first()
            )

            if not patient:
                return Response(
                    {"message": "Patient not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            patient.delete()

        return Response(
            {"message": "Patient deleted successfully."},
            status=status.HTTP_200_OK
        )

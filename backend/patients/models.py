from django.db import models
from accounts.models import User


class Patient(models.Model):

    dentist = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="patients"
    )

    name = models.CharField(max_length=150)
    age = models.PositiveIntegerField()
    gender = models.CharField(max_length=20)
    mobile = models.CharField(max_length=20)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
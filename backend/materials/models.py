from django.db import models
from accounts.models import User


class Material(models.Model):

    lab = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="materials"
    )

    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class LabMaterialPrice(models.Model):

    lab = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="material_prices"
    )

    material = models.ForeignKey(
        Material,
        on_delete=models.CASCADE,
        related_name="lab_prices"
    )

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("lab", "material")

    def __str__(self):
        return f"{self.lab.email} - {self.material.name}"
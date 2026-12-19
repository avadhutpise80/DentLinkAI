from django.contrib import admin
from .models import User, DentistProfile, LabProfile
# Register your models here.
admin.site.register(User)
admin.site.register(DentistProfile)
admin.site.register(LabProfile)
import os
import uuid

from django.conf import settings
from django.db import models


def inspection_upload_path(_instance, filename):
    """Nama file acak agar alamat foto di /media/ tidak bisa ditebak."""
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ('.jpg', '.jpeg', '.png'):
        ext = '.jpg'
    return f'uploads/{uuid.uuid4().hex}{ext}'


class InspectionRecord(models.Model):
    """Model for storing road damage inspection records"""
    
    CLASS_CHOICES = [
        ('Crack', 'Crack'),
        ('Pothole', 'Pothole'),
        ('Surface Erosion', 'Surface Erosion'),
        ('Normal', 'Normal'),
    ]
    
    image = models.ImageField(upload_to=inspection_upload_path)
    class_label = models.CharField(max_length=20, choices=CLASS_CHOICES)
    confidence_score = models.FloatField()
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    location_name = models.CharField(max_length=255, blank=True, default='')
    captured_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.class_label} - {self.confidence_score:.2f} ({self.created_at})"


def avatar_upload_path(_instance, _filename):
    """Foto profil selalu disimpan ulang sebagai JPEG dengan nama acak."""
    return f'avatars/{uuid.uuid4().hex}.jpg'


class UserProfile(models.Model):
    """Data tambahan akun (saat ini hanya foto profil). Role tetap dari is_staff/is_superuser."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='profile')
    avatar = models.ImageField(upload_to=avatar_upload_path, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'Profil {self.user.username}'

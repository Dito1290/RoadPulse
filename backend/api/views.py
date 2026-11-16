from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.http import JsonResponse
from datetime import date, timedelta

from django.db.models import Avg, Count, Q
from django.db.models.functions import TruncDate
from django.utils import timezone
from django.core.paginator import Paginator
from .models import InspectionRecord, UserProfile
from .serializers import InspectionRecordSerializer, ClassifyRequestSerializer
from ai_model.model_loader import ModelUnavailableError, predict_image
from ai_model.preprocessor import validate_image
from django.contrib.auth import authenticate
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.throttling import ScopedRateThrottle
from django.db import DatabaseError
import logging

logger = logging.getLogger(__name__)
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from .serializers import (
    DashboardStatsResponseSerializer,
    ErrorResponseSerializer,
    InspectionHistoryResponseSerializer,
    InspectionMapPointSerializer,
    LoginRequestSerializer,
    AvatarRequestSerializer,
    LoginResponseSerializer,
    MeResponseSerializer,
    RegisterRequestSerializer,
    UserListItemSerializer,
    RegisterResponseSerializer,
)


def api_v1_root(_request):
    return JsonResponse({
        'message': 'RoadPulse API is running',
        'endpoints': {
            'classify': '/api/v1/classify/',
            'dashboard_stats': '/api/v1/dashboard/stats/',
            'dashboard_history': '/api/v1/dashboard/history/',
            'dashboard_map': '/api/v1/dashboard/map/',
            'login': '/api/v1/auth/login/',
            'register': '/api/v1/auth/register/',
            'logout': '/api/v1/auth/logout/',
            'me': '/api/v1/auth/me/',
            'me_avatar': '/api/v1/auth/me/avatar/',
            'users': '/api/v1/users/',
            'openapi_schema': '/api/schema/',
            'swagger_ui': '/api/docs/',
            'redoc': '/api/redoc/',
        },
    })


def user_role(user):
    """Role diturunkan dari flag bawaan Django; hanya staff/superuser yang 'admin'."""
    return 'admin' if (user.is_staff or user.is_superuser) else 'user'


def auth_payload(user, token):
    return {'token': token.key, 'username': user.username, 'role': user_role(user), 'is_staff': user.is_staff}


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    @extend_schema(
        operation_id='login',
        summary='Masuk dan memperoleh token API',
        request=LoginRequestSerializer,
        responses={
            200: LoginResponseSerializer,
            401: OpenApiResponse(response=ErrorResponseSerializer, description='Username atau kata sandi salah.'),
        },
    )
    def post(self, request):
        user = authenticate(
            username=request.data.get('username'),
            password=request.data.get('password'),
        )
        if not user:
            return Response({'error': 'Username atau kata sandi salah'},
                            status=status.HTTP_401_UNAUTHORIZED)
        token, _ = Token.objects.get_or_create(user=user)
        return Response(auth_payload(user, token))


class RegisterView(APIView):
    """Membuat akun pengguna biasa lalu langsung mengembalikan token (tanpa hak staff/admin)."""
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'register'

    @extend_schema(
        operation_id='register',
        summary='Daftar akun baru dan memperoleh token API',
        request=RegisterRequestSerializer,
        responses={
            201: RegisterResponseSerializer,
            400: OpenApiResponse(response=ErrorResponseSerializer, description='Data pendaftaran tidak valid.'),
        },
    )
    def post(self, request):
        from django.contrib.auth.models import User

        serializer = RegisterRequestSerializer(data=request.data)
        if not serializer.is_valid():
            fields = {k: [str(m) for m in (v if isinstance(v, list) else [v])] for k, v in serializer.errors.items()}
            first = next(iter(fields.values()))[0]
            return Response({'error': first, 'fields': fields}, status=status.HTTP_400_BAD_REQUEST)
        data = serializer.validated_data
        # Hanya username & password yang dipakai: field lain (is_staff, role, dst.) diabaikan,
        # sehingga pendaftaran publik tidak pernah menghasilkan akun admin.
        user = User.objects.create_user(username=data['username'], password=data['password'])
        token, _ = Token.objects.get_or_create(user=user)
        return Response(auth_payload(user, token), status=status.HTTP_201_CREATED)


def avatar_url(user):
    profile = UserProfile.objects.filter(user=user).first()
    return profile.avatar.url if profile and profile.avatar else None


def me_payload(user):
    return {
        'id': user.id,
        'username': user.username,
        'role': user_role(user),
        'is_staff': user.is_staff,
        'is_superuser': user.is_superuser,
        'email': user.email,
        'full_name': user.get_full_name(),
        'avatar_url': avatar_url(user),
        'date_joined': user.date_joined,
        'last_login': user.last_login,
    }


class MeView(APIView):
    """Identitas akun pemilik token; sumber kebenaran nama & role untuk dashboard."""
    permission_classes = [IsAuthenticated]

    @extend_schema(operation_id='me', summary='Ambil identitas pengguna yang sedang login', responses=MeResponseSerializer)
    def get(self, request):
        return Response(me_payload(request.user))

class ClassifyView(APIView):
    """
    API endpoint for image classification
    POST /api/v1/classify/
    """
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'classify'
    
    @extend_schema(
        operation_id='classifyImage',
        summary='Klasifikasikan gambar kondisi jalan',
        description='Unggah gambar JPEG/PNG (maksimal 10 MB). Data GPS dan waktu foto bersifat opsional.',
        request={
            'multipart/form-data': ClassifyRequestSerializer,
        },
        responses={
            201: InspectionRecordSerializer,
            400: OpenApiResponse(response=ErrorResponseSerializer, description='Data atau gambar tidak valid.'),
            503: OpenApiResponse(response=ErrorResponseSerializer, description='Model klasifikasi belum tersedia.'),
            500: OpenApiResponse(description='Terjadi kesalahan saat melakukan prediksi.'),
        },
    )
    def post(self, request):
        # Validate request data
        serializer = ClassifyRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {'error': 'Invalid request data', 'details': serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        image_file = serializer.validated_data['image']
        latitude = serializer.validated_data.get('latitude')
        longitude = serializer.validated_data.get('longitude')
        location_name = serializer.validated_data.get('location_name', '')
        captured_at = serializer.validated_data.get('captured_at')
        
        # Validate image
        is_valid, error_msg = validate_image(image_file)
        if not is_valid:
            return Response(
                {'error': error_msg},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Create inspection record (save image first)
        inspection = InspectionRecord(
            image=image_file,
            latitude=latitude,
            longitude=longitude,
            location_name=location_name,
            captured_at=captured_at,
            class_label='Processing',  # Temporary
            confidence_score=0.0
        )
        try:
            inspection.save()
        except (DatabaseError, OSError) as e:
            logger.exception('Gagal menyimpan inspeksi')
            return Response(
                {'error': 'Gagal menyimpan data inspeksi ke database. Coba lagi nanti.', 'details': str(e)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        
        try:
            # Get prediction from AI model
            prediction = predict_image(inspection.image.path)
            
            # Update inspection record with prediction
            inspection.class_label = prediction['class_label']
            inspection.confidence_score = prediction['confidence_score']
            inspection.save()
            
            # Return response
            response_serializer = InspectionRecordSerializer(inspection)
            return Response(response_serializer.data, status=status.HTTP_201_CREATED)
            
        except ModelUnavailableError as e:
            inspection.delete()
            return Response(
                {'error': str(e)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        except Exception as e:
            # Clean up if prediction fails
            logger.exception('Prediksi gagal')
            try:
                inspection.delete()
            except DatabaseError:
                pass
            return Response(
                {'error': 'Prediction failed', 'details': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class MeAvatarView(APIView):
    """Unggah/hapus foto profil milik akun yang login (tidak bisa untuk akun lain)."""
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'avatar'
    MAX_MB = 5
    SIZE = 512

    @extend_schema(
        operation_id='uploadAvatar',
        summary='Unggah foto profil (JPEG/PNG, maks. 5 MB)',
        request={'multipart/form-data': AvatarRequestSerializer},
        responses={200: MeResponseSerializer, 400: OpenApiResponse(response=ErrorResponseSerializer)},
    )
    def post(self, request):
        from io import BytesIO

        from django.core.files.base import ContentFile
        from PIL import Image, ImageOps

        upload = request.FILES.get('avatar')
        if not upload:
            return Response({'error': 'Pilih foto profil terlebih dahulu.'}, status=status.HTTP_400_BAD_REQUEST)
        ok, message = validate_image(upload, max_size_mb=self.MAX_MB)
        if not ok:
            return Response({'error': message}, status=status.HTTP_400_BAD_REQUEST)
        try:
            upload.seek(0)
            img = ImageOps.exif_transpose(Image.open(upload)).convert('RGB')
            # Potong persegi di tengah & simpan ulang: kecil, seragam, tanpa metadata EXIF (mis. GPS).
            img = ImageOps.fit(img, (self.SIZE, self.SIZE), Image.LANCZOS)
            buf = BytesIO()
            img.save(buf, format='JPEG', quality=85, optimize=True)
        except Exception:  # noqa: BLE001 — gambar rusak/tidak didukung
            return Response({'error': 'Foto tidak dapat dibaca. Gunakan JPEG atau PNG lain.'},
                            status=status.HTTP_400_BAD_REQUEST)

        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        old = profile.avatar.name if profile.avatar else None
        profile.avatar.save('avatar.jpg', ContentFile(buf.getvalue()), save=True)
        if old:
            profile.avatar.storage.delete(old)
        return Response(me_payload(request.user))

    @extend_schema(operation_id='deleteAvatar', summary='Hapus foto profil', request=None, responses={200: MeResponseSerializer})
    def delete(self, request):
        profile = UserProfile.objects.filter(user=request.user).first()
        if profile and profile.avatar:
            profile.avatar.delete(save=True)
        return Response(me_payload(request.user))


class UserListView(APIView):
    """Daftar akun untuk menu Pengguna. Hanya staff/admin (diperiksa di server, bukan di frontend)."""
    permission_classes = [IsAdminUser]

    @extend_schema(operation_id='listUsers', summary='Daftar pengguna (khusus administrator)',
                   responses={200: UserListItemSerializer(many=True), 403: OpenApiResponse(response=ErrorResponseSerializer)})
    def get(self, request):
        from django.contrib.auth.models import User

        avatars = {p.user_id: p.avatar.url for p in UserProfile.objects.exclude(avatar='')}
        users = User.objects.order_by('-date_joined')[:500]
        return Response([{
            'id': u.id,
            'username': u.username,
            'full_name': u.get_full_name(),
            'email': u.email,
            'role': user_role(u),
            'is_active': u.is_active,
            'date_joined': u.date_joined,
            'last_login': u.last_login,
            'avatar_url': avatars.get(u.id),
        } for u in users])


class DashboardStatsView(APIView):
    """
    API endpoint for dashboard statistics
    GET /api/v1/dashboard/stats/?days=14
    """
    permission_classes = [IsAuthenticated]
    ALLOWED_DAYS = (7, 14, 30, 90)

    @extend_schema(
        operation_id='getDashboardStats',
        summary='Ambil statistik dashboard',
        parameters=[OpenApiParameter(name='days', type=int, location=OpenApiParameter.QUERY,
                                     description='Periode grafik harian: 7, 14 (bawaan), 30, atau 90 hari.')],
        responses=DashboardStatsResponseSerializer,
    )
    def get(self, request):
        # Get total inspections
        total_inspections = InspectionRecord.objects.count()
        
        # Get class distribution
        class_distribution = {}
        class_counts = InspectionRecord.objects.values('class_label').annotate(
            count=Count('id')
        )
        
        for item in class_counts:
            class_distribution[item['class_label']] = item['count']
        
        # Ensure all classes are present (even with 0 count)
        for class_name in ['Crack', 'Pothole', 'Surface Erosion', 'Normal']:
            if class_name not in class_distribution:
                class_distribution[class_name] = 0
        
        # Get recent inspections
        recent_inspections = InspectionRecord.objects.all()[:5]
        recent_serializer = InspectionRecordSerializer(recent_inspections, many=True)

        # Tambahan (aditif) untuk grafik tren & kualitas data dashboard.
        # ?days= memilih periode grafik (7/14/30/90, bawaan 14); kunci lama `date` & `count` tetap ada.
        try:
            days = int(request.query_params.get('days', 14))
        except ValueError:
            days = 14
        if days not in self.ALLOWED_DAYS:
            days = 14
        today = timezone.localdate()
        start = today - timedelta(days=max(days, 14) - 1)
        per_day = {}
        for row in (InspectionRecord.objects.filter(created_at__date__gte=start)
                    .annotate(day=TruncDate('created_at')).values('day', 'class_label').annotate(count=Count('id'))):
            per_day.setdefault(row['day'], {})[row['class_label']] = row['count']
        classes = ['Crack', 'Pothole', 'Surface Erosion', 'Normal']

        def day_entry(d):
            by_class = {c: per_day.get(d, {}).get(c, 0) for c in classes}
            return {'date': d.isoformat(), 'count': sum(per_day.get(d, {}).values()), 'by_class': by_class}

        all_days = [start + timedelta(days=i) for i in range((today - start).days + 1)]
        daily_counts = [day_entry(d) for d in all_days[-days:]]

        # Perbandingan 7 hari terakhir vs 7 hari sebelumnya (indikator perubahan di kartu statistik)
        def window(days_list):
            out = {c: 0 for c in classes}
            for d in days_list:
                for c, n in per_day.get(d, {}).items():
                    if c in out:
                        out[c] += n
            out['total'] = sum(out.values())
            return out
        current, previous = window(all_days[-7:]), window(all_days[-14:-7])
        weekly_change = {k: {'current': current[k], 'previous': previous[k]} for k in current}

        summary = InspectionRecord.objects.aggregate(
            geotagged=Count('id', filter=Q(latitude__isnull=False, longitude__isnull=False)),
            low_confidence=Count('id', filter=Q(confidence_score__lt=0.5)),
            average_confidence=Avg('confidence_score'),
        )

        return Response({
            'total_inspections': total_inspections,
            'class_distribution': class_distribution,
            'recent_inspections': recent_serializer.data,
            'daily_counts': daily_counts,
            'period_days': days,
            'weekly_change': weekly_change,
            'geotagged_count': summary['geotagged'],
            'low_confidence_count': summary['low_confidence'],
            'average_confidence': summary['average_confidence'],
        })


class LogoutView(APIView):
    """Menghapus token di server sehingga token lama tidak bisa dipakai lagi."""
    permission_classes = [IsAuthenticated]

    @extend_schema(operation_id='logout', summary='Keluar dan mencabut token API', request=None, responses={204: None})
    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class InspectionHistoryView(APIView):
    """Return a page of saved inspections for the dashboard history table.

    Semua parameter filter opsional; tanpa parameter hasilnya sama seperti sebelumnya.
    """
    permission_classes = [IsAuthenticated]

    @extend_schema(
        operation_id='getInspectionHistory',
        summary='Ambil riwayat inspeksi',
        parameters=[
            OpenApiParameter(name='page', type=int, location=OpenApiParameter.QUERY, description='Nomor halaman.'),
            OpenApiParameter(name='q', type=str, location=OpenApiParameter.QUERY, description='Cari nama lokasi.'),
            OpenApiParameter(name='class_label', type=str, location=OpenApiParameter.QUERY,
                             description='Crack, Pothole, Surface Erosion, atau Normal.'),
            OpenApiParameter(name='date_from', type=str, location=OpenApiParameter.QUERY, description='YYYY-MM-DD (waktu analisis).'),
            OpenApiParameter(name='date_to', type=str, location=OpenApiParameter.QUERY, description='YYYY-MM-DD (waktu analisis).'),
            OpenApiParameter(name='confidence', type=str, location=OpenApiParameter.QUERY,
                             description="'low' (< 50%, perlu dicek ulang) atau 'high' (>= 50%)."),
        ],
        responses=InspectionHistoryResponseSerializer,
    )
    def get(self, request):
        params = request.query_params
        records = InspectionRecord.objects.all()
        if params.get('q', '').strip():
            records = records.filter(location_name__icontains=params['q'].strip())
        if params.get('class_label') in dict(InspectionRecord.CLASS_CHOICES):
            records = records.filter(class_label=params['class_label'])
        for key, lookup in (('date_from', 'created_at__date__gte'), ('date_to', 'created_at__date__lte')):
            value = params.get(key)
            if value:
                try:
                    records = records.filter(**{lookup: date.fromisoformat(value)})
                except ValueError:
                    return Response({'error': f'Format {key} harus YYYY-MM-DD.'}, status=status.HTTP_400_BAD_REQUEST)
        if params.get('confidence') == 'low':
            records = records.filter(confidence_score__lt=0.5)
        elif params.get('confidence') == 'high':
            records = records.filter(confidence_score__gte=0.5)

        page = Paginator(records, 10).get_page(params.get('page', 1))
        serializer = InspectionRecordSerializer(
            page.object_list, many=True, context={'request': request}
        )
        return Response({
            'results': serializer.data,
            'page': page.number,
            'total_pages': page.paginator.num_pages,
            'total_records': page.paginator.count,
        })


class InspectionMapView(APIView):
    """Return recent geotagged inspections for the dashboard map."""
    permission_classes = [IsAuthenticated]

    @extend_schema(
        operation_id='getInspectionMap',
        summary='Ambil titik inspeksi untuk peta',
        responses={200: InspectionMapPointSerializer(many=True)},
    )
    def get(self, request):
        points = InspectionRecord.objects.exclude(
            latitude__isnull=True
        ).exclude(
            longitude__isnull=True
        ).values(
            'id', 'class_label', 'confidence_score', 'latitude', 'longitude',
            'location_name', 'captured_at', 'created_at'
        )[:1000]
        return Response(list(points))

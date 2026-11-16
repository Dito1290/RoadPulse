import io
import os
import shutil
import tempfile
from unittest import mock

from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import DatabaseError
from django.test import override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.authtoken.models import Token
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.test import APITestCase

from ai_model.model_loader import ModelUnavailableError
from .models import InspectionRecord, UserProfile

MEDIA = tempfile.mkdtemp(prefix='roadpulse-test-media-')
FAKE_PREDICTION = {'class_label': 'Pothole', 'confidence_score': 0.87}


def image_file(name='jalan.png', fmt='PNG', size=(64, 48), mode='RGB'):
    buf = io.BytesIO()
    Image.new(mode, size, (90, 90, 90)).save(buf, format=fmt)
    content_type = 'image/png' if fmt == 'PNG' else 'image/jpeg'
    return SimpleUploadedFile(name, buf.getvalue(), content_type=content_type)


class BaseTest(APITestCase):
    def setUp(self):
        cache.clear()  # reset penghitung throttle antar test

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def login_as(self, username='petugas'):
        user = User.objects.create_user(username, password='JalanRusak#2026')
        token = Token.objects.create(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')
        return user, token


@override_settings(MEDIA_ROOT=MEDIA)
class ClassifyTests(BaseTest):
    url = '/api/v1/classify/'

    def setUp(self):
        super().setUp()
        self.login_as()

    @mock.patch('api.views.predict_image', return_value=FAKE_PREDICTION)
    def test_classify_saves_record(self, _pred):
        res = self.client.post(self.url, {
            'image': image_file(), 'latitude': -5.39, 'longitude': 105.26, 'location_name': 'Jl. Teuku Umar',
        }, format='multipart')
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.json()['class_label'], 'Pothole')
        rec = InspectionRecord.objects.get()
        self.assertEqual(rec.location_name, 'Jl. Teuku Umar')
        self.assertAlmostEqual(rec.confidence_score, 0.87)

    @mock.patch('api.views.predict_image', return_value=FAKE_PREDICTION)
    def test_classify_accepts_jpeg(self, _pred):
        res = self.client.post(self.url, {'image': image_file('a.jpg', 'JPEG')}, format='multipart')
        self.assertEqual(res.status_code, 201, res.content)

    def test_classify_requires_image(self):
        res = self.client.post(self.url, {}, format='multipart')
        self.assertEqual(res.status_code, 400)
        self.assertIn('error', res.json())

    def test_classify_rejects_non_image(self):
        bad = SimpleUploadedFile('catatan.txt', b'bukan gambar', content_type='text/plain')
        res = self.client.post(self.url, {'image': bad}, format='multipart')
        self.assertEqual(res.status_code, 400)
        self.assertEqual(InspectionRecord.objects.count(), 0)

    @mock.patch('api.views.predict_image', side_effect=ModelUnavailableError('Model tidak ada'))
    def test_model_unavailable_returns_503_and_cleans_up(self, _pred):
        res = self.client.post(self.url, {'image': image_file()}, format='multipart')
        self.assertEqual(res.status_code, 503)
        self.assertEqual(res.json()['error'], 'Model tidak ada')
        self.assertEqual(InspectionRecord.objects.count(), 0)

    @mock.patch('api.views.predict_image', side_effect=RuntimeError('boom'))
    def test_prediction_failure_returns_json_500(self, _pred):
        res = self.client.post(self.url, {'image': image_file()}, format='multipart')
        self.assertEqual(res.status_code, 500)
        self.assertEqual(res['Content-Type'], 'application/json')
        self.assertEqual(InspectionRecord.objects.count(), 0)

    def test_database_failure_returns_json_not_html(self):
        with mock.patch('api.views.InspectionRecord.save', side_effect=DatabaseError('db down')):
            res = self.client.post(self.url, {'image': image_file()}, format='multipart')
        self.assertEqual(res.status_code, 503)
        self.assertEqual(res['Content-Type'], 'application/json')
        self.assertIn('database', res.json()['error'])


@override_settings(MEDIA_ROOT=MEDIA)
class DashboardTests(BaseTest):
    def setUp(self):
        super().setUp()
        self.login_as()
        for i, label in enumerate(['Crack', 'Pothole', 'Normal'] * 4):
            InspectionRecord.objects.create(image=f'uploads/t{i}.jpg', class_label=label, confidence_score=0.9,
                                            latitude=-5.4 if i % 2 else None, longitude=105.2 if i % 2 else None)

    def test_stats(self):
        data = self.client.get('/api/v1/dashboard/stats/').json()
        self.assertEqual(data['total_inspections'], 12)
        self.assertEqual(data['class_distribution']['Surface Erosion'], 0)
        self.assertEqual(data['class_distribution']['Crack'], 4)

    def test_history_paginates_10(self):
        p1 = self.client.get('/api/v1/dashboard/history/?page=1').json()
        p2 = self.client.get('/api/v1/dashboard/history/?page=2').json()
        self.assertEqual(len(p1['results']), 10)
        self.assertEqual(len(p2['results']), 2)
        self.assertEqual(p1['total_records'], 12)

    def test_map_only_points_with_gps(self):
        points = self.client.get('/api/v1/dashboard/map/').json()
        self.assertEqual(len(points), 6)

    def test_stats_period_and_weekly_change(self):
        data = self.client.get('/api/v1/dashboard/stats/?days=30').json()
        self.assertEqual(data['period_days'], 30)
        self.assertEqual(len(data['daily_counts']), 30)
        today = data['daily_counts'][-1]
        self.assertEqual(today['count'], 12)
        self.assertEqual(today['by_class'], {'Crack': 4, 'Pothole': 4, 'Surface Erosion': 0, 'Normal': 4})
        self.assertEqual(data['weekly_change']['total'], {'current': 12, 'previous': 0})
        self.assertEqual(data['weekly_change']['Pothole']['current'], 4)
        # nilai tidak dikenal kembali ke bawaan 14
        self.assertEqual(self.client.get('/api/v1/dashboard/stats/?days=999').json()['period_days'], 14)
        self.assertEqual(self.client.get('/api/v1/dashboard/stats/?days=abc').json()['period_days'], 14)

    def test_history_filters(self):
        InspectionRecord.objects.create(image='uploads/f.jpg', class_label='Pothole', confidence_score=0.3,
                                        location_name='Jl. Teuku Umar, Kedaton')
        get = lambda q: self.client.get(f'/api/v1/dashboard/history/?{q}').json()
        self.assertEqual(get('')['total_records'], 13)  # tanpa filter = perilaku lama
        self.assertEqual(get('q=teuku')['total_records'], 1)
        self.assertEqual(get('class_label=Pothole')['total_records'], 5)
        self.assertEqual(get('class_label=Pothole&confidence=low')['total_records'], 1)
        self.assertEqual(get('confidence=high')['total_records'], 12)
        self.assertEqual(get('class_label=Bukan')['total_records'], 13)  # nilai tak dikenal diabaikan
        today = timezone.localdate().isoformat()
        self.assertEqual(get(f'date_from={today}&date_to={today}')['total_records'], 13)
        self.assertEqual(get('date_to=2000-01-01')['total_records'], 0)
        res = self.client.get('/api/v1/dashboard/history/?date_from=kemarin')
        self.assertEqual(res.status_code, 400)

    def test_stats_trend_and_quality_fields(self):
        InspectionRecord.objects.create(image='uploads/low.jpg', class_label='Crack', confidence_score=0.3)
        data = self.client.get('/api/v1/dashboard/stats/').json()
        self.assertEqual(len(data['daily_counts']), 14)
        self.assertEqual(data['daily_counts'][-1]['count'], 13)  # semua dibuat hari ini
        self.assertEqual(sum(d['count'] for d in data['daily_counts']), 13)
        self.assertEqual(data['geotagged_count'], 6)
        self.assertEqual(data['low_confidence_count'], 1)
        self.assertAlmostEqual(data['average_confidence'], (0.9 * 12 + 0.3) / 13)
        # Kunci lama tetap ada (kontrak API tidak berubah)
        self.assertEqual(len(data['recent_inspections']), 5)


class AuthTests(BaseTest):
    def test_register_then_login(self):
        res = self.client.post('/api/v1/auth/register/', {
            'username': 'petugas_kedaton', 'password': 'JalanRusak#2026', 'password_confirm': 'JalanRusak#2026',
        }, format='json')
        self.assertEqual(res.status_code, 201, res.content)
        self.assertTrue(Token.objects.filter(key=res.json()['token']).exists())
        self.assertFalse(User.objects.get(username='petugas_kedaton').is_staff)

        res = self.client.post('/api/v1/auth/login/', {'username': 'petugas_kedaton', 'password': 'JalanRusak#2026'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['username'], 'petugas_kedaton')

    def test_register_rejects_duplicate_username_case_insensitive(self):
        User.objects.create_user('Budi', password='x')
        res = self.client.post('/api/v1/auth/register/', {
            'username': 'budi', 'password': 'JalanRusak#2026', 'password_confirm': 'JalanRusak#2026',
        }, format='json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('username', res.json()['fields'])

    def test_register_rejects_mismatch_and_weak_password(self):
        res = self.client.post('/api/v1/auth/register/', {
            'username': 'andi', 'password': 'JalanRusak#2026', 'password_confirm': 'beda',
        }, format='json')
        self.assertIn('password_confirm', res.json()['fields'])
        res = self.client.post('/api/v1/auth/register/', {
            'username': 'andi', 'password': '12345678', 'password_confirm': '12345678',
        }, format='json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('password', res.json()['fields'])

    def test_register_rejects_invalid_username(self):
        res = self.client.post('/api/v1/auth/register/', {
            'username': 'a b', 'password': 'JalanRusak#2026', 'password_confirm': 'JalanRusak#2026',
        }, format='json')
        self.assertEqual(res.status_code, 400)

    def test_login_wrong_password(self):
        User.objects.create_user('siti', password='JalanRusak#2026')
        res = self.client.post('/api/v1/auth/login/', {'username': 'siti', 'password': 'salah'}, format='json')
        self.assertEqual(res.status_code, 401)
        self.assertEqual(res.json()['error'], 'Username atau kata sandi salah')


class RoleTests(BaseTest):
    """Identitas & role berasal dari akun pemilik token, bukan default admin."""
    register = {'username': 'warga_baru', 'password': 'JalanRusak#2026', 'password_confirm': 'JalanRusak#2026'}

    def test_register_returns_user_role(self):
        res = self.client.post('/api/v1/auth/register/', self.register, format='json')
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.json()['role'], 'user')
        self.assertFalse(res.json()['is_staff'])

    def test_register_ignores_privilege_fields(self):
        payload = {**self.register, 'is_staff': True, 'is_superuser': True, 'role': 'admin'}
        res = self.client.post('/api/v1/auth/register/', payload, format='json')
        self.assertEqual(res.json()['role'], 'user')
        user = User.objects.get(username='warga_baru')
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)

    def test_me_reflects_token_owner(self):
        token = self.client.post('/api/v1/auth/register/', self.register, format='json').json()['token']
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token}')
        me = self.client.get('/api/v1/auth/me/').json()
        self.assertEqual(me['username'], 'warga_baru')
        self.assertEqual(me['role'], 'user')
        self.assertFalse(me['is_staff'])
        self.assertEqual(me['email'], '')
        self.assertIn('full_name', me)

    def test_admin_login_and_me(self):
        User.objects.create_user('kepala_dinas', password='JalanRusak#2026', is_staff=True)
        res = self.client.post('/api/v1/auth/login/', {'username': 'kepala_dinas', 'password': 'JalanRusak#2026'},
                               format='json')
        self.assertEqual(res.json()['role'], 'admin')
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {res.json()['token']}")
        self.assertEqual(self.client.get('/api/v1/auth/me/').json()['role'], 'admin')

    def test_switching_accounts_changes_identity(self):
        self.login_as('akun_a')
        self.assertEqual(self.client.get('/api/v1/auth/me/').json()['username'], 'akun_a')
        self.login_as('akun_b')
        self.assertEqual(self.client.get('/api/v1/auth/me/').json()['username'], 'akun_b')

    def test_user_list_is_admin_only(self):
        self.login_as('warga_biasa')
        res = self.client.get('/api/v1/users/')
        self.assertEqual(res.status_code, 403)
        self.assertIn('error', res.json())
        self.client.credentials()
        self.assertEqual(self.client.get('/api/v1/users/').status_code, 401)
        admin = User.objects.create_user('kepala', password='JalanRusak#2026', is_staff=True)
        token = Token.objects.create(user=admin)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')
        rows = self.client.get('/api/v1/users/').json()
        self.assertEqual({r['username']: r['role'] for r in rows}, {'kepala': 'admin', 'warga_biasa': 'user'})
        self.assertNotIn('password', rows[0])

    def test_regular_user_cannot_open_django_admin(self):
        user, _ = self.login_as('warga')
        self.client.force_login(user)
        res = self.client.get('/admin/')
        self.assertEqual(res.status_code, 302)
        self.assertIn('/admin/login/', res['Location'])
        self.assertEqual(self.client.get('/admin/auth/user/').status_code, 302)

    def test_staff_user_can_open_django_admin(self):
        admin = User.objects.create_superuser('admin_rp', password='JalanRusak#2026')
        self.client.force_login(admin)
        self.assertEqual(self.client.get('/admin/').status_code, 200)


@override_settings(MEDIA_ROOT=MEDIA)
class AvatarTests(BaseTest):
    url = '/api/v1/auth/me/avatar/'

    def test_upload_replaces_and_deletes_avatar(self):
        user, _ = self.login_as('warga_foto')
        self.assertIsNone(self.client.get('/api/v1/auth/me/').json()['avatar_url'])

        res = self.client.post(self.url, {'avatar': image_file('saya.png', size=(900, 600))}, format='multipart')
        self.assertEqual(res.status_code, 200, res.content)
        first = res.json()['avatar_url']
        self.assertTrue(first.startswith('/media/avatars/') and first.endswith('.jpg'))
        self.assertEqual(self.client.get('/api/v1/auth/me/').json()['avatar_url'], first)
        profile = UserProfile.objects.get(user=user)
        with Image.open(profile.avatar.path) as img:
            self.assertEqual(img.size, (512, 512))  # dipotong persegi & dikecilkan
            self.assertEqual(img.format, 'JPEG')
            self.assertFalse(img.getexif())  # metadata EXIF tidak disimpan
        old_path = profile.avatar.path

        second = self.client.post(self.url, {'avatar': image_file('baru.jpg', 'JPEG')}, format='multipart').json()['avatar_url']
        self.assertNotEqual(first, second)
        self.assertFalse(os.path.exists(old_path))  # foto lama dihapus dari disk

        res = self.client.delete(self.url)
        self.assertEqual(res.status_code, 200)
        self.assertIsNone(res.json()['avatar_url'])

    def test_rejects_non_image_and_requires_login(self):
        self.login_as('warga_foto2')
        bad = SimpleUploadedFile('foto.png', b'bukan gambar', content_type='image/png')
        self.assertEqual(self.client.post(self.url, {'avatar': bad}, format='multipart').status_code, 400)
        self.assertEqual(self.client.post(self.url, {}, format='multipart').status_code, 400)
        self.client.credentials()
        self.assertEqual(self.client.post(self.url, {'avatar': image_file()}, format='multipart').status_code, 401)

    def test_avatar_belongs_to_token_owner_only(self):
        self.login_as('pemilik')
        self.client.post(self.url, {'avatar': image_file()}, format='multipart')
        self.login_as('orang_lain')
        self.assertIsNone(self.client.get('/api/v1/auth/me/').json()['avatar_url'])


class ThrottleTests(BaseTest):
    def test_login_is_rate_limited(self):
        codes = [self.client.post('/api/v1/auth/login/', {'username': 'x', 'password': 'y'}, format='json').status_code
                 for _ in range(11)]
        self.assertEqual(codes[:10], [401] * 10)
        self.assertEqual(codes[10], 429)
        res = self.client.post('/api/v1/auth/login/', {'username': 'x', 'password': 'y'}, format='json')
        self.assertIn('Terlalu banyak percobaan', res.json()['error'])

    def test_register_is_rate_limited(self):
        codes = []
        for i in range(6):
            codes.append(self.client.post('/api/v1/auth/register/', {
                'username': f'user{i}', 'password': 'JalanRusak#2026', 'password_confirm': 'JalanRusak#2026',
            }, format='json').status_code)
        self.assertEqual(codes, [201] * 5 + [429])

    def test_limit_is_per_client_ip_behind_proxy(self):
        for _ in range(10):
            self.client.post('/api/v1/auth/login/', {'username': 'x', 'password': 'y'}, format='json',
                             HTTP_X_FORWARDED_FOR='192.168.1.13')
        blocked = self.client.post('/api/v1/auth/login/', {'username': 'x', 'password': 'y'}, format='json',
                                   HTTP_X_FORWARDED_FOR='192.168.1.13')
        other = self.client.post('/api/v1/auth/login/', {'username': 'x', 'password': 'y'}, format='json',
                                 HTTP_X_FORWARDED_FOR='192.168.1.50')
        self.assertEqual(blocked.status_code, 429)
        self.assertEqual(other.status_code, 401)


@override_settings(MEDIA_ROOT=MEDIA)
class AccessControlTests(BaseTest):
    """Data inspeksi hanya untuk pengguna yang sudah login."""
    protected = [
        ('get', '/api/v1/dashboard/stats/'),
        ('get', '/api/v1/dashboard/history/'),
        ('get', '/api/v1/dashboard/map/'),
        ('post', '/api/v1/classify/'),
        ('post', '/api/v1/auth/logout/'),
        ('get', '/api/v1/auth/me/'),
    ]

    def test_protected_endpoints_require_token(self):
        for method, url in self.protected:
            res = getattr(self.client, method)(url)
            self.assertEqual(res.status_code, 401, f'{method.upper()} {url}')
            self.assertEqual(res['Content-Type'], 'application/json')

    def test_invalid_token_rejected(self):
        self.client.credentials(HTTP_AUTHORIZATION='Token tidak-valid')
        self.assertEqual(self.client.get('/api/v1/dashboard/stats/').status_code, 401)

    def test_public_endpoints_stay_open(self):
        for url in ['/api/v1/', '/healthz/', '/privacy/']:
            self.assertEqual(self.client.get(url).status_code, 200, url)
        self.assertEqual(self.client.get('/healthz/').json()['status'], 'ok')

    def test_logout_revokes_token(self):
        _, token = self.login_as()
        self.assertEqual(self.client.get('/api/v1/dashboard/stats/').status_code, 200)
        self.assertEqual(self.client.post('/api/v1/auth/logout/').status_code, 204)
        self.assertFalse(Token.objects.filter(key=token.key).exists())
        self.assertEqual(self.client.get('/api/v1/dashboard/stats/').status_code, 401)

    @mock.patch('api.views.predict_image', return_value=FAKE_PREDICTION)
    def test_classify_is_rate_limited_per_user(self, _pred):
        with mock.patch.object(ScopedRateThrottle, 'THROTTLE_RATES', {'classify': '2/hour'}):
            self.login_as()
            codes = [self.client.post('/api/v1/classify/', {'image': image_file()}, format='multipart').status_code
                     for _ in range(3)]
        self.assertEqual(codes, [201, 201, 429])

from django.urls import path
from .views import (
    ClassifyView,
    DashboardStatsView,
    InspectionHistoryView,
    InspectionMapView,
    LoginView,
    LogoutView,
    MeAvatarView,
    MeView,
    RegisterView,
    UserListView,
    api_v1_root,
)

urlpatterns = [
    path('', api_v1_root, name='api-v1-root'),
    path('classify/', ClassifyView.as_view(), name='classify'),
    path('dashboard/stats/', DashboardStatsView.as_view(), name='dashboard-stats'),
    path('dashboard/history/', InspectionHistoryView.as_view(), name='dashboard-history'),
    path('dashboard/map/', InspectionMapView.as_view(), name='dashboard-map'),
    path('auth/login/', LoginView.as_view(), name='login'),
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/logout/', LogoutView.as_view(), name='logout'),
    path('auth/me/', MeView.as_view(), name='me'),
    path('users/', UserListView.as_view(), name='users'),
    path('auth/me/avatar/', MeAvatarView.as_view(), name='me-avatar'),
]

from django.contrib import admin
from django.urls import path
from core import views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', views.dashboard_view, name='dashboard'),
    path('board/', views.board_view, name='board'),
    path('task/', views.task_details_view, name='task_details'),
    path('auth/', views.auth_view, name='auth'),
    path('logout/', views.logout_view, name='logout'), # New line!
]
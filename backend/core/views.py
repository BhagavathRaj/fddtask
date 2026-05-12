from django.contrib.auth import get_user_model
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Task
from .permissions import IsAdmin
from .serializers import (
    LoginSerializer,
    TaskSerializer,
    TaskStatusUpdateSerializer,
    UserCreateSerializer,
    UserSerializer,
)

User = get_user_model()


class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer


class MeView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('-created_at')
    permission_classes = [IsAuthenticated, IsAdmin]
    http_method_names = ['get', 'post', 'delete']

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        return UserSerializer

    @action(detail=False, methods=['get'], url_path='assignable')
    def assignable(self, request):
        users = User.objects.filter(role='user').order_by('name')
        return Response(UserSerializer(users, many=True).data)


class TaskViewSet(viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Task.objects.select_related('assigned_to', 'created_by').all()
        if user.role != 'admin':
            qs = qs.filter(assigned_to=user)
        status_param = self.request.query_params.get('status')
        assigned_param = self.request.query_params.get('assigned_to')
        if status_param:
            qs = qs.filter(status=status_param)
        if assigned_param and user.role == 'admin':
            qs = qs.filter(assigned_to_id=assigned_param)
        return qs

    def get_permissions(self):
        if self.action in ('create', 'destroy', 'update', 'partial_update', 'assign'):
            return [IsAuthenticated(), IsAdmin()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['patch'], url_path='status')
    def update_status(self, request, pk=None):
        task = self.get_object()
        if request.user.role != 'admin' and task.assigned_to_id != request.user.id:
            return Response(
                {'detail': 'You do not have permission to update this task.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = TaskStatusUpdateSerializer(task, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(TaskSerializer(task).data)

    @action(detail=True, methods=['patch'], url_path='assign')
    def assign(self, request, pk=None):
        task = self.get_object()
        assignee_id = request.data.get('assigned_to')
        if assignee_id is None:
            task.assigned_to = None
            task.save(update_fields=['assigned_to', 'updated_at'])
            return Response(TaskSerializer(task).data)
        try:
            assignee = User.objects.get(pk=assignee_id)
        except User.DoesNotExist:
            return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)
        if assignee.role != 'user':
            return Response(
                {'detail': 'Tasks can only be assigned to users with the "user" role.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        task.assigned_to = assignee
        task.save(update_fields=['assigned_to', 'updated_at'])
        return Response(TaskSerializer(task).data)

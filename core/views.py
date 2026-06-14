from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import authenticate, login, logout
from django.contrib import messages
from django.contrib.auth.models import User
from django.contrib.auth.decorators import login_required
from .models import Project, Task, Comment  # Ensure Task and Comment are imported alongside Project

@login_required(login_url='auth')
def dashboard_view(request):
    if request.method == "POST":
        title = request.POST.get('title')
        description = request.POST.get('description')
        
        if title:
            new_project = Project.objects.create(
                title=title,
                description=description
            )
            new_project.members.add(request.user)
            return redirect('dashboard')

    user_projects = Project.objects.filter(members=request.user).order_by('-created_at')
    
    context = {
        'projects': user_projects,
    }
    return render(request, 'dashboard.html', context)


@login_required(login_url='auth')
def board_view(request):
    project_id = request.GET.get('project_id')
    project = get_object_or_404(Project, id=project_id, members=request.user)
    
    # Handle New Task Creation Form submission
    if request.method == "POST":
        task_title = request.POST.get('task_title')
        task_desc = request.POST.get('task_description')
        task_priority = request.POST.get('priority', 'medium')
        
        if task_title:
            Task.objects.create(
                project=project,
                title=task_title,
                description=task_desc,
                priority=task_priority,
                status='todo' # New tasks automatically land in the 'To Do' column
            )
            return redirect(f"{request.path}?project_id={project.id}")

    # Categorize tasks into Kanban lanes
    todo_tasks = Task.objects.filter(project=project, status='todo').order_by('-created_at')
    inprogress_tasks = Task.objects.filter(project=project, status='inprogress').order_by('-created_at')
    done_tasks = Task.objects.filter(project=project, status='done').order_by('-created_at')
    
    context = {
        'project': project,
        'todo_tasks': todo_tasks,
        'inprogress_tasks': inprogress_tasks,
        'done_tasks': done_tasks,
    }
    return render(request, 'board.html', context)

@login_required(login_url='auth')
def task_details_view(request):
    # 1. Grab the ?task_id= query parameter from the URL
    task_id = request.GET.get('task_id')
    
    # 2. Retrieve the task; ensure the user is part of the parent project's team
    task = get_object_or_404(Task, id=task_id, project__members=request.user)
    
    # 3. Handle data mutation when saving metadata updates
    if request.method == "POST":
        assigned_user_id = request.POST.get('assigned_to')
        new_status = request.POST.get('status')
        
        # Process team member assignments safely
        if assigned_user_id:
            assigned_user = get_object_or_404(User, id=assigned_user_id)
            task.assigned_to = assigned_user
        else:
            task.assigned_to = None
            
        # Update column categorization tracking status
        if new_status in ['todo', 'inprogress', 'done']:
            task.status = new_status
            
        task.save()
        messages.success(request, "Task properties updated successfully.")
        # Redirect back to the board view for the specific parent project context
        return redirect(f"{redirect('board').url}?project_id={task.project.id}")

    # Fetch existing communication history streams linked to this card
    comments = Comment.objects.filter(task=task).order_by('created_at')

    context = {
        'task': task,
        'comments': comments,
    }
    return render(request, 'task-details.html', context)


def auth_view(request):
    if request.method == "POST":
        action = request.POST.get('action') 
        
        if action == "login":
            username = request.POST.get('username')
            password = request.POST.get('password')
            user = authenticate(request, username=username, password=password)
            if user is not None:
                login(request, user)
                return redirect('dashboard')
            else:
                messages.error(request, "Invalid username or password.")
                
        elif action == "signup":
            username = request.POST.get('username')
            email = request.POST.get('email')
            password = request.POST.get('password')
            
            if not password:
                messages.error(request, "Password is required.")
            elif User.objects.filter(username=username).exists():
                messages.error(request, "Username already taken.")
            else:
                user = User.objects.create_user(username=username, email=email, password=password)
                login(request, user)
                return redirect('dashboard')

    return render(request, 'auth.html')


def logout_view(request):
    logout(request)
    return redirect('auth')
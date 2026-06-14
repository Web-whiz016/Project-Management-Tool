document.addEventListener("DOMContentLoaded", () => {
    
    // ==========================================
    // PART 1: LOGIN / SIGNUP TOGGLE LOGIC (auth.html)
    // ==========================================
    const toggleLink = document.getElementById('toggleLink');
    const authAction = document.getElementById('authAction');
    const emailGroup = document.getElementById('emailGroup');
    const submitBtn = document.getElementById('submitBtn');
    const formTitle = document.querySelector('.auth-box h2');

    if (toggleLink && authAction) {
        // Force the layout to start cleanly in Login Mode on load
        emailGroup.style.display = 'none';
        document.getElementById('email').required = false;

        toggleLink.addEventListener('click', function(e) {
            e.preventDefault();
            
            if (authAction.value === 'login') {
                authAction.value = 'signup';
                if (formTitle) formTitle.textContent = "Create an Account";
                if (submitBtn) submitBtn.textContent = "Sign Up";
                if (emailGroup) emailGroup.style.display = 'block';
                document.getElementById('email').required = true;
                toggleLink.textContent = "Log In";
                document.querySelector('.auth-toggle').childNodes[0].textContent = "Already have an account? ";
            } else {
                authAction.value = 'login';
                if (formTitle) formTitle.textContent = "Welcome to Workspace";
                if (submitBtn) submitBtn.textContent = "Log In";
                if (emailGroup) emailGroup.style.display = 'none';
                document.getElementById('email').required = false;
                toggleLink.textContent = "Sign Up";
                document.querySelector('.auth-toggle').childNodes[0].textContent = "Don't have an account? ";
            }
        });
    }

    // ==========================================
    // PART 2: POPUP CREATE-PROJECT MODAL LOGIC (dashboard.html)
    // ==========================================
    const openBtn = document.getElementById("openProjectModal");
    const closeBtn = document.getElementById("closeModal");
    const projectModal = document.getElementById("projectModal");

    if (openBtn && projectModal) {
        openBtn.addEventListener("click", () => projectModal.classList.add("active"));
        closeBtn.addEventListener("click", () => projectModal.classList.remove("active"));
    }

    // ==========================================
    // PART 3: POPUP CREATE-TASK MODAL LOGIC (board.html)
    // ==========================================
    const taskModal = document.getElementById("taskModal");
    const closeTaskBtn = document.getElementById("closeTaskModal");
    const addCardButtons = document.querySelectorAll(".add-task-btn");

    if (taskModal && addCardButtons.length > 0) {
        addCardButtons.forEach(button => {
            button.addEventListener("click", () => {
                taskModal.classList.add("active");
            });
        });
    }

    if (closeTaskBtn && taskModal) {
        closeTaskBtn.addEventListener("click", () => {
            taskModal.classList.remove("active");
        });
    }

    // ==========================================
    // PART 4: REAL-TIME WEBSOCKET SYSTEM (board.html / task-details.html)
    // ==========================================
    const commentForm = document.getElementById("commentForm");
    
    if (commentForm) {
        // Dynamically extract the active project ID from the browser URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        let projectId = urlParams.get('project_id');
        
        // Fallback: If we're on task-details.html, find project context via back link attribute
        if (!projectId) {
            const backLink = document.querySelector('.back-link');
            if (backLink && backLink.href.includes('project_id=')) {
                const match = backLink.href.match(/project_id=(\d+)/);
                if (match) projectId = match[1];
            }
        }

        // Only open socket if we successfully targeted a structural room parameter
        if (projectId) {
            const wsProtocol = window.location.protocol === "https:" ? "wss://" : "ws://";
            const wsUrl = `${wsProtocol}${window.location.host}/ws/projects/${projectId}/`;
            
            const projectSocket = new WebSocket(wsUrl);

            projectSocket.onopen = (e) => {
                console.log(`WebSocket linked cleanly with CollaborateHQ Backend! Room ID: ${projectId}`);
                const statusBadge = document.getElementById("wsNotification");
                if(statusBadge) statusBadge.innerText = "🟢 Real-time Connected";
            };

            projectSocket.onmessage = (e) => {
                const data = JSON.parse(e.data);
                if (data.type === "comment_broadcast") {
                    appendNewIncomingComment(data.author, data.text, data.timestamp);
                }
            };

            projectSocket.onclose = (e) => {
                console.error("Communication socket dropped unexpectedly.");
            };

            // Submitting live comments
            commentForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const textInput = commentForm.querySelector("textarea");
                
                // Dynamically discover the active session profile username safely out of navbar container DOM
                const navbarUserElement = document.querySelector('.user-profile span');
                const activeUser = navbarUserElement ? navbarUserElement.innerText.trim() : "AnonymousUser";
                
                const payload = {
                    "type": "new_comment",
                    "author": activeUser, 
                    "text": textInput.value,
                    "timestamp": "Just Now"
                };

                projectSocket.send(JSON.stringify(payload));
                textInput.value = ""; 
            });
        }
    }
});

// Helper Function to cleanly paint data on screen on-the-fly
function appendNewIncomingComment(author, message, time) {
    const stream = document.querySelector(".comments-stream");
    if (!stream) return;

    // Discovers user identification string out of navbar interface frame
    const navbarUserElement = document.querySelector('.user-profile span');
    const currentUser = navbarUserElement ? navbarUserElement.innerText.trim() : "";

    const bubble = document.createElement("div");
    // Dynamic matching evaluation to apply correct design presentation state formatting classes
    bubble.className = `comment-bubble ${author === currentUser ? "user-owned" : ""}`;
    
    bubble.innerHTML = `
        <div class="comment-meta"><strong>${author}</strong> <small>${time}</small></div>
        <p>${message}</p>
    `;
    
    stream.appendChild(bubble);
    stream.scrollTop = stream.scrollHeight; 
}
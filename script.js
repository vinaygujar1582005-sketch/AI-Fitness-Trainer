import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getDatabase, ref, set, get } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// !!! paste your exact configuration data from the Firebase console here !!!
const firebaseConfig = {
  apiKey: "AIzaSyAMPfTZQOcUZb7EUZ-5yIOf5q8-uTGaQww",
  authDomain: "ai-fitness-trainer-12722.firebaseapp.com",
  databaseURL: "https://ai-fitness-trainer-12722-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ai-fitness-trainer-12722",
  storageBucket: "ai-fitness-trainer-12722.firebasestorage.app",
  messagingSenderId: "687589815620",
  appId: "1:687589815620:web:8860fc82cf1399ca559311",
 
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const DOM = {
    navMenu: document.getElementById('nav-menu'),
    menuToggle: document.getElementById('menu-toggle'),
    logoutBtn: document.getElementById('logout-btn'),
    navLogo: document.getElementById('nav-logo'),
    viewSections: document.querySelectorAll('.view-section'),
    navLinks: document.querySelectorAll('.nav-link'),
    toastContainer: document.getElementById('notification-container'),
    loginForm: document.getElementById('login-form'),
    registerForm: document.getElementById('register-form'),
    contactForm: document.getElementById('contact-form'),
    dashName: document.getElementById('dash-user-name'),
    dashEmail: document.getElementById('dash-user-email'),
    dashAge: document.getElementById('dash-user-age'),
    dashGoal: document.getElementById('dash-user-goal'),
    aiLoading: document.getElementById('ai-plan-loading'),
    aiContent: document.getElementById('ai-plan-content'),
    aiRoutineList: document.getElementById('ai-routine-steps')
};

function showNotification(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${message}</span>`;
    DOM.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

// Fixed Route Navigation Manager
function navigateToView(targetSectionId) {
    if (targetSectionId === 'dashboard-section' && !auth.currentUser) {
        showNotification("Please log in first.", "error");
        navigateToView('login-section');
        return;
    }

    DOM.viewSections.forEach(section => {
        if (section.id === targetSectionId) {
            section.classList.add('active-view');
        } else {
            section.classList.remove('active-view');
        }
    });

    DOM.navLinks.forEach(link => {
        if (link.getAttribute('data-target') === targetSectionId) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    DOM.navMenu.classList.remove('mobile-open');
}

function updateNavigation(user) {
    const guestElements = document.querySelectorAll('.guest-only');
    const authElements = document.querySelectorAll('.auth-only');
    if (user) {
        guestElements.forEach(el => el.classList.add('hidden'));
        authElements.forEach(el => el.classList.remove('hidden'));
    } else {
        guestElements.forEach(el => el.classList.remove('hidden'));
        authElements.forEach(el => el.classList.add('hidden'));
    }
}

function validateField(inputElement, condition) {
    const group = inputElement.closest('.input-group');
    if (condition) { group.classList.remove('input-invalid'); return true; }
    else { group.classList.add('input-invalid'); return false; }
}

function renderAiPlan(goal) {
    DOM.aiLoading.classList.remove('hidden');
    DOM.aiContent.classList.add('hidden');
    DOM.aiRoutineList.innerHTML = '';

    const routines = {
        'Fat Loss': [{name:"HIIT Sprints", details:"8 rounds of 30s sprint / 60s walk."}, {name:"Metabolic Circuits", details:"Kettlebell swings and high rep pushups."}],
        'Muscle Building': [{name:"Barbell Squats", details:"4 sets x 8 reps intense loading."}, {name:"Incline Press", details:"3 sets x 10 reps clean tempo."}],
        'Endurance': [{name:"Tempo Run", details:"5km pacing at target heart rates."}, {name:"Rowing Circuit", details:"20 mins metabolic pacing."}],
        'General Health': [{name:"Mobility Flow", details:"15 mins structural deep stretching."}, {name:"Postural Deadlifts", details:"3 sets x 8 light technical reps."}]
    };

    const currentRoutine = routines[goal] || routines['General Health'];
    setTimeout(() => {
        currentRoutine.forEach(step => {
            const li = document.createElement('li');
            li.innerHTML = `<strong>${step.name}</strong><p>${step.details}</p>`;
            DOM.aiRoutineList.appendChild(li);
        });
        DOM.aiLoading.classList.add('hidden');
        DOM.aiContent.classList.remove('hidden');
    }, 1000);
}

async function syncDashboard(user) {
    if (!user) return;
    DOM.dashEmail.textContent = user.email;
    try {
        const snapshot = await get(ref(db, `users/${user.uid}`));
        if (snapshot.exists()) {
            const data = snapshot.val();
            DOM.dashName.textContent = data.name;
            DOM.dashAge.textContent = `${data.age} Years`;
            DOM.dashGoal.textContent = data.goal;
            renderAiPlan(data.goal);
        }
    } catch (e) { console.error(e); }
}

// Event Bindings
document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-target]');
    if (btn) { e.preventDefault(); navigateToView(btn.getAttribute('data-target')); }
});

DOM.menuToggle.addEventListener('click', () => DOM.navMenu.classList.toggle('mobile-open'));

DOM.registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const age = parseInt(document.getElementById('reg-age').value, 10);
    const goal = document.getElementById('reg-goal').value;
    const pass = document.getElementById('reg-password').value;

    if (name.length < 2 || !email.includes('@') || isNaN(age) || !goal || pass.length < 6) {
        showNotification("Please clear all registration form validation targets correctly.", "error");
        return;
    }

    try {
        const creds = await createUserWithEmailAndPassword(auth, email, pass);
        await set(ref(db, `users/${creds.user.uid}`), { name, email, age, goal });
        showNotification("Profile setup success!");
        navigateToView('dashboard-section');
    } catch (err) { showNotification(err.message, "error"); }
});

DOM.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const pass = document.getElementById('login-password').value;
    try {
        await signInWithEmailAndPassword(auth, email, pass);
        showNotification("Welcome back!");
        navigateToView('dashboard-section');
    } catch (err) { showNotification("Wrong credentials verification failed.", "error"); }
});

DOM.logoutBtn.addEventListener('click', async () => {
    await signOut(auth);
    showNotification("Logged out.");
    navigateToView('home-section');
});

onAuthStateChanged(auth, (user) => {
    updateNavigation(user);
    if (user) { syncDashboard(user); }
});

// Initialize Home
navigateToView('home-section');
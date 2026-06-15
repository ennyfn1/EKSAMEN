import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, collection, addDoc, query, where, onSnapshot, updateDoc, doc, orderBy } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBwEL5LeC0Yw9NzZUp3fvIFgahbiJh6xGM",
  authDomain: "itilweb.firebaseapp.com",
  projectId: "itilweb",
  storageBucket: "itilweb.firebasestorage.app",
  messagingSenderId: "641097627539",
  appId: "1:641097627539:web:e03e543b17ec499c2bda66"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Элементы интерфейса
const authScreen = document.getElementById('auth-screen');
const clientScreen = document.getElementById('client-screen');
const agentScreen = document.getElementById('agent-screen');
const userInfo = document.getElementById('user-info');
const userEmailSpan = document.getElementById('user-email');
const userRoleSpan = document.getElementById('user-role');

let currentUser = null;

// --- АВТОРИЗАЦИЯ ---
document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    signInWithEmailAndPassword(auth, email, password)
        .catch(error => {
            document.getElementById('auth-error').innerText = "Uautorisert: Feil brukernavn eller passord.";
        });
});

document.getElementById('logout-btn').addEventListener('click', () => { signOut(auth); });

onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user;
        userEmailSpan.innerText = user.email;
        
        if (user.email.includes('it-support')) {
            userRoleSpan.innerText = 'IT-Support (Admin)';
            userRoleSpan.className = "badge";
            showScreen('agent');
            loadAgentTickets();
        } else {
            userRoleSpan.innerText = 'Ansatt';
            userRoleSpan.className = "badge";
            showScreen('client');
            loadClientTickets(user.uid);
        }
    } else {
        currentUser = null;
        showScreen('auth');
    }
});

function showScreen(screen) {
    authScreen.classList.add('hidden');
    clientScreen.classList.add('hidden');
    agentScreen.classList.add('hidden');
    userInfo.classList.add('hidden');

    if (screen === 'auth') authScreen.classList.remove('hidden');
    if (screen === 'client') { clientScreen.classList.remove('hidden'); userInfo.classList.remove('hidden'); }
    if (screen === 'agent') { agentScreen.classList.remove('hidden'); userInfo.classList.remove('hidden'); }
}

// --- ITIL ОПЕРАЦИИ (НОВЫЙ ВАРИАНТ СБОРКИ ИНТЕРФЕЙСА) ---

document.getElementById('ticket-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('ticket-title').value;
    const category = document.getElementById('ticket-category').value;
    const desc = document.getElementById('ticket-desc').value;

    try {
        await addDoc(collection(db, "tickets"), {
            userId: currentUser.uid,
            userEmail: currentUser.email,
            title: title,
            category: category,
            description: desc,
            status: "Ny",
            createdAt: new Date()
        });
        document.getElementById('ticket-form').reset();
    } catch (err) {
        console.error(err);
    }
    });

// Отображение для сотрудника (Сортировка по дате создания)
function loadClientTickets(uid) {
    const q = query(collection(db, "tickets"), where("userId", "==", uid), orderBy("createdAt", "desc"));
    onSnapshot(q, (snapshot) => {
        const list = document.getElementById('client-tickets-list');
        
        if (snapshot.empty) {
            list.innerHTML = "<p style='color:var(--text-muted)'>Ingen aktive saker registrert på deg.</p>";
            return;
        }

        // Более профессиональный метод сборки интерфейса без постоянного innerHTML +=
        list.innerHTML = snapshot.docs.map(docSnapshot => {
            const t = docSnapshot.data();
            return `
                <div class="ticket-card ${getTicketClass(t.status)} animate-fade">
                    <div class="ticket-header">
                        <h4>${t.title}</h4>
                        <span class="category-tag">${t.category}</span>
                    </div>
                    <p class="ticket-desc">${t.description}</p>
                    <div class="ticket-footer">
                        <span>Status: <strong>${t.status}</strong></span>
                        <span> ${t.createdAt ? new Date(t.createdAt.seconds * 1000).toLocaleDateString('no-NO') : 'Nylig'}</span>
                    </div>
                </div>
            `;
        }).join('');
    });
}

// Отображение для IT-Консультанта
function loadAgentTickets() {
    const q = query(collection(db, "tickets"), orderBy("createdAt", "desc"));
    onSnapshot(q, (snapshot) => {
        const list = document.getElementById('agent-tickets-list');
        
        if (snapshot.empty) {
            list.innerHTML = "<p>Ingen saker i systemet.</p>";
            return;
        }

        list.innerHTML = snapshot.docs.map(docSnapshot => {
            const t = docSnapshot.data();
            const id = docSnapshot.id;
            return `
                <div class="ticket-card ${getTicketClass(t.status)} animate-fade">
                    <div class="ticket-header">
                        <h4>${t.title}</h4>
                        <span class="category-tag">${t.category}</span>
                    </div>
                    <p class="ticket-desc">${t.description}</p>
                    <div class="ticket-footer">
                        <div> <strong>${t.userEmail}</strong></div>
                        <div class="actions">
                            <button class="btn-action" onclick="updateStatus('${id}', 'Under behandling')"> Behandle</button>
                            <button class="btn-action" onclick="updateStatus('${id}', 'Løst')"> Løs sak</button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    });
}

window.updateStatus = async (ticketId, newStatus) => {
    const ticketRef = doc(db, "tickets", ticketId);
    try {
        await updateDoc(ticketRef, { status: newStatus });
    } catch (err) {
        console.error(err);
    }
};

function getTicketClass(status) {
    if (status === 'Ny') return 't-ny';
    if (status === 'Under behandling') return 't-arbeid';
    if (status === 'Løst') return 't-lost';
    return '';
}


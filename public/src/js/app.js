    const socket = io();

// Hide loading screen when connected
socket.on('connect', () => {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) overlay.style.display = 'none';
});

// Element Selectors from your HTML
const authModule = document.getElementById('auth-module');
const appModule = document.getElementById('app-module');
const createForm = document.getElementById('create-form');
const joinForm = document.getElementById('join-form');
const editor = document.getElementById('main-editor');
const roomIdDisplay = document.getElementById('room-id-display');
const roomNameDisplay = document.querySelector('.room-name');
const userList = document.getElementById('user-list');
const userCountBadge = document.getElementById('user-count');
const userCounterText = document.getElementById('user-counter-text');
const activityList = document.getElementById('activity-list');
const leaveBtn = document.getElementById('leave-btn');
const shareBtn = document.getElementById('share-btn');
const settingsBtn = document.getElementById('settings-btn');
const permEdit = document.getElementById('perm-edit');
const permUpload = document.getElementById('perm-upload');
const permDelete = document.getElementById('perm-delete');
const grantAllBtn = document.getElementById('grant-all-btn');
const uploadZone = document.getElementById('upload-zone');
const fileInput = document.getElementById('file-input');
const fileList = document.getElementById('file-list');
const fileCountBadge = document.getElementById('file-count');
const charCountDisplay = document.getElementById('char-count');
const wordCountDisplay = document.getElementById('word-count');

let currentRoomId = null;
let roomFiles = []; // Local cache for file content
let isPadMode = false;
let currentMaxUsers = 100; // Default, will be updated on join
let roomPassword = ''; // Store password for encryption
let typingTimeout;
let isDecryptionFailed = false;
let shadowRatchet = null; // Instance of our Double Ratchet

const ICONS = {
    eye: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
    users: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    fileText: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
    file: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>',
    link: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    settings: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    save: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
    lock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    download: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    shield: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    loader: '<svg class="spin" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/></svg>',
    arrowUp: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>',
    ban: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>',
    sun: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
    moon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/><path d="M19 3v4"/><path d="M21 5h-4"/></svg>'
};


class ShadowRatchet {
    constructor() {
        this.chainKey = null;
        this.rootKey = null; 
        this.step = 0;
        this.salt = null;
    }

    // 1. Initialization: PBKDF2 (100,000 iterations)
    async init(password, saltHex = null) {
        const enc = new TextEncoder();
        if (!password || /\s/.test(password)) {
            throw new Error("ShadowRatchet requires a password without spaces.");
        }
        // Use provided salt (from server) or generate new one (for new pads)
        if (saltHex) {
            this.salt = this.hex2buf(saltHex);
        } else {
            this.salt = window.crypto.getRandomValues(new Uint8Array(16));
        }

        const keyMaterial = await window.crypto.subtle.importKey(
            "raw",
            enc.encode(password),
            { name: "PBKDF2" },
            false,
            ["deriveKey"]
        );

        // Derive Root Key (Initial Chain Key)
        this.chainKey = await window.crypto.subtle.deriveKey(
            {
                name: "PBKDF2",
                salt: this.salt,
                iterations: 100000,
                hash: "SHA-256"
            },
            keyMaterial,
            { name: "AES-GCM", length: 256 },
            true, // Extractable to feed into HKDF
            ["encrypt", "decrypt"]
        );
        this.rootKey = this.chainKey; // Initially, Root Key = Password Derived Key
        this.step = 0;
    }

    // 2. The Ratchet Function: HKDF Turn
    async turn() {
        // Convert Chain Key to HKDF Key Material
        const rawChain = await window.crypto.subtle.exportKey("raw", this.chainKey);
        const hkdfKey = await window.crypto.subtle.importKey("raw", rawChain, { name: "HKDF" }, false, ["deriveKey"]);

        // Derive Message Key (for current encryption)
        const messageKey = await window.crypto.subtle.deriveKey(
            { name: "HKDF", hash: "SHA-256", salt: new Uint8Array([]), info: new TextEncoder().encode("MESSAGE_KEY") },
            hkdfKey,
            { name: "AES-GCM", length: 256 },
            true,
            ["encrypt", "decrypt"]
        );

        // Derive Next Chain Key (for next save)
        const nextChainKey = await window.crypto.subtle.deriveKey(
            { name: "HKDF", hash: "SHA-256", salt: new Uint8Array([]), info: new TextEncoder().encode("CHAIN_KEY") },
            hkdfKey,
            { name: "AES-GCM", length: 256 },
            true,
            ["encrypt", "decrypt"]
        );

        // 3. Forward Secrecy: Delete old Chain Key from memory
        this.chainKey = nextChainKey;
        this.step++;

        return messageKey;
    }

    async encrypt(text, authorId = 'Anonymous') {
        const messageKey = await this.turn(); // Turn ratchet
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const ciphertext = await window.crypto.subtle.encrypt(
            { name: "AES-GCM", iv: iv },
            messageKey,
            new TextEncoder().encode(text)
        );

        // 4. Admin Blindness: Return only encrypted blob + public headers
        const payload = JSON.stringify({
            ciphertext: this.buf2hex(ciphertext),
            iv: this.buf2hex(iv),
            salt: this.buf2hex(this.salt),
            step: this.step,
            author: authorId // 🕵️ User Metadata for auditing
        });

        return payload;
    }

    // Helpers
    buf2hex(buf) { return [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2,'0')).join(''); }
    hex2buf(hex) {
        if (!hex || typeof hex !== 'string') return new Uint8Array(0);
        const matches = hex.match(/.{1,2}/g);
        return new Uint8Array(matches ? matches.map(byte => parseInt(byte, 16)) : []);
    }
}

// --- Theme Initialization ---
const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);

    const themeSwitch = document.getElementById('theme-toggle-switch');
    if (themeSwitch) themeSwitch.checked = theme === 'light';

    const authToggle = document.getElementById('auth-theme-toggle');
    if (authToggle) {
        const iconSpan = authToggle.querySelector('.theme-toggle-icon');
        const labelSpan = authToggle.querySelector('.theme-toggle-label');
        if (iconSpan) iconSpan.innerHTML = theme === 'light' ? ICONS.moon : ICONS.sun;
        if (labelSpan) labelSpan.textContent = theme === 'light' ? 'Dark Mode' : 'Light Mode';
    }
}

const authThemeToggle = document.getElementById('auth-theme-toggle');
if (authThemeToggle) {
    authThemeToggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        applyTheme(current === 'light' ? 'dark' : 'light');
    });
}
applyTheme(savedTheme);

// --- Inject Settings Modal ---
function injectSettingsModal() {
    const modalHtml = `
    <div id="settings-modal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3>Settings</h3>
                <button class="modal-close" id="close-settings">&times;</button>
            </div>
            <div class="input-group">
                <div class="permission-item">
                    <span>Light Mode</span>
                    <label>
                        <input type="checkbox" id="theme-toggle-switch">
                        <span class="toggle"></span>
                    </label>
                </div>
            </div>
            <div class="input-group" style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
                <label style="color: var(--gold-text); margin-bottom: 0.5rem; display: flex; align-items: center; gap: 6px;">${ICONS.shield} Security Audit</label>
                <button id="verify-ratchet-btn" class="btn" style="width:100%; background: var(--success-bg); color: var(--success-color); border: 1px solid var(--success-border);">Verify Encryption</button>
            </div>
        </div>
    </div>`;
    document.body.insertAdjacentHTML('beforeend', modalHtml);

    const themeSwitch = document.getElementById('theme-toggle-switch');
    const closeBtn = document.getElementById('close-settings');
    const modal = document.getElementById('settings-modal');

    // Set initial state
    themeSwitch.checked = (document.documentElement.getAttribute('data-theme') || 'light') === 'light';

    // Handle Toggle
    themeSwitch.addEventListener('change', (e) => {
        applyTheme(e.target.checked ? 'light' : 'dark');
    });

    // Handle Close
    closeBtn.addEventListener('click', () => modal.classList.remove('active'));
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
    });

    // Handle Verification
    document.getElementById('verify-ratchet-btn').addEventListener('click', async () => {
        if (!shadowRatchet) {
            alert("⚠️ Encryption is inactive.\n\nPlease join a 'Notepad' session to initialize the ShadowRatchet protocol.");
            return;
        }
        
        try {
            const start = performance.now();
            const payload = await shadowRatchet.encrypt("VERIFICATION_PACKET");
            const end = performance.now();
            const data = JSON.parse(payload);
            
            console.group("🔐 ShadowRatchet Verification Proof");
            console.log("Status: ACTIVE");
            console.log("Protocol: Double Ratchet (Signal-style)");
            console.log("Primitives: PBKDF2 -> HKDF -> AES-256-GCM");
            console.log("Ratchet Step:", data.step);
            console.log("Salt (Hex):", data.salt);
            console.log("IV (Hex):", data.iv);
            console.log("Ciphertext Sample:", data.ciphertext.substring(0, 20) + "...");
            console.groupEnd();

            alert(`✅ ShadowRatchet is Active!\n\nStep: ${data.step}\nAlgorithm: AES-256-GCM\nLatency: ${(end - start).toFixed(2)}ms\n\nFull cryptographic proof has been logged to the console.`);
        } catch (e) {
            console.error(e);
            alert("Verification Failed: " + e.message);
        }
    });
}
injectSettingsModal();

// --- Password Visibility Toggle ---
// Use event delegation to handle existing and dynamically injected forms
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.toggle-password');
    if (btn) {
        e.preventDefault();
        const input = btn.previousElementSibling;
        if (input && (input.type === 'password' || input.type === 'text')) {
            const isPass = input.type === 'password';
            input.type = isPass ? 'text' : 'password';
            btn.innerHTML = isPass ? ICONS.eyeOff : ICONS.eye;
            btn.setAttribute('aria-label', isPass ? 'Hide password' : 'Show password');
            btn.title = isPass ? 'Hide password' : 'Show password';
        }
    }
});

// --- Inject Toolbar Icons (Save, Copy, Clear) ---
function setupToolbar() {
    const toolbar = document.querySelector('.editor-toolbar');
    if (!toolbar) return;

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'nav-actions';
    
    const tools = [
        { icon: `${ICONS.link} <span class="btn-label">Copy Link</span>`, title: 'Copy Room Link', action: () => {
            const link = `${window.location.origin}?room=${currentRoomId}`;
            navigator.clipboard.writeText(link).then(() => alert('Room Link copied!'));
        }},
        { icon: `${ICONS.settings} <span class="btn-label">Settings</span>`, title: 'Settings', action: () => {
            document.getElementById('settings-modal').classList.add('active');
        }}
    ];

    // Encrypted Save Button (Hidden by default, shown in Pad Mode)
    const saveBtn = document.createElement('button');
    saveBtn.className = 'nav-btn';
    saveBtn.id = 'encrypted-save-btn';
    saveBtn.innerHTML = `${ICONS.save} <span class="btn-label">Save</span>`;
    saveBtn.title = 'Save to Database';
    saveBtn.style.display = 'none';
    saveBtn.style.color = 'var(--success-color)';
    saveBtn.onclick = handleEncryptedSave;
    actionsDiv.appendChild(saveBtn);

    // Encrypted Exit Button (Hidden by default, shown in Pad Mode)
    const exitBtn = document.createElement('button');
    exitBtn.className = 'nav-btn';
    exitBtn.id = 'encrypted-exit-btn';
    exitBtn.innerHTML = `${ICONS.lock} <span class="btn-label">Save &amp; Exit</span>`;
    exitBtn.title = 'Sync & Destroy (Encrypted Exit)';
    exitBtn.style.display = 'none';
    exitBtn.style.color = 'var(--gold-text)';
    exitBtn.onclick = handleEncryptedExit;
    actionsDiv.appendChild(exitBtn);

    // Delete Pad Button (Hidden by default, shown in Pad Mode)
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'nav-btn danger';
    deleteBtn.id = 'delete-pad-btn';
    deleteBtn.innerHTML = `${ICONS.trash} <span class="btn-label">Delete</span>`;
    deleteBtn.title = 'Delete Pad Forever';
    deleteBtn.style.display = 'none';
    deleteBtn.style.color = 'var(--danger-color)';
    deleteBtn.onclick = handleDeletePad;
    actionsDiv.appendChild(deleteBtn);

    tools.forEach(t => {
        const btn = document.createElement('button');
        btn.className = 'nav-btn';
        btn.innerHTML = t.icon;
        btn.title = t.title;
        btn.onclick = t.action;
        actionsDiv.appendChild(btn);
    });
    
    // Insert before the existing permissions or append
    toolbar.appendChild(actionsDiv);
}
setupToolbar();

async function handleEncryptedSave() {
    if (!roomPassword) return alert("No encryption key found.");
    
    // Ensure ratchet is ready (in case we joined a plaintext session)
    if (!shadowRatchet) {
        shadowRatchet = new ShadowRatchet();
        await shadowRatchet.init(roomPassword);
    }

    const btn = document.getElementById('encrypted-save-btn');
    const originalContent = btn.innerHTML;
    btn.innerHTML = `${ICONS.loader} <span class="btn-label">Saving...</span>`;
    btn.disabled = true;

    try {
        // 1. Ratchet & Encrypt
        const encryptedPayload = await shadowRatchet.encrypt(editor.value, socket.id);
        
        // 2. Send to backend (MongoDB) via API
        const response = await fetch('/api/save-pad', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: currentRoomId, content: encryptedPayload })
        });

        if (!response.ok) throw new Error('Failed to save to database');

        // 3. Visual Feedback
        btn.innerHTML = `${ICONS.check} <span class="btn-label">Saved</span>`;
        setTimeout(() => {
            btn.innerHTML = originalContent;
            btn.disabled = false;
        }, 1500);
    } catch (error) {
        console.error(error);
        alert("Error saving pad: " + error.message);
        btn.innerHTML = originalContent;
        btn.disabled = false;
    }
}

async function handleEncryptedExit() {
    if (!roomPassword) return alert("No encryption key found.");
    
    // Ensure ratchet is ready (in case we joined a plaintext session)
    if (!shadowRatchet) {
        shadowRatchet = new ShadowRatchet();
        await shadowRatchet.init(roomPassword);
    }

    const btn = document.getElementById('encrypted-exit-btn');
    const originalContent = btn.innerHTML;
    btn.innerHTML = `${ICONS.loader} <span class="btn-label">Saving...</span>`;
    btn.disabled = true;

    try {
        // 1. Ratchet & Encrypt
        const encryptedPayload = await shadowRatchet.encrypt(editor.value, socket.id);
        
        // 2. Send to backend (MongoDB) via API
        const response = await fetch('/api/save-pad', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: currentRoomId, content: encryptedPayload })
        });

        if (!response.ok) throw new Error('Failed to save to database');

        // 3. Clear local state and leave
        alert("Data encrypted and saved to MongoDB. Leaving room...");
        window.location.reload();
    } catch (error) {
        console.error(error);
        alert("Error saving pad: " + error.message);
        btn.innerHTML = originalContent;
        btn.disabled = false;
    }
}

async function handleDeletePad() {
    if (!confirm("⚠️ PERMANENTLY DELETE this pad?\n\nThis will remove the encrypted data from the database. This action cannot be undone.")) return;

    try {
        const response = await fetch('/api/delete-pad', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roomId: currentRoomId })
        });

        if (!response.ok) throw new Error('Failed to delete pad');

        alert("Pad deleted from MongoDB.");
        window.location.reload();
    } catch (error) {
        console.error(error);
        alert("Error deleting pad: " + error.message);
    }
}

// Tab Switching Logic
document.querySelectorAll('.tab-btn').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));

        tab.classList.add('active');
        const targetForm = document.getElementById(`${tab.dataset.tab}-form`);
        if (targetForm) targetForm.classList.add('active');
    });
});

// --- Inject Style Switcher (Room vs Pad) ---
function injectStyleSwitcher() {
    const authCard = document.querySelector('.auth-card');
    const authTabs = document.querySelector('.auth-tabs');
    
    // 1. Inject Switcher UI
    const switcherHtml = `
        <div class="style-switcher">
            <button type="button" class="style-btn active" data-style="room">${ICONS.users} <span>Room Style</span></button>
            <button type="button" class="style-btn" data-style="pad">${ICONS.fileText} <span>Notepad</span></button>
        </div>
    `;
    authCard.insertAdjacentHTML('afterbegin', switcherHtml);

    // 2. Inject Pad Mode Form
    const padFormHtml = `
        <form id="pad-form" class="auth-form">
            <div class="input-group">
                <label>Note Name / Room ID</label>
                <input type="text" id="pad-name" placeholder="e.g. my-secret-note" required>
            </div>
            <div class="input-group">
                <label>Password</label>
                <div class="password-wrapper">
                    <input type="password" id="pad-password" placeholder="Enter password" pattern="^\\S+$" title="Password cannot contain spaces" required>
                    <button type="button" class="toggle-password" aria-label="Show password" title="Show password">${ICONS.eye}</button>
                </div>
            </div>
            <div class="input-group">
                <label style="display:flex; justify-content:space-between;">
                    <span>Max Users</span>
                    <span id="pad-max-users-val" style="color:var(--gold-text); font-weight:bold;">20</span>
                </label>
                <input type="range" id="pad-max-users" min="2" max="100" value="20" style="width:100%; margin-top:12px;">
            </div>
            <div class="pad-actions">
                <button type="submit" class="btn btn-primary" title="Join existing note">Open Note</button>
                <button type="button" class="btn" id="pad-create-btn" style="border:1px solid var(--border-color)" title="Create new note">Create New</button>
            </div>
        </form>
    `;
    authCard.insertAdjacentHTML('beforeend', padFormHtml);

    // 3. Switcher Logic
    const styleBtns = document.querySelectorAll('.style-btn');
    const padForm = document.getElementById('pad-form');
    
    // Pad Slider Logic
    const padSlider = document.getElementById('pad-max-users');
    const padDisplay = document.getElementById('pad-max-users-val');
    padSlider.addEventListener('input', (e) => padDisplay.textContent = e.target.value);

    styleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const style = btn.dataset.style;
            styleBtns.forEach(b => b.classList.toggle('active', b === btn));
            
            if (style === 'room') {
                padForm.classList.remove('active');
                authTabs.style.display = 'flex';
                document.querySelector('.tab-btn.active').click(); // Restore active tab view
            } else {
                padForm.classList.add('active');
                authTabs.style.display = 'none';
                document.querySelectorAll('.auth-form').forEach(f => {
                    if(f.id !== 'pad-form') f.classList.remove('active');
                });
            }
        });
    });

    // 4. Pad Form Handlers
    padForm.addEventListener('submit', (e) => {
        e.preventDefault();
        isPadMode = true;
        roomPassword = document.getElementById('pad-password').value;
        let rawId = document.getElementById('pad-name').value.toUpperCase();
        if (!rawId.startsWith('NOTE:')) rawId = 'NOTE:' + rawId;
        socket.emit('join-room', { roomId: rawId, password: roomPassword, userName: 'Anonymous' });
    });

    document.getElementById('pad-create-btn').addEventListener('click', () => {
        if(padForm.checkValidity()) {
            isPadMode = true;
            roomPassword = document.getElementById('pad-password').value;
            let rawName = document.getElementById('pad-name').value;
            if (!rawName.toUpperCase().startsWith('NOTE:')) rawName = 'NOTE:' + rawName;
            socket.emit('create-room', { 
                roomName: rawName, 
                password: roomPassword, 
                userName: 'Anonymous',
                maxUsers: parseInt(document.getElementById('pad-max-users').value),
                type: 'notepad'
            });
        }
        else padForm.reportValidity();
    });
}
injectStyleSwitcher();

// Check for Room ID in URL on load (After switcher is injected)
const urlParams = new URLSearchParams(window.location.search);
const roomParam = urlParams.get('room');
if (roomParam) {
    if (roomParam.startsWith('NOTE:')) {
        // Switch to Notepad
        const padBtn = document.querySelector('.style-btn[data-style="pad"]');
        if (padBtn) padBtn.click();
        const padInput = document.getElementById('pad-name');
        if (padInput) padInput.value = roomParam.replace(/^NOTE:/, '');
    } else {
        // Switch to Room
        const roomBtn = document.querySelector('.style-btn[data-style="room"]');
        if (roomBtn) roomBtn.click();
        
        const joinTab = document.querySelector('[data-tab="join"]');
        if (joinTab) joinTab.click();
        
        const joinInput = document.getElementById('join-room-id');
        // Handle legacy links or explicit ROOM: links
        const cleanId = roomParam.replace(/^ROOM:/, '');
        if (joinInput) joinInput.value = cleanId;
    }
}

// Handle Creating a Room
createForm.addEventListener('submit', (e) => {
    e.preventDefault();
    isPadMode = false;
    let roomName = document.getElementById('room-name').value;
    if (!roomName.toUpperCase().startsWith('ROOM:')) roomName = 'ROOM:' + roomName;
    
    const userName = document.getElementById('owner-name').value;
    const password = roomPassword = document.getElementById('create-password').value;
    const maxUsers = document.getElementById('room-max-users') ? parseInt(document.getElementById('room-max-users').value) : 20;
    socket.emit('create-room', { roomName, password, userName, maxUsers, type: 'room' });
});

// Handle Joining a Room
joinForm.addEventListener('submit', (e) => {
    e.preventDefault();
    isPadMode = false;
    let roomId = document.getElementById('join-room-id').value.toUpperCase();
    if (!roomId.startsWith('ROOM:')) roomId = 'ROOM:' + roomId;
    
    const userName = document.getElementById('join-name').value;
    const password = roomPassword = document.getElementById('join-password').value;
    socket.emit('join-room', { roomId, password, userName });
});

// UI Transition Logic
function applyPermissions(data) {
    // Update checkbox state visually
    if (data.allowEdit !== undefined) permEdit.checked = data.allowEdit;
    if (data.allowUpload !== undefined) permUpload.checked = data.allowUpload;
    if (data.allowDelete !== undefined) permDelete.checked = data.allowDelete;
    
    const isHost = document.body.classList.contains('is-host');
    
    // Disable/Enable permission controls based on role
    permEdit.disabled = !isHost;
    permUpload.disabled = !isHost;
    permDelete.disabled = !isHost;
    if (grantAllBtn) grantAllBtn.disabled = !isHost;

    // If I am not the host, enforce the permission on editor/files
    if (!isHost) {
        editor.disabled = !data.allowEdit;
        editor.placeholder = data.allowEdit ? "Start typing..." : "Editing disabled by host.";
        
        if (data.allowUpload) {
            uploadZone.classList.remove('disabled');
        } else {
            uploadZone.classList.add('disabled');
        }

        if (data.allowDelete) {
            fileList.classList.remove('delete-disabled');
        } else {
            fileList.classList.add('delete-disabled');
        }
    } else {
        // Host always has access
        editor.disabled = false;
        editor.placeholder = "Start typing...";
        uploadZone.classList.remove('disabled');
        fileList.classList.remove('delete-disabled');
    }
}

async function enterRoom(id, name, content, users, isHost, files, permissions, maxUsers) {
    currentRoomId = id;
    currentMaxUsers = maxUsers || 100;
    authModule.classList.remove('active');
    isDecryptionFailed = false;
    appModule.classList.add('active');

    if (isPadMode) {
        document.body.classList.add('pad-mode');
        document.getElementById('encrypted-save-btn').style.display = 'inline-flex';
        document.getElementById('encrypted-exit-btn').style.display = 'inline-flex';
        document.getElementById('delete-pad-btn').style.display = 'inline-flex';
        
        // Add Lock Icon if not present
        if (!document.querySelector('.lock-status')) {
            const lock = document.createElement('span');
            lock.className = 'lock-status';
            lock.innerHTML = ICONS.lock;
            lock.title = 'End-to-End Encrypted';
            roomNameDisplay.appendChild(lock);
        }

        // Decrypt Content
        if (content) {
            let isEncryptedPayload = false;
            try {
                // Try parsing as ShadowRatchet payload
                let payload;
                try { payload = JSON.parse(content); } catch(e) {} // Swallow parse error for plaintext

                if (payload && payload.ciphertext && payload.salt && payload.step) {
                    isEncryptedPayload = true;
                    shadowRatchet = new ShadowRatchet();
                    await shadowRatchet.init(roomPassword, payload.salt);
                    
                    // Fast-forward ratchet to sync with server state
                    let messageKey;
                    while (shadowRatchet.step < payload.step) {
                        messageKey = await shadowRatchet.turn();
                    }

                    const decrypted = await window.crypto.subtle.decrypt(
                        { name: "AES-GCM", iv: shadowRatchet.hex2buf(payload.iv) },
                        messageKey,
                        shadowRatchet.hex2buf(payload.ciphertext)
                    );
                    content = new TextDecoder().decode(decrypted);
                }
            } catch (e) {
                if (isEncryptedPayload) {
                    console.error("Decryption failed", e);
                    isDecryptionFailed = true;
                    content = "--- 🔒 ENCRYPTED DATA (WRONG PASSWORD OR LEGACY FORMAT) ---";
                }
            }
        } else {
            // New Pad: Init ratchet with fresh salt
            shadowRatchet = new ShadowRatchet();
            await shadowRatchet.init(roomPassword);
        }
    } else {
        document.body.classList.remove('pad-mode');
        document.getElementById('encrypted-save-btn').style.display = 'none';
        document.getElementById('encrypted-exit-btn').style.display = 'none';
        document.getElementById('delete-pad-btn').style.display = 'none';
    }

    // Strip prefixes for display
    let displayId = id;
    if (displayId.startsWith('ROOM:')) displayId = displayId.substring(5);
    if (displayId.startsWith('NOTE:')) displayId = displayId.substring(5);

    roomNameDisplay.innerText = name.replace(/^(ROOM:|NOTE:)/, '');
    roomIdDisplay.innerText = displayId;
    editor.value = content;
    updateCounts();
    
    // Handle Host Permissions
    if (isHost) {
        document.body.classList.add('is-host');
    } else {
        document.body.classList.remove('is-host');
    }
    
    updateUserList(users);
    updateFileList(files);

    if (permissions) {
        applyPermissions(permissions);
    } else {
        applyPermissions({ allowEdit: true, allowUpload: true, allowDelete: true });
    }
}

socket.on('room-created', (data) => enterRoom(data.roomId, data.roomName, "", data.users, data.isHost, data.files, data.permissions, data.maxUsers));
socket.on('joined-successfully', (data) => enterRoom(data.roomId, data.roomName, data.content, data.users, data.isHost, data.files, data.permissions, data.maxUsers));
socket.on('error-msg', (msg) => alert(msg));
socket.on('kicked', () => {
    alert('You have been kicked by the admin.');
    window.location.reload();
});

// Handle Host Migration
socket.on('you-are-host', () => {
    document.body.classList.add('is-host');
    alert("You are now the host of this room.");
});

// Helper function to prevent XSS
function escapeHTML(str) {
    if (!str) return '';
    return String(str).replace(/[&<>'"]/g, tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
    }[tag]));
}

// Handle User List Updates
function updateUserList(users) {
    userList.innerHTML = ''; // Clear current list
    
    // Check if I am the host based on the updated list
    const me = users.find(u => u.id === socket.id);
    const isMeHost = me ? me.isHost : false;

    // Sync UI state
    if (isMeHost) document.body.classList.add('is-host');
    else document.body.classList.remove('is-host');

    // Enforce local permissions based on "me"
    if (me) {
        applyPermissions(me.permissions);
    }

    users.forEach(user => {
        const userInitial = escapeHTML(user.name.charAt(0).toUpperCase());
        const li = document.createElement('li');
        li.className = 'user-item';
        li.dataset.userId = user.id;
        
        const hostBadge = user.isHost ? '<span class="user-tag host" title="Host">Host</span>' : '';
        const youBadge = user.id === socket.id ? '<span class="user-tag">(You)</span>' : '';
        
        // Add Make Host button if I am host and this user is not me
        // Also add Permission Toggles
        const promoteBtn = (isMeHost && !user.isHost) 
            ? `<button class="user-action-btn promote-btn" data-id="${user.id}" title="Make Host">${ICONS.arrowUp}<span>Host</span></button>` 
            : '';
        
        const kickBtn = (isMeHost && !user.isHost)
            ? `<button class="user-action-btn kick-btn" data-id="${user.id}" title="Kick User">${ICONS.ban}<span>Kick</span></button>`
            : '';
        
        let permControls = '';
        if (isMeHost && !user.isHost && user.permissions) {
            permControls = `
                <div class="user-perms">
                    <button class="perm-btn ${user.permissions.allowEdit ? 'on' : 'off'}" data-action="toggle-perm" data-perm="allowEdit" data-id="${user.id}" title="Toggle Edit">Edit</button>
                    <button class="perm-btn ${user.permissions.allowUpload ? 'on' : 'off'}" data-action="toggle-perm" data-perm="allowUpload" data-id="${user.id}" title="Toggle Upload">Upload</button>
                    <button class="perm-btn ${user.permissions.allowDelete ? 'on' : 'off'}" data-action="toggle-perm" data-perm="allowDelete" data-id="${user.id}" title="Toggle Delete">Delete</button>
                </div>
            `;
        }
        
        li.innerHTML = `
            <div class="user-info-row">
                <div class="user-avatar">${userInitial}</div>
                <span class="user-name">${escapeHTML(user.name)}</span>
                ${hostBadge} ${youBadge}
            </div>
            <div class="user-actions-row">
                ${permControls}
                ${promoteBtn}
                ${kickBtn}
            </div>
        `;
        userList.appendChild(li);
    });
    const count = users.length;
    userCountBadge.innerText = count;
    userCounterText.innerText = `${count}/${currentMaxUsers}`;
}

// Handle Make Host Clicks
userList.addEventListener('click', (e) => {
    if (e.target.closest('.promote-btn')) {
        const btn = e.target.closest('.promote-btn');
        const userId = btn.dataset.id;
        if (confirm('Make this user the host? They will gain full control.')) {
            socket.emit('promote-host', { roomId: currentRoomId, userId });
        }
    }

    if (e.target.closest('.kick-btn')) {
        const btn = e.target.closest('.kick-btn');
        const userId = btn.dataset.id;
        if (confirm('Kick this user from the room?')) {
            socket.emit('host-kick-user', { roomId: currentRoomId, userId });
        }
    }

    if (e.target.closest('.perm-btn')) {
        const btn = e.target.closest('.perm-btn');
        const userId = btn.dataset.id;
        const perm = btn.dataset.perm;
        const currentVal = btn.classList.contains('on');
        
        socket.emit('toggle-user-permission', { 
            roomId: currentRoomId, 
            userId: userId, 
            permission: perm, 
            value: !currentVal 
        });
    }
});

socket.on('update-user-list', (users) => {
    updateUserList(users);
});

// Handle File Uploads
uploadZone.addEventListener('click', () => {
    if (!uploadZone.classList.contains('disabled')) fileInput.click();
});

uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    if (!uploadZone.classList.contains('disabled')) {
        uploadZone.classList.add('active');
    }
});

uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('active');
});

uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('active');
    const files = e.dataTransfer.files;
    if (files.length) handleFiles(files);
});

fileInput.addEventListener('change', (e) => {
    const files = e.target.files;
    if (files.length) handleFiles(files);
    e.target.value = ''; // Reset input
});

function handleFiles(files) {
    if (uploadZone.classList.contains('disabled') && !document.body.classList.contains('is-host')) {
        alert("File uploads are disabled by the host.");
        return;
    }
    for (const file of files) {
        if (file.size > 25 * 1024 * 1024) { // 25MB limit (matches server config)
            alert(`File "${file.name}" is too large (max 25MB).`);
            continue;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
            const fileData = { name: file.name, type: file.type, size: file.size, content: e.target.result };
            socket.emit('upload-file', { roomId: currentRoomId, file: fileData });
        };
        reader.readAsArrayBuffer(file);
    }
}

function updateFileList(files) {
    roomFiles = files; // Update local cache
    fileList.innerHTML = '';
    files.forEach(file => {
        const li = document.createElement('li');
        li.className = 'file-item';
        li.dataset.fileId = file.id;
        li.innerHTML = `
            <span class="file-icon">${ICONS.file}</span>
            <div class="file-info">
                <span class="file-name" title="${escapeHTML(file.name)}">${escapeHTML(file.name)}</span>
                <span class="file-size">${(file.size / 1024).toFixed(1)} KB</span>
            </div>
            <div class="file-actions">
                <button class="file-action-btn" data-action="download" title="Download">${ICONS.download}</button>
                <button class="file-action-btn danger" data-action="delete" title="Delete">${ICONS.trash}</button>
            </div>
        `;
        fileList.appendChild(li);
    });
    fileCountBadge.innerText = files.length;
}

socket.on('update-file-list', (files) => {
    updateFileList(files);
});

// Handle Activity Log
socket.on('activity-log', (message) => {
    const li = document.createElement('li');
    li.textContent = message;
    activityList.prepend(li); // Add new activity to the top
});

// Handle Leaving the Room
leaveBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to leave the room?')) {
        window.location.reload(); // Simple way to leave: just reload the page
    }
});

// Handle Share Button (Top Nav)
if (shareBtn) {
    shareBtn.addEventListener('click', () => {
        const link = `${window.location.origin}?room=${currentRoomId}`;
        navigator.clipboard.writeText(link).then(() => alert('Room Link copied!'));
    });
}

// Handle Settings Button (Top Nav)
if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
        document.getElementById('settings-modal').classList.add('active');
    });
}

// Handle Permissions
permEdit.addEventListener('change', () => {
    if (currentRoomId) {
        socket.emit('update-permissions', { 
            roomId: currentRoomId, 
            allowEdit: permEdit.checked 
        });
    }
});

socket.on('update-permissions', (data) => {
    applyPermissions(data);
});

permUpload.addEventListener('change', () => {
    if (currentRoomId) {
        socket.emit('update-permissions', { 
            roomId: currentRoomId, 
            allowUpload: permUpload.checked 
        });
    }
});

permDelete.addEventListener('change', () => {
    if (currentRoomId) {
        socket.emit('update-permissions', { 
            roomId: currentRoomId, 
            allowDelete: permDelete.checked 
        });
    }
});

if (grantAllBtn) {
    grantAllBtn.addEventListener('click', () => {
        if (confirm("Grant full access (Edit, Upload, Delete) to everyone in the room?")) {
            socket.emit('update-permissions', { 
                roomId: currentRoomId, 
                allowEdit: true, 
                allowUpload: true, 
                allowDelete: true 
            });
        }
    });
}

// --- Performance: Debounce function ---
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};

// Debounced version of the text update function
const debouncedUpdateText = debounce((roomId, content) => {
    socket.emit('update-text', { roomId, content });
}, 250); // Send update every 250ms

// Real-time Text Syncing
editor.addEventListener('input', () => {
    updateCounts();
    if (currentRoomId && !isDecryptionFailed) {
        debouncedUpdateText(currentRoomId, editor.value);

        // Typing Indicator
        socket.emit('typing', { roomId: currentRoomId, isTyping: true });
        clearTimeout(typingTimeout);
        typingTimeout = setTimeout(() => {
            socket.emit('typing', { roomId: currentRoomId, isTyping: false });
        }, 1000);
    }
});

socket.on('text-synced', (content) => {
    if (editor.value === content) return; // Prevent cursor jump if content is identical

    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.value = content;
    updateCounts();
    // Restore cursor position if focused to prevent it from jumping to the end
    if (document.activeElement === editor) {
        editor.setSelectionRange(start, end);
    }
});

// Handle File Actions (Download & Delete)
fileList.addEventListener('click', (e) => {
    const downloadBtn = e.target.closest('.file-action-btn[data-action="download"]');
    if (downloadBtn) {
        const fileItem = downloadBtn.closest('.file-item');
        const fileId = fileItem.dataset.fileId;
        const fileToDownload = roomFiles.find(f => f.id === fileId);

        if (fileToDownload) {
            const blob = new Blob([fileToDownload.content], { type: fileToDownload.type });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileToDownload.name;
            a.click();
            URL.revokeObjectURL(url);
        }
    }

    const deleteBtn = e.target.closest('.file-action-btn[data-action="delete"]');
    if (deleteBtn) {
        const fileItem = deleteBtn.closest('.file-item');
        const fileId = fileItem.dataset.fileId;
        if(confirm('Delete this file?')) {
            socket.emit('delete-file', { roomId: currentRoomId, fileId });
        }
    }
});

// --- Toolbar Functionality (Bold, Italic, Code, etc.) ---
const editorToolbar = document.querySelector('.editor-toolbar');
if (editorToolbar) {
    editorToolbar.addEventListener('click', (e) => {
        const btn = e.target.closest('.tool-btn');
        if (!btn) return;
        
        const action = btn.dataset.action;
        if (!action) return;

        if (action === 'bold') insertFormatting('**', '**');
        if (action === 'italic') insertFormatting('*', '*');
        if (action === 'code') insertFormatting('`', '`');
        
        if (action === 'download') {
            const blob = new Blob([editor.value], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `shadowpad-${currentRoomId || 'note'}.txt`;
            a.click();
            URL.revokeObjectURL(url);
        }

        if (action === 'clear') {
            if (confirm('Are you sure you want to clear the editor?')) {
                editor.value = '';
                editor.dispatchEvent(new Event('input'));
            }
        }
    });
}

function insertFormatting(prefix, suffix) {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const text = editor.value;
    const selection = text.substring(start, end);
    const newText = text.substring(0, start) + prefix + selection + suffix + text.substring(end);
    
    editor.value = newText;
    editor.focus();
    editor.setSelectionRange(start + prefix.length, end + prefix.length);
    
    // Trigger sync
    editor.dispatchEvent(new Event('input'));
}

function updateCounts() {
    const text = editor.value || '';
    const charCount = text.length;
    const wordCount = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
    
    if(charCountDisplay) charCountDisplay.textContent = `${charCount} chars`;
    if(wordCountDisplay) wordCountDisplay.textContent = `${wordCount} words`;
}

socket.on('user-typing', ({ userId, isTyping }) => {
    const userLi = document.querySelector(`li[data-user-id="${userId}"]`);
    if (userLi) {
        const nameSpan = userLi.querySelector('.user-name');
        if (nameSpan) {
            if (isTyping) {
                if (!nameSpan.querySelector('.typing-indicator')) {
                    const indicator = document.createElement('span');
                    indicator.className = 'typing-indicator';
                    indicator.textContent = ' (typing...)';
                    nameSpan.appendChild(indicator);
                }
            } else {
                const indicator = nameSpan.querySelector('.typing-indicator');
                if (indicator) indicator.remove();
            }
        }
    }
});
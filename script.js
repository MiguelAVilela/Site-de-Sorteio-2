// ==========================================
// CONFIGURAÇÃO DOS ADMINISTRADORES
// Altere as senhas abaixo para as que desejar
// ==========================================
const SUPER_ADMIN_PASSWORD = "superadmin123";
const ADMIN_PASSWORD = "admin123";

// Elementos da interface
const loginSection = document.getElementById("login-section");
const adminSection = document.getElementById("admin-section");
const superAdminSection = document.getElementById("super-admin-section");
const resultSection = document.getElementById("result-section");

const loginPasswordInput = document.getElementById("login-password");
const btnLogin = document.getElementById("btn-login");
const btnNewDraw = document.getElementById("btn-new-draw");
const loginError = document.getElementById("login-error");

const currentAdminBadge = document.getElementById("current-admin-badge");
const participantsInput = document.getElementById("participants-input");
const btnDraw = document.getElementById("btn-draw");
const adminError = document.getElementById("admin-error");
const drawResultsDiv = document.getElementById("draw-results");
const resultsList = document.getElementById("results-list");
const btnReset = document.getElementById("btn-reset");
const btnLogoutAdmin = document.getElementById("btn-logout-admin");

const superAdminList = document.getElementById("super-admin-list");
const superAdminEmpty = document.getElementById("super-admin-empty");
const btnLogoutSuper = document.getElementById("btn-logout-super");

const greetingText = document.getElementById("greeting-text");
const drawnNameEl = document.getElementById("drawn-name");
const btnLogoutUser = document.getElementById("btn-logout-user");

// Chaves de armazenamento local
const MULTI_STORAGE_KEY = "sorteio_multi_admin_v1";
const LEGACY_STORAGE_KEY = "sorteio_dados_salvos";

let activeAdminKey = null;

// ==========================================
// FUNÇÕES DE ARMAZENAMENTO (MÚLTIPLOS SORTEIOS)
// ==========================================
function loadAllRaffles() {
    const store = JSON.parse(localStorage.getItem(MULTI_STORAGE_KEY) || "{}");
    const legacy = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || "null");

    if (legacy && !store[ADMIN_PASSWORD.toUpperCase()]) {
        store[ADMIN_PASSWORD.toUpperCase()] = legacy;
        localStorage.setItem(MULTI_STORAGE_KEY, JSON.stringify(store));
    }
    return store;
}

function saveAllRaffles(store) {
    localStorage.setItem(MULTI_STORAGE_KEY, JSON.stringify(store));
    if (store[ADMIN_PASSWORD.toUpperCase()]) {
        localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(store[ADMIN_PASSWORD.toUpperCase()]));
    } else {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
}

function generateAdminPassword(length = 8) {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let pwd = "ADM-";
    for (let i = 0; i < length; i++) {
        pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pwd;
}

// ==========================================
// FUNÇÕES DE CRIPTOGRAFIA SIMPLES (XOR + Base64)
// ==========================================
function xorEncryptDecrypt(text, key) {
    let result = "";
    for (let i = 0; i < text.length; i++) {
        result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return result;
}

function encodeToken(dataObj, password) {
    const jsonStr = JSON.stringify(dataObj);
    const xored = xorEncryptDecrypt(jsonStr, password);
    return btoa(unescape(encodeURIComponent(xored)));
}

function decodeToken(token, password) {
    try {
        const xored = decodeURIComponent(escape(atob(token)));
        const jsonStr = xorEncryptDecrypt(xored, password);
        const parsed = JSON.parse(jsonStr);
        if (parsed && parsed.de && parsed.para) {
            return parsed;
        }
        return null;
    } catch (e) {
        return null;
    }
}

function generatePassword(length = 6) {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let pwd = "";
    for (let i = 0; i < length; i++) {
        pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pwd;
}

// ==========================================
// LÓGICA DE NAVEGAÇÃO
// ==========================================
function showSection(section) {
    loginSection.classList.add("hidden");
    adminSection.classList.add("hidden");
    superAdminSection.classList.add("hidden");
    resultSection.classList.add("hidden");
    section.classList.remove("hidden");
}

function openAdminPanel(adminKey, isNewlyCreated = false) {
    activeAdminKey = adminKey.toUpperCase();
    adminError.textContent = "";
    participantsInput.value = "";
    drawResultsDiv.classList.add("hidden");
    resultsList.innerHTML = "";

    currentAdminBadge.classList.remove("hidden");
    currentAdminBadge.innerHTML = isNewlyCreated
        ? `Nova senha de administrador gerada: <strong>${activeAdminKey}</strong> — guarde-a para acessar este sorteio novamente.`
        : `Sorteio ativo para a senha de administrador: <strong>${activeAdminKey}</strong>`;

    showSection(adminSection);
    loadSavedDraw();
}

function openSuperAdminPanel() {
    activeAdminKey = null;
    renderSuperAdminList();
    showSection(superAdminSection);
}

function renderSuperAdminList() {
    const store = loadAllRaffles();
    const keys = Object.keys(store);
    superAdminList.innerHTML = "";

    if (!keys.length) {
        superAdminEmpty.classList.remove("hidden");
        return;
    }

    superAdminEmpty.classList.add("hidden");

    keys.forEach((adminKey) => {
        const drawMap = store[adminKey] || {};
        const count = Object.keys(drawMap).length;

        const div = document.createElement("div");
        div.className = "result-item";
        div.innerHTML = `
            <div class="result-info">
                <strong>${adminKey}</strong>
                <span>${count} participante${count === 1 ? "" : "s"}</span>
            </div>
            <div class="super-actions">
                <button type="button" class="btn-copy btn-open-draw">Abrir</button>
                <button type="button" class="btn-danger btn-delete-draw">Excluir</button>
            </div>
        `;

        div.querySelector(".btn-open-draw").addEventListener("click", () => {
            openAdminPanel(adminKey, false);
        });

        div.querySelector(".btn-delete-draw").addEventListener("click", () => {
            if (confirm(`Tem certeza que deseja excluir permanentemente o sorteio "${adminKey}"?`)) {
                const updatedStore = loadAllRaffles();
                delete updatedStore[adminKey];
                saveAllRaffles(updatedStore);
                renderSuperAdminList();
            }
        });

        superAdminList.appendChild(div);
    });
}

// ==========================================
// CRIAR NOVO SORTEIO (NOVA SENHA DE ADMIN)
// ==========================================
btnNewDraw.addEventListener("click", () => {
    loginError.textContent = "";
    const store = loadAllRaffles();

    let newAdminPwd = generateAdminPassword(8);
    while (
        store[newAdminPwd] ||
        newAdminPwd === ADMIN_PASSWORD.toUpperCase() ||
        newAdminPwd === SUPER_ADMIN_PASSWORD.toUpperCase()
    ) {
        newAdminPwd = generateAdminPassword(8);
    }

    store[newAdminPwd] = {};
    saveAllRaffles(store);
    openAdminPanel(newAdminPwd, true);
});

// ==========================================
// EVENTO DE LOGIN (SUPER ADMIN, ADMIN OU PARTICIPANTE)
// ==========================================
btnLogin.addEventListener("click", handleLogin);
loginPasswordInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") handleLogin();
});

function handleLogin() {
    const input = loginPasswordInput.value.trim();
    loginError.textContent = "";

    if (!input) {
        loginError.textContent = "Digite uma senha.";
        return;
    }

    // 1. Verifica senha do Administrador Geral
    if (input === SUPER_ADMIN_PASSWORD) {
        openSuperAdminPanel();
        return;
    }

    const store = loadAllRaffles();
    const upperInput = input.toUpperCase();

    // 2. Verifica senha mestre ou qualquer senha de administrador criada
    if (input === ADMIN_PASSWORD || Object.prototype.hasOwnProperty.call(store, upperInput)) {
        openAdminPanel(input === ADMIN_PASSWORD ? ADMIN_PASSWORD : upperInput, false);
        return;
    }

    // 3. Verifica token criptografado na URL (#...)
    const hashToken = window.location.hash.substring(1);
    if (hashToken) {
        const decoded = decodeToken(hashToken, upperInput);
        if (decoded) {
            showResult(decoded.de, decoded.para);
            return;
        }
    }

    // 4. Fallback local: procura a senha do participante em qualquer sorteio salvo
    for (const drawMap of Object.values(store)) {
        if (drawMap && drawMap[upperInput]) {
            const data = drawMap[upperInput];
            showResult(data.de, data.para);
            return;
        }
    }

    loginError.textContent = "Senha inválida. Verifique o código ou use o link enviado pelo administrador.";
}

function showResult(giver, receiver) {
    greetingText.textContent = `Olá, ${giver}!`;
    drawnNameEl.textContent = receiver;
    showSection(resultSection);
}

// ==========================================
// LÓGICA DO SORTEIO (DESARRANJO: NINGUÉM TIRA A SI MESMO)
// ==========================================
btnDraw.addEventListener("click", () => {
    adminError.textContent = "";
    const rawText = participantsInput.value.trim();

    if (!rawText) {
        adminError.textContent = "Insira os participantes.";
        return;
    }

    const names = rawText
        .split(/[\n,]+/)
        .map(n => n.trim())
        .filter(n => n.length > 0);

    const uniqueNames = [...new Set(names)];

    if (uniqueNames.length < 2) {
        adminError.textContent = "Adicione pelo menos 2 participantes diferentes.";
        return;
    }

    let shuffled = [...uniqueNames];
    let valid = false;
    while (!valid) {
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        valid = uniqueNames.every((name, idx) => name !== shuffled[idx]);
    }

    const store = loadAllRaffles();
    const adminKey = activeAdminKey || ADMIN_PASSWORD.toUpperCase();
    const drawMap = {};
    const usedPasswords = new Set(Object.keys(store));

    uniqueNames.forEach((giver, i) => {
        let pwd = generatePassword(6);
        while (
            usedPasswords.has(pwd) ||
            drawMap[pwd] ||
            pwd === ADMIN_PASSWORD.toUpperCase() ||
            pwd === SUPER_ADMIN_PASSWORD.toUpperCase()
        ) {
            pwd = generatePassword(6);
        }
        usedPasswords.add(pwd);

        const receiver = shuffled[i];
        const token = encodeToken({ de: giver, para: receiver }, pwd);

        drawMap[pwd] = {
            de: giver,
            para: receiver,
            senha: pwd,
            token: token
        };
    });

    store[adminKey] = drawMap;
    saveAllRaffles(store);
    renderResults(drawMap);
});

function renderResults(drawMap) {
    resultsList.innerHTML = "";
    const entries = Object.values(drawMap || {});
    if (!entries.length) {
        drawResultsDiv.classList.add("hidden");
        return;
    }

    const baseUrl = window.location.origin + window.location.pathname;

    entries.forEach((item) => {
        const link = `${baseUrl}#${item.token}`;
        const copyText = `Olá, ${item.de}! Acesse o link abaixo e use a senha *${item.senha}* para ver quem você tirou no sorteio:\n${link}`;

        const div = document.createElement("div");
        div.className = "result-item";
        div.innerHTML = `
            <div class="result-info">
                <strong>${item.de}</strong>
                Senha: <span>${item.senha}</span>
            </div>
            <button class="btn-copy">Copiar Convite</button>
        `;

        const copyBtn = div.querySelector(".btn-copy");
        copyBtn.addEventListener("click", () => {
            navigator.clipboard.writeText(copyText).then(() => {
                const originalText = copyBtn.textContent;
                copyBtn.textContent = "Copiado!";
                setTimeout(() => copyBtn.textContent = originalText, 2000);
            });
        });

        resultsList.appendChild(div);
    });

    drawResultsDiv.classList.remove("hidden");
}

function loadSavedDraw() {
    const store = loadAllRaffles();
    const adminKey = activeAdminKey || ADMIN_PASSWORD.toUpperCase();
    if (store[adminKey] && Object.keys(store[adminKey]).length > 0) {
        renderResults(store[adminKey]);
    }
}

// Botões de sair e resetar
btnReset.addEventListener("click", () => {
    if (confirm("Isso apagará as senhas geradas anteriormente. Deseja continuar?")) {
        const store = loadAllRaffles();
        const adminKey = activeAdminKey || ADMIN_PASSWORD.toUpperCase();
        store[adminKey] = {};
        saveAllRaffles(store);
        drawResultsDiv.classList.add("hidden");
        participantsInput.value = "";
    }
});

btnLogoutAdmin.addEventListener("click", () => {
    activeAdminKey = null;
    loginPasswordInput.value = "";
    showSection(loginSection);
});

btnLogoutSuper.addEventListener("click", () => {
    activeAdminKey = null;
    loginPasswordInput.value = "";
    showSection(loginSection);
});

btnLogoutUser.addEventListener("click", () => {
    loginPasswordInput.value = "";
    showSection(loginSection);
});

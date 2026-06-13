// --- Supabase Setup ---
const { createClient } = supabase;
const supabaseUrl = 'https://fonbrczaaztsgzeskamz.supabase.co';
const supabaseKey = 'sb_publishable_zhZ6Uczei0-dFH9Ykp-Ghw_-UtPyxKf';
const supabaseClient = createClient(supabaseUrl, supabaseKey);

// --- State Management ---
let entries = [];
let currentFilteredEntries = [];
let currentPage = 1;
const ITEMS_PER_PAGE = 12;
let viewMode = localStorage.getItem('viewMode') || 'grid'; // 'grid' or 'list'
let isAdmin = false;
const ADMIN_PASSWORD = 'Virat@12';

// --- Category Colors (For Dot Badges) ---
const DOT_COLORS = [
    '#3b82f6', // Blue
    '#10b981', // Emerald
    '#ef4444', // Red/Rose
    '#8b5cf6', // Violet
    '#f59e0b', // Amber
    '#0ea5e9', // Sky
    '#ec4899', // Pink
    '#14b8a6'  // Teal
];

function getCategoryDotColor(categoryName) {
    if (!categoryName) return '#71717a';
    let hash = 0;
    for (let i = 0; i < categoryName.length; i++) {
        hash = categoryName.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % DOT_COLORS.length;
    return DOT_COLORS[index];
}

// --- DOM Elements ---
const entryForm = document.getElementById('entryForm');
const entryIdInput = document.getElementById('entryId');
const titleInput = document.getElementById('title');
const categoryInput = document.getElementById('category');
const imageInput = document.getElementById('imageInput');
const referenceLinkInput = document.getElementById('referenceLink');
const entriesContainer = document.getElementById('entriesContainer');
const emptyState = document.getElementById('emptyState');
const searchBar = document.getElementById('searchBar');
const categoryFilter = document.getElementById('categoryFilter');
const themeToggle = document.getElementById('themeToggle');
const adminLoginBtn = document.getElementById('adminLoginBtn');
const submitBtn = document.getElementById('submitBtn');
const loadMoreBtn = document.getElementById('loadMoreBtn');

// New DOM Elements
const addEntryBtn = document.getElementById('addEntryBtn');
const adminDrawer = document.getElementById('adminDrawer');
const drawerOverlay = document.getElementById('drawerOverlay');
const closeDrawerBtn = document.getElementById('closeDrawerBtn');
const cancelBtn = document.getElementById('cancelBtn');
const drawerTitle = document.getElementById('drawerTitle');

const loginModal = document.getElementById('loginModal');
const modalOverlay = document.getElementById('modalOverlay');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelLoginBtn = document.getElementById('cancelLoginBtn');
const submitLoginBtn = document.getElementById('submitLoginBtn');
const adminPassword = document.getElementById('adminPassword');
const loginError = document.getElementById('loginError');

const viewGridBtn = document.getElementById('viewGridBtn');
const viewListBtn = document.getElementById('viewListBtn');

// --- Quill Rich Text Initialization ---
const quill = new Quill('#editor-container', {
    theme: 'snow',
    placeholder: 'Write details and notes here...',
    modules: {
        toolbar: [
            ['bold', 'italic', 'underline'],
            [{ 'list': 'ordered'}, { 'list': 'bullet' }],
            ['clean']
        ]
    }
});

// --- Theme Management ---
const savedTheme = localStorage.getItem('theme') || 'light';
if (savedTheme === 'dark') {
    document.body.setAttribute('data-theme', 'dark');
    themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
}

themeToggle.addEventListener('click', () => {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    if (isDark) {
        document.body.removeAttribute('data-theme');
        themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
        localStorage.setItem('theme', 'light');
    } else {
        document.body.setAttribute('data-theme', 'dark');
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
        localStorage.setItem('theme', 'dark');
    }
});

// --- View Mode Management (Grid/List) ---
function setViewMode(mode) {
    viewMode = mode;
    localStorage.setItem('viewMode', mode);
    
    if (mode === 'list') {
        entriesContainer.classList.remove('entries-grid');
        entriesContainer.classList.add('entries-list');
        viewListBtn.classList.add('active');
        viewGridBtn.classList.remove('active');
    } else {
        entriesContainer.classList.remove('entries-list');
        entriesContainer.classList.add('entries-grid');
        viewGridBtn.classList.add('active');
        viewListBtn.classList.remove('active');
    }
}

viewGridBtn.addEventListener('click', () => setViewMode('grid'));
viewListBtn.addEventListener('click', () => setViewMode('list'));

// Initial view mode trigger
setViewMode(viewMode);

// --- Admin Authentication (Custom Modal) ---
function openLoginModal() {
    loginError.style.display = 'none';
    adminPassword.value = '';
    loginModal.classList.add('open');
    setTimeout(() => adminPassword.focus(), 100);
}

function closeLoginModal() {
    loginModal.classList.remove('open');
}

function handleLoginSubmit() {
    const password = adminPassword.value;
    if (password === ADMIN_PASSWORD) {
        isAdmin = true;
        document.body.classList.remove('locked');
        document.body.classList.add('unlocked');
        addEntryBtn.style.display = 'inline-flex';
        adminLoginBtn.innerHTML = '<i class="fa-solid fa-lock-open"></i>';
        closeLoginModal();
        showToast('Logged in as Admin. Edit mode enabled.');
    } else {
        loginError.style.display = 'block';
        adminPassword.focus();
    }
}

// Log out action
function handleLogout() {
    isAdmin = false;
    document.body.classList.remove('unlocked');
    document.body.classList.add('locked');
    addEntryBtn.style.display = 'none';
    adminLoginBtn.innerHTML = '<i class="fa-solid fa-lock"></i>';
    closeAdminDrawer();
    showToast('Logged out. Read-Only mode active.');
}

adminLoginBtn.addEventListener('click', () => {
    if (isAdmin) {
        handleLogout();
    } else {
        openLoginModal();
    }
});

closeModalBtn.addEventListener('click', closeLoginModal);
cancelLoginBtn.addEventListener('click', closeLoginModal);
modalOverlay.addEventListener('click', closeLoginModal);
submitLoginBtn.addEventListener('click', handleLoginSubmit);
adminPassword.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        handleLoginSubmit();
    }
});

// --- Admin Drawer Management ---
function openAdminDrawer(titleText = 'Add New Entry', buttonText = 'Save Entry') {
    drawerTitle.textContent = titleText;
    submitBtn.textContent = buttonText;
    adminDrawer.classList.add('open');
}

function closeAdminDrawer() {
    adminDrawer.classList.remove('open');
    entryForm.reset();
    entryIdInput.value = '';
    quill.root.innerHTML = '';
}

addEntryBtn.addEventListener('click', () => {
    closeAdminDrawer(); // resets
    openAdminDrawer('Add New Entry', 'Save Entry');
});

closeDrawerBtn.addEventListener('click', closeAdminDrawer);
cancelBtn.addEventListener('click', closeAdminDrawer);
drawerOverlay.addEventListener('click', closeAdminDrawer);

// --- Toast Utility ---
function showToast(message) {
    const toast = document.getElementById('toast');
    const span = toast.querySelector('span');
    span.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// --- Skeletons ---
function showSkeletons() {
    entriesContainer.innerHTML = '';
    emptyState.style.display = 'none';
    loadMoreBtn.style.display = 'none';
    for (let i = 0; i < 6; i++) {
        entriesContainer.innerHTML += `
            <div class="entry-card">
                <div class="entry-header-wrapper">
                    <div class="entry-image-container skeleton"></div>
                    <div class="entry-title-area">
                        <div class="skeleton skeleton-title"></div>
                        <div class="skeleton skeleton-badge"></div>
                    </div>
                </div>
                <div class="skeleton skeleton-text"></div>
                <div class="skeleton skeleton-text"></div>
                <div class="skeleton skeleton-text short"></div>
            </div>
        `;
    }
}

// --- Database Functions ---
async function fetchEntries() {
    showSkeletons();
    try {
        const { data, error } = await supabaseClient
            .from('knowledge_entries')
            .select('*')
            .order('createdat', { ascending: false });
            
        if (error) {
            console.error("Supabase fetch error:", error);
            return;
        }

        entries = (data || []).map(d => ({
            id: d.id,
            title: d.title,
            category: d.category,
            content: d.content,
            referenceLink: d.referencelink,
            createdAt: d.createdat,
            image: d.image,
            upvotes: d.upvotes || 0
        }));

        updateCategoryDropdown();
        
        // Check for direct share link
        const urlParams = new URLSearchParams(window.location.search);
        const directToolId = urlParams.get('tool');
        
        if (directToolId) {
            currentFilteredEntries = entries.filter(e => e.id === directToolId);
            // Clean up URL parameters so search works normally
            window.history.replaceState({}, document.title, window.location.pathname);
            renderEntries(true);
        } else {
            handleSearch(); 
        }
    } catch (e) {
        console.error("Error connecting to Supabase:", e);
    }
}

fetchEntries();

// --- Core UI Functions ---
function updateCategoryDropdown() {
    const uniqueCategories = [...new Set(entries.map(e => e.category))].sort();
    const currentSelection = categoryFilter.value;
    
    categoryFilter.innerHTML = '<option value="">All Categories</option>';
    
    uniqueCategories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categoryFilter.appendChild(option);
    });
    
    if (uniqueCategories.includes(currentSelection)) {
        categoryFilter.value = currentSelection;
    }
}

loadMoreBtn.addEventListener('click', () => {
    currentPage++;
    renderEntries(false); // false = append to existing HTML
});

window.hasUpvoted = function(id) {
    return localStorage.getItem('upvoted_' + id) === 'true';
}

function renderEntries(reset = true) {
    if (reset) {
        entriesContainer.innerHTML = '';
        currentPage = 1;
    }

    if (currentFilteredEntries.length === 0) {
        emptyState.style.display = 'block';
        loadMoreBtn.style.display = 'none';
        return;
    } else {
        emptyState.style.display = 'none';
    }
    
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const paginatedEntries = currentFilteredEntries.slice(startIndex, endIndex);
    
    paginatedEntries.forEach(entry => {
        const card = document.createElement('div');
        card.className = 'entry-card';
        
        const refLinkHtml = entry.referenceLink ? 
            `<a href="${escapeHTML(entry.referenceLink)}" target="_blank" rel="noopener noreferrer" class="reference-block">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> View Link
            </a>` : '';

        const imageHtml = entry.image ? 
            `<div class="entry-image-container"><img src="${entry.image}" class="entry-image" alt="Logo"></div>` : 
            `<div class="entry-image-container"><i class="fa-solid fa-file-lines" style="color: var(--text-muted);"></i></div>`;

        const dotColor = getCategoryDotColor(entry.category || '');
        const isUpvoted = window.hasUpvoted(entry.id);

        card.innerHTML = `
            <div class="entry-header-wrapper">
                ${imageHtml}
                <div class="entry-title-area">
                    <h3 class="entry-title">${escapeHTML(entry.title)}</h3>
                    <span class="entry-category">
                        <span class="category-dot" style="background-color: ${dotColor}"></span>
                        ${escapeHTML(entry.category)}
                    </span>
                </div>
            </div>
            <div class="entry-content ql-editor" style="padding: 0; overflow: visible; height: auto;">${entry.content}</div>
            ${refLinkHtml}
            
            <!-- Public Actions (Visible to everyone) -->
            <div class="public-actions">
                <button id="upvote-btn-${entry.id}" class="action-btn upvote-btn ${isUpvoted ? 'upvoted' : ''}" onclick="window.toggleUpvote('${entry.id}')">
                    <i class="${isUpvoted ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
                    <span id="upvote-count-${entry.id}">${entry.upvotes}</span>
                </button>
                <button class="action-btn share-btn" onclick="window.shareEntry('${entry.id}')">
                    <i class="fa-solid fa-share-nodes"></i> Share
                </button>
            </div>

            <!-- Admin Actions (Hidden by default CSS) -->
            <div class="entry-actions">
                <button class="btn-icon btn-edit" onclick="window.editEntry('${entry.id}')" aria-label="Edit">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button class="btn-icon btn-delete" onclick="window.deleteEntry('${entry.id}')" aria-label="Delete">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `;
        
        entriesContainer.appendChild(card);
    });

    if (endIndex >= currentFilteredEntries.length) {
        loadMoreBtn.style.display = 'none';
    } else {
        loadMoreBtn.style.display = 'inline-block';
    }
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

function getBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}

// --- Public Actions (Upvote / Share) ---
window.toggleUpvote = async function(id) {
    const entry = entries.find(e => e.id === id);
    if (!entry) return;
    
    const isUpvoted = window.hasUpvoted(id);
    const newCount = isUpvoted ? Math.max(0, entry.upvotes - 1) : entry.upvotes + 1;
    
    // Update Local State
    entry.upvotes = newCount;
    if (isUpvoted) {
        localStorage.removeItem('upvoted_' + id);
    } else {
        localStorage.setItem('upvoted_' + id, 'true');
    }
    
    // Update UI instantly
    const btn = document.getElementById('upvote-btn-' + id);
    const icon = btn.querySelector('i');
    const countSpan = document.getElementById('upvote-count-' + id);
    
    countSpan.textContent = newCount;
    if (isUpvoted) {
        btn.classList.remove('upvoted');
        icon.classList.remove('fa-solid');
        icon.classList.add('fa-regular');
    } else {
        btn.classList.add('upvoted');
        icon.classList.remove('fa-regular');
        icon.classList.add('fa-solid');
    }
    
    // Update Supabase
    try {
        await supabaseClient
            .from('knowledge_entries')
            .update({ upvotes: newCount })
            .eq('id', id);
    } catch (err) {
        console.error("Error updating upvote:", err);
    }
}

window.shareEntry = function(id) {
    const url = window.location.origin + window.location.pathname + '?tool=' + id;
    navigator.clipboard.writeText(url).then(() => {
        showToast('Link copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy: ', err);
        showToast('Failed to copy link.');
    });
}

// --- Database Write Functions ---
entryForm.addEventListener('submit', async function(e) {
    e.preventDefault(); 

    const title = titleInput.value.trim();
    const category = categoryInput.value.trim();
    const content = quill.root.innerHTML.trim();
    const referenceLink = referenceLinkInput.value.trim();
    const id = entryIdInput.value;

    if (!title || !category || content === '<p><br></p>') {
        showToast('Please fill in Title, Category, and Details.');
        return;
    }

    let imageBase64 = null;
    if (imageInput.files.length > 0) {
        try {
            const file = imageInput.files[0];
            if (file.size > 1048576) {
                showToast("Please select an image smaller than 1MB.");
                return;
            }
            imageBase64 = await getBase64(file);
        } catch (err) {
            console.error("Error reading image:", err);
            showToast("Could not process image.");
            return;
        }
    }

    try {
        if (id) {
            const updatePayload = { 
                title: title, 
                category: category, 
                content: content, 
                referencelink: referenceLink
            };
            if (imageBase64) updatePayload.image = imageBase64;

            const { error } = await supabaseClient
                .from('knowledge_entries')
                .update(updatePayload)
                .eq('id', id);

            if (error) throw error;
            showToast('Entry updated successfully.');
        } else {
            const newEntry = {
                title: title,
                category: category,
                content: content,
                referencelink: referenceLink,
                createdat: new Date().getTime(),
                image: imageBase64,
                upvotes: 0
            };
            
            const { error } = await supabaseClient
                .from('knowledge_entries')
                .insert([newEntry]);
                
            if (error) throw error;
            showToast('New entry created successfully.');
        }

        closeAdminDrawer();
        await fetchEntries();

    } catch (error) {
        console.error("Error saving entry:", error);
        showToast("Error saving entry.");
    }
});

window.deleteEntry = async function(id) {
    if (confirm('Are you sure you want to delete this entry?')) {
        try {
            const { error } = await supabaseClient
                .from('knowledge_entries')
                .delete()
                .eq('id', id);
                
            if (error) throw error;
            showToast('Entry deleted.');
            await fetchEntries();
        } catch (error) {
            console.error("Error deleting:", error);
            showToast("Error deleting entry.");
        }
    }
}

window.editEntry = function(id) {
    const entry = entries.find(e => e.id === id);
    if (entry) {
        // Reset drawer form to clear old files
        entryForm.reset();
        
        entryIdInput.value = entry.id;
        titleInput.value = entry.title;
        categoryInput.value = entry.category;
        quill.root.innerHTML = entry.content || '';
        referenceLinkInput.value = entry.referenceLink || '';
        imageInput.value = '';
        
        openAdminDrawer('Edit Entry', 'Update Entry');
    }
}

// --- Search / Filter ---
function handleSearch() {
    const searchTerm = searchBar.value.toLowerCase();
    const selectedCategory = categoryFilter.value;
    
    currentFilteredEntries = entries.filter(entry => {
        const titleMatch = entry.title ? entry.title.toLowerCase().includes(searchTerm) : false;
        const categoryMatchStr = entry.category ? entry.category.toLowerCase().includes(searchTerm) : false;
        const contentMatch = entry.content ? entry.content.toLowerCase().includes(searchTerm) : false;
        
        const matchesSearch = searchTerm === '' || titleMatch || categoryMatchStr || contentMatch;
        const matchesCategory = selectedCategory === '' || entry.category === selectedCategory;
        
        return matchesSearch && matchesCategory;
    });
    
    renderEntries(true);
}

searchBar.addEventListener('input', handleSearch);
categoryFilter.addEventListener('change', handleSearch);

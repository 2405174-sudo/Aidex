// --- Supabase Setup ---
const { createClient } = supabase;
const supabaseUrl = 'https://fonbrczaaztsgzeskamz.supabase.co';
const supabaseKey = 'sb_publishable_zhZ6Uczei0-dFH9Ykp-Ghw_-UtPyxKf';
const supabaseClient = createClient(supabaseUrl, supabaseKey);

// --- State Management ---
// We now use Supabase!
let entries = [];

// --- DOM Elements ---
const entryForm = document.getElementById('entryForm');
const entryIdInput = document.getElementById('entryId');
const titleInput = document.getElementById('title');
const categoryInput = document.getElementById('category');
const contentInput = document.getElementById('content');
const referenceLinkInput = document.getElementById('referenceLink');
const entriesContainer = document.getElementById('entriesContainer');
const emptyState = document.getElementById('emptyState');
const searchBar = document.getElementById('searchBar');
const categoryFilter = document.getElementById('categoryFilter');
const themeToggle = document.getElementById('themeToggle');
const adminLoginBtn = document.getElementById('adminLoginBtn');
const submitBtn = document.getElementById('submitBtn');

// --- Theme Management ---
const savedTheme = localStorage.getItem('theme');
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

// --- Admin Authentication ---
let isAdmin = false;
const ADMIN_PASSWORD = 'Virat@12';

adminLoginBtn.addEventListener('click', () => {
    if (isAdmin) {
        // Log out
        isAdmin = false;
        document.body.classList.remove('unlocked');
        document.body.classList.add('locked');
        alert('Logged out. The site is now in Read-Only mode.');
    } else {
        // Prompt for password
        const password = prompt('Enter Admin Password to enable editing:');
        if (password === ADMIN_PASSWORD) {
            isAdmin = true;
            document.body.classList.remove('locked');
            document.body.classList.add('unlocked');
        } else if (password !== null) {
            alert('Incorrect password.');
        }
    }
});

// --- Database Functions ---

// 1. Fetch entries from Supabase on load
async function fetchEntries() {
    try {
        const { data, error } = await supabaseClient
            .from('knowledge_entries')
            .select('*')
            .order('createdat', { ascending: false }); // Sort newest first
            
        if (error) {
            console.error("Supabase fetch error:", error);
            return;
        }

        // Map postgres lowercase columns back to our camelCase app format
        entries = (data || []).map(d => ({
            id: d.id,
            title: d.title,
            category: d.category,
            content: d.content,
            referenceLink: d.referencelink,
            createdAt: d.createdat
        }));

        updateCategoryDropdown();
        handleSearch(); // Renders the entries
    } catch (e) {
        console.error("Error connecting to Supabase:", e);
    }
}

// Fetch immediately
fetchEntries();

// --- Core UI Functions ---

function updateCategoryDropdown() {
    const uniqueCategories = [...new Set(entries.map(e => e.category))].sort();
    const currentSelection = categoryFilter.value;
    
    categoryFilter.innerHTML = '<option value="">All categories</option>';
    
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

function renderEntries(entriesToRender = entries) {
    entriesContainer.innerHTML = '';

    if (entriesToRender.length === 0) {
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
        
        entriesToRender.forEach(entry => {
            const card = document.createElement('div');
            card.className = 'card entry-card';
            
            const refLinkHtml = entry.referenceLink ? 
                `<a href="${escapeHTML(entry.referenceLink)}" target="_blank" rel="noopener noreferrer" class="reference-block">
                    <i class="fa-solid fa-link"></i> View Reference Link
                </a>` : '';

            // Note: window.editEntry and window.deleteEntry are exposed globally below
            card.innerHTML = `
                <div class="entry-header">
                    <h3 class="entry-title">${escapeHTML(entry.title)}</h3>
                </div>
                <span class="entry-category">${escapeHTML(entry.category)}</span>
                <div class="entry-content">${linkify(escapeHTML(entry.content))}</div>
                ${refLinkHtml}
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
    }
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

function linkify(text) {
    if (!text) return '';
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    return text.replace(urlRegex, function(url) {
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="content-link">${url}</a>`;
    });
}

// --- Database Write Functions ---

entryForm.addEventListener('submit', async function(e) {
    e.preventDefault(); 

    const title = titleInput.value.trim();
    const category = categoryInput.value.trim();
    const content = contentInput.value.trim();
    const referenceLink = referenceLinkInput.value.trim();
    const id = entryIdInput.value;

    if (!title || !category || !content) {
        alert('Please fill in all fields');
        return;
    }

    try {
        if (id) {
            // Update existing entry
            const { error } = await supabaseClient
                .from('knowledge_entries')
                .update({ 
                    title: title, 
                    category: category, 
                    content: content, 
                    referencelink: referenceLink // postgres lowercase
                })
                .eq('id', id);

            if (error) throw error;
            submitBtn.textContent = 'Save Entry';
        } else {
            // Add new entry
            const newEntry = {
                title: title,
                category: category,
                content: content,
                referencelink: referenceLink, // postgres lowercase
                createdat: new Date().getTime() // postgres lowercase
            };
            
            const { error } = await supabaseClient
                .from('knowledge_entries')
                .insert([newEntry]);
                
            if (error) throw error;
        }

        // Reset form
        entryForm.reset();
        entryIdInput.value = '';
        if(searchBar.value !== '') {
            searchBar.value = '';
        }

        // Refresh data from database
        await fetchEntries();

    } catch (error) {
        console.error("Error saving entry:", error);
        alert("Error saving entry. Check console.");
    }
});

// Delete Entry (attached to window since we are in a module)
window.deleteEntry = async function(id) {
    if (confirm('Are you sure you want to delete this entry?')) {
        try {
            const { error } = await supabaseClient
                .from('knowledge_entries')
                .delete()
                .eq('id', id);
                
            if (error) throw error;
            
            // Refresh data
            await fetchEntries();
        } catch (error) {
            console.error("Error deleting:", error);
            alert("Error deleting entry.");
        }
    }
}

// Edit Entry (attached to window)
window.editEntry = function(id) {
    const entry = entries.find(e => e.id === id);
    if (entry) {
        entryIdInput.value = entry.id;
        titleInput.value = entry.title;
        categoryInput.value = entry.category;
        contentInput.value = entry.content;
        referenceLinkInput.value = entry.referenceLink || '';
        
        submitBtn.textContent = 'Update Entry';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

// --- Search / Filter ---

function handleSearch() {
    const searchTerm = searchBar.value.toLowerCase();
    const selectedCategory = categoryFilter.value;
    
    const filteredEntries = entries.filter(entry => {
        const titleMatch = entry.title ? entry.title.toLowerCase().includes(searchTerm) : false;
        const categoryMatchStr = entry.category ? entry.category.toLowerCase().includes(searchTerm) : false;
        const contentMatch = entry.content ? entry.content.toLowerCase().includes(searchTerm) : false;
        
        const matchesSearch = searchTerm === '' || titleMatch || categoryMatchStr || contentMatch;
               
        const matchesCategory = selectedCategory === '' || entry.category === selectedCategory;
        
        return matchesSearch && matchesCategory;
    });
    
    renderEntries(filteredEntries);
}

searchBar.addEventListener('input', handleSearch);
categoryFilter.addEventListener('change', handleSearch);

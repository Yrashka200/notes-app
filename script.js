let notes = []

function openNoteDialog() {
    const dialog = document.getElementById('noteDialog');
    const titleInput = document.getElementById('noteTitle');
    const contentInput = document.getElementById('noteContent');
    
    
    document.getElementById('noteForm').reset();
    document.getElementById('fileInput').value = '';
    window.currentFile = null;
    
    dialog.showModal();
    titleInput.focus();
}

function closeNoteDialog() {
    document.getElementById('noteDialog').close();
}

function insertMarkdown(start, end) {
    const textarea = document.getElementById('noteContent');
    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const selectedText = textarea.value.substring(startPos, endPos);
    
    let newText;
    if (end === '') {
        newText = start + selectedText;
    } else if (selectedText) {
        newText = start + selectedText + end;
    } else {
        newText = start + end;
        const newCursorPos = startPos + start.length;
        textarea.value = textarea.value.substring(0, startPos) + newText + textarea.value.substring(endPos);
        textarea.selectionStart = newCursorPos;
        textarea.selectionEnd = newCursorPos;
        textarea.focus();
        return;
    }
    
    textarea.value = textarea.value.substring(0, startPos) + newText + textarea.value.substring(endPos);
    const newCursorPos = startPos + newText.length;
    textarea.selectionStart = newCursorPos;
    textarea.selectionEnd = newCursorPos;
    textarea.focus();
}

document.addEventListener('DOMContentLoaded', function() {
    
    loadNotesFromStorage();
    renderNotes();
    
    
    document.getElementById('noteForm').addEventListener('submit', saveNote);
    
    
    const themeToggle = document.getElementById('themeToggleBtn');
    themeToggle.addEventListener('click', toggleTheme);
    
    
    const fileInput = document.getElementById('fileInput');
    if (fileInput) {
        fileInput.addEventListener('change', handleFileSelect);
    }
    
   
    loadTheme();
}) 

let currentFile = null;

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        
        if (file.size > 5 * 1024 * 1024) {
            alert('File is too large! Maximum size is 5MB.');
            event.target.value = '';
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            currentFile = {
                name: file.name,
                type: file.type,
                size: file.size,
                data: e.target.result,
                lastModified: file.lastModified
            };
            
            // Показываем информацию о выбранном файле
            const fileInfo = document.getElementById('selectedFileInfo');
            if (fileInfo) {
                const fileSize = (file.size / 1024).toFixed(2);
                fileInfo.innerHTML = `📎 Selected: ${file.name} (${fileSize} KB)`;
                fileInfo.style.display = 'block';
            }
        };
        reader.readAsDataURL(file);
    }
}

function saveNote(event) {
    event.preventDefault();
    const title = document.getElementById('noteTitle').value.trim();
    const content = document.getElementById('noteContent').value.trim();
    
    if (title && content) {
        const note = {
            id: Date.now(),
            title: title,
            content: content,
            createdAt: new Date().toLocaleString(),
            file: currentFile || null
        };
        notes.push(note);
        saveNotesToStorage();
        renderNotes();
        closeNoteDialog();
        currentFile = null;
    } else {
        alert('Please enter both title and content for the note.');
    }   
}

function renderNotes() {
    const container = document.getElementById('NotesContainer');
    
    if (notes.length === 0) {
        container.innerHTML = '<div class="empty-state">📝 No notes yet. Click "Add Note" to create your first note!</div>';
        return;
    }
    
    container.innerHTML = notes.map(note => `
        <div class="note-card" data-id="${note.id}">
            <div class="note-card-header">
                <h3 class="note-title">${escapeHtml(note.title)}</h3>
                <button class="delete-note-btn" onclick="deleteNote(${note.id})">×</button>
            </div>
            <div class="note-content markdown-body">
                ${renderMarkdown(note.content)}
            </div>
            ${note.file ? `
                <div class="note-file">
                    <div class="file-icon">📎</div>
                    <div class="file-info">
                        <div class="file-name">${escapeHtml(note.file.name)}</div>
                        <div class="file-size">${formatFileSize(note.file.size)}</div>
                    </div>
                    <button class="download-file-btn" onclick="downloadFile(${note.id})">⬇️ Download</button>
                </div>
            ` : ''}
            <div class="note-date">${note.createdAt || new Date(note.id).toLocaleString()}</div>
        </div>
    `).join('');
    

    document.querySelectorAll('pre code').forEach((block) => {
        hljs.highlightElement(block);
    });
}

function renderMarkdown(content) {
    try {
      
        marked.setOptions({
            highlight: function(code, lang) {
                if (lang && hljs.getLanguage(lang)) {
                    try {
                        return hljs.highlight(code, { language: lang }).value;
                    } catch (err) {}
                }
                return hljs.highlightAuto(code).value;
            },
            breaks: true,
            gfm: true
        });
        
        return marked.parse(content);
    } catch (error) {
        console.error('Markdown parsing error:', error);
        return `<pre>${escapeHtml(content)}</pre>`;
    }
}

function downloadFile(noteId) {
    const note = notes.find(n => n.id === noteId);
    if (note && note.file) {
        const link = document.createElement('a');
        link.href = note.file.data;
        link.download = note.file.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function deleteNote(id) {
    if (confirm('Are you sure you want to delete this note?')) {
        notes = notes.filter(note => note.id !== id);
        saveNotesToStorage();
        renderNotes();
    }
}

function saveNotesToStorage() {
    localStorage.setItem('quickNotes', JSON.stringify(notes));
}

function loadNotesFromStorage() {
    const savedNotes = localStorage.getItem('quickNotes');
    if (savedNotes) {
        notes = JSON.parse(savedNotes);
    }
}


function toggleTheme() {
    const body = document.body;
    const themeBtn = document.getElementById('themeToggleBtn');
    
    if (body.getAttribute('data-theme') === 'dark') {
        body.removeAttribute('data-theme');
        themeBtn.textContent = '🌛';
        localStorage.setItem('theme', 'light');
   а
        const hljsTheme = document.querySelector('link[href*="highlight.js"]');
        if (hljsTheme) {
            hljsTheme.href = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github.min.css';
        }
    } else {
        body.setAttribute('data-theme', 'dark');
        themeBtn.textContent = '☀️';
        localStorage.setItem('theme', 'dark');
        
        const hljsTheme = document.querySelector('link[href*="highlight.js"]');
        if (hljsTheme) {
            hljsTheme.href = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css';
        }
    }
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    const themeBtn = document.getElementById('themeToggleBtn');
    
    if (savedTheme === 'dark') {
        document.body.setAttribute('data-theme', 'dark');
        themeBtn.textContent = '☀️';
    } else {
        document.body.removeAttribute('data-theme');
        themeBtn.textContent = '🌛';
    }
}


function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
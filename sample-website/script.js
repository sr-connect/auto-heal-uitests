class SampleAppV2 {
    constructor() {
        this.members = [];
        this.content = [];
        this.isDarkMode = false;
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadInitialData();
    }

    bindEvents() {
        // Form submission
        const form = document.getElementById('signup-form');
        form.addEventListener('submit', (e) => this.handleSignup(e));

        // Navigation buttons  
        document.getElementById('home-button').addEventListener('click', () => this.navigate('home'));
        document.getElementById('about-button').addEventListener('click', () => this.navigate('about'));
        document.getElementById('contact-button').addEventListener('click', () => this.navigate('contact'));
        document.getElementById('profile-button').addEventListener('click', () => this.navigate('profile'));

        // Interactive buttons
        document.getElementById('theme-switcher').addEventListener('click', () => this.switchTheme());
        document.getElementById('create-item').addEventListener('click', () => this.createItem());
        document.getElementById('open-dialog').addEventListener('click', () => this.openDialog());

        // Dialog events
        document.getElementById('dialog-close').addEventListener('click', () => this.closeDialog());
        document.getElementById('dialog-ok').addEventListener('click', () => this.confirmDialog());
        document.getElementById('dialog-cancel').addEventListener('click', () => this.closeDialog());

        // Close dialog on background click
        document.getElementById('dialog-overlay').addEventListener('click', (e) => {
            if (e.target.id === 'dialog-overlay') {
                this.closeDialog();
            }
        });
    }

    handleSignup(e) {
        e.preventDefault();
        
        const fullName = document.getElementById('user-name').value;
        const email = document.getElementById('user-email').value;
        const password = document.getElementById('user-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        if (this.validateSignup(fullName, email, password, confirmPassword)) {
            const member = {
                id: Date.now(),
                fullName,
                email,
                joinedAt: new Date().toLocaleString()
            };

            this.members.push(member);
            this.displayMembers();
            this.clearSignupForm();
            this.showNotification('Account created successfully!');
        }
    }

    validateSignup(fullName, email, password, confirmPassword) {
        if (fullName.length < 2) {
            alert('Full name must be at least 2 characters long');
            return false;
        }

        if (!email.includes('@')) {
            alert('Please enter a valid email address');
            return false;
        }

        if (password.length < 8) {
            alert('Password must be at least 8 characters long');
            return false;
        }

        if (password !== confirmPassword) {
            alert('Passwords do not match');
            return false;
        }

        return true;
    }

    displayMembers() {
        const membersList = document.getElementById('members-display');
        membersList.innerHTML = '';

        this.members.forEach(member => {
            const li = document.createElement('li');
            li.innerHTML = `
                <strong>${member.fullName}</strong> (${member.email})
                <small> - Joined: ${member.joinedAt}</small>
            `;
            membersList.appendChild(li);
        });
    }

    clearSignupForm() {
        document.getElementById('signup-form').reset();
    }

    showNotification(message) {
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }

        const notificationDiv = document.createElement('div');
        notificationDiv.className = 'notification';
        notificationDiv.style.cssText = `
            background: #d1ecf1;
            color: #0c5460;
            padding: 1rem;
            border-radius: 4px;
            margin: 1rem 0;
            border: 1px solid #bee5eb;
        `;
        notificationDiv.textContent = message;

        const form = document.getElementById('signup-form');
        form.parentNode.insertBefore(notificationDiv, form.nextSibling);

        setTimeout(() => {
            notificationDiv.remove();
        }, 4000);
    }

    navigate(section) {
        console.log(`Navigating to: ${section}`);
        // Simulate navigation with updated styling
        document.querySelectorAll('.nav-button').forEach(btn => {
            btn.style.backgroundColor = 'transparent';
        });
        
        event.target.style.backgroundColor = 'rgba(255, 255, 255, 0.4)';
    }

    switchTheme() {
        this.isDarkMode = !this.isDarkMode;
        document.body.setAttribute('data-theme', this.isDarkMode ? 'dark' : 'light');
        
        const themeBtn = document.getElementById('theme-switcher');
        themeBtn.textContent = this.isDarkMode ? 'Light Mode' : 'Dark Mode';
    }

    createItem() {
        const itemNumber = this.content.length + 1;
        const item = {
            id: Date.now(),
            title: `Content Item ${itemNumber}`,
            createdAt: new Date().toLocaleString()
        };

        this.content.push(item);
        this.displayContent();
    }

    displayContent() {
        const contentList = document.getElementById('content-list');
        contentList.innerHTML = '';

        this.content.forEach(item => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'item';
            itemDiv.innerHTML = `
                <span>${item.title} - ${item.createdAt}</span>
                <button onclick="appV2.removeContent(${item.id})">Delete</button>
            `;
            contentList.appendChild(itemDiv);
        });
    }

    removeContent(itemId) {
        this.content = this.content.filter(item => item.id !== itemId);
        this.displayContent();
    }

    openDialog() {
        const dialog = document.getElementById('dialog-overlay');
        dialog.classList.remove('hidden');
    }

    closeDialog() {
        const dialog = document.getElementById('dialog-overlay');
        dialog.classList.add('hidden');
    }

    confirmDialog() {
        alert('Dialog confirmed!');
        this.closeDialog();
    }

    loadInitialData() {
        // Load some initial members for testing
        this.members = [
            {
                id: 1,
                fullName: 'John Doe',
                email: 'john.doe@example.com',
                joinedAt: '2024-01-15 10:30:00'
            },
            {
                id: 2,
                fullName: 'Jane Smith',
                email: 'jane.smith@example.com',
                joinedAt: '2024-01-16 14:22:00'
            }
        ];
        this.displayMembers();
    }
}

// Initialize the app
const appV2 = new SampleAppV2();
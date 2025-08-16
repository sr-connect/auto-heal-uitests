// Sample Interactive Website v2 JavaScript

// Initialize the website
document.addEventListener('DOMContentLoaded', function() {
  initializeUsers();
  initializeEventListeners();
});

// Initialize default users
function initializeUsers() {
  const membersList = document.getElementById('members-display');
  if (membersList) {
    membersList.innerHTML = `
      <li>john_doe</li>
      <li>jane_smith</li>
    `;
  }
}

// Initialize all event listeners
function initializeEventListeners() {
  // Form submission
  const form = document.getElementById('signup-form');
  if (form) {
    form.addEventListener('submit', handleFormSubmit);
  }

  // Theme toggle
  const themeToggle = document.getElementById('theme-switcher');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }

  // Create item button
  const createItemBtn = document.getElementById('create-item');
  if (createItemBtn) {
    createItemBtn.addEventListener('click', createItem);
  }

  // Open dialog button
  const openDialogBtn = document.getElementById('open-dialog');
  if (openDialogBtn) {
    openDialogBtn.addEventListener('click', openDialog);
  }

  // Close dialog button
  const closeDialogBtn = document.getElementById('dialog-close');
  if (closeDialogBtn) {
    closeDialogBtn.addEventListener('click', closeDialog);
  }

  // Dialog OK button
  const dialogOkBtn = document.getElementById('dialog-ok');
  if (dialogOkBtn) {
    dialogOkBtn.addEventListener('click', confirmDialog);
  }

  // Dialog Cancel button
  const dialogCancelBtn = document.getElementById('dialog-cancel');
  if (dialogCancelBtn) {
    dialogCancelBtn.addEventListener('click', closeDialog);
  }
}

// Handle form submission
function handleFormSubmit(event) {
  event.preventDefault();
  
  const formData = new FormData(event.target);
  const fullname = formData.get('fullname');
  const email = formData.get('email');
  const password = formData.get('password');
  
  if (fullname && email && password) {
    // Show success message
    showSuccessMessage('User registered successfully!');
    
    // Add user to the members list
    addUserToList(fullname);
    
    // Clear form
    event.target.reset();
  }
}

// Show success message
function showSuccessMessage(message) {
  let successDiv = document.querySelector('.success-message');
  if (!successDiv) {
    successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.style.cssText = 'color: green; padding: 10px; margin: 10px 0; border: 1px solid green; background: #f0fff0;';
    document.getElementById('signup-form').parentNode.insertBefore(successDiv, document.getElementById('signup-form').nextSibling);
  }
  successDiv.textContent = message;
  successDiv.style.display = 'block';
  
  // Hide after 3 seconds
  setTimeout(() => {
    successDiv.style.display = 'none';
  }, 3000);
}

// Add user to members list
function addUserToList(username) {
  const membersList = document.getElementById('members-display');
  if (membersList) {
    const li = document.createElement('li');
    li.textContent = username;
    membersList.appendChild(li);
  }
}

// Toggle theme
function toggleTheme() {
  const body = document.body;
  const currentTheme = body.getAttribute('data-theme');
  
  if (currentTheme === 'dark') {
    body.removeAttribute('data-theme');
  } else {
    body.setAttribute('data-theme', 'dark');
  }
}

// Create item functionality
let itemCounter = 0;
function createItem() {
  itemCounter++;
  const contentList = document.getElementById('content-list');
  if (contentList) {
    const itemDiv = document.createElement('div');
    itemDiv.className = 'item';
    itemDiv.innerHTML = `
      <span>Item ${itemCounter}</span>
      <button onclick="removeItem(this)">Remove</button>
    `;
    contentList.appendChild(itemDiv);
  }
}

// Remove item
function removeItem(button) {
  button.parentElement.remove();
}

// Open dialog
function openDialog() {
  const dialog = document.getElementById('dialog-overlay');
  if (dialog) {
    dialog.classList.remove('hidden');
  }
}

// Close dialog
function closeDialog() {
  const dialog = document.getElementById('dialog-overlay');
  if (dialog) {
    dialog.classList.add('hidden');
  }
}

// Confirm dialog action
function confirmDialog() {
  alert('Modal confirmed!');
  closeDialog();
}
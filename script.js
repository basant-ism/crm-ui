// API Configuration
const API_BASE_URL = 'http://localhost:8080/api';

// Global State
let authToken = null;
let currentUser = null;
let currentTenant = '';
let allCustomers = [];
let allOrders = [];

// ==================== API FUNCTIONS ====================

// Login Function
async function handleLogin() {
    const email = document.getElementById('emailInput').value.trim();
    const password = document.getElementById('passwordInput').value;
    const tenantCode = document.getElementById('tenantSelect').value;

    if (!email || !password) {
        showError('Please enter email and password');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                email: email,
                password: password,
                tenantCode: tenantCode
            })
        });

        if (!response.ok) {
            throw new Error('Invalid credentials');
        }

        const data = await response.json();
        
        // Store authentication data
        authToken = data.token;
        currentUser = {
            id: data.agentId,
            name: data.name,
            email: data.email,
            role: data.role
        };
        currentTenant = data.tenantCode;

        // Save to localStorage
        localStorage.setItem('authToken', authToken);
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        localStorage.setItem('currentTenant', currentTenant);

        // Show dashboard
        showDashboard();

    } catch (error) {
        console.error('Login error:', error);
        showError('Login failed. Please check your credentials.');
    }
}

// Fetch Customers from API
async function fetchCustomers() {
    try {
        const response = await fetch(`${API_BASE_URL}/customers/tenant/${currentTenant}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch customers');
        }

        allCustomers = await response.json();
        renderCustomers();
        updateStats();

    } catch (error) {
        console.error('Error fetching customers:', error);
        document.getElementById('customersTable').innerHTML = '<tr><td colspan="7" class="error-message">Failed to load customers</td></tr>';
    }
}

// Fetch Orders from API
async function fetchOrders() {
    try {
        const response = await fetch(`${API_BASE_URL}/orders/tenant/${currentTenant}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch orders');
        }

        allOrders = await response.json();
        renderOrders();
        renderRecentActivity();
        updateStats();

    } catch (error) {
        console.error('Error fetching orders:', error);
        document.getElementById('ordersTable').innerHTML = '<tr><td colspan="8" class="error-message">Failed to load orders</td></tr>';
    }
}

// Create Customer
async function saveCustomer() {
    const name = document.getElementById('customerName').value.trim();
    const email = document.getElementById('customerEmail').value.trim();
    const phone = document.getElementById('customerPhone').value.trim();
    const address = document.getElementById('customerAddress').value.trim();
    const city = document.getElementById('customerCity').value.trim();
    const state = document.getElementById('customerState').value.trim();
    const zipCode = document.getElementById('customerZip').value.trim();
    const country = document.getElementById('customerCountry').value.trim();

    if (!name || !email) {
        alert('Name and Email are required');
        return;
    }

    const customerData = {
        name: name,
        email: email,
        phone: phone,
        address: address,
        city: city,
        state: state,
        zipCode: zipCode,
        country: country,
        tenant: { tenantCode: currentTenant }
    };

    try {
        const response = await fetch(`${API_BASE_URL}/customers`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(customerData)
        });

        if (!response.ok) {
            throw new Error('Failed to create customer');
        }

        alert('Customer created successfully!');
        closeAddCustomerModal();
        fetchCustomers();

    } catch (error) {
        console.error('Error creating customer:', error);
        alert('Failed to create customer. Please try again.');
    }
}

// Update Order Status
async function updateOrderStatus(orderId, newStatus) {
    try {
        const response = await fetch(`${API_BASE_URL}/orders/${orderId}/status?status=${newStatus}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to update order status');
        }

        alert('Order status updated successfully!');
        fetchOrders();

    } catch (error) {
        console.error('Error updating order status:', error);
        alert('Failed to update order status.');
    }
}

// ==================== UI FUNCTIONS ====================

// Show Dashboard
function showDashboard() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('dashboard').classList.add('active');
    
    // Update UI with user info
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userRole').textContent = currentUser.role;
    document.getElementById('tenantName').textContent = currentTenant + ' CRM';

    // Apply tenant theme
    const headerClass = currentTenant.toLowerCase();
    document.getElementById('header').className = 'header ' + headerClass;

    // Load data
    loadAllData();
}

// Load All Data
function loadAllData() {
    fetchCustomers();
    fetchOrders();
}

// Update Statistics
function updateStats() {
    const totalRevenue = allOrders.reduce((sum, order) => sum + (order.amount || 0), 0);
    const avgOrder = allOrders.length > 0 ? (totalRevenue / allOrders.length).toFixed(0) : 0;

    document.getElementById('statCustomers').textContent = allCustomers.length;
    document.getElementById('statOrders').textContent = allOrders.length;
    document.getElementById('statRevenue').textContent = '₹' + totalRevenue.toLocaleString('en-IN');
    document.getElementById('statAvg').textContent = '₹' + Number(avgOrder).toLocaleString('en-IN');
}

// Render Customers Table
function renderCustomers() {
    const tbody = document.getElementById('customersTable');
    tbody.innerHTML = '';

    if (allCustomers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="loading">No customers found</td></tr>';
        return;
    }

    allCustomers.forEach(customer => {
        const color = getColorForTenant();
        const tr = document.createElement('tr');
        
        const location = [customer.city, customer.state, customer.country]
            .filter(Boolean)
            .join(', ') || 'N/A';

        tr.innerHTML = `
            <td>
                <span class="customer-avatar" style="background: ${color}">${customer.name.charAt(0).toUpperCase()}</span>
                <strong>${customer.name}</strong>
            </td>
            <td>
                <div>${customer.email}</div>
                <div style="font-size: 13px; color: #999;">${customer.phone || 'N/A'}</div>
            </td>
            <td>${location}</td>
            <td>${customer.totalOrders || 0}</td>
            <td><strong>₹${(customer.totalSpent || 0).toLocaleString('en-IN')}</strong></td>
            <td><span class="badge badge-${(customer.status || 'regular').toLowerCase()}">${customer.status || 'Regular'}</span></td>
            <td>${formatDate(customer.joinDate)}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Render Orders Table
function renderOrders() {
    const tbody = document.getElementById('ordersTable');
    tbody.innerHTML = '';

    if (allOrders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="loading">No orders found</td></tr>';
        return;
    }

    allOrders.forEach(order => {
        const tr = document.createElement('tr');
        const statusClass = (order.status || 'pending').toLowerCase();
        
        tr.innerHTML = `
            <td><strong>${order.orderNumber}</strong></td>
            <td>${order.customer ? order.customer.name : 'N/A'}</td>
            <td>${formatDate(order.orderDate)}</td>
            <td>${order.itemCount || 0}</td>
            <td><strong>₹${(order.amount || 0).toLocaleString('en-IN')}</strong></td>
            <td>${order.paymentMethod || 'N/A'}</td>
            <td><span class="badge badge-${statusClass}">${order.status || 'Pending'}</span></td>
            <td>
                <button class="btn-action" onclick="updateOrderStatus(${order.id}, 'SHIPPED')">Ship</button>
                <button class="btn-action" onclick="updateOrderStatus(${order.id}, 'DELIVERED')">Deliver</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Render Recent Activity
function renderRecentActivity() {
    const container = document.getElementById('recentActivity');
    container.innerHTML = '';

    if (allOrders.length === 0) {
        container.innerHTML = '<div class="loading">No recent orders</div>';
        return;
    }

    const recentOrders = allOrders.slice(0, 5);

    recentOrders.forEach(order => {
        const div = document.createElement('div');
        div.className = 'activity-item';
        const statusClass = (order.status || 'pending').toLowerCase();
        
        div.innerHTML = `
            <div class="activity-left">
                <p>${order.customer ? order.customer.name : 'Unknown Customer'}</p>
                <p>Order ${order.orderNumber}</p>
            </div>
            <div class="activity-right">
                <p>₹${(order.amount || 0).toLocaleString('en-IN')}</p>
                <span class="badge badge-${statusClass}">${order.status || 'Pending'}</span>
            </div>
        `;
        container.appendChild(div);
    });
}

// Filter Customers
function filterCustomers() {
    const search = document.getElementById('customerSearch').value.toLowerCase();
    const filtered = allCustomers.filter(customer => 
        customer.name.toLowerCase().includes(search) ||
        customer.email.toLowerCase().includes(search) ||
        (customer.phone && customer.phone.includes(search))
    );

    const tbody = document.getElementById('customersTable');
    tbody.innerHTML = '';

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="loading">No customers found matching your search</td></tr>';
        return;
    }

    filtered.forEach(customer => {
        const color = getColorForTenant();
        const tr = document.createElement('tr');
        
        const location = [customer.city, customer.state, customer.country]
            .filter(Boolean)
            .join(', ') || 'N/A';

        tr.innerHTML = `
            <td>
                <span class="customer-avatar" style="background: ${color}">${customer.name.charAt(0).toUpperCase()}</span>
                <strong>${customer.name}</strong>
            </td>
            <td>
                <div>${customer.email}</div>
                <div style="font-size: 13px; color: #999;">${customer.phone || 'N/A'}</div>
            </td>
            <td>${location}</td>
            <td>${customer.totalOrders || 0}</td>
            <td><strong>₹${(customer.totalSpent || 0).toLocaleString('en-IN')}</strong></td>
            <td><span class="badge badge-${(customer.status || 'regular').toLowerCase()}">${customer.status || 'Regular'}</span></td>
            <td>${formatDate(customer.joinDate)}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Show Page
function showPage(page) {
    // Remove active class from all pages and nav items
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const tenantClass = currentTenant.toLowerCase();

    // Show selected page and highlight nav item
    if (page === 'dashboard') {
        document.getElementById('dashboardPage').classList.add('active');
        document.getElementById('navDashboard').classList.add('active', tenantClass);
    } else if (page === 'customers') {
        document.getElementById('customersPage').classList.add('active');
        document.getElementById('navCustomers').classList.add('active', tenantClass);
    } else if (page === 'orders') {
        document.getElementById('ordersPage').classList.add('active');
        document.getElementById('navOrders').classList.add('active', tenantClass);
    }
}

// Logout
function handleLogout() {
    authToken = null;
    currentUser = null;
    currentTenant = '';
    allCustomers = [];
    allOrders = [];

    // Clear localStorage
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('currentTenant');

    // Show login screen
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('dashboard').classList.remove('active');
    
    // Clear form
    document.getElementById('emailInput').value = '';
    document.getElementById('passwordInput').value = '';
    hideError();
}

// Modal Functions
function showAddCustomerModal() {
    document.getElementById('addCustomerModal').classList.add('active');
}

function closeAddCustomerModal() {
    document.getElementById('addCustomerModal').classList.remove('active');
    
    // Clear form
    document.getElementById('customerName').value = '';
    document.getElementById('customerEmail').value = '';
    document.getElementById('customerPhone').value = '';
    document.getElementById('customerAddress').value = '';
    document.getElementById('customerCity').value = '';
    document.getElementById('customerState').value = '';
    document.getElementById('customerZip').value = '';
    document.getElementById('customerCountry').value = '';
}

// Utility Functions
function getColorForTenant() {
    if (currentTenant === 'AJIO') return '#8b5cf6';
    if (currentTenant === 'SHEIN') return '#ec4899';
    if (currentTenant === 'LUXE') return '#f59e0b';
    return '#667eea';
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
}

function showError(message) {
    const errorDiv = document.getElementById('loginError');
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
}

function hideError() {
    const errorDiv = document.getElementById('loginError');
    errorDiv.style.display = 'none';
}

// ==================== INITIALIZATION ====================

// Check if user is already logged in
window.addEventListener('DOMContentLoaded', function() {
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('currentUser');
    const savedTenant = localStorage.getItem('currentTenant');

    if (savedToken && savedUser && savedTenant) {
        authToken = savedToken;
        currentUser = JSON.parse(savedUser);
        currentTenant = savedTenant;
        showDashboard();
    }
});

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('addCustomerModal');
    if (event.target === modal) {
        closeAddCustomerModal();
    }
}






//----------------
// Add Order Modal Functions
function showAddOrderModal() {
    const modal = document.getElementById('addOrderModal');
    modal.style.display = 'block';
    
    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('orderDate').value = today;
    
    // Load customers into dropdown
    loadCustomersForOrder();
}

function closeAddOrderModal() {
    const modal = document.getElementById('addOrderModal');
    modal.style.display = 'none';
    
    // Clear form
    document.getElementById('orderCustomer').value = '';
    document.getElementById('orderDate').value = '';
    document.getElementById('orderPayment').value = '';
    document.getElementById('orderStatus').value = '';
    document.getElementById('orderItems').value = '';
    document.getElementById('orderAmount').value = '';
    document.getElementById('orderAddress').value = '';
}

async function loadCustomersForOrder() {
    const select = document.getElementById('orderCustomer');
    const token = sessionStorage.getItem('token');
    const tenantId = sessionStorage.getItem('tenantId');
    
    try {
        const response = await fetch(`${API_BASE_URL}/customers/tenant/${currentTenant}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch customers');
        }

        
        
        const customers = await response.json();
        
        select.innerHTML = '<option value="">Select a customer</option>';
        customers.forEach(customer => {
            const option = document.createElement('option');
            option.value = customer.id;
            option.textContent = `${customer.name} (${customer.email})`;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading customers:', error);
    }
}

async function saveOrder() {
    const customerId = document.getElementById('orderCustomer').value;
    const orderDate = document.getElementById('orderDate').value;
    const paymentMethod = document.getElementById('orderPayment').value;
    const status = document.getElementById('orderStatus').value;
    const itemsText = document.getElementById('orderItems').value;
    const totalAmount = document.getElementById('orderAmount').value;
    const shippingAddress = document.getElementById('orderAddress').value;
    
    // Validation
    if (!customerId || !orderDate || !paymentMethod || !status || !itemsText || !totalAmount) {
        alert('Please fill in all required fields');
        return;
    }
    
    // Validate JSON
    // let items;
    // try {
    //     items = JSON.parse(itemsText);
    //     if (!Array.isArray(items)) {
    //         throw new Error('Items must be an array');
    //     }
    // } catch (error) {
    //     alert('Invalid JSON format for items. Please check the format.');
    //     return;
    // }
    
    const token = sessionStorage.getItem('token');
    const tenantId = sessionStorage.getItem('tenantId');
    
    const orderData = {
        tenant_id: currentTenant,
        customer_id: customerId,
        order_date: orderDate,
        payment_method: paymentMethod,
        status: status,
        orderJson: itemsText,
        total_amount: parseFloat(totalAmount),
        shipping_address: shippingAddress
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(orderData)
        });
        
        if (response.ok) {
            alert('Order created successfully!');
            closeAddOrderModal();
            fetchOrders(); // Reload the orders table
            
        } else {
            const error = await response.json();
            alert('Error creating order: ' + (error.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error saving order:', error);
        alert('Error saving order. Please try again.');
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    const customerModal = document.getElementById('addCustomerModal');
    const orderModal = document.getElementById('addOrderModal');
    
    if (event.target == customerModal) {
        closeAddCustomerModal();
    }
    if (event.target == orderModal) {
        closeAddOrderModal();
    }
}
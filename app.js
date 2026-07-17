/**
 * Product Filtering System - JavaScript Intermediate Task (A to Z Products)
 */

// Application State
const state = {
    allProducts: [],
    filteredProducts: [],
    categories: [],
    cart: [],
    filters: {
        searchQuery: '',
        category: 'all',
        sortBy: 'default'
    }
};

// DOM Elements Cache
const DOM = {
    searchInput: document.getElementById('search-input'),
    categorySelect: document.getElementById('category-select'),
    sortSelect: document.getElementById('sort-select'),
    productsGrid: document.getElementById('products-grid'),
    countValue: document.getElementById('count-value'),
    loader: document.getElementById('loader'),
    emptyState: document.getElementById('empty-state'),
    resetBtn: document.getElementById('reset-filters-btn'),
    cartCounts: document.querySelectorAll('.cart-count, #drawer-cart-count'),
    cartItemsContainer: document.getElementById('cart-items-container'),
    cartTotalPrice: document.getElementById('cart-total-price')
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    setupEventListeners();
    await fetchProductsFromAPI();
}

// 1. Event Listeners Setup
function setupEventListeners() {
    // Search input
    DOM.searchInput.addEventListener('input', (e) => {
        state.filters.searchQuery = e.target.value.trim().toLowerCase();
        applyFiltersAndSort();
    });

    // Category Select change
    DOM.categorySelect.addEventListener('change', (e) => {
        state.filters.category = e.target.value;
        applyFiltersAndSort();
    });

    // Sort Select change
    DOM.sortSelect.addEventListener('change', (e) => {
        state.filters.sortBy = e.target.value;
        applyFiltersAndSort();
    });

    // Reset button inside empty state
    DOM.resetBtn.addEventListener('addEventListener' in DOM.resetBtn ? 'click' : 'onclick', resetAllFilters);

    // Header Links Toggle Active Class Logic
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            navLinks.forEach(item => item.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // Product Add to Cart Click Event
    DOM.productsGrid.addEventListener('click', (e) => {
        const addBtn = e.target.closest('.add-to-cart-btn');
        if (addBtn) {
            const productId = addBtn.getAttribute('data-id');
            const product = state.allProducts.find(p => String(p.id) === String(productId));
            if (product) {
                // FIXED: Passed 'confirm' as 3rd parameter to correctly align with the callback parameter!
                triggerCustomAlert(
                    'Add Product to Cart', 
                    `Are you sure you want to add "${product.title}" into your local cart segment?`, 
                    'confirm',
                    () => {
                        addToCart(product);
                    }
                );
            }
        }
    });
    // Is block ko 'setupEventListeners' function ke sabse aakhri hisse mein insert karein:

    // Hamburger Mobile Menu Toggle
    const menuToggle = document.getElementById('mobile-menu-toggle');
    const navLinksContainer = document.getElementById('nav-links');

    if (menuToggle && navLinksContainer) {
        menuToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            navLinksContainer.classList.toggle('active');
            
            // Icon toggle visual indicator
            const icon = menuToggle.querySelector('i');
            if (navLinksContainer.classList.contains('active')) {
                icon.className = 'fa-solid fa-xmark';
            } else {
                icon.className = 'fa-solid fa-bars';
            }
        });

        // Agar screen par kahin aur click ho ya link par click ho, toh auto-close ho jaye
        document.addEventListener('click', () => {
            if (navLinksContainer.classList.contains('active')) {
                navLinksContainer.classList.remove('active');
                menuToggle.querySelector('i').className = 'fa-solid fa-bars';
            }
        });

        // Prevent closing when clicking inside the navigation links area
        navLinksContainer.addEventListener('click', (e) => {
            e.stopPropagation();
        });

        // Close menu instantly on clicking any link inside
        const links = navLinksContainer.querySelectorAll('a');
        links.forEach(link => {
            link.addEventListener('click', () => {
                navLinksContainer.classList.remove('active');
                menuToggle.querySelector('i').className = 'fa-solid fa-bars';
            });
        });
    }
}

async function fetchProductsFromAPI() {
    try {
        const response = await fetch('products.json');
        const data = await response.json();

        state.allProducts = data.products;
        state.categories = [...new Set(state.allProducts.map(prod => prod.category))];

        populateCategoryOptions();
        applyFiltersAndSort(); 
    } catch (error) {
        console.error('Error fetching data from products.json:', error);
        DOM.productsGrid.innerHTML = `<p class="error" style="text-align:center; grid-column: 1/-1; color: var(--primary-color);">Failed to load local product database.</p>`;
    } finally {
        DOM.loader.classList.add('hidden');
        DOM.productsGrid.classList.remove('hidden');
    }
}

// 3. Populate Dynamic Categories dropdown (A to Z)
function populateCategoryOptions() {
    const fragment = document.createDocumentFragment();
    
    state.categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
        fragment.appendChild(option);
    });
    
    DOM.categorySelect.appendChild(fragment);
}

// 4. Pure Business Logic: Filtering and Sorting Process
function applyFiltersAndSort() {
    let results = [...state.allProducts];

    // 1. Filter by Category
    if (state.filters.category !== 'all') {
        results = results.filter(product => product.category === state.filters.category);
    }

    // 2. Filter by Search Query
    if (state.filters.searchQuery) {
        results = results.filter(product => 
            product.title.toLowerCase().includes(state.filters.searchQuery) || 
            product.description.toLowerCase().includes(state.filters.searchQuery) ||
            product.category.toLowerCase().includes(state.filters.searchQuery)
        );
    }

    // 3. Sort Logic
    if (state.filters.sortBy === 'price-low-high') {
        results.sort((a, b) => a.price - b.price);
    } else if (state.filters.sortBy === 'price-high-low') {
        results.sort((a, b) => b.price - a.price);
    } else if (state.filters.sortBy === 'rating') {
        results.sort((a, b) => b.rating - a.rating);
    }

    state.filteredProducts = results;
    renderProducts();
}

// 5. DOM Manipulation: Efficient UI Rendering
function renderProducts() {
    const products = state.filteredProducts;
    DOM.countValue.textContent = products.length;

    if (products.length === 0) {
        DOM.productsGrid.classList.add('hidden');
        DOM.emptyState.classList.remove('hidden');
        return;
    }

    DOM.emptyState.classList.add('hidden');
    DOM.productsGrid.classList.remove('hidden');

    const fragment = document.createDocumentFragment();

    products.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        
        const discountBadge = product.discountPercentage > 10 
            ? `<span class="product-badge">-${Math.round(product.discountPercentage)}% OFF</span>` 
            : '';

        productCard.innerHTML = `
            ${discountBadge}
            <div class="product-image-container">
                <img src="${product.thumbnail}" alt="${product.title}" loading="lazy">
            </div>
            <div class="product-info">
                <span class="product-category">${product.category.replace('-', ' ')}</span>
                <h3 class="product-title" title="${product.title}">${product.title}</h3>
                <div class="product-rating">
                    ${getStarsHTML(product.rating)}
                    <span>(${product.rating})</span>
                </div>
                <div class="product-price-action">
                    <span class="product-price">$${product.price.toFixed(2)}</span>
                    <button class="add-to-cart-btn" data-id="${product.id}" aria-label="Add ${product.title} to Cart">
                        <i class="fa-solid fa-plus"></i>
                    </button>
                </div>
            </div>
        `;
        fragment.appendChild(productCard);
    });

    DOM.productsGrid.replaceChildren(fragment);
}

// Star Rating Utility
function getStarsHTML(rating) {
    const roundedRating = Math.round(rating);
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += i <= roundedRating 
            ? '<i class="fa-solid fa-star"></i>' 
            : '<i class="fa-regular fa-star"></i>';
    }
    return stars;
}

// Reset Filters
function resetAllFilters() {
    state.filters.searchQuery = '';
    state.filters.category = 'all';
    state.filters.sortBy = 'default';

    DOM.searchInput.value = '';
    DOM.categorySelect.value = 'all';
    DOM.sortSelect.value = 'default';

    applyFiltersAndSort();
}

// ================= CART SYSTEM FUNCTIONALITIES =================

function addToCart(product) {
    const existingItem = state.cart.find(item => String(item.id) === String(product.id));
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        state.cart.push({
            id: product.id,
            title: product.title,
            price: product.price,
            thumbnail: product.thumbnail,
            quantity: 1
        });
    }
    updateCartUI();
}

function removeFromCart(id) {
    state.cart = state.cart.filter(item => String(item.id) !== String(id));
    updateCartUI();
}

window.removeFromCart = removeFromCart;

function updateCartUI() {
    const totalCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    DOM.cartCounts.forEach(elem => {
        elem.textContent = totalCount;
    });

    if (state.cart.length === 0) {
        DOM.cartItemsContainer.innerHTML = '<p class="empty-cart-message">Your cart is empty.</p>';
    } else {
        const fragment = document.createDocumentFragment();
        state.cart.forEach(item => {
            const cartItemDiv = document.createElement('div');
            cartItemDiv.className = 'cart-item';
            cartItemDiv.innerHTML = `
                <img src="${item.thumbnail}" alt="${item.title}" class="cart-item-img">
                <div class="cart-item-details">
                    <h4>${item.title}</h4>
                    <p>$${item.price.toFixed(2)} x ${item.quantity}</p>
                </div>
                <button class="remove-item-btn" onclick="removeFromCart('${item.id}')" aria-label="Remove item">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            `;
            fragment.appendChild(cartItemDiv);
        });
        DOM.cartItemsContainer.replaceChildren(fragment);
    }

    DOM.cartTotalPrice.textContent = `$${totalPrice.toFixed(2)}`;
}

// Global bridge function to reset cart data completely and force UI re-render on checkout
window.resetCartDatabaseAndUI = function() {
    state.cart = [];
    updateCartUI();
};
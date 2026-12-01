// --- Экран загрузки (boot-анимация) ---
(function() {
    const preloader = document.getElementById('preloader');
    if (!preloader) return;

    const MIN_SHOW_TIME = 700; // мс
    const startTime = Date.now();

    function hidePreloader() {
        const wait = Math.max(0, MIN_SHOW_TIME - (Date.now() - startTime));
        setTimeout(function() {
            preloader.classList.add('preloader-hidden');
            setTimeout(function() { preloader.remove(); }, 600);
        }, wait);
    }

    if (document.readyState === 'complete') {
        hidePreloader();
    } else {
        window.addEventListener('load', hidePreloader);
    }
})();

// --- Глобальные функции для M3 Custom Alert ---
window.showCustomAlert = function(title, message) {
    document.getElementById('custom-alert-title').textContent = title;
    document.getElementById('custom-alert-message').textContent = message;
    document.getElementById('custom-alert-overlay').classList.add('active');
    
    const btn = document.querySelector('.m3-text-btn');
    if(btn) {
        btn.removeEventListener('mousedown', window.createRippleGlobal);
        btn.addEventListener('mousedown', window.createRippleGlobal);
    }
};

window.closeCustomAlert = function() {
    document.getElementById('custom-alert-overlay').classList.remove('active');
};

// --- Глобальные функции для фейковой оплаты ---
window.openPaymentModal = function() {
    document.getElementById('payment-overlay').classList.add('active');
    
    // Добавляем эффект ripple на новые кнопки
    const btns = document.getElementById('payment-overlay').querySelectorAll('.btn');
    btns.forEach(btn => {
        btn.removeEventListener('mousedown', window.createRippleGlobal);
        btn.addEventListener('mousedown', window.createRippleGlobal);
    });
};

window.closePaymentModal = function() {
    document.getElementById('payment-overlay').classList.remove('active');
    document.getElementById('fake-payment-form').reset();
};

window.processFakePayment = function() {
    closePaymentModal();
    // Инициируем очистку корзины через глобальное событие (обрабатывается ниже)
    window.dispatchEvent(new Event('checkoutComplete'));
    showCustomAlert('Успешно', 'Бабки списаны, жди курьера (или иди нахуй)! Заказ оформлен.');
};

window.createRippleGlobal = function(event) {
    const button = event.currentTarget;
    const circle = document.createElement("span");
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;

    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - button.getBoundingClientRect().left - radius}px`;
    circle.style.top = `${event.clientY - button.getBoundingClientRect().top - radius}px`;
    circle.classList.add("ripple");

    const ripple = button.querySelector(".ripple");
    if (ripple) ripple.remove();

    button.appendChild(circle);
};

document.addEventListener('DOMContentLoaded', function() {
    // Загрузка темы из localStorage
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    
    // Инициализация корзины и избранного
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    let wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
    updateCartCount();
    updateWishlistToggle();
    
    // Загрузка продуктов
    loadProducts();
    
    // Обработчики событий модалок и меню
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    document.querySelector('.mobile-menu-toggle').addEventListener('click', toggleMobileMenu);
    
    // Корзина
    document.getElementById('cart-toggle').addEventListener('click', openCart);
    document.getElementById('close-cart').addEventListener('click', closeCart);
    document.getElementById('cart-overlay').addEventListener('click', function(e) {
        if (e.target === this) closeCart();
    });

    // Избранное
    document.getElementById('wishlist-toggle').addEventListener('click', openWishlist);
    document.getElementById('close-wishlist').addEventListener('click', closeWishlist);
    document.getElementById('wishlist-overlay').addEventListener('click', function(e) {
        if (e.target === this) closeWishlist();
    });
    
    // Закрытие алертов/модалок по клику вне окна
    document.getElementById('custom-alert-overlay').addEventListener('click', function(e) {
        if (e.target === this) closeCustomAlert();
    });
    document.getElementById('payment-overlay').addEventListener('click', function(e) {
        if (e.target === this) closePaymentModal();
    });

    // Форматирование ввода фейковой карты
    const ccNumber = document.getElementById('cc-number');
    const ccExp = document.getElementById('cc-exp');
    const ccCvv = document.getElementById('cc-cvv');

    if (ccNumber) {
        ccNumber.addEventListener('input', function (e) {
            let value = e.target.value.replace(/\D/g, '');
            e.target.value = value.replace(/(.{4})/g, '$1 ').trim();
        });
    }
    if (ccExp) {
        ccExp.addEventListener('input', function (e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length > 2) {
                value = value.substring(0, 2) + '/' + value.substring(2, 4);
            }
            e.target.value = value;
        });
    }
    if (ccCvv) {
        ccCvv.addEventListener('input', function (e) {
            e.target.value = e.target.value.replace(/\D/g, '');
        });
    }

    // Фильтрация продуктов
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            filterProducts(this.dataset.filter);
        });
    });

    // Функция создания Ripple-эффекта (M3)
    function createRipple(event) {
        window.createRippleGlobal(event);
    }

    // Привязываем Ripple ко всем кнопкам
    function attachRipples() {
        document.querySelectorAll('.btn, .icon-btn, .filter-btn, .wishlist, .quantity-btn, .remove-item').forEach(btn => {
            btn.removeEventListener('mousedown', createRipple);
            btn.addEventListener('mousedown', createRipple);
        });
    }
    
    // Функция загрузки продуктов
    function loadProducts() {
        const productContainer = document.getElementById('product-container');
        if (!productContainer) return;
        productContainer.innerHTML = '';
        
        products.forEach(product => {
            const isInWishlist = wishlist.includes(product.id);
            const productCard = document.createElement('div');
            productCard.className = `product-card ${product.category}`;
            productCard.innerHTML = `
                <div class="product-image">
                    <img src="images/${product.image}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/300x300?text=Нет+картинки'">
                </div>
                <div class="product-info">
                    <h3 class="product-title">${product.name}</h3>
                    <p class="product-description">${product.description}</p>
                    <p class="product-price">${product.price.toLocaleString()} ₽</p>
                    <div class="product-actions">
                        <button class="add-to-cart" data-id="${product.id}">В корзину</button>
                        <a href="productView.html?id=${product.id}" class="view-product btn">
                            <span class="material-symbols-rounded">info</span>
                            <span>О продукте</span>
                        </a>
                        <button class="wishlist" data-id="${product.id}">
                            <span class="material-symbols-rounded ${isInWishlist ? 'icon-filled' : ''}">favorite</span>
                        </button>
                    </div>
                </div>
            `;
            productContainer.appendChild(productCard);
        });
        
        // Добавление обработчиков для кнопок "В корзину"
        document.querySelectorAll('.add-to-cart').forEach(btn => {
            btn.addEventListener('click', function(e) {
                const productId = parseInt(this.dataset.id);
                addToCart(productId);
                
                // Легкая анимация кнопки
                this.style.transform = 'scale(0.95)';
                setTimeout(() => this.style.transform = 'scale(1)', 150);
            });
        });
        
        // Добавление обработчиков для кнопок избранного
        document.querySelectorAll('.wishlist').forEach(btn => {
            btn.addEventListener('click', function() {
                const productId = parseInt(this.dataset.id);
                toggleWishlist(productId, this);
            });
        });

        attachRipples();
    }
    
    // Функция фильтрации продуктов
    function filterProducts(filter) {
        const productCards = document.querySelectorAll('.product-card');
        let delayCounter = 0; 
        
        productCards.forEach(card => {
            card.style.animation = 'none';
            
            let shouldShow = false;
            if (filter === 'all') {
                shouldShow = true;
            } else if (filter === 'wishlist') {
                const productId = parseInt(card.querySelector('.wishlist').dataset.id);
                shouldShow = wishlist.includes(productId);
            } else {
                shouldShow = card.classList.contains(filter);
            }

            if (shouldShow) {
                card.style.display = 'flex';
                card.style.animationDelay = `${delayCounter * 0.05}s`;
                void card.offsetWidth;
                card.style.animation = 'fadeUp 0.6s backwards';
                delayCounter++;
            } else {
                card.style.display = 'none';
            }
        });
    }
    
    // Функции для работы с корзиной
    function addToCart(productId) {
        const product = products.find(p => p.id === productId);
        const existingItem = cart.find(item => item.id === productId);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({ ...product, quantity: 1 });
        }
        
        updateCart();
        showNotification(`${product.name} добавлен в корзину`);
        
        const badge = document.getElementById('cart-count');
        badge.style.transform = 'scale(1.3)';
        setTimeout(() => badge.style.transform = 'scale(1)', 200);
    }
    
    function updateCart() {
        localStorage.setItem('cart', JSON.stringify(cart));
        updateCartCount();
        renderCartItems();
    }
    
    function updateCartCount() {
        const count = cart.reduce((total, item) => total + item.quantity, 0);
        document.getElementById('cart-count').textContent = count;
        
        if(count === 0) {
            document.getElementById('cart-count').style.display = 'none';
        } else {
            document.getElementById('cart-count').style.display = 'flex';
        }
    }
    
    function renderCartItems() {
        const cartContent = document.getElementById('cart-content');
        
        if (cart.length === 0) {
            cartContent.innerHTML = '<p class="empty-cart">Ваша корзина пуста</p>';
            document.getElementById('cart-total').textContent = '0';
            return;
        }
        
        cartContent.innerHTML = '';
        
        cart.forEach((item, index) => {
            const cartItem = document.createElement('div');
            cartItem.className = 'cart-item';
            cartItem.style.animationDelay = `${index * 0.05}s`;
            cartItem.innerHTML = `
                <img src="images/${item.image}" alt="${item.name}" class="cart-item-image" onerror="this.src='https://via.placeholder.com/90x90?text=Нет+картинки'">
                <div class="cart-item-details">
                    <h4 class="cart-item-title">${item.name}</h4>
                    <p class="cart-item-price">${item.price.toLocaleString()} ₽</p>
                    <div class="cart-item-actions">
                        <button class="quantity-btn minus" data-id="${item.id}">
                            <span class="material-symbols-rounded">remove</span>
                        </button>
                        <span class="quantity">${item.quantity}</span>
                        <button class="quantity-btn plus" data-id="${item.id}">
                            <span class="material-symbols-rounded">add</span>
                        </button>
                        <button class="remove-item remove-cart-item" data-id="${item.id}" title="Удалить">
                            <span class="material-symbols-rounded">delete</span>
                        </button>
                    </div>
                </div>
            `;
            cartContent.appendChild(cartItem);
        });
        
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        document.getElementById('cart-total').textContent = total.toLocaleString();
        
        document.querySelectorAll('.quantity-btn.minus').forEach(btn => {
            btn.addEventListener('click', function() {
                const productId = parseInt(this.dataset.id);
                updateQuantity(productId, -1);
            });
        });
        
        document.querySelectorAll('.quantity-btn.plus').forEach(btn => {
            btn.addEventListener('click', function() {
                const productId = parseInt(this.dataset.id);
                updateQuantity(productId, 1);
            });
        });
        
        document.querySelectorAll('.remove-cart-item').forEach(btn => {
            btn.addEventListener('click', function() {
                const productId = parseInt(this.dataset.id);
                const itemEl = this.closest('.cart-item');
                itemEl.classList.add('item-removing'); 
                
                setTimeout(() => {
                    removeFromCart(productId);
                }, 400); 
            });
        });

        attachRipples();
    }
    
    function updateQuantity(productId, change) {
        const itemIndex = cart.findIndex(item => item.id === productId);
        if (itemIndex !== -1) {
            cart[itemIndex].quantity += change;
            if (cart[itemIndex].quantity <= 0) {
                cart.splice(itemIndex, 1);
            }
            updateCart();
        }
    }
    
    function removeFromCart(productId) {
        cart = cart.filter(item => item.id !== productId);
        updateCart();
    }

    // --- ФУНКЦИИ ИЗБРАННОГО ---
    function renderWishlistItems() {
        const wishlistContent = document.getElementById('wishlist-content');
        
        if (wishlist.length === 0) {
            wishlistContent.innerHTML = '<p class="empty-cart">В избранном пока пусто</p>';
            return;
        }
        
        wishlistContent.innerHTML = '';
        
        wishlist.forEach((productId, index) => {
            const product = products.find(p => p.id === productId);
            if(!product) return;
            
            const item = document.createElement('div');
            item.className = 'cart-item';
            item.style.animationDelay = `${index * 0.05}s`;
            item.innerHTML = `
                <img src="images/${product.image}" alt="${product.name}" class="cart-item-image" onerror="this.src='https://via.placeholder.com/90x90?text=Нет+картинки'">
                <div class="cart-item-details">
                    <h4 class="cart-item-title">${product.name}</h4>
                    <p class="cart-item-price">${product.price.toLocaleString()} ₽</p>
                    <div class="cart-item-actions">
                        <button class="add-to-cart-from-wishlist btn btn-primary" style="padding: 6px 16px; font-size: 0.9rem;" data-id="${product.id}">В корзину</button>
                        <button class="remove-wishlist-item remove-item" data-id="${product.id}" title="Удалить">
                            <span class="material-symbols-rounded">delete</span>
                        </button>
                    </div>
                </div>
            `;
            wishlistContent.appendChild(item);
        });
        
        document.querySelectorAll('.remove-wishlist-item').forEach(btn => {
            btn.addEventListener('click', function() {
                const productId = parseInt(this.dataset.id);
                const itemEl = this.closest('.cart-item');
                itemEl.classList.add('item-removing');
                
                setTimeout(() => {
                    const idx = wishlist.indexOf(productId);
                    if (idx > -1) wishlist.splice(idx, 1);
                    localStorage.setItem('wishlist', JSON.stringify(wishlist));
                    updateWishlistToggle();
                    renderWishlistItems();
                    
                    const mainGridIcons = document.querySelectorAll(`.wishlist[data-id="${productId}"] span`);
                    mainGridIcons.forEach(icon => icon.classList.remove('icon-filled'));
                }, 400); 
            });
        });
        
        document.querySelectorAll('.add-to-cart-from-wishlist').forEach(btn => {
            btn.addEventListener('click', function(e) {
                const productId = parseInt(this.dataset.id);
                addToCart(productId);
            });
        });

        attachRipples();
    }
    
    function toggleWishlist(productId, button) {
        const index = wishlist.indexOf(productId);
        const icon = button.querySelector('.material-symbols-rounded');
        
        button.style.transform = 'scale(0.8)';
        setTimeout(() => button.style.transform = 'scale(1)', 150);
        
        if (index === -1) {
            wishlist.push(productId);
            icon.classList.add('icon-filled');
            showNotification('Товар добавлен в избранное');
        } else {
            wishlist.splice(index, 1);
            icon.classList.remove('icon-filled');
            showNotification('Товар удален из избранного');
        }
        
        localStorage.setItem('wishlist', JSON.stringify(wishlist));
        updateWishlistToggle();
    }
    
    function updateWishlistToggle() {
        const wishlistToggle = document.getElementById('wishlist-toggle');
        const icon = wishlistToggle.querySelector('.material-symbols-rounded');
        
        if (wishlist.length > 0) {
            icon.classList.add('icon-filled');
        } else {
            icon.classList.remove('icon-filled');
        }
        window.dispatchEvent(new Event('wishlistChanged'));
    }
    
    // Функции для работы с темой
    function toggleTheme() {
        const currentTheme = document.body.classList.contains('dark-theme') ? 'light' : 'dark';
        setTheme(currentTheme);
    }
    
    function setTheme(theme) {
        const themeIcon = document.getElementById('theme-toggle').querySelector('.material-symbols-rounded');
        
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
            themeIcon.textContent = 'light_mode';
        } else {
            document.body.classList.remove('dark-theme');
            themeIcon.textContent = 'dark_mode';
        }
        localStorage.setItem('theme', theme);
    }
    
    // Функции для работы с корзиной и избранным
    function openCart() {
        const cartOverlay = document.getElementById('cart-overlay');
        cartOverlay.classList.add('active');
        renderCartItems();
        document.body.style.overflow = 'hidden';
    }
    
    function closeCart() {
        const cartOverlay = document.getElementById('cart-overlay');
        cartOverlay.classList.remove('active');
        document.body.style.overflow = '';
    }

    function openWishlist() {
        const wishlistOverlay = document.getElementById('wishlist-overlay');
        wishlistOverlay.classList.add('active');
        renderWishlistItems();
        document.body.style.overflow = 'hidden';
    }
    
    function closeWishlist() {
        const wishlistOverlay = document.getElementById('wishlist-overlay');
        wishlistOverlay.classList.remove('active');
        document.body.style.overflow = '';
    }
    
    // Функция для мобильного меню
    function toggleMobileMenu() {
        document.querySelector('.mobile-nav').classList.toggle('active');
    }
    
    // Вспомогательная функция для уведомлений (Snackbar)
    function showNotification(message) {
        const oldNotif = document.querySelector('.notification');
        if (oldNotif) oldNotif.remove();

        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        document.body.appendChild(notification);
        
        notification.offsetHeight; 
        
        notification.classList.add('show');
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 3000);
    }
    
    // Обработчик Escape для закрытия окон
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeCart();
            closeWishlist();
            closeCustomAlert();
            closePaymentModal();
        }
    });
    
    // Плавная прокрутка для навигации
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
                document.querySelector('.mobile-nav').classList.remove('active');
            }
        });
    });
    
    // Обработчик для кнопки оформления заказа -> теперь открывает окно оплаты
    document.querySelector('.checkout-btn').addEventListener('click', function() {
        if (cart.length > 0) {
            openPaymentModal();
        }
    });

    // Слушатель завершения фейковой оплаты (очистка корзины)
    window.addEventListener('checkoutComplete', function() {
        cart = [];
        updateCart();
        closeCart();
    });
    // Клик по логотипу «AFGAN Store»:
    // на главной - плавно поднимает страницу наверх
    // на productView.html - переход на index.html
    const logoTitle = document.querySelector('.logo h1');
    if (logoTitle) {
        logoTitle.addEventListener('click', function() {
            const isProductPage = !!document.getElementById('product-view-container');
            if (isProductPage) {
                window.location.href = 'index.html';
                return;
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // Экспорт функций магазина для productView.js
    window.storeApi = {
        addToCart: addToCart,
        toggleWishlist: toggleWishlist,
        isInWishlist: function(id) { return wishlist.includes(id); },
        attachRipples: attachRipples,
        showNotification: showNotification
    };
});
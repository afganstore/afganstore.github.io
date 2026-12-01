// Страница просмотра продукта (productView.html)
// Корзина, избранное, тема и модалки работают через script.js (window.storeApi)

// Получение ID продукта из URL
function getProductIdFromUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    return parseInt(urlParams.get('id'));
}

// Абсолютная ссылка на страницу продукта
function getProductUrl(productId) {
    return new URL('productView.html?id=' + productId, window.location.href).href;
}

// Абсолютная ссылка на картинку продукта
function getProductImageUrl(product) {
    return new URL('images/' + product.image, window.location.href).href;
}

// Загрузка информации о продукте
function loadProduct() {
    const container = document.getElementById('product-view-container');
    const productId = getProductIdFromUrl();
    const product = productId ? products.find(p => p.id === productId) : null;

    if (!product) {
        if (container) {
            container.innerHTML = `
                <div class="pv-not-found card-surface">
                    <span class="material-symbols-rounded">search_off</span>
                    <h2>Продукт не найден</h2>
                    <a href="index.html#products" class="btn btn-primary">К товарам</a>
                </div>
            `;
            window.storeApi.attachRipples();
        }
        window.showCustomAlert('Ошибка', 'Продукт не найден');
        return;
    }

    renderProduct(product);
    updateOpenGraph(product);
}

// Отображение информации о продукте
function renderProduct(product) {
    const container = document.getElementById('product-view-container');
    if (!container) return;

    const api = window.storeApi;
    const isInWishlist = api.isInWishlist(product.id);
    const productUrl = getProductUrl(product.id);
    const categoryName = (typeof categories !== 'undefined' && categories[product.category]) || product.category;

    document.title = `${product.name} - AFGAN Store`;

    container.innerHTML = `
        <div class="pv-header">
            <h2 class="pv-title">${product.name}</h2>
            <p class="pv-price">Цена: ${Number(product.price).toLocaleString()} ₽</p>
        </div>

        <div class="pv-content">
            <div class="pv-images card-surface">
                <img src="images/${product.image}" alt="${product.name}" class="pv-main-image" onerror="this.src='images/placeholder.jpg'">
                <div class="pv-thumbnails">
                    <img src="images/${product.image}" alt="${product.name}" class="pv-thumbnail active" onerror="this.src='images/placeholder.jpg'">
                </div>
            </div>

            <div class="pv-info">
                <div class="pv-block card-surface">
                    <h3>Описание</h3>
                    <p>${product.description}</p>
                </div>

                <div class="pv-block card-surface">
                    <h3>Информация</h3>
                    <div class="pv-spec">
                        <span class="pv-spec-name">Категория</span>
                        <span class="pv-spec-value">${categoryName}</span>
                    </div>
                    <div class="pv-spec">
                        <span class="pv-spec-name">ID продукта</span>
                        <div class="pv-spec-id">
                            <span class="pv-spec-value">${product.id}</span>
                            <button class="icon-btn pv-copy-id" title="Скопировать ID">
                                <span class="material-symbols-rounded">content_copy</span>
                            </button>
                            <button class="icon-btn pv-share" title="Поделиться">
                                <span class="material-symbols-rounded">share</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div class="pv-actions">
                    <button class="btn btn-primary btn-large pv-add-to-cart">
                        <span class="material-symbols-rounded">shopping_cart</span>
                        <span>Добавить в корзину</span>
                    </button>
                    <button class="btn pv-wishlist ${isInWishlist ? 'active' : ''}">
                        <span class="material-symbols-rounded ${isInWishlist ? 'icon-filled' : ''}">favorite</span>
                        <span class="pv-wishlist-label">${isInWishlist ? 'В избранном' : 'В избранное'}</span>
                    </button>
                </div>
            </div>
        </div>
    `;

    // Добавить в корзину
    container.querySelector('.pv-add-to-cart').addEventListener('click', function () {
        api.addToCart(product.id);
    });

    // Избранное
    const wishlistBtn = container.querySelector('.pv-wishlist');
    wishlistBtn.addEventListener('click', function () {
        api.toggleWishlist(product.id, this);
    });

    // Синхронизация кнопки, если избранное изменили из панели в шапке
    window.addEventListener('wishlistChanged', function () {
        const inWishlist = api.isInWishlist(product.id);
        const icon = wishlistBtn.querySelector('.material-symbols-rounded');
        wishlistBtn.classList.toggle('active', inWishlist);
        icon.classList.toggle('icon-filled', inWishlist);
        wishlistBtn.querySelector('.pv-wishlist-label').textContent = inWishlist ? 'В избранном' : 'В избранное';
    });

    // Копирование ID
    container.querySelector('.pv-copy-id').addEventListener('click', function () {
        copyToClipboard(String(product.id), 'ID скопирован в буфер обмена!', 'Ошибка копирования ID');
    });

    // Поделиться (копирует ссылку)
    container.querySelector('.pv-share').addEventListener('click', function () {
        copyToClipboard(productUrl, 'Ссылка на продукт скопирована!', 'Ошибка копирования ссылки');
    });

    // Миниатюры
    container.querySelectorAll('.pv-thumbnail').forEach(thumbnail => {
        thumbnail.addEventListener('click', function () {
            container.querySelectorAll('.pv-thumbnail').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
        });
    });

    api.attachRipples();
}

// Копирование текста в буфер обмена (с запасным вариантом для http / file://)
function copyToClipboard(text, successMessage, errorMessage) {
    const notify = window.storeApi.showNotification;

    function fallbackCopy() {
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            ta.remove();
            notify(ok ? successMessage : errorMessage);
        } catch (err) {
            console.error('Ошибка копирования: ', err);
            notify(errorMessage);
        }
    }

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text)
            .then(() => notify(successMessage))
            .catch(fallbackCopy);
    } else {
        fallbackCopy();
    }
}

// Обновление OpenGraph мета-тегов
function updateOpenGraph(product) {
    const title = `${product.name} - AFGAN Store`;
    const url = getProductUrl(product.id);
    const image = getProductImageUrl(product);

    const set = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.content = value;
    };

    set('og-title', title);
    set('og-description', product.description);
    set('og-url', url);
    set('og-image', image);
    set('twitter-title', title);
    set('twitter-description', product.description);
    set('twitter-image', image);
}

// Инициализация страницы просмотра продукта
document.addEventListener('DOMContentLoaded', function () {
    loadProduct();
});

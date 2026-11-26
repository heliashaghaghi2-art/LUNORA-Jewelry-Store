
let cart = [];
let products = [];

// فرمت قیمت به تومان
function formatPrice(price) {
    return Number(price).toLocaleString("fa-IR") + " تومان";
}

// جلوگیری از نمایش ناامن متن‌های دریافتی از دیتابیس
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// دریافت محصولات از دیتابیس
async function loadProducts() {
    try {
        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error("خطا در دریافت محصولات");
        }

        products = await response.json();

        const container = document.getElementById("products-container");
        container.innerHTML = "";

        products.forEach((product) => {
            const card = document.createElement("div");
            card.className = "product-card";

            const imageUrl = escapeHTML(
                product.ImageURL || "https://placehold.co/400x400?text=LUNORA"
            );

            card.innerHTML = `
                <img src="${imageUrl}" alt="${escapeHTML(product.ProductName)}">

                <div class="product-info">
                    <span class="category">
                        ${escapeHTML(product.CategoryName)}
                    </span>

                    <h3>${escapeHTML(product.ProductName)}</h3>

                    <p>${escapeHTML(product.Description)}</p>

                    <p class="price">
                        ${formatPrice(product.Price)}
                    </p>

                    <button onclick="addToCart(${Number(product.ProductID)})">
                        افزودن به سبد خرید
                    </button>
                </div>
            `;

            container.appendChild(card);
        });

    } catch (error) {
        console.log(error);

        document.getElementById("products-container").innerHTML =
            "<p>خطا در دریافت محصولات. لطفاً دوباره تلاش کنید.</p>";
    }
}

// افزودن محصول به سبد خرید
function addToCart(productID) {
    const product = products.find(
        item => item.ProductID === productID
    );

    if (!product) return;

    const cartItem = cart.find(
        item => item.ProductID === productID
    );

    if (cartItem) {
        if (cartItem.Quantity < product.Stock) {
            cartItem.Quantity++;
        } else {
            alert("موجودی این محصول کافی نیست.");
            return;
        }
    } else {
        if (product.Stock <= 0) {
            alert("این محصول موجود نیست.");
            return;
        }

        cart.push({
            ProductID: product.ProductID,
            ProductName: product.ProductName,
            Price: Number(product.Price),
            Quantity: 1,
            ImageURL: product.ImageURL
        });
    }

    updateCart();
}

// افزایش تعداد
function increaseQuantity(productID) {
    const cartItem = cart.find(
        item => item.ProductID === productID
    );

    const product = products.find(
        item => item.ProductID === productID
    );

    if (!cartItem || !product) return;

    if (cartItem.Quantity < product.Stock) {
        cartItem.Quantity++;
        updateCart();
    } else {
        alert("موجودی این محصول کافی نیست.");
    }
}

// کاهش تعداد
function decreaseQuantity(productID) {
    const cartItem = cart.find(
        item => item.ProductID === productID
    );

    if (!cartItem) return;

    cartItem.Quantity--;

    if (cartItem.Quantity <= 0) {
        removeFromCart(productID);
    } else {
        updateCart();
    }
}

// حذف محصول
function removeFromCart(productID) {
    cart = cart.filter(
        item => item.ProductID !== productID
    );

    updateCart();
}

// بروزرسانی سبد خرید
function updateCart() {
    const container = document.getElementById("cart-items");
    const cartCount = document.getElementById("cart-count");
    const cartTotal = document.getElementById("cart-total");

    container.innerHTML = "";

    let totalPrice = 0;
    let totalQuantity = 0;

    if (cart.length === 0) {
        container.innerHTML = `
            <p class="empty-cart">
                سبد خرید شما خالی است.
            </p>
        `;
    }

    cart.forEach((item) => {
        const itemTotal = item.Price * item.Quantity;

        totalPrice += itemTotal;
        totalQuantity += item.Quantity;

        const element = document.createElement("div");
        element.className = "cart-item";

        const imageUrl = escapeHTML(
            item.ImageURL || "https://placehold.co/100x100?text=LUNORA"
        );

        element.innerHTML = `
            <div class="cart-item-info">

                <img
                    src="${imageUrl}"
                    alt="${escapeHTML(item.ProductName)}"
                >

                <div>
                    <h3>${escapeHTML(item.ProductName)}</h3>

                    <p>قیمت واحد: ${formatPrice(item.Price)}</p>

                    <div class="quantity-controls">
                        <button onclick="increaseQuantity(${item.ProductID})">+</button>

                        <span>
                            ${item.Quantity.toLocaleString("fa-IR")}
                        </span>

                        <button onclick="decreaseQuantity(${item.ProductID})">-</button>
                    </div>

                    <p class="cart-item-subtotal">
                        مجموع این محصول:
                        <strong>${formatPrice(itemTotal)}</strong>
                    </p>
                </div>
            </div>

            <button
                class="remove-item"
                onclick="removeFromCart(${item.ProductID})"
            >
                حذف
            </button>
        `;

        container.appendChild(element);
    });

    cartCount.textContent =
        totalQuantity.toLocaleString("fa-IR");

    cartTotal.textContent = formatPrice(totalPrice);

    // غیرفعال شدن دکمه ادامه خرید در سبد خالی
    document.getElementById("checkout-button").disabled =
        cart.length === 0;
}

// باز کردن سبد خرید
document.getElementById("cart-button").addEventListener("click", () => {
    document.getElementById("cart-modal").classList.add("active");
});

// بستن سبد خرید
document.getElementById("close-cart").addEventListener("click", () => {
    document.getElementById("cart-modal").classList.remove("active");
});

// بستن با کلیک بیرون پنجره
document.getElementById("cart-modal").addEventListener("click", (event) => {
    if (event.target.id === "cart-modal") {
        document.getElementById("cart-modal").classList.remove("active");
    }
});

// نمایش فرم اطلاعات مشتری
document.getElementById("checkout-button").addEventListener("click", () => {
    if (cart.length === 0) {
        alert("سبد خرید شما خالی است.");
        return;
    }

    document.getElementById("customer-form").hidden = false;
    document.getElementById("checkout-button").hidden = true;
});

// ثبت سفارش
document.getElementById("customer-form").addEventListener("submit", async (event) => {
    event.preventDefault();

    if (cart.length === 0) {
        alert("سبد خرید شما خالی است.");
        return;
    }

    const submitButton = document.getElementById("submit-order-button");

    submitButton.disabled = true;
    submitButton.textContent = "در حال ثبت سفارش...";

    const customer = {
        FullName: document.getElementById("customer-name").value.trim(),
        Email: document.getElementById("customer-email").value.trim(),
        Phone: document.getElementById("customer-phone").value.trim()
    };

    const items = cart.map(item => ({
        ProductID: item.ProductID,
        Quantity: item.Quantity
    }));

    try {
        const response = await fetch("/api/orders", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                customer,
                items
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "خطا در ثبت سفارش");
        }

        alert(
            "سفارش شما با موفقیت ثبت شد!\n" +
            "شماره سفارش: " + result.OrderID
        );

        cart = [];
        updateCart();

        document.getElementById("customer-form").hidden = true;
        document.getElementById("checkout-button").hidden = false;
        document.getElementById("customer-form").reset();

        document.getElementById("cart-modal").classList.remove("active");

        await loadProducts();

    } catch (error) {
        console.log(error);

        alert(error.message || "خطا در ثبت سفارش. لطفاً دوباره تلاش کنید.");

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "ثبت نهایی سفارش";
    }
});

// اجرای اولیه
loadProducts();
updateCart();

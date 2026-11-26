
const express = require("express");
const { sql, connectDB } = require("./db");

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(__dirname));


// ========================================
// توابع کمکی اعتبارسنجی
// ========================================

function isValidProductData(data) {
    const {
        ProductName,
        Description,
        Price,
        Stock,
        ImageURL,
        CategoryID
    } = data;

    return (
        typeof ProductName === "string" &&
        ProductName.trim().length > 0 &&
        ProductName.trim().length <= 150 &&

        Price !== undefined &&
        Price !== null &&
        String(Price).trim() !== "" &&
        Number.isFinite(Number(Price)) &&
        Number(Price) > 0 &&
        Number(Price) <= 99999999.99 &&

        Stock !== undefined &&
        Stock !== null &&
        String(Stock).trim() !== "" &&
        Number.isInteger(Number(Stock)) &&
        Number(Stock) >= 0 &&
        Number(Stock) <= 2147483647 &&

        Number.isInteger(Number(CategoryID)) &&
        Number(CategoryID) > 0 &&

        (Description == null ||
            (typeof Description === "string" &&
             Description.length <= 500)) &&

        (ImageURL == null ||
            (typeof ImageURL === "string" &&
             ImageURL.length <= 500))
    );
}


// ========================================
// دریافت محصولات
// ========================================

app.get("/api/products", async (req, res) => {
    try {
        const result = await sql.query(`
            SELECT
                P.ProductID,
                P.ProductName,
                P.Description,
                P.Price,
                P.Stock,
                P.ImageURL,
                C.CategoryName
            FROM Products P
            INNER JOIN Categories C
                ON P.CategoryID = C.CategoryID
            ORDER BY P.ProductID DESC
        `);

        res.json(result.recordset);

    } catch (error) {
        console.log("Products error:", error.message);

        res.status(500).json({
            message: "خطا در دریافت محصولات."
        });
    }
});


// ========================================
// افزودن محصول جدید
// ========================================

app.post("/api/products", async (req, res) => {
    const {
        ProductName,
        Description,
        Price,
        Stock,
        ImageURL,
        CategoryID
    } = req.body;

    if (!isValidProductData(req.body)) {
        return res.status(400).json({
            message: "اطلاعات محصول نامعتبر است."
        });
    }

    try {
        const request = new sql.Request();

        request.input(
            "ProductName",
            sql.NVarChar(150),
            ProductName.trim()
        );

        request.input(
            "Description",
            sql.NVarChar(500),
            Description || null
        );

        request.input(
            "Price",
            sql.Decimal(10, 2),
            Number(Price)
        );

        request.input(
            "Stock",
            sql.Int,
            Number(Stock)
        );

        request.input(
            "ImageURL",
            sql.NVarChar(500),
            ImageURL || null
        );

        request.input(
            "CategoryID",
            sql.Int,
            Number(CategoryID)
        );

        const result = await request.query(`
            INSERT INTO Products
            (
                ProductName,
                Description,
                Price,
                Stock,
                ImageURL,
                CategoryID
            )
            OUTPUT INSERTED.ProductID
            SELECT
                @ProductName,
                @Description,
                @Price,
                @Stock,
                @ImageURL,
                @CategoryID
            WHERE EXISTS (
                SELECT 1
                FROM Categories
                WHERE CategoryID = @CategoryID
            );
        `);

        if (result.recordset.length === 0) {
            return res.status(400).json({
                message: "دسته‌بندی انتخاب‌شده وجود ندارد."
            });
        }

        res.status(201).json({
            message: "محصول با موفقیت اضافه شد.",
            ProductID: result.recordset[0].ProductID
        });

    } catch (error) {
        console.log("Product registration error:", error.message);

        res.status(500).json({
            message: "خطا در ثبت محصول."
        });
    }
});


// ========================================
// ویرایش محصول
// ========================================

app.put("/api/products/:id", async (req, res) => {
    const productID = Number(req.params.id);

    if (!Number.isInteger(productID) || productID <= 0) {
        return res.status(400).json({
            message: "شناسه محصول نامعتبر است."
        });
    }

    if (!isValidProductData(req.body)) {
        return res.status(400).json({
            message: "اطلاعات محصول نامعتبر است."
        });
    }

    const {
        ProductName,
        Description,
        Price,
        Stock,
        ImageURL,
        CategoryID
    } = req.body;

    try {
        const request = new sql.Request();

        request.input("ProductID", sql.Int, productID);

        request.input(
            "ProductName",
            sql.NVarChar(150),
            ProductName.trim()
        );

        request.input(
            "Description",
            sql.NVarChar(500),
            Description || null
        );

        request.input(
            "Price",
            sql.Decimal(10, 2),
            Number(Price)
        );

        request.input(
            "Stock",
            sql.Int,
            Number(Stock)
        );

        request.input(
            "ImageURL",
            sql.NVarChar(500),
            ImageURL || null
        );

        request.input(
            "CategoryID",
            sql.Int,
            Number(CategoryID)
        );

        const result = await request.query(`
            UPDATE Products
            SET
                ProductName = @ProductName,
                Description = @Description,
                Price = @Price,
                Stock = @Stock,
                ImageURL = @ImageURL,
                CategoryID = @CategoryID
            WHERE ProductID = @ProductID
              AND EXISTS (
                  SELECT 1
                  FROM Categories
                  WHERE CategoryID = @CategoryID
              )
        `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({
                message: "محصول یا دسته‌بندی موردنظر پیدا نشد."
            });
        }

        res.json({
            message: "محصول با موفقیت ویرایش شد."
        });

    } catch (error) {
        console.log("Product update error:", error.message);

        res.status(500).json({
            message: "خطا در ویرایش محصول."
        });
    }
});


// ========================================
// حذف محصول
// ========================================

app.delete("/api/products/:id", async (req, res) => {
    const productID = Number(req.params.id);

    if (!Number.isInteger(productID) || productID <= 0) {
        return res.status(400).json({
            message: "شناسه محصول نامعتبر است."
        });
    }

    const transaction = new sql.Transaction();

    let transactionStarted = false;

    try {
        await transaction.begin();
        transactionStarted = true;

        // قفل محصول برای جلوگیری از تداخل با ثبت سفارش
        const productRequest = new sql.Request(transaction);

        productRequest.input(
            "ProductID",
            sql.Int,
            productID
        );

        const productResult = await productRequest.query(`
            SELECT ProductID
            FROM Products WITH (UPDLOCK, HOLDLOCK)
            WHERE ProductID = @ProductID
        `);

        if (productResult.recordset.length === 0) {
            const error = new Error("محصول موردنظر پیدا نشد.");
            error.statusCode = 404;
            throw error;
        }

        // بررسی سفارش‌های قبلی
        const orderRequest = new sql.Request(transaction);

        orderRequest.input(
            "ProductID",
            sql.Int,
            productID
        );

        const orderCheck = await orderRequest.query(`
            SELECT TOP 1 DetailID
            FROM OrderDetails
            WHERE ProductID = @ProductID
        `);

        if (orderCheck.recordset.length > 0) {
            const error = new Error(
                "این محصول در سفارش‌های قبلی ثبت شده و امکان حذف آن وجود ندارد."
            );

            error.statusCode = 409;
            throw error;
        }

        // حذف محصول
        const deleteRequest = new sql.Request(transaction);

        deleteRequest.input(
            "ProductID",
            sql.Int,
            productID
        );

        await deleteRequest.query(`
            DELETE FROM Products
            WHERE ProductID = @ProductID
        `);

        await transaction.commit();
        transactionStarted = false;

        res.json({
            message: "محصول با موفقیت حذف شد."
        });

    } catch (error) {
        if (transactionStarted) {
            try {
                await transaction.rollback();
            } catch (rollbackError) {
                console.log(
                    "Delete rollback error:",
                    rollbackError.message
                );
            }
        }

        console.log("Product deletion error:", error.message);

        res.status(error.statusCode || 500).json({
            message: error.message || "خطا در حذف محصول."
        });
    }
});


// ========================================
// دریافت سفارش‌ها
// ========================================

app.get("/api/orders", async (req, res) => {
    try {
        const result = await sql.query(`
            SELECT
                O.OrderID,
                O.OrderDate,
                O.TotalPrice,
                C.FullName,
                C.Email,
                C.Phone,
                P.ProductName,
                OD.Quantity,
                OD.UnitPrice
            FROM Orders O
            INNER JOIN Customers C
                ON O.CustomerID = C.CustomerID
            LEFT JOIN OrderDetails OD
                ON O.OrderID = OD.OrderID
            LEFT JOIN Products P
                ON OD.ProductID = P.ProductID
            ORDER BY O.OrderDate DESC
        `);

        res.json(result.recordset);

    } catch (error) {
        console.log("Orders error:", error.message);

        res.status(500).json({
            message: "خطا در دریافت سفارش‌ها."
        });
    }
});


// ========================================
// ثبت سفارش جدید با Transaction
// ========================================

app.post("/api/orders", async (req, res) => {
    const { customer, items } = req.body;

    // بررسی اطلاعات مشتری
    if (
        !customer ||
        typeof customer.FullName !== "string" ||
        !customer.FullName.trim() ||
        customer.FullName.trim().length > 150
    ) {
        return res.status(400).json({
            message: "نام مشتری نامعتبر است."
        });
    }

    // در دیتابیس فعلی Email دارای UNIQUE است.
    // بنابراین برای جلوگیری از خطای ثبت چند NULL،
    // ایمیل مشتری را الزامی می‌کنیم.
    if (
        typeof customer.Email !== "string" ||
        !customer.Email.trim() ||
        customer.Email.trim().length > 150 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.Email.trim())
    ) {
        return res.status(400).json({
            message: "لطفاً ایمیل معتبر مشتری را وارد کنید."
        });
    }

    if (
        customer.Phone != null &&
        (typeof customer.Phone !== "string" ||
         customer.Phone.length > 20)
    ) {
        return res.status(400).json({
            message: "شماره تماس نامعتبر است."
        });
    }

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
            message: "سبد خرید خالی است."
        });
    }

    // تجمیع محصولات تکراری در سبد خرید
    const itemMap = new Map();

    for (const item of items) {
        const productID = Number(item.ProductID);
        const quantity = Number(item.Quantity);

        if (
            !Number.isInteger(productID) ||
            productID <= 0 ||
            !Number.isInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                message: "شناسه یا تعداد محصولات نامعتبر است."
            });
        }

        const newQuantity =
            (itemMap.get(productID) || 0) + quantity;

        if (!Number.isSafeInteger(newQuantity)) {
            return res.status(400).json({
                message: "تعداد محصولات بیش از حد مجاز است."
            });
        }

        itemMap.set(productID, newQuantity);
    }

    // مرتب‌سازی شناسه‌ها برای کاهش احتمال Deadlock
    const requestedItems = Array.from(itemMap.entries())
        .map(([ProductID, Quantity]) => ({
            ProductID,
            Quantity
        }))
        .sort((a, b) => a.ProductID - b.ProductID);

    const transaction = new sql.Transaction();

    let transactionStarted = false;

    try {
        await transaction.begin();
        transactionStarted = true;


        // ------------------------------------
        // پیدا کردن مشتری قبلی یا ثبت مشتری جدید
        // ------------------------------------

        const email = customer.Email.trim().toLowerCase();

        const customerRequest = new sql.Request(transaction);

        customerRequest.input(
            "Email",
            sql.NVarChar(150),
            email
        );

        const existingCustomer = await customerRequest.query(`
            SELECT TOP 1 CustomerID
            FROM Customers WITH (UPDLOCK, HOLDLOCK)
            WHERE Email = @Email
        `);

        let customerID;

        if (existingCustomer.recordset.length > 0) {
            customerID = existingCustomer.recordset[0].CustomerID;

        } else {
            const insertCustomerRequest =
                new sql.Request(transaction);

            insertCustomerRequest.input(
                "FullName",
                sql.NVarChar(150),
                customer.FullName.trim()
            );

            insertCustomerRequest.input(
                "Email",
                sql.NVarChar(150),
                email
            );

            insertCustomerRequest.input(
                "Phone",
                sql.NVarChar(20),
                customer.Phone ? customer.Phone.trim() : null
            );

            const customerResult =
                await insertCustomerRequest.query(`
                    INSERT INTO Customers
                        (FullName, Email, Phone)
                    OUTPUT INSERTED.CustomerID
                    VALUES
                        (@FullName, @Email, @Phone)
                `);

            customerID =
                customerResult.recordset[0].CustomerID;
        }


        // ------------------------------------
        // بررسی موجودی و قیمت محصولات
        // ------------------------------------

        let totalPriceInCents = 0;
        const orderItems = [];

        for (const item of requestedItems) {
            const productRequest = new sql.Request(transaction);

            productRequest.input(
                "ProductID",
                sql.Int,
                item.ProductID
            );

            const productResult = await productRequest.query(`
                SELECT ProductID, Price, Stock
                FROM Products WITH (UPDLOCK, ROWLOCK)
                WHERE ProductID = @ProductID
            `);

            const product = productResult.recordset[0];

            if (!product) {
                const error = new Error(
                    "یکی از محصولات سفارش پیدا نشد."
                );

                error.statusCode = 404;
                throw error;
            }

            if (product.Stock < item.Quantity) {
                const error = new Error(
                    `موجودی محصول با شناسه ${item.ProductID} کافی نیست.`
                );

                error.statusCode = 409;
                throw error;
            }

            // محاسبه قیمت بر اساس قیمت دیتابیس
            const unitPrice = Number(product.Price);

            const unitPriceInCents =
                Math.round(unitPrice * 100);

            const lineTotal =
                unitPriceInCents * item.Quantity;

            if (
                !Number.isSafeInteger(lineTotal) ||
                !Number.isSafeInteger(
                    totalPriceInCents + lineTotal
                )
            ) {
                throw new Error("مبلغ سفارش بیش از حد مجاز است.");
            }

            totalPriceInCents += lineTotal;

            orderItems.push({
                ProductID: product.ProductID,
                Quantity: item.Quantity,
                UnitPrice: unitPrice
            });
        }

        const totalPrice = totalPriceInCents / 100;

        if (totalPrice > 99999999.99) {
            throw new Error("مبلغ سفارش بیش از حد مجاز است.");
        }


        // ------------------------------------
        // ثبت سفارش
        // ------------------------------------

        const orderRequest = new sql.Request(transaction);

        orderRequest.input(
            "CustomerID",
            sql.Int,
            customerID
        );

        orderRequest.input(
            "TotalPrice",
            sql.Decimal(10, 2),
            totalPrice
        );

        const orderResult = await orderRequest.query(`
            INSERT INTO Orders
                (CustomerID, OrderDate, TotalPrice)
            OUTPUT INSERTED.OrderID
            VALUES
                (@CustomerID, GETDATE(), @TotalPrice)
        `);

        const orderID = orderResult.recordset[0].OrderID;


        // ------------------------------------
        // ثبت جزئیات و کاهش موجودی
        // ------------------------------------

        for (const item of orderItems) {
            const detailRequest = new sql.Request(transaction);

            detailRequest.input(
                "OrderID",
                sql.Int,
                orderID
            );

            detailRequest.input(
                "ProductID",
                sql.Int,
                item.ProductID
            );

            detailRequest.input(
                "Quantity",
                sql.Int,
                item.Quantity
            );

            detailRequest.input(
                "UnitPrice",
                sql.Decimal(10, 2),
                item.UnitPrice
            );

            await detailRequest.query(`
                INSERT INTO OrderDetails
                    (OrderID, ProductID, Quantity, UnitPrice)
                VALUES
                    (@OrderID, @ProductID, @Quantity, @UnitPrice)
            `);

            const stockRequest = new sql.Request(transaction);

            stockRequest.input(
                "ProductID",
                sql.Int,
                item.ProductID
            );

            stockRequest.input(
                "Quantity",
                sql.Int,
                item.Quantity
            );

            const stockResult = await stockRequest.query(`
                UPDATE Products
                SET Stock = Stock - @Quantity
                WHERE ProductID = @ProductID
                  AND Stock >= @Quantity
            `);

            if (stockResult.rowsAffected[0] === 0) {
                const error = new Error(
                    "موجودی محصول هنگام ثبت سفارش کافی نبود."
                );

                error.statusCode = 409;
                throw error;
            }
        }


        // ------------------------------------
        // نهایی کردن تراکنش
        // ------------------------------------

        await transaction.commit();
        transactionStarted = false;

        res.status(201).json({
            message: "سفارش با موفقیت ثبت شد.",
            OrderID: orderID,
            CustomerID: customerID,
            TotalPrice: totalPrice
        });

    } catch (error) {
        if (transactionStarted) {
            try {
                await transaction.rollback();
            } catch (rollbackError) {
                console.log(
                    "Order rollback error:",
                    rollbackError.message
                );
            }
        }

        console.log("Order registration error:", error.message);

        res.status(error.statusCode || 500).json({
            message: error.message || "خطا در ثبت سفارش."
        });
    }
});

// ========================================
// دریافت گزارش فروش روزانه
// ========================================

app.get("/api/reports/daily-sales", async (req, res) => {
    try {
        const result = await sql.query(`
            SELECT
                SalesDate,
                TotalOrders,
                TotalRevenue
            FROM dbo.vw_DailySales
            ORDER BY SalesDate DESC
        `);

        res.json(result.recordset);

    } catch (error) {
        console.log("Daily sales report error:", error.message);

        res.status(500).json({
            message: "خطا در دریافت گزارش فروش روزانه."
        });
    }
});


// ========================================
// شروع سرور
// ========================================

async function startServer() {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(
                `LUNORA server is running on http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.log("Server startup error:", error.message);
        process.exit(1);
    }
}

startServer();

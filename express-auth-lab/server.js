const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const path = require("path");
const fs = require("fs/promises");

const app = express();
const PORT = process.env.PORT || 3000;
const USERS_FILE = path.join(__dirname, "users.json");

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Статические файлы из каталога public: /hello.html и т.п.
app.use(express.static(path.join(__dirname, "public")));

app.use(
    session({
        secret: process.env.SESSION_SECRET || "auth-lab-change-me-in-production",
        resave: false,
        saveUninitialized: false,
        cookie: { maxAge: 60 * 60 * 1000, httpOnly: true, sameSite: "lax" }
    })
);

// ---------- Работа с файлом пользователей ----------

async function readUsers() {
    try {
        const raw = await fs.readFile(USERS_FILE, "utf-8");
        const data = JSON.parse(raw);
        return Array.isArray(data) ? data : [];
    } catch (error) {
        if (error.code === "ENOENT") {
            await fs.writeFile(USERS_FILE, "[]", "utf-8");
            return [];
        }
        console.error("Ошибка чтения users.json:", error);
        return [];
    }
}

async function writeUsers(users) {
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

function toSessionUser(user) {
    return { id: user.id, username: user.username, role: user.role };
}

function clean(value) {
    return typeof value === "string" ? value.trim() : "";
}

// ---------- Проверка доступа ----------

function checkAuth(req, res, next) {
    if (req.session.user) return next();
    return res.redirect("/login");
}

function checkAdmin(req, res, next) {
    if (!req.session.user) return res.redirect("/login");
    if (req.session.user.role !== "admin") {
        return res.status(403).send("403 — Доступ запрещён. Требуются права администратора.");
    }
    return next();
}

// ---------- Страницы ----------

app.get("/", (req, res) => {
    res.render("index", { user: req.session.user || null });
});

app.get("/register", (req, res) => {
    if (req.session.user) return res.redirect("/");
    return res.render("register", { error: null, username: "" });
});

app.post("/register", async (req, res) => {
    const username = clean(req.body.username);
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!username || !password) {
        return res.render("register", { error: "Заполните все поля!", username });
    }
    if (password.length < 6) {
        return res.render("register", {
            error: "Пароль должен содержать минимум 6 символов!",
            username
        });
    }

    const users = await readUsers();

    if (users.some((item) => item.username === username)) {
        return res.render("register", {
            error: "Пользователь с таким именем уже существует!",
            username
        });
    }

    const newUser = {
        id: Date.now(),
        username,
        password: await bcrypt.hash(password, 10),
        role: users.length === 0 ? "admin" : "user"
    };

    users.push(newUser);
    await writeUsers(users);

    req.session.user = toSessionUser(newUser);
    return res.redirect("/");
});

app.get("/login", (req, res) => {
    if (req.session.user) return res.redirect("/");
    return res.render("login", { error: null, username: "" });
});

app.post("/login", async (req, res) => {
    const username = clean(req.body.username);
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!username || !password) {
        return res.render("login", { error: "Заполните все поля!", username });
    }

    const users = await readUsers();
    const user = users.find((item) => item.username === username);
    const valid = user ? await bcrypt.compare(password, user.password) : false;

    if (!user || !valid) {
        return res.render("login", {
            error: "Неверное имя пользователя или пароль!",
            username
        });
    }

    req.session.user = toSessionUser(user);
    return res.redirect("/");
});

app.post("/logout", (req, res) => {
    req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.redirect("/");
    });
});

app.get("/dashboard", checkAuth, (req, res) => {
    res.render("dashboard", { user: req.session.user });
});

app.get("/admin", checkAuth, checkAdmin, async (req, res) => {
    const users = await readUsers();
    const list = users.map((item) => ({
        id: item.id,
        username: item.username,
        role: item.role || "user"
    }));

    res.render("admin", { user: req.session.user, users: list });
});

app.post("/admin/delete/:id", checkAuth, checkAdmin, async (req, res) => {
    const id = Number(req.params.id);

    if (id === req.session.user.id) {
        return res.status(400).send("Нельзя удалить собственную учётную запись!");
    }

    const users = await readUsers();
    const exists = users.some((item) => item.id === id);

    if (!exists) {
        return res.status(404).send("Пользователь не найден");
    }

    const remaining = users.filter((item) => item.id !== id);
    await writeUsers(remaining);
    return res.redirect("/admin");
});

// ---------- Демонстрация обработки GET и POST (практическое задание) ----------

// GET: возвращаем параметры запроса (например, /api/echo?name=Анна&role=user)
app.get("/api/echo", (req, res) => {
    res.json({ method: "GET", query: req.query });
});

// POST: возвращаем тело запроса (JSON или application/x-www-form-urlencoded)
app.post("/api/echo", (req, res) => {
    res.json({ method: "POST", body: req.body });
});

// ---------- Обработка ошибок ----------

// 404: ни один маршрут не подошёл
app.use((req, res) => {
    res.status(404).send("404 — Страница не найдена");
});

app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).send("Внутренняя ошибка сервера");
});

app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
    console.log(`Админ-панель: http://localhost:${PORT}/admin`);
});

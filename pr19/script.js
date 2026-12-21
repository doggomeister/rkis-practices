// Исходные данные заказа из файла Заказ.pdf (менять их нельзя)
const order = {
	user: {
		name: "Павел",
		surname: "Волков",
		email: "p-volkoff@mail.ru",
		phone: "8(912)552-92-25"
	},
	order_info: {
		order_date: "07.01.2023",
		delivery_type: "По адресу",
		discount: "10%",
		total_price: "",
		address: {
			city: "Москва",
			street: "Белореченская улица",
			house: "31"
		}
	},
	products: [
		{
			articul: "RTLACB138001",
			name: "Носки из хлопка SUPIMA",
			brand: "UNIQLO",
			color: "Синий",
			season: "Мульти",
			price: 399,
			quantity: 3,
			cost: ""
		},
		{
			articul: "MP002XM0984Y",
			name: "Брюки",
			brand: "O'stin",
			color: "Черный",
			season: "Демисезон",
			price: 3799,
			quantity: 1,
			cost: ""
		},
		{
			articul: "MP002XM0984Y",
			name: "Дубленка CLAUDE",
			brand: "Mango Man",
			color: "Коричневый",
			season: "Мульти",
			price: 11190,
			quantity: 1,
			cost: ""
		}
	]
};

// 1. JSON-представление объекта выводим в консоль
const orderJSON = JSON.stringify(order, null, 4);
console.log("JSON-представление заказа:");
console.log(orderJSON);

// 2. Преобразуем JSON обратно в JS-объект
const currentOrder = JSON.parse(orderJSON);

// 3. Считаем стоимость каждой позиции и сумму заказа
let subtotal = 0;

for (const product of currentOrder.products) {
	product.cost = product.price * product.quantity;
	subtotal += product.cost;
}

const discountPercent = parseFloat(currentOrder.order_info.discount);
currentOrder.order_info.total_price = Number((subtotal * (1 - discountPercent / 100)).toFixed(2));

// 4. Выводим готовый объект заказа в консоль
console.log("JS-объект заказа с рассчитанными значениями:");
console.log(currentOrder);

// 5. Формируем страницу с заказом
const container = document.getElementById("order-container");
const user = currentOrder.user;
const info = currentOrder.order_info;
const address = info.address;

let productsHTML = "";

for (const product of currentOrder.products) {
	productsHTML += `
		<article class="product">
			<div class="product-main">
				<h3>${product.name}</h3>
				<p class="product-meta">${product.brand} · ${product.color} · Сезон: ${product.season}</p>
				<p class="product-articul">Артикул: ${product.articul}</p>
			</div>
			<div class="product-price">
				<span>${product.price} ₽ × ${product.quantity}</span>
				<strong>${product.cost} ₽</strong>
			</div>
		</article>
	`;
}

container.innerHTML = `
	<header class="order-header">
		<p class="label">Онлайн-заказ</p>
		<h1>Заказ пользователя: ${user.name} ${user.surname}</h1>
	</header>

	<section class="info-grid">
		<div class="info-card">
			<h2>Покупатель</h2>
			<p><span>Телефон</span>${user.phone}</p>
			<p><span>E-mail</span>${user.email}</p>
		</div>
		<div class="info-card">
			<h2>Доставка</h2>
			<p><span>Дата заказа</span>${info.order_date}</p>
			<p><span>Способ</span>${info.delivery_type}</p>
			<p><span>Адрес</span>${address.city}, ${address.street}, д. ${address.house}</p>
		</div>
	</section>

	<section class="products">
		<h2>Товары</h2>
		${productsHTML}
	</section>

	<section class="totals">
		<p><span>Стоимость товаров</span><b>${subtotal} ₽</b></p>
		<p><span>Скидка</span><b>${info.discount}</b></p>
		<p class="grand-total"><span>Итого к оплате</span><b>${info.total_price} ₽</b></p>
	</section>
`;

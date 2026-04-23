 /**
 * Main Application Module
 * Обработка формы, калькулятор, валидация и интеграция Яндекс Карт
 */

import { calculatePrice, formatPhone, validatePhone, validateArea } from './calc.js';

// ==========================================
// КОНФИГУРАЦИЯ (Здесь настраиваем географию)
// ==========================================

// Центр карты (Сергиев Посад)
const MAP_CENTER = [56.3004, 38.1317];

// Границы зоны покрытия (Сергиев-Посадский район)
// Это полигон. Если точка вне этих границ — заявка не проходит.
const COVERAGE_POLYGON_COORDS = [[
    [56.65, 37.70], // Северо-запад
    [56.65, 38.70], // Северо-восток
    [55.90, 38.70], // Юго-восток
    [55.90, 37.70], // Юго-запад
    [56.65, 37.70]  // Замыкание
]];

// ==========================================
// ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ
// ==========================================

let myMap;
let myPlacemark;
let myPolygon;
let isAddressInZone = false; // Флаг: находится ли адрес в зоне

// ==========================================
// DOM ЭЛЕМЕНТЫ
// ==========================================

const form = document.getElementById('calc-form');
const areaInput = document.getElementById('area');
const phoneInput = document.getElementById('phone');
const windowsInput = document.getElementById('windows-count');
const addressInput = document.getElementById('address');

const priceValue = document.getElementById('price-value');
const submitBtn = document.getElementById('submit-btn');
const statusMsg = document.getElementById('status-msg');

const areaError = document.getElementById('area-error');
const phoneError = document.getElementById('phone-error');
const addressError = document.getElementById('address-error');
const zoneStatusEl = document.getElementById('zone-status');

// ==========================================
// ИНИЦИАЛИЗАЦИЯ КАРТЫ (Яндекс.Карты)
// ==========================================

function initMap() {
    // Создаем карту
    myMap = new ymaps.Map("map", {
        center: MAP_CENTER,
        zoom: 11,
        controls: ['zoomControl', 'fullscreenControl']
    });

    // Рисуем зону покрытия
    myPolygon = new ymaps.Polygon(COVERAGE_POLYGON_COORDS, {}, {
        fillColor: "#2563eb20",   // Полупрозрачный синий
        strokeColor: "#2563eb",   // Граница синяя
        strokeWidth: 2,
        strokeStyle: 'dash'       // Пунктир
    });
    myMap.geoObjects.add(myPolygon);

    // Обработка клика по карте
    myMap.events.add('click', function (e) {
        const coords = e.get('coords');
        selectPoint(coords);
    });

    // Делаем контейнер карты видимым
    document.getElementById('map').classList.add('visible');
}

// Логика выбора точки
function selectPoint(coords) {
    // Проверяем, попадает ли точка в полигон
    isAddressInZone = myPolygon.geometry.contains(coords);
    updateZoneStatusUI();

    // Ставим метку
    if (myPlacemark) {
        myPlacemark.geometry.setCoordinates(coords);
    } else {
        myPlacemark = new ymaps.Placemark(coords, {
            hintContent: 'Место уборки'
        }, {
            preset: 'islands#blueDotIconWithCaption',
            draggable: true
        });
        
        // Если перетащили метку
        myPlacemark.events.add('dragend', function () {
            const newCoords = myPlacemark.geometry.getCoordinates();
            selectPoint(newCoords);
            reverseGeocode(newCoords);
        });

        myMap.geoObjects.add(myPlacemark);
    }

    // Получаем адрес текстом
    reverseGeocode(coords);
    updateValidation(); // Обновляем состояние кнопки
}

// Обратное геокодирование (Координаты -> Адрес)
function reverseGeocode(coords) {
    ymaps.geocode(coords, {
        results: 1
    }).then(function (res) {
        const firstGeoObject = res.geoObjects.get(0);
        const addressLine = firstGeoObject.getAddressLine();
        addressInput.value = addressLine;
        updateValidation();
    });
}

// Визуальное отображение статуса зоны
function updateZoneStatusUI() {
    if (!zoneStatusEl) return;
    
    if (isAddressInZone) {
        zoneStatusEl.className = 'zone-status in-zone visible';
        zoneStatusEl.textContent = '✓ Мы работаем в этом районе';
        addressInput.style.borderColor = '';
    } else {
        zoneStatusEl.className = 'zone-status out-of-zone visible';
        zoneStatusEl.textContent = '✗ К сожалению, мы пока не работаем здесь';
        addressInput.style.borderColor = 'var(--error)';
    }
}

// ==========================================
// ЛОГИКА ФОРМЫ
// ==========================================

function getFormData() {
    return {
        type: form.querySelector('input[name="type"]:checked')?.value || '80',
        area: areaInput.value,
        address: addressInput.value,
        coords: myPlacemark ? myPlacemark.geometry.getCoordinates() : null,
        addons: Array.from(form.querySelectorAll('input[name="addon"]:checked')).map(el => el.value),
        phone: phoneInput.value,
        windowCount: windowsInput ? parseInt(windowsInput.value, 10) || 0 : 0
    };
}

function updatePrice() {
    const data = getFormData();
    const price = calculatePrice(data);
    priceValue.textContent = price.toLocaleString('ru-RU') + ' ₽';
    
    updateValidation();
}

function updateValidation() {
    const data = getFormData();
    
    // 1. Валидация площади
    const areaVal = validateArea(data.area);
    areaError.textContent = areaVal.error;
    
    // 2. Валидация телефона
    const phoneVal = validatePhone(data.phone);
    phoneError.textContent = data.phone && !phoneVal ? 'Неверный формат' : '';
    
    // 3. Валидация адреса
    const hasAddress = data.address.trim().length > 5;
    addressError.textContent = data.address && !hasAddress ? 'Введите корректный адрес' : '';
    
    // 4. Проверка зоны (ГЛАВНОЕ)
    if (!isAddressInZone && myPlacemark) {
        submitBtn.disabled = true; // Блокируем кнопку
    }

    // Итоговая разблокировка кнопки
    const isValid = areaVal.valid && phoneVal && hasAddress && isAddressInZone && calculatePrice(data) > 0;
    submitBtn.disabled = !isValid;
}

async function handleSubmit(e) {
    e.preventDefault();
    const data = getFormData();

    // UI Loading state
    submitBtn.disabled = true;
    submitBtn.textContent = 'Отправка...';
    statusMsg.textContent = '';
    statusMsg.className = 'status-msg';

    const payload = { 
        ...data, 
        price: calculatePrice(data), 
        timestamp: new Date().toISOString() 
    };

    // API (Заглушка httpbin, замени на свой бэкенд)
    const API_URL = 'https://httpbin.org/post'; 

    try {
        const res = await fetch(API_URL, { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify(payload) 
        });
        
        if (!res.ok) throw new Error('Network error');
        
        statusMsg.textContent = '✅ Заявка принята! Менеджер свяжется в течение 15 минут.';
        statusMsg.className = 'status-msg success';
        
        form.reset();
        if (windowsInput) windowsInput.value = 0;
        if (myPlacemark) myMap.geoObjects.remove(myPlacemark); // Убираем метку
        myPlacemark = null;
        isAddressInZone = false;
        updateZoneStatusUI();
        updatePrice();
        
    } catch (err) {
        console.error(err);
        statusMsg.textContent = '❌ Ошибка сети. Попробуйте позже или позвоните.';
        statusMsg.className = 'status-msg error';
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Оставить заявку';
    }
}

function handlePhoneInput(e) {
    const pos = e.target.selectionStart;
    const old = e.target.value;
    const formatted = formatPhone(e.target.value);
    e.target.value = formatted;
    
    // Коррекция курсора
    if (formatted.length > old.length) {
        e.target.setSelectionRange(pos + 1, pos + 1);
    }
}

// ==========================================
// СОБЫТИЯ И ЗАПУСК
// ==========================================

// Удаляем анимации после их завершения
function handleAnimationEnd(e) {
    e.target.style.animation = 'none';
}

const header = document.querySelector('.header');
const card = document.querySelector('.card');

if (header) {
    header.addEventListener('animationend', handleAnimationEnd);
}

if (card) {
    card.addEventListener('animationend', handleAnimationEnd);
}

form.addEventListener('input', updatePrice);
form.addEventListener('change', updatePrice);
form.addEventListener('submit', handleSubmit);

// Маска телефона
phoneInput.addEventListener('input', handlePhoneInput);
phoneInput.addEventListener('focus', function() {
    if (!this.value) this.value = '+7 (';
});

// Ждем загрузки API Яндекс Карт
// Функция вызывается из HTML через <script src="api..."></script>
window.initYandexMaps = function() {
    ymaps.ready(initMap);
};

// Если API уже загружен (кэш), запускаем сразу
if (typeof ymaps !== 'undefined') {
    window.initYandexMaps();
}
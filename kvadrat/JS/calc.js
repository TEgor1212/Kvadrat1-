 export const PRICE_PER_M2 = { '80': 80, '120': 120, '180': 180, '220': 220 };
export const ADDON_PRICES = { dry: 2000, balcony: 800, fridge: 1000, microwave: 800, oven: 1000 };
export const WINDOW_PRICE = 500;

export function calculatePrice({ type, area, addons = [], windowCount = 0 }) {
    const rate = PRICE_PER_M2[type] || 0;
    const validArea = Math.max(10, Math.min(600, Number(area) || 0));
    const addonsSum = addons.reduce((sum, key) => sum + (ADDON_PRICES[key] || 0), 0);
    const windowsSum = (Number(windowCount) || 0) * WINDOW_PRICE;
    return (rate * validArea) + addonsSum + windowsSum;
}

export function formatPhone(phone) {
    const digits = phone.replace(/\D/g, '');
    if (!digits) return '';
    let d = digits.startsWith('7') || digits.startsWith('8') ? digits.slice(1) : digits;
    if (d.length <= 3) return `+7 (${d}`;
    if (d.length <= 6) return `+7 (${d.slice(0, 3)}) ${d.slice(3)}`;
    if (d.length <= 8) return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
    return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8, 10)}`;
}

export function validatePhone(phone) {
    const cleaned = phone.replace(/\D/g, '');
    return cleaned.length === 11 && (cleaned.startsWith('7') || cleaned.startsWith('8'));
}

export function validateArea(area) {
    const num = Number(area);
    if (!area || isNaN(num)) return { valid: false, error: 'Введите площадь' };
    if (num < 10) return { valid: false, error: 'Минимум 10 м²' };
    if (num > 600) return { valid: false, error: 'Максимум 600 м²' };
    return { valid: true, error: '' };
}
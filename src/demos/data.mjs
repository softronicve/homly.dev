export const listings = [
  { id: 'a', city: 'Caracas', type: 'apto', name: 'Apartamento La Castellana', details: '2 hab. · 92 m² · Caracas', price: 128000 },
  { id: 'b', city: 'Valencia', type: 'casa', name: 'Casa Guataparo', details: '4 hab. · 240 m² · Valencia', price: 175000 },
  { id: 'c', city: 'Caracas', type: 'casa', name: 'Casa Colinas de Bello Monte', details: '3 hab. · 185 m² · Caracas', price: 156000 },
  { id: 'd', city: 'Maracaibo', type: 'apto', name: 'Apartamento Lago Mall', details: '2 hab. · 78 m² · Maracaibo', price: 62000 },
  { id: 'e', city: 'Valencia', type: 'apto', name: 'Apartamento El Parral', details: '3 hab. · 115 m² · Valencia', price: 92000 },
];

export const money = (amount, currency = 'USD') =>
  new Intl.NumberFormat('es-VE', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);

export const queryDefaults = { city: '', min: 0, max: 250000, tipo: [], sort: 'asc' };
export const queryKeys = Object.keys(queryDefaults);

export function selectListings(city, min, max, types, sort) {
  return listings.filter((item) =>
    (!city || item.city === city) && item.price >= (min ?? 0) && item.price <= (max ?? Infinity) &&
      (!types.length || types.includes(item.type)))
    .sort((a, b) => sort === 'desc' ? b.price - a.price : a.price - b.price)
    .map((item) => ({ ...item, cost: money(item.price) }));
}

export const propertiesSeed = {
  ...queryDefaults, delay: 420, disorder: false, fail: false, aborted: 0, late: 0,
  results: selectListings('', 0, 250000, [], 'asc'),
  resultsLoading: false, resultsError: null, status: '5 propiedades', hideEmpty: true,
};

export const reservationSeed = {
  customer: '', email: '', amount: 100, currency: 'USD', rate: 48,
  delay: 700, fail: false, submitted: false, status: 'Lista para cotizar',
  customerError: '', emailError: '', amountError: '', rateError: '', quote: money(100),
};

export const boardSeed = {
  esAdmin: true, delay: 400, status: '3 oportunidades de ejemplo',
  leads: [
    { id: 'L-201', name: 'Ana Rodríguez', project: 'Visita · Apartamento La Castellana', stage: 'Nuevo' },
    { id: 'L-202', name: 'Carlos Méndez', project: 'Oferta · Casa Guataparo', stage: 'Contactado' },
    { id: 'L-203', name: 'Lucía Vega', project: 'Seguimiento · Apartamento El Parral', stage: 'Nuevo' },
  ],
};

export const products = [
  { id: 'p1', name: 'Inspección técnica', price: 45 },
  { id: 'p2', name: 'Tasación de inmueble', price: 75 },
  { id: 'p3', name: 'Revisión de documentos', price: 30 },
].map((item) => ({ ...item, cost: money(item.price) }));

export const cartSeed = { count: 0, total: money(0) };
export const hydrationSeed = {
  count: 2,
  rows: [{ id: 'a', name: 'Ficha en Caracas' }, { id: 'b', name: 'Ficha en Valencia' }],
  measured: 'Pendiente',
};
export const directivesSeed = {
  text: 'Señal conectada', visible: true, selected: false, pageLink: '/guia/seguridad-y-csp#urls',
  entries: [{ id: 'a', text: 'Caracas' }, { id: 'b', text: 'Valencia' }],
};

export function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const abort = () => { clearTimeout(timer); reject(signal.reason); };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', abort, { once: true });
  });
}

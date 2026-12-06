(() => {
  try {
    const saved = localStorage.getItem('homly-theme');
    if (saved === 'dark' || saved === 'light') document.documentElement.dataset.theme = saved;
  } catch {
    // El ajuste del sistema sigue disponible si el navegador restringe el almacenamiento.
  }
})();

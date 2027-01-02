let pending;

export function loadRazorpayScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (pending) return pending;

  pending = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    const finish = () => {
      clearTimeout(timer);
      script.onload = script.onerror = null;
      if (!window.Razorpay) script.remove();
      resolve(Boolean(window.Razorpay));
    };
    const timer = setTimeout(finish, 30000);
    script.onload = script.onerror = finish;
    document.head.appendChild(script);
  }).finally(() => {
    pending = undefined;
  });
  return pending;
}

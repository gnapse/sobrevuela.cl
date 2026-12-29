// URL overrides are per tab. The switch can disable the optional layers on iPhone Safari
// independently of the existing WebGL recovery and video fallback.
const iphoneSafari = /iPhone/.test(navigator.userAgent) && /Version\/.*Safari\//.test(navigator.userAgent);
const disableOnIphone = false;
export const detailsAllowed = !(disableOnIphone && iphoneSafari);
export const detailsEnabled = detailsAllowed && new URLSearchParams(location.search).get('detalle') !== '0';

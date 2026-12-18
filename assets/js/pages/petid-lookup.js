const lookupForm = document.querySelector('#lookup-form');
const lookupCode = document.querySelector('#lookup-code');
const lookupStatus = document.querySelector('#lookup-status');
const lookupResult = document.querySelector('#lookup-result');
const lookupButton = document.querySelector('#lookup-button');
const lookupError = document.querySelector('#lookup-error');
const cameraButton = document.querySelector('#camera-button');
const cameraPanel = document.querySelector('#camera-panel');
const imageButton = document.querySelector('#image-button');
const imageFile = document.querySelector('#image-file');
const searchBox = document.querySelector('.petid-lookup__search');
let lookupRequest = 0;
let scanRequest = 0;
let cameraSession = null;
let imageBusy = false;
let scannedLookup = false;

const cameraSupported = window.isSecureContext && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
if (!cameraSupported) {
  cameraButton.disabled = true;
  cameraButton.title = 'Camera cần HTTPS và trình duyệt hỗ trợ. Hãy tải ảnh hoặc nhập mã.';
}

function normalizeCode(value) {
  let code = value.trim();
  if (/^https?:\/\//i.test(code)) {
    const url = new URL(code);
    const parts = url.pathname.split('/').filter(Boolean);
    code = url.searchParams.get('code') || decodeURIComponent(parts[parts.length - 1] || '');
  }
  code = code.replace(/\s+/g, '');
  if (!code || code.length > 128 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(code) ||
      (/^\d+$/.test(code) && ![8, 12, 13, 15].includes(code.length))) {
    throw new Error('Mã không hợp lệ');
  }
  return code;
}

function scannerOptions() {
  return {
    formatsToSupport: [
      Html5QrcodeSupportedFormats.QR_CODE,
      Html5QrcodeSupportedFormats.CODE_128,
      Html5QrcodeSupportedFormats.EAN_13,
      Html5QrcodeSupportedFormats.EAN_8,
      Html5QrcodeSupportedFormats.UPC_A,
      Html5QrcodeSupportedFormats.UPC_E
    ]
  };
}

function scannerAvailable() {
  if (typeof Html5Qrcode === 'undefined' || typeof Html5QrcodeSupportedFormats === 'undefined') {
    lookupError.textContent = 'Không tải được công cụ quét. Vui lòng kiểm tra kết nối hoặc nhập mã thủ công.';
    return false;
  }
  return true;
}

async function closeCamera() {
  const session = cameraSession;
  cameraSession = null;
  cameraPanel.hidden = true;
  cameraButton.setAttribute('aria-expanded', 'false');
  if (!session) return;
  cameraButton.disabled = true;
  let stopped = true;
  try {
    const started = await session.started;
    if (started) {
      await session.scanner.stop();
    }
  } catch (error) {
    stopped = false;
    console.error('Không thể dừng camera:', error);
    lookupError.textContent = 'Không thể dừng camera. Hãy đóng trang để ngừng sử dụng camera.';
  } finally {
    cameraButton.disabled = !cameraSupported || !stopped;
  }
}

function acceptScan(value) {
  let code;
  try {
    code = normalizeCode(value);
  } catch (error) {
    lookupError.textContent = 'Mã đọc được không hợp lệ. Vui lòng nhập mã thủ công.';
    return false;
  }
  scanRequest += 1;
  closeCamera();
  lookupCode.value = code;
  scannedLookup = true;
  lookupForm.requestSubmit();
  return true;
}

cameraButton.addEventListener('click', () => {
  if (cameraSession) {
    scanRequest += 1;
    closeCamera();
    return;
  }
  if (!scannerAvailable()) return;
  scanRequest += 1;
  lookupError.textContent = '';
  cameraPanel.hidden = false;
  cameraButton.setAttribute('aria-expanded', 'true');
  const session = { scanner: new Html5Qrcode('camera-reader', scannerOptions()), started: null };
  cameraSession = session;
  session.started = session.scanner.start(
    { facingMode: 'environment' },
    { fps: 10 },
    (decoded) => {
      if (cameraSession === session) acceptScan(decoded);
    },
    () => {}
  ).then(() => true).catch((error) => {
    console.error('Không thể mở camera:', error);
    if (cameraSession === session) {
      cameraSession = null;
      cameraPanel.hidden = true;
      cameraButton.setAttribute('aria-expanded', 'false');
      if (error && error.name === 'NotFoundError') {
        cameraButton.disabled = true;
        cameraButton.title = 'Không tìm thấy camera. Hãy tải ảnh hoặc nhập mã.';
      }
      lookupError.textContent = 'Không thể mở camera hoặc quyền truy cập bị từ chối. Hãy tải ảnh hoặc nhập mã thủ công.';
    }
    return false;
  });
});

document.querySelector('#camera-close').addEventListener('click', () => {
  scanRequest += 1;
  closeCamera();
  cameraButton.focus();
});
window.addEventListener('pagehide', () => {
  scanRequest += 1;
  closeCamera();
});

async function scanImage(file) {
  if (!file) return;
  if (imageBusy) {
    lookupError.textContent = 'Đang đọc ảnh. Vui lòng chờ hoặc nhập mã thủ công.';
    return;
  }
  scanRequest += 1;
  const request = scanRequest;
  closeCamera();
  lookupError.textContent = '';
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    lookupError.textContent = 'Vui lòng chọn ảnh JPG, PNG hoặc WebP, hoặc nhập mã thủ công.';
    return;
  }
  if (!scannerAvailable()) return;
  imageBusy = true;
  imageButton.disabled = true;
  try {
    const scanner = new Html5Qrcode('image-reader', scannerOptions());
    const decoded = await scanner.scanFile(file, false);
    if (request === scanRequest) acceptScan(decoded);
  } catch (error) {
    if (request === scanRequest) {
      lookupError.textContent = 'Không đọc được mã trong ảnh. Hãy thử ảnh rõ hơn hoặc nhập mã thủ công.';
    }
  } finally {
    imageBusy = false;
    imageButton.disabled = false;
  }
}

imageButton.addEventListener('click', () => imageFile.click());
imageFile.addEventListener('change', () => {
  const file = imageFile.files[0];
  imageFile.value = '';
  scanImage(file);
});
lookupForm.addEventListener('paste', (event) => {
  const file = Array.from(event.clipboardData.files).find((item) => item.type.startsWith('image/'));
  if (file) {
    event.preventDefault();
    scanImage(file);
  }
});
searchBox.addEventListener('dragover', (event) => {
  if (Array.from(event.dataTransfer.types).includes('Files')) {
    event.preventDefault();
    searchBox.classList.add('petid-lookup__search--drag');
  }
});
searchBox.addEventListener('dragleave', () => searchBox.classList.remove('petid-lookup__search--drag'));
searchBox.addEventListener('drop', (event) => {
  event.preventDefault();
  searchBox.classList.remove('petid-lookup__search--drag');
  scanImage(event.dataTransfer.files[0]);
});

function resetLookup() {
  lookupRequest += 1;
  lookupButton.disabled = false;
  lookupResult.hidden = true;
}

function showPet(pet, example) {
  if (!pet || typeof pet.name !== 'string' || !pet.name.trim()) throw new Error('Dữ liệu PetID không hợp lệ');
  document.querySelector('#result-name').textContent = pet.name;
  document.querySelector('#result-details').textContent = typeof pet.species === 'string' ? pet.species : '';
  document.querySelector('#result-flags').textContent = [
    typeof pet.verified === 'boolean' ? (pet.verified ? 'Đã xác minh' : 'Chưa xác minh') : '',
    typeof pet.lost === 'boolean' ? (pet.lost ? 'Đang báo mất' : 'Không có báo mất') : ''
  ].filter(Boolean).join(' · ');
  document.querySelector('#result-badge').hidden = !example;
  lookupResult.hidden = false;
}

lookupCode.addEventListener('input', () => {
  scanRequest += 1;
  closeCamera();
  resetLookup();
  lookupError.textContent = '';
  lookupStatus.textContent = 'Nhập mã PetID để bắt đầu.';
});

lookupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const focusResult = scannedLookup;
  scannedLookup = false;
  scanRequest += 1;
  closeCamera();
  resetLookup();
  lookupStatus.textContent = 'Nhập mã PetID để bắt đầu.';
  let code;
  try {
    code = normalizeCode(lookupCode.value);
  } catch (error) {
    lookupError.textContent = 'Mã không hợp lệ. Hãy nhập mã PetID hoặc số microchip 15 chữ số.';
    lookupCode.focus();
    return;
  }
  lookupCode.value = code;
  lookupError.textContent = '';
  const request = lookupRequest;
  lookupButton.disabled = true;
  lookupStatus.textContent = 'Đang tra cứu…';
  try {
    const result = await lookupPetId(code);
    if (request !== lookupRequest) return;
    if (result && result.status === 'found') {
      showPet(result.pet, false);
      lookupStatus.textContent = 'Đã tìm thấy thông tin công khai.';
    } else if (result && result.status === 'not-found') {
      lookupStatus.textContent = 'Không tìm thấy mã PetID. Vui lòng kiểm tra và thử lại.';
    } else if (result && result.status === 'unavailable') {
      lookupStatus.textContent = 'Chưa thể tra cứu vì hệ thống chưa kết nối dữ liệu PetID.';
    } else {
      throw new Error('Trạng thái tra cứu PetID không hợp lệ');
    }
  } catch (error) {
    if (request !== lookupRequest) return;
    console.error('Không thể tra cứu PetID:', error);
    lookupStatus.textContent = 'Không thể tra cứu lúc này. Vui lòng thử lại sau.';
  } finally {
    if (request === lookupRequest) {
      lookupButton.disabled = false;
      if (focusResult) document.querySelector('#result-title').focus();
    }
  }
});

document.querySelector('#show-example').addEventListener('click', () => {
  scanRequest += 1;
  closeCamera();
  resetLookup();
  lookupError.textContent = '';
  showPet({ name: 'Bé Mẫu', species: 'Chó' }, true);
  lookupStatus.textContent = 'Kết quả minh họa';
});

const initialCode = new URLSearchParams(location.search).get('code');
if (initialCode !== null) {
  lookupCode.value = initialCode;
  lookupForm.requestSubmit();
}

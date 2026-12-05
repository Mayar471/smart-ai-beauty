// Account module: session state, sign-in / profile dialog, profile photos and saved analysis.
// It owns the `user` object and broadcasts it to the other modules with `sab-user-state`.
import { faceLabels, bodyLabels } from './appearance-features.js';
import { $, esc, api, notify, blobToDataUrl } from './ui.js';

let user = null;
let registering = true;

const dialog = document.createElement('dialog');
dialog.id = 'account-dialog';
dialog.setAttribute('aria-labelledby', 'account-title');
document.body.append(dialog);

const measurements = [
  ['heightCm', 'الطول', 80, 230],
  ['chestCm', 'محيط الصدر', 40, 250],
  ['waistCm', 'محيط الخصر', 40, 250],
  ['hipsCm', 'محيط الورك', 40, 250],
];

/** Publishes the current user to every module and refreshes the sidebar. */
function broadcast() {
  $('#profile-name').textContent = user ? `أهلاً، ${user.name}` : 'أهلاً بكِ';
  $('.avatar').textContent = user ? user.name[0] : '♡';
  $('#account-button').textContent = user ? 'إعدادات الحساب' : 'إنشاء حساب / دخول';
  window.dispatchEvent(new CustomEvent('sab-user-state', { detail: user }));
  window.dispatchEvent(
    new CustomEvent('sab-analysis-state', {
      detail: { analysis: user?.analysis || null, photoRevision: user?.photoRevision || null },
    }),
  );
}

const select = (id, label, options, value) =>
  `<label>${label}<select id="${id}">${Object.entries(options)
    .map(([key, name]) => `<option value="${key}" ${key === value ? 'selected' : ''}>${esc(name)}</option>`)
    .join('')}</select></label>`;

function profileForm() {
  const p = user.profile;
  return `
    ${select('profile-hijab', 'أسلوب الإطلالة', { none: 'إطلالة دون حجاب', hijab: 'إطلالة بالحجاب' }, p.hijabStyle || 'none')}
    ${select('profile-modesty', 'تفضيل الملابس', { standard: 'حسب الاختيارات', modest: 'طويلة وواسعة ومحتشمة' }, p.modesty || 'standard')}
    <label>أسلوبك المفضل<input id="profile-style" maxlength="200" placeholder="كلاسيكي، بسيط…" value="${esc(p.style || '')}"></label>
    <label>الألوان المفضلة<input id="profile-colors" maxlength="200" placeholder="وردي، زيتوني…" value="${esc(p.favoriteColors || '')}"></label>
    <label>المقاس المعتاد (اختياري)<input id="profile-size" maxlength="200" placeholder="مثلاً M أو 40" value="${esc(p.size || '')}"></label>
    <details ${measurements.some(([key]) => p[key] != null) ? 'open' : ''}>
      <summary>قياسات اختيارية بالسنتيمتر</summary>
      <p>تدخلينها بنفسك لدعم الاقتراح؛ لا نستخرج قياسات من الصور.</p>
      <div class="form-grid">${measurements
        .map(
          ([key, label, min, max]) =>
            `<label>${label}<input id="profile-${key}" type="number" inputmode="decimal" step="0.1" min="${min}" max="${max}" value="${p[key] ?? ''}"></label>`,
        )
        .join('')}</div>
    </details>
    <details ${(p.faceShape && p.faceShape !== 'auto') || (p.bodyBalance && p.bodyBalance !== 'auto') ? 'open' : ''}>
      <summary>تصحيح تقدير السمات</summary>
      <p>إن لم يكن تقدير التحليل دقيقاً، اختاري الوصف الأقرب وسيُعتمد في الاقتراحات.</p>
      ${select('profile-faceShape', 'شكل الوجه', { auto: 'استخدمي تقدير التحليل', ...faceLabels }, p.faceShape || 'auto')}
      ${select('profile-bodyBalance', 'توازن الكتفين والوركين', { auto: 'استخدمي تقدير التحليل', ...bodyLabels }, p.bodyBalance || 'auto')}
    </details>`;
}

function signInForm() {
  const registerOnly = registering
    ? `<label>الاسم<input id="account-name" autocomplete="given-name" maxlength="60" required></label>`
    : '';
  const hijabQuestion = registering
    ? select('account-hijab', 'أسلوب الإطلالة', { no: 'إطلالة دون حجاب', yes: 'إطلالة بالحجاب' }, 'no')
    : '';
  return `${registerOnly}
    <label>البريد الإلكتروني<input id="account-email" type="email" autocomplete="email" maxlength="254" required></label>
    <label>كلمة المرور<input id="account-password" type="password" minlength="8" maxlength="128" autocomplete="${registering ? 'new-password' : 'current-password'}" required><small>8 أحرف على الأقل</small></label>
    ${hijabQuestion}`;
}

function render() {
  const title = user ? 'حسابي' : registering ? 'إنشاء حسابك' : 'مرحباً بعودتك';
  const intro = user
    ? 'تفضيلاتك ترافق اقتراحات الإطلالة والمستشارة.'
    : registering
      ? 'بعد إنشاء الحساب، ستضيفين صورتي الوجه والجسم مرة واحدة لتخصيص الاقتراحات.'
      : 'سجّلي الدخول لفتح مناسباتك وخزانتك.';
  dialog.dataset.mode = user ? 'profile' : 'auth';
  dialog.innerHTML = `
    <button class="account-close close" aria-label="إغلاق">×</button>
    <span class="edition-mark" aria-hidden="true">✦</span>
    <h2 id="account-title">${title}</h2><p>${intro}</p>
    <form id="account-form">
      ${user ? profileForm() : signInForm()}
      <p id="account-message" role="alert"></p>
      <button class="primary" id="account-submit" type="submit">${user ? 'حفظ التفضيلات' : registering ? 'إنشاء الحساب والمتابعة' : 'تسجيل الدخول'}</button>
    </form>
    <button class="secondary account-switch">${user ? 'تسجيل الخروج' : registering ? 'لدي حساب بالفعل' : 'إنشاء حساب جديد'}</button>`;

  $('.account-close', dialog).onclick = () => dialog.close();
  $('.account-switch', dialog).onclick = user ? logout : () => ((registering = !registering), render());
  $('#account-form').onsubmit = submit;
  // Choosing the hijab implies the modest wardrobe preference; the user can still change it.
  $('#profile-hijab')?.addEventListener('change', (e) => {
    if (e.target.value === 'hijab') $('#profile-modesty').value = 'modest';
  });
}

async function submit(event) {
  event.preventDefault();
  const button = $('#account-submit');
  button.disabled = true;
  try {
    if (user) {
      const input = {
        hijabStyle: $('#profile-hijab').value,
        modesty: $('#profile-modesty').value,
        faceShape: $('#profile-faceShape').value,
        bodyBalance: $('#profile-bodyBalance').value,
        style: $('#profile-style').value,
        favoriteColors: $('#profile-colors').value,
        size: $('#profile-size').value,
        ...Object.fromEntries(measurements.map(([key]) => [key, $('#profile-' + key).value])),
      };
      user = (await api('/api/profile', input)).user;
      broadcast();
      notify('تم حفظ تفضيلاتك.');
      dialog.close();
      return;
    }
    const input = { email: $('#account-email').value, password: $('#account-password').value };
    if (registering) {
      input.name = $('#account-name').value;
      input.hijab = $('#account-hijab').value === 'yes';
    }
    user = (await api(registering ? '/api/register' : '/api/login', input)).user;
    broadcast();
    dialog.close();
    if (user.hasFace && user.hasBody) await restorePhotos();
  } catch (error) {
    if (dialog.open && $('#account-message')) $('#account-message').textContent = error.message;
    else notify(error.message);
  } finally {
    if (button.isConnected) button.disabled = false;
  }
}

async function logout() {
  try {
    await api('/api/logout', {});
  } catch (error) {
    return notify(error.message);
  }
  user = null;
  dialog.close();
  broadcast();
  window.dispatchEvent(new CustomEvent('sab-account-cleared'));
  notify('تم تسجيل الخروج.');
}

function open(mode) {
  if (!user && (mode === 'register' || mode === 'login')) registering = mode === 'register';
  render();
  if (!dialog.open) dialog.showModal();
}

/** Loads the saved profile photos back into the editor after sign-in or reload. */
async function restorePhotos() {
  if (!user?.hasFace || !user.hasBody) return;
  const owner = user.id;
  const [face, body] = await Promise.all(['face', 'body'].map(async (key) => {
    const response = await fetch('/api/photo/' + key);
    if (!response.ok) throw Error('تعذرت استعادة الصور المحفوظة.');
    return blobToDataUrl(await response.blob());
  }));
  if (user?.id !== owner) return;
  window.dispatchEvent(
    new CustomEvent('sab-account-photos', {
      detail: { face, body, analysis: user.analysis, photoRevision: user.photoRevision },
    }),
  );
}

async function savePhotos({ face, body }) {
  if (!user) throw Error('سجّلي الدخول لإكمال إعداد حسابك.');
  const owner = user.id;
  const { user: saved } = await api('/api/photos', { face, body });
  if (user?.id !== owner) return;
  user = saved;
  window.dispatchEvent(
    new CustomEvent('sab-photos-saved', { detail: { photoRevision: user.photoRevision } }),
  );
  broadcast();
}

/** Saves the locally extracted pose check and appearance features, in that order. */
async function saveAnalysis({ photoRevision, result, features, silent }) {
  if (!user) return;
  const owner = user.id;
  if (result) await api('/api/analysis', { photoRevision, result });
  if (user?.id !== owner) return;
  const { user: saved } = await api('/api/features', { photoRevision, features });
  if (user?.id !== owner) return;
  user = saved;
  broadcast();
  notify(silent ? 'اكتمل تحليل السمات وأصبح جزءاً من اقتراحاتك.' : 'تم تحديث تحليل السمات.');
}

window.addEventListener('sab-open-account', ({ detail }) => open(detail));
window.addEventListener('sab-save-photos', ({ detail }) => savePhotos(detail).then(detail.resolve, detail.reject));
window.addEventListener('sab-save-analysis', ({ detail }) => saveAnalysis(detail).then(detail.resolve, detail.reject));
$('#account-button').onclick = () => open();

broadcast();
api('/api/me')
  .then(async ({ user: current }) => {
    user = current;
    broadcast();
    window.dispatchEvent(new CustomEvent('sab-session-ready', { detail: user }));
    if (user) await restorePhotos();
  })
  .catch((error) => {
    window.dispatchEvent(new CustomEvent('sab-session-ready', { detail: null }));
    notify(error.message);
  });

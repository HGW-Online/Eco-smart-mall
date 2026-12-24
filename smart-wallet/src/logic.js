// منطق مستقل بلا مكتبات حتى يمكن اختباره مباشرة.
export const isAddress = (v) => /^0x[0-9a-fA-F]{40}$/.test(v);

export function toWei(text) {
  const v = text.trim();
  if (!/^\d+(\.\d{1,18})?$/.test(v)) throw new Error('مبلغ غير صالح');
  const [whole, frac = ''] = v.split('.');
  const wei = BigInt(whole) * 10n ** 18n + BigInt(frac.padEnd(18, '0'));
  if (wei <= 0n) throw new Error('يجب أن يكون المبلغ أكبر من صفر');
  return wei;
}

export function fromWei(wei) {
  const s = wei.toString().padStart(19, '0');
  const frac = s.slice(-18).replace(/0+$/, '');
  return s.slice(0, -18) + (frac ? '.' + frac : '');
}

export function checkTransfer({ to, amount, balance, self }) {
  const recipient = to.trim();
  if (!isAddress(recipient)) throw new Error('عنوان المستلم غير صالح');
  if (/^0x0{40}$/.test(recipient)) throw new Error('لا يمكن الإرسال إلى العنوان الصفري');
  if (recipient.toLowerCase() === self.toLowerCase()) throw new Error('هذا عنوان محفظتك');
  const value = toWei(amount);
  if (balance === null) throw new Error('الرصيد لم يُحمّل بعد');
  if (value > balance) throw new Error('الرصيد غير كافٍ');
  return { to: recipient, value };
}

// شرح رموز أخطاء Privy التي يمكن للمستخدم أن يتصرف حيالها.
const ERRORS = {
  allowlist_rejected: 'هذا الحساب غير مضاف إلى قائمة السماح في Privy. ادخل ببريد مضاف إليها.',
  linked_to_another_user: 'هذا الحساب أو هذه المحفظة مرتبطة بمستخدم آخر في التطبيق.',
  cannot_link_more_of_type: 'لا يمكن ربط حساب آخر من هذا النوع.',
  disallowed_login_method: 'هذه الطريقة غير مفعلة في لوحة Privy.',
  exited_auth_flow: 'أُغلقت النافذة قبل إتمام الدخول.',
  exited_link_flow: 'أُغلقت النافذة قبل إتمام الربط.',
  generic_connect_wallet_error: 'لم تتصل المحفظة. تأكد أن تطبيقها مثبت وأنك وافقت على الطلب داخله، ثم أعد المحاولة.',
  unknown_connect_wallet_error: 'لم تتصل المحفظة. تأكد أن تطبيقها مثبت وأنك وافقت على الطلب داخله، ثم أعد المحاولة.',
  unable_to_sign: 'لم يكتمل توقيع رسالة إثبات الملكية في المحفظة.',
  captcha_failure: 'لم ينجح فحص «هل أنت إنسان». أوقف مانع الإعلانات أو VPN ثم أعد المحاولة.',
  captcha_timeout: 'انتهت مهلة فحص «هل أنت إنسان». أوقف مانع الإعلانات أو VPN ثم أعد المحاولة.',
  invalid_captcha: 'لم ينجح فحص «هل أنت إنسان». أعد تحميل الصفحة ثم حاول مجدداً.',
  client_request_timeout: 'انتهت مهلة الاتصال. تأكد من الإنترنت ثم أعد المحاولة.',
  too_many_requests: 'محاولات كثيرة. انتظر بضع دقائق ثم أعد المحاولة.',
  invalid_credentials: 'الرمز غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً.',
  embedded_wallet_already_exists: 'محفظتك موجودة لكنها لم تُحمّل. أعد تحميل الصفحة.',
};

export const explainError = (code) =>
  (Object.hasOwn(ERRORS, code) ? ERRORS[code] : 'حدث خطأ غير متوقع. صوّر هذه الرسالة وأرسلها.');

// إعدادات تجربة الشحن. البيئة ثابتة على sandbox عمداً، ولا تُقرأ من متغير حتى لا تتحول إلى دفع حقيقي بالخطأ.
// الشبكة Base الرئيسية لأن مزود الشحن لا يدعم الشبكات التجريبية حتى في وضع الاختبار.
export const testTopUp = (wallet) => ({
  destination: { chain: 'eip155:8453', asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', wallet },
  fiat: {
    environment: 'sandbox',
    source: { assets: ['eur', 'usd'], defaultAsset: 'eur' },
    defaultAmount: '20',
    preferredProvider: 'stripe',
  },
});

export const topUpNote = ({ status }) => (status === 'confirmed'
  ? 'نجحت التجربة وأكدها المزود. لم تُسحب أموال ولم يتغير رصيدك.'
  : 'أُرسل الطلب التجريبي ولم يصل تأكيد المزود بعد. لم تُسحب أموال.');

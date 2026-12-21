import { clearFieldError, setFieldError } from './ui.js';

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(String(value || '').trim());

export function validateForm(form, rules) {
  let firstInvalid = null;

  Object.entries(rules).forEach(([fieldName, rule]) => {
    const input = form.elements.namedItem(fieldName);
    const message = rule(input?.value || '', form);

    if (message) {
      setFieldError(input, message);
      firstInvalid ||= input;
    } else {
      clearFieldError(input);
    }
  });

  firstInvalid?.focus();
  return !firstInvalid;
}

export function bindLiveValidation(form, rules) {
  Object.keys(rules).forEach((fieldName) => {
    const input = form.elements.namedItem(fieldName);
    if (!input) return;

    input.addEventListener('blur', () => {
      const message = rules[fieldName](input.value, form);

      if (message) {
        setFieldError(input, message);
      } else {
        clearFieldError(input);
      }
    });

    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') {
        const message = rules[fieldName](input.value, form);

        if (message) {
          setFieldError(input, message);
        } else {
          clearFieldError(input);
        }
      }
    });
  });
}

export const loginRules = {
  email: (value) => {
    if (!value.trim()) return 'Vui lòng nhập email.';
    return isEmail(value) ? '' : 'Email chưa đúng định dạng.';
  },
  password: (value) => {
    if (!value) return 'Vui lòng nhập mật khẩu.';
    return value.length >= 6 ? '' : 'Mật khẩu phải có ít nhất 6 ký tự.';
  }
};

export const registerRules = {
  name: (value) => {
    const name = value.trim();
    if (!name) return 'Vui lòng nhập họ và tên.';
    return name.length >= 2 && name.length <= 60 ? '' : 'Họ và tên cần từ 2 đến 60 ký tự.';
  },
  email: (value) => {
    if (!value.trim()) return 'Vui lòng nhập email.';
    return isEmail(value) ? '' : 'Email chưa đúng định dạng.';
  },
  password: (value) => {
    if (!value) return 'Vui lòng nhập mật khẩu.';
    return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(value)
      ? ''
      : 'Mật khẩu cần ít nhất 8 ký tự, có chữ hoa, chữ thường và số.';
  },
  confirmPassword: (value, form) => {
    if (!value) return 'Vui lòng nhập lại mật khẩu.';
    return value === form.elements.namedItem('password').value ? '' : 'Mật khẩu nhập lại chưa khớp.';
  },
  role: (value) => ['student', 'visitor'].includes(value) ? '' : 'Vui lòng chọn vai trò hợp lệ.'
};

export const profileRules = {
  name: (value) => {
    const name = value.trim();
    if (!name) return 'Vui lòng nhập họ và tên.';
    return name.length >= 2 && name.length <= 60 ? '' : 'Họ và tên cần từ 2 đến 60 ký tự.';
  }
};

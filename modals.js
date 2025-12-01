// Global modal system to replace window.alert with a nice Tailwind modal
(function () {
  if (window.__GLOBAL_MODAL_INITIALIZED__) return;
  window.__GLOBAL_MODAL_INITIALIZED__ = true;

  const modalHtml = `
    <div id="global-modal-overlay" class="fixed inset-0 z-[9998] bg-black bg-opacity-40 hidden items-center justify-center">
      <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6 flex flex-col items-center">
        <div id="global-modal-icon" class="text-indigo-500 text-4xl mb-2">
          <i class="ri-information-line"></i>
        </div>
        <div id="global-modal-title" class="text-xl font-bold mb-2 text-gray-800 text-center">Message</div>
        <div id="global-modal-message" class="text-gray-600 mb-4 text-center text-sm"></div>
        <div class="flex gap-3 justify-center w-full" id="global-modal-buttons">
          <button id="global-modal-cancel" class="hidden px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm hover:bg-gray-100">
            Cancel
          </button>
          <button id="global-modal-ok" class="px-5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-400">
            OK
          </button>
        </div>
      </div>
    </div>
  `;

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('global-modal-overlay')) {
      document.body.insertAdjacentHTML('beforeend', modalHtml);
    }
  });

  function getModalElements() {
    const overlay = document.getElementById('global-modal-overlay');
    const titleEl = document.getElementById('global-modal-title');
    const msgEl = document.getElementById('global-modal-message');
    const okBtn = document.getElementById('global-modal-ok');
    const cancelBtn = document.getElementById('global-modal-cancel');
    const iconEl = document.getElementById('global-modal-icon');
    return { overlay, titleEl, msgEl, okBtn, cancelBtn, iconEl };
  }

  function showModal({ title, message, isConfirm, iconClass }) {
    return new Promise((resolve) => {
      const { overlay, titleEl, msgEl, okBtn, cancelBtn, iconEl } = getModalElements();
      if (!overlay || !okBtn || !cancelBtn || !titleEl || !msgEl || !iconEl) {
        console.warn('Global modal elements not found, falling back to native alert/confirm.');
        if (isConfirm) {
          resolve(window.__nativeConfirm ? window.__nativeConfirm(message) : confirm(message));
        } else {
          if (window.__nativeAlert) window.__nativeAlert(message);
          else alert(message);
          resolve(true);
        }
        return;
      }

      titleEl.textContent = title || (isConfirm ? 'Confirm' : 'Message');
      msgEl.textContent = message || '';

      // Icon
      iconEl.innerHTML = `<i class="${iconClass || (isConfirm ? 'ri-question-line' : 'ri-information-line')}"></i>`;
      iconEl.className = `text-4xl mb-2 ${isConfirm ? 'text-amber-500' : 'text-indigo-500'}`;

      // Buttons
      if (isConfirm) {
        cancelBtn.classList.remove('hidden');
      } else {
        cancelBtn.classList.add('hidden');
      }

      function cleanup(result) {
        overlay.classList.add('hidden');
        okBtn.onclick = null;
        cancelBtn.onclick = null;
        overlay.onclick = null;
        document.removeEventListener('keydown', onKey);
        resolve(result);
      }

      function onKey(e) {
        if (e.key === 'Escape' && isConfirm) {
          cleanup(false);
        } else if (e.key === 'Enter') {
          cleanup(true);
        }
      }

      okBtn.onclick = () => cleanup(true);
      cancelBtn.onclick = () => cleanup(false);
      overlay.onclick = (e) => {
        if (e.target === overlay && isConfirm) {
          cleanup(false);
        }
      };
      document.addEventListener('keydown', onKey);

      overlay.classList.remove('hidden');
      overlay.classList.add('flex');
    });
  }

  // Public helpers
  async function showInfoModal(message, title) {
    await showModal({ title: title || 'Message', message, isConfirm: false });
  }

  function showConfirmModal(message, title) {
    return showModal({ title: title || 'Confirm', message, isConfirm: true });
  }

  // Expose globally
  window.showInfoModal = showInfoModal;
  window.showConfirmModal = showConfirmModal;

  // Preserve native implementations
  window.__nativeAlert = window.alert;
  window.__nativeConfirm = window.confirm;

  // Override alert to use modal
  window.alert = function (message) {
    showInfoModal(message);
  };

  // NOTE: We keep native confirm for now to avoid breaking synchronous logic.
  // You can gradually migrate confirm() usages to showConfirmModal() where needed.
})();



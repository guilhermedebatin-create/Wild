export interface ModalButton {
  label: string;
  primary?: boolean;
  fn: () => void;
}

export function isModalOpen(): boolean {
  if (typeof document === 'undefined') return false;
  return !document.getElementById('modalOverlay')?.classList.contains('hidden');
}

export function drawRobotPortrait(): void {
  if (typeof document === 'undefined') return;
  const c = document.getElementById('modalPortrait') as HTMLCanvasElement | null;
  if (!c) return;
  const g = c.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, 48, 48);
  g.fillStyle = '#0f172a';
  g.fillRect(0, 0, 48, 48);
  g.fillStyle = '#1e293b';
  for (let y = 0; y < 48; y += 6) g.fillRect(0, y, 48, 1);
  g.fillStyle = '#c88a36';
  g.fillRect(10, 4, 4, 14);
  g.fillRect(34, 4, 4, 14);
  g.fillStyle = '#fbbf24';
  g.fillRect(11, 4, 2, 10);
  g.fillRect(35, 4, 2, 10);
  g.fillStyle = '#3c4a59';
  g.fillRect(6, 30, 36, 18);
  g.fillStyle = '#58697a';
  g.fillRect(8, 32, 32, 14);
  g.fillStyle = '#991b1b';
  g.fillRect(10, 27, 28, 8);
  g.fillStyle = '#dc2626';
  g.fillRect(12, 28, 24, 5);
  g.fillStyle = '#eab308';
  g.fillRect(12, 33, 24, 2);
  g.fillStyle = '#1b242e';
  g.fillRect(13, 9, 22, 20);
  g.fillStyle = '#cfd6dc';
  g.fillRect(14, 10, 20, 17);
  g.fillStyle = '#58697a';
  g.fillRect(21, 7, 6, 6);
  g.fillStyle = '#0f172a';
  g.fillRect(15, 16, 18, 6);
  g.fillStyle = '#0891b2';
  g.fillRect(16, 17, 16, 4);
  g.fillStyle = '#22f7e0';
  g.fillRect(18, 18, 12, 2);
  g.fillStyle = '#cffafe';
  g.fillRect(22, 18, 4, 2);
}

export function showSimpleModal(
  title: string,
  badge: string,
  html: string,
  btns: ModalButton[],
  showPortrait = false,
  playUiBlip?: () => void,
): void {
  if (typeof document === 'undefined') return;
  document.getElementById('modalCard')?.classList.remove('modal-card-lg');
  const tEl = document.getElementById('modalTitle');
  const bEl = document.getElementById('modalBadge');
  const bodyEl = document.getElementById('modalBody');
  const listEl = document.getElementById('modalList');
  if (tEl) tEl.innerText = title;
  if (bEl) bEl.innerText = badge;
  if (bodyEl) bodyEl.innerHTML = html;
  if (listEl) {
    listEl.innerHTML = '';
    listEl.classList.remove('modal-list-grid');
  }
  document.getElementById('modalTabs')?.classList.add('hidden');
  const port = document.getElementById('modalPortrait');
  if (port) {
    if (showPortrait) {
      drawRobotPortrait();
      port.classList.remove('hidden');
    } else {
      port.classList.add('hidden');
    }
  }
  const act = document.getElementById('modalActions');
  if (act) {
    act.innerHTML = '';
    btns.forEach((bt) => {
      const el = document.createElement('button');
      el.className = bt.primary ? 'btn-primary' : 'btn-tool';
      el.innerText = bt.label;
      el.onclick = () => {
        playUiBlip?.();
        bt.fn();
      };
      act.appendChild(el);
    });
  }
  document.getElementById('modalOverlay')?.classList.remove('hidden');
}

export function closeModal(): void {
  if (typeof document === 'undefined') return;
  document.getElementById('modalCard')?.classList.remove('modal-card-lg');
  document.getElementById('modalList')?.classList.remove('modal-list-grid');
  document.getElementById('modalOverlay')?.classList.add('hidden');
}

import type { ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';

export default function MobileDrawer({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <Dialog.Root open onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <div className="app-mobile-drawer-layer">
          <Dialog.Backdrop className="app-mobile-drawer-backdrop" />
          <Dialog.Popup id="app-mobile-drawer" className="app-mobile-drawer">
            <div className="app-mobile-drawer__header">
              <Dialog.Title className="app-mobile-drawer__title">工具导航</Dialog.Title>
              <Dialog.Close className="ui-close-button" aria-label="关闭工具导航">
                <span aria-hidden="true">×</span>
              </Dialog.Close>
            </div>
            <div ref={node => node?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' })} className="app-mobile-drawer__body">{children}</div>
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
} from '@fluentui/react-components';
import type { MouseEvent } from 'react';

interface Props {
  title: string;
  question: string;
  confirmLabel: string;
  onConfirm(): void;
  onCancel(): void;
}

/** For the backdrop of a dialog: a click beside the dialog leaves the focus in it, so that Esc keeps working. */
export const backdropKeepingFocus = { onMouseDown: (event: MouseEvent) => event.preventDefault() };

/** Asks before something is done that cannot be undone. Only the buttons and Esc answer it. */
export function ConfirmDialog({ title, question, confirmLabel, onConfirm, onCancel }: Props) {
  return (
    <Dialog
      open
      modalType="alert"
      onOpenChange={(_, data) => {
        if (!data.open) onCancel();
      }}
    >
      <DialogSurface backdrop={backdropKeepingFocus}>
        <DialogBody>
          <DialogTitle>{title}</DialogTitle>
          <DialogContent>{question}</DialogContent>
          <DialogActions>
            <Button appearance="primary" onClick={onConfirm}>
              {confirmLabel}
            </Button>
            <Button onClick={onCancel}>Peruuta</Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

import { Modal as BoardModal, ModalBody, ModalFooter, ModalHeader } from "@/components/base/modal/modal";

// The app's older Modal API (open, onClose, title, width, footer), now drawn
// by BoardUI's Modal: focus is trapped and returned, Escape and the backdrop
// close it, and it fills the screen's width on phones. New code uses BoardUI's
// Modal directly.
function sizeFor(width) {
  if (width <= 440) return "sm";
  if (width <= 520) return "md";
  if (width <= 680) return "lg";
  return "xl";
}

export default function Modal({ open, onClose, title, children, footer, width = 520 }) {
  return (
    <BoardModal isOpen={open} onOpenChange={(o) => !o && onClose()} size={sizeFor(width)} className="bui-scope">
      <ModalHeader title={title} closeLabel="Close" />
      <ModalBody>{children}</ModalBody>
      {footer && <ModalFooter>{footer}</ModalFooter>}
    </BoardModal>
  );
}

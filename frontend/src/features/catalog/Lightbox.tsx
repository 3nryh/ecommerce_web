import { Modal } from '../../components/ui/Modal';

export const Lightbox = ({ src, onClose }: { src: string; onClose: () => void }) => (
  <Modal onClose={onClose}>
    <img src={src} alt="" className="w-full object-contain" />
  </Modal>
);

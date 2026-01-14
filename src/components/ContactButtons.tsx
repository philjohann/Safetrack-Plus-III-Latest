import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
export function ContactButtons() {
  const whatsappNumber = '639171234567';
  const messengerUsername = 'safetrackplus';
  const handleWhatsApp = () => {
    window.open(`https://wa.me/${whatsappNumber}?text=Hi! I need help with SafeTrack Plus III`, '_blank');
  };
  const handleMessenger = () => {
    window.open(`https://m.me/${messengerUsername}`, '_blank');
  };
  return <div className="flex gap-2">
      
      
    </div>;
}
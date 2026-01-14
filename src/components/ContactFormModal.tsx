import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Mail, Send, Loader2, CheckCircle2, Clock, MessageSquare } from 'lucide-react';

interface ContactFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ContactFormModal({ open, onOpenChange }: ContactFormModalProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const handleClose = (openState: boolean) => {
    if (!openState) {
      // Reset success state when closing
      setTimeout(() => {
        setIsSuccess(false);
        setEmail('');
        setName('');
        setMessage('');
      }, 300);
    }
    onOpenChange(openState);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !message) {
      toast({
        title: "Missing Information",
        description: "Please fill in your email and message.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Using Web3Forms - free service with auto-response
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          access_key: '619853a8-2957-4e2d-8c0e-c86968f194ea',
          name: name || 'Not provided',
          email: email,
          message: message,
          subject: `New Contact from ${name || email} - SafeTrack Plus III`,
          from_name: 'SafeTrack Plus III Contact Form',
          // Auto-response to sender
          autoresponse: true,
          autoresponse_subject: 'Thank you for contacting SafeTrack Plus III!',
          autoresponse_from: 'SafeTrack Plus III Support',
          autoresponse_message: `Thank you for contacting SafeTrack Plus III Support!\n\nWe have received your message and our team is on it.\n\nRESPONSE TIMES:\n- Urgent issues: Within 2-4 hours\n- General inquiries: Within 24 hours\n\nSUPPORT HOURS:\nMonday - Saturday: 8:00 AM - 8:00 PM (Philippine Time, GMT+8)\nSunday: 9:00 AM - 5:00 PM (Philippine Time, GMT+8)\n\nFor immediate assistance, you can also reach us via WhatsApp at +63 998 307 9389.\n\nBest regards,\nThe SafeTrack Plus III Support Team\nBy NaviAsia Travel and Tours`
        }),
      });

      const result = await response.json();

      if (result.success) {
        setIsSuccess(true);
      } else {
        throw new Error(result.message || 'Form submission failed');
      }
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast({
        title: "Failed to Send",
        description: "There was an error sending your message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        {isSuccess ? (
          // Success State with Animation
          <div className="py-6 text-center animate-fade-in">
            <div className="mx-auto w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-4 animate-scale-in">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            
            <h3 className="text-xl font-display font-bold text-foreground mb-2">
              Message Sent Successfully!
            </h3>
            
            <p className="text-muted-foreground mb-6">
              Thank you for reaching out. We have sent a confirmation to your email.
            </p>

            <div className="bg-muted/50 rounded-lg p-4 text-left space-y-3 mb-6">
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-sm">Response Times</p>
                  <p className="text-xs text-muted-foreground">Urgent: 2-4 hours • General: Within 24 hours</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <MessageSquare className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-sm">Need Faster Help?</p>
                  <a 
                    href="https://wa.me/639983079389" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-xs text-primary hover:underline"
                  >
                    Message us on WhatsApp →
                  </a>
                </div>
              </div>
            </div>

            <Button onClick={() => handleClose(false)} className="w-full">
              Close
            </Button>
          </div>
        ) : (
          // Form State
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" />
                Contact Support
              </DialogTitle>
              <DialogDescription>
                Send your concerns to support@safetrack-plus.com
              </DialogDescription>
            </DialogHeader>

            <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
              
              <div className="space-y-2">
                <Label htmlFor="name">Name (optional)</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  maxLength={255}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message *</Label>
                <Textarea
                  id="message"
                  name="message"
                  placeholder="How can we help you?"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  required
                  maxLength={1000}
                />
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Message
                  </>
                )}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Copy, Check, QrCode, MessageCircle, Key } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface ShareQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  deviceToken?: string;
  deviceName?: string;
}

export function ShareQRModal({ isOpen, onClose, deviceToken, deviceName }: ShareQRModalProps) {
  const [copied, setCopied] = useState(false);
  const [tokenCopied, setTokenCopied] = useState(false);
  
  // Get the current origin for the install link with token
  const baseUrl = `${window.location.origin}/install-tracker`;
  const installUrl = deviceToken ? `${baseUrl}?token=${deviceToken}` : baseUrl;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopied(true);
      toast({
        title: "Link Copied!",
        description: "Share this link with the person you want to track.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: "Copy Failed",
        description: "Please copy the link manually.",
        variant: "destructive",
      });
    }
  };

  const handleCopyToken = async () => {
    if (!deviceToken) return;
    try {
      await navigator.clipboard.writeText(deviceToken);
      setTokenCopied(true);
      toast({
        title: "Token Copied!",
        description: "They can paste this token in the tracker app.",
      });
      setTimeout(() => setTokenCopied(false), 2000);
    } catch (err) {
      toast({
        title: "Copy Failed",
        description: "Please copy the token manually.",
        variant: "destructive",
      });
    }
  };

  const handleWhatsApp = () => {
    const message = deviceToken 
      ? `Hi! Please install SafeTrack on your phone so I can check your location for safety purposes.\n\n📱 Install link: ${installUrl}\n\n🔑 Or paste this token manually: ${deviceToken}`
      : `Hi! Please install SafeTrack on your phone so I can check your location for safety purposes. Click here to install: ${installUrl}`;
    
    const encodedMessage = encodeURIComponent(message);
    
    // Use api.whatsapp.com which works universally on all platforms
    window.open(`https://api.whatsapp.com/send?text=${encodedMessage}`, '_blank');
  };

  const handleMessenger = () => {
    const message = deviceToken 
      ? `Hi! Please install SafeTrack on your phone: ${installUrl} - Token: ${deviceToken}`
      : `Hi! Please install SafeTrack on your phone: ${installUrl}`;
    
    // Use m.me with ref parameter for better cross-platform support
    // Falls back to facebook.com/sharer for sharing the link
    const encodedLink = encodeURIComponent(installUrl);
    const encodedQuote = encodeURIComponent(message);
    
    // Facebook share dialog works better across platforms than Messenger API
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedLink}&quote=${encodedQuote}`, '_blank', 'width=600,height=400');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-primary" />
            Share Tracker Link
            {deviceName && <span className="text-muted-foreground font-normal">for {deviceName}</span>}
          </DialogTitle>
          <DialogDescription>
            Send this to the person who will install the tracker app on their phone.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="qr" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="qr">QR Code</TabsTrigger>
            <TabsTrigger value="link">Link</TabsTrigger>
            <TabsTrigger value="token">Token</TabsTrigger>
          </TabsList>

          <TabsContent value="qr" className="space-y-4">
            <div className="flex justify-center py-6">
              <div className="p-4 bg-white rounded-2xl shadow-lg">
                <QRCodeSVG
                  value={installUrl}
                  size={200}
                  level="H"
                  includeMargin={true}
                  fgColor="#0c0f14"
                  bgColor="#ffffff"
                />
              </div>
            </div>
            
            <p className="text-center text-sm text-muted-foreground">
              Scan this QR code with the phone camera. The token is included automatically.
            </p>
          </TabsContent>

          <TabsContent value="link" className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={installUrl}
                readOnly
                className="font-mono text-xs"
              />
              <Button variant="outline" size="icon" onClick={handleCopy}>
                {copied ? (
                  <Check className="h-4 w-4 text-success" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button 
                variant="outline" 
                className="flex-col h-auto py-3 hover:bg-[#25D366]/10 hover:border-[#25D366] hover:text-[#25D366]" 
                onClick={handleWhatsApp}
              >
                <MessageCircle className="h-5 w-5 mb-1" />
                <span className="text-xs">WhatsApp</span>
              </Button>
              
              <Button 
                variant="outline" 
                className="flex-col h-auto py-3 hover:bg-[#0084FF]/10 hover:border-[#0084FF] hover:text-[#0084FF]" 
                onClick={handleMessenger}
              >
                <MessageCircle className="h-5 w-5 mb-1" />
                <span className="text-xs">Messenger</span>
              </Button>
            </div>

            <p className="text-center text-sm text-muted-foreground">
              This link includes the registration token automatically.
            </p>
            
            <div className="mt-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300">
              <p className="font-medium mb-1">💡 If sharing doesn't work:</p>
              <ol className="list-decimal list-inside space-y-0.5">
                <li>Copy the link above using the copy button</li>
                <li>Open WhatsApp or Messenger manually</li>
                <li>Paste the link directly in your chat</li>
              </ol>
            </div>
          </TabsContent>

          <TabsContent value="token" className="space-y-4">
            {deviceToken ? (
              <>
                <div className="p-4 rounded-lg bg-muted/50 border border-dashed">
                  <div className="flex items-center gap-2 mb-2">
                    <Key className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">Registration Token</span>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={deviceToken}
                      readOnly
                      className="font-mono text-sm tracking-wider"
                    />
                    <Button variant="outline" size="icon" onClick={handleCopyToken}>
                      {tokenCopied ? (
                        <Check className="h-4 w-4 text-success" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="text-sm text-muted-foreground space-y-2">
                  <p className="font-medium">How to use:</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs">
                    <li>Send the install link or have them visit the tracker page</li>
                    <li>They tap "Register Device"</li>
                    <li>They paste this token and confirm</li>
                  </ol>
                </div>
              </>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Key className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Select a specific device to see its token</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
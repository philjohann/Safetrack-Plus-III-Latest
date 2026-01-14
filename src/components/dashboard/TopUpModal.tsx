import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Wallet, Smartphone, Building2, ArrowLeft, Upload, Calendar, Clock, CheckCircle2, ImagePlus, X, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import gcashQr from '@/assets/gcash-qr.png';
import gotymeQr from '@/assets/gotyme-qr.png';

interface TopUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBalance: number;
  maxBalance: number;
  userId: string;
}

type PaymentMethod = 'gcash' | 'gotyme' | 'bank' | null;
type Step = 'select' | 'instructions' | 'confirm';

const paymentMethods = [
  {
    id: 'gcash' as const,
    name: 'GCash',
    icon: Wallet,
    color: 'bg-[hsl(214,100%,50%)]',
    description: 'Send via GCash',
    accountName: 'SafeTrack Services',
    accountNumber: '0917-XXX-XXXX',
    qrImage: gcashQr,
  },
  {
    id: 'gotyme' as const,
    name: 'GoTyme Bank',
    icon: Smartphone,
    color: 'bg-[hsl(280,70%,50%)]',
    description: 'Transfer via GoTyme',
    accountName: 'PHIL JOHANN COLONGON',
    accountNumber: '........4334',
    qrImage: gotymeQr,
  },
  {
    id: 'bank' as const,
    name: 'Bank Transfer',
    icon: Building2,
    color: 'bg-[hsl(150,60%,40%)]',
    description: 'BDO, BPI, or other banks',
    accountName: 'SafeTrack Services Inc.',
    accountNumber: 'BDO: 0012-3456-7890',
    qrImage: null,
  },
];

const topUpAmounts = [50, 100, 150, 200];
const MAX_BALANCE_CEILING = 1000;

export function TopUpModal({ isOpen, onClose, currentBalance, maxBalance, userId }: TopUpModalProps) {
  const [step, setStep] = useState<Step>('select');
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>(null);
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentDate, setPaymentDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [paymentTime, setPaymentTime] = useState(format(new Date(), 'HH:mm'));
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showScreenshotError, setShowScreenshotError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Calculate max top-up based on the ₱1,000 ceiling
  const remainingToCeiling = MAX_BALANCE_CEILING - currentBalance;
  const maxTopUp = Math.max(0, remainingToCeiling);
  const isAtMaxBalance = currentBalance >= MAX_BALANCE_CEILING;

  const handleAmountSelect = (amount: number) => {
    // Check if this amount would exceed the ceiling
    if (currentBalance + amount > MAX_BALANCE_CEILING) {
      toast({
        title: "Maximum balance reached",
        description: `Top-up of ₱${amount} would exceed the ₱${MAX_BALANCE_CEILING} maximum balance. Your current balance is ₱${currentBalance.toFixed(2)}, you can only add up to ₱${maxTopUp.toFixed(2)}.`,
        variant: "destructive",
      });
      return;
    }
    setSelectedAmount(amount);
  };

  const handleMethodSelect = (methodId: PaymentMethod) => {
    if (!selectedAmount) {
      toast({
        title: "Select amount",
        description: "Please select a top-up amount first.",
        variant: "destructive",
      });
      return;
    }
    setSelectedMethod(methodId);
    setStep('instructions');
  };

  const handleProceedToConfirm = () => {
    setStep('confirm');
  };

  const handleBack = () => {
    if (step === 'confirm') {
      setStep('instructions');
    } else if (step === 'instructions') {
      setStep('select');
      setSelectedMethod(null);
    }
  };

  const handleScreenshotSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file (JPG, PNG, etc.)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    setScreenshot(file);
    setScreenshotPreview(URL.createObjectURL(file));
  };

  const handleRemoveScreenshot = () => {
    setScreenshot(null);
    if (screenshotPreview) {
      URL.revokeObjectURL(screenshotPreview);
      setScreenshotPreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const uploadScreenshot = async (): Promise<string | null> => {
    if (!screenshot) return null;

    setIsUploading(true);
    try {
      const fileExt = screenshot.name.split('.').pop();
      const fileName = `${userId}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('payment-screenshots')
        .upload(fileName, screenshot);

      if (uploadError) throw uploadError;

      // Get the public URL (it's a private bucket, so we use signed URL)
      const { data: urlData } = await supabase.storage
        .from('payment-screenshots')
        .createSignedUrl(fileName, 60 * 60 * 24 * 365); // 1 year

      return urlData?.signedUrl || null;
    } catch (error: any) {
      console.error('Screenshot upload error:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload screenshot. Please try again.",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async () => {
    // Screenshot is required
    if (!screenshot) {
      setShowScreenshotError(true);
      toast({
        title: "Screenshot required",
        description: "Please upload a screenshot of your payment confirmation.",
        variant: "destructive",
      });
      // Auto-hide the error animation after 3 seconds
      setTimeout(() => setShowScreenshotError(false), 3000);
      return;
    }

    if (!selectedAmount || !selectedMethod) return;

    setIsSubmitting(true);
    try {
      // Upload screenshot first if provided
      let screenshotUrl: string | null = null;
      if (screenshot) {
        screenshotUrl = await uploadScreenshot();
      }

      const paymentDateTime = new Date(`${paymentDate}T${paymentTime}`);
      
      // Get user profile for name
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('id', userId)
        .single();
      
      const { error } = await supabase
        .from('payment_submissions')
        .insert({
          user_id: userId,
          reference_number: referenceNumber.trim() || 'N/A',
          amount: selectedAmount,
          payment_method: selectedMethod,
          payment_date: paymentDateTime.toISOString(),
          notes: notes.trim() || null,
          screenshot_url: screenshotUrl,
        });

      if (error) throw error;

      // Send notification to all admins
      const { data: adminRoles } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin');

      if (adminRoles && adminRoles.length > 0) {
        const userName = profile?.full_name || profile?.email || 'A user';
        const methodInfo = paymentMethods.find(m => m.id === selectedMethod);
        
        const notifications = adminRoles.map(admin => ({
          user_id: admin.user_id,
          title: 'New Payment Submission',
          message: `${userName} submitted a ₱${selectedAmount} payment via ${methodInfo?.name || selectedMethod}.${referenceNumber.trim() ? ` Reference: ${referenceNumber.trim()}` : ''}`,
          type: 'payment',
        }));

        await supabase.from('user_notifications').insert(notifications);
      }

      toast({
        title: "Submission successful!",
        description: "Your payment confirmation has been submitted for review. You'll be notified once approved.",
      });
      
      // Reset and close
      resetForm();
      onClose();
    } catch (error: any) {
      console.error('Submit error:', error);
      toast({
        title: "Submission failed",
        description: error.message || "Failed to submit payment confirmation.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setStep('select');
    setSelectedAmount(null);
    setSelectedMethod(null);
    setReferenceNumber('');
    setPaymentDate(format(new Date(), 'yyyy-MM-dd'));
    setPaymentTime(format(new Date(), 'HH:mm'));
    setNotes('');
    handleRemoveScreenshot();
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const selectedMethodInfo = paymentMethods.find(m => m.id === selectedMethod);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            {step !== 'select' && (
              <Button variant="ghost" size="icon" onClick={handleBack} className="h-8 w-8">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <div>
              <DialogTitle className="font-display">
                {step === 'select' && 'Top Up Your Balance'}
                {step === 'instructions' && 'Payment Instructions'}
                {step === 'confirm' && 'Confirm Payment'}
              </DialogTitle>
              <DialogDescription>
                {step === 'select' && `Current: ₱${currentBalance.toFixed(2)} • Max top-up: ₱${maxTopUp.toFixed(2)}`}
                {step === 'instructions' && `Send ₱${selectedAmount} via ${selectedMethodInfo?.name}`}
                {step === 'confirm' && 'Enter your payment details'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Step 1: Amount and Method Selection */}
          {step === 'select' && (
            <>
              {/* Warning if at max balance */}
              {isAtMaxBalance && (
                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
                  <p className="text-sm font-medium text-destructive mb-1">Maximum Balance Reached</p>
                  <p className="text-sm text-muted-foreground">
                    Your current balance of ₱{currentBalance.toFixed(2)} has reached the maximum limit of ₱{MAX_BALANCE_CEILING}. 
                    You cannot top up until your balance decreases.
                  </p>
                </div>
              )}

              <div>
                <p className="text-sm font-medium mb-3">Select Amount</p>
                <div className="grid grid-cols-4 gap-2">
                  {topUpAmounts.map((amount) => {
                    const isDisabled = amount > maxTopUp || isAtMaxBalance;
                    const isSelected = selectedAmount === amount;
                    
                    return (
                      <Button
                        key={amount}
                        variant={isSelected ? 'default' : 'outline'}
                        disabled={isDisabled}
                        className={`font-display ${isSelected ? 'ring-2 ring-primary' : ''}`}
                        onClick={() => handleAmountSelect(amount)}
                      >
                        ₱{amount}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium mb-3">Payment Method</p>
                <div className="space-y-2">
                  {paymentMethods.map((method) => (
                    <Card
                      key={method.id}
                      className={`p-4 cursor-pointer transition-colors ${
                        selectedAmount 
                          ? 'hover:bg-muted/50' 
                          : 'opacity-50 cursor-not-allowed'
                      }`}
                      onClick={() => selectedAmount && handleMethodSelect(method.id)}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`h-10 w-10 rounded-xl ${method.color} flex items-center justify-center`}>
                          <method.icon className="h-5 w-5 text-primary-foreground" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold">{method.name}</p>
                          <p className="text-xs text-muted-foreground">{method.description}</p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground">
                <p className="font-medium text-foreground mb-1">How it works:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Select amount and payment method</li>
                  <li>Send payment using the instructions provided</li>
                  <li>Submit your payment reference for verification</li>
                  <li>Your balance will be credited once approved</li>
                </ol>
              </div>
            </>
          )}

          {/* Step 2: Payment Instructions */}
          {step === 'instructions' && selectedMethodInfo && (
            <>
              <Card className="p-6 bg-muted/30">
                <div className="flex items-center gap-4 mb-4">
                  <div className={`h-12 w-12 rounded-xl ${selectedMethodInfo.color} flex items-center justify-center`}>
                    <selectedMethodInfo.icon className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="font-semibold text-lg">{selectedMethodInfo.name}</p>
                    <p className="text-2xl font-display font-bold text-primary">₱{selectedAmount}</p>
                  </div>
                </div>

                {selectedMethodInfo.qrImage && (
                  <div className="bg-background rounded-lg p-4 mb-4 flex flex-col items-center">
                    <img 
                      src={selectedMethodInfo.qrImage} 
                      alt={`${selectedMethodInfo.name} QR Code`}
                      className="w-40 h-40 object-contain rounded-lg mb-2"
                    />
                    <p className="text-xs text-muted-foreground">Scan QR code to pay</p>
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Account Name</p>
                    <p className="font-semibold">{selectedMethodInfo.accountName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Account Number</p>
                    <p className="font-mono font-semibold">{selectedMethodInfo.accountNumber}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide">Amount to Send</p>
                    <p className="font-mono font-bold text-lg text-primary">₱{selectedAmount?.toFixed(2)}</p>
                  </div>
                </div>
              </Card>

              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400 mb-1">Important:</p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Send the exact amount shown above</li>
                  <li>• Save your reference/transaction number</li>
                  <li>• Take a screenshot of your payment receipt</li>
                </ul>
              </div>

              <Button onClick={handleProceedToConfirm} className="w-full">
                I've Made the Payment
              </Button>
            </>
          )}

          {/* Step 3: Payment Confirmation Form */}
          {step === 'confirm' && (
            <>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reference">Reference Number (Optional)</Label>
                  <Input
                    id="reference"
                    placeholder="Enter transaction/reference number (if available)"
                    value={referenceNumber}
                    onChange={(e) => setReferenceNumber(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    This is the transaction ID from your payment receipt (optional)
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date" className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Payment Date
                    </Label>
                    <Input
                      id="date"
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="time" className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      Payment Time
                    </Label>
                    <Input
                      id="time"
                      type="time"
                      value={paymentTime}
                      onChange={(e) => setPaymentTime(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Additional Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    placeholder="Any additional information..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                  />
                </div>

                {/* Screenshot Upload */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <ImagePlus className="h-4 w-4" />
                    Payment Screenshot <span className="text-destructive">*</span>
                  </Label>
                  
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      handleScreenshotSelect(e);
                      setShowScreenshotError(false);
                    }}
                    className="hidden"
                    id="screenshot-upload"
                  />

                  {!screenshotPreview ? (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all ${
                        showScreenshotError 
                          ? 'border-destructive bg-destructive/10 animate-pulse' 
                          : 'border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30'
                      }`}
                    >
                      <Upload className={`h-8 w-8 mx-auto mb-2 ${showScreenshotError ? 'text-destructive' : 'text-muted-foreground'}`} />
                      <p className={`text-sm font-medium ${showScreenshotError ? 'text-destructive' : ''}`}>
                        Click to upload screenshot
                      </p>
                      <p className={`text-xs mt-1 ${showScreenshotError ? 'text-destructive' : 'text-muted-foreground'}`}>
                        JPG, PNG up to 5MB
                      </p>
                      {showScreenshotError && (
                        <p className="text-xs text-destructive font-medium mt-2 animate-pulse">
                          ⚠️ Screenshot is required!
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="relative">
                      <img
                        src={screenshotPreview}
                        alt="Payment screenshot"
                        className="w-full h-40 object-cover rounded-lg border"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={handleRemoveScreenshot}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Upload a screenshot of your payment confirmation for verification <span className="text-destructive">(Required)</span>
                  </p>
                </div>
              </div>

              <Card className="p-4 bg-muted/30">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                  <div className="flex-1">
                    <p className="font-medium">Payment Summary</p>
                    <p className="text-sm text-muted-foreground">
                      ₱{selectedAmount} via {selectedMethodInfo?.name}
                    </p>
                  </div>
                </div>
              </Card>

              <Button 
                onClick={handleSubmit} 
                className="w-full" 
                disabled={isSubmitting || isUploading}
              >
                {isSubmitting || isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {isUploading ? 'Uploading...' : 'Submitting...'}
                  </>
                ) : (
                  'Submit Payment Confirmation'
                )}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                Your balance will be credited once an admin verifies your payment.
                You'll receive a notification when approved.
              </p>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

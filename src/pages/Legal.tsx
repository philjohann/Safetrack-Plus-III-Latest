import { useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Shield, FileText, Cookie } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const Legal = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'privacy';

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Home
              </Link>
            </Button>
            <h1 className="font-display font-bold text-xl">Legal Information</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 lg:py-12 max-w-4xl">
        <Tabs defaultValue={initialTab} className="space-y-8">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="privacy" className="gap-2">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Privacy Policy</span>
              <span className="sm:hidden">Privacy</span>
            </TabsTrigger>
            <TabsTrigger value="terms" className="gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Terms of Service</span>
              <span className="sm:hidden">Terms</span>
            </TabsTrigger>
            <TabsTrigger value="cookies" className="gap-2">
              <Cookie className="h-4 w-4" />
              <span className="hidden sm:inline">Cookie Policy</span>
              <span className="sm:hidden">Cookies</span>
            </TabsTrigger>
          </TabsList>

          {/* Privacy Policy */}
          <TabsContent value="privacy">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Privacy Policy
                </CardTitle>
                <p className="text-sm text-muted-foreground">Last updated: December 8, 2025</p>
              </CardHeader>
              <CardContent className="prose prose-sm dark:prose-invert max-w-none space-y-6">
                <section>
                  <h3 className="text-lg font-semibold">1. Introduction</h3>
                  <p className="text-muted-foreground">
                    SafeTrack Plus III ("we," "our," or "us") is committed to protecting your privacy and the privacy of the individuals you track using our GPS location tracking service. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application and web platform.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">2. Information We Collect</h3>
                  <div className="space-y-3">
                    <div>
                      <h4 className="font-medium">Personal Information</h4>
                      <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                        <li>Email address and full name during account registration</li>
                        <li>Phone numbers of devices you register for tracking</li>
                        <li>Payment information processed securely through PayMongo</li>
                        <li>Referral information when using our referral program</li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium">Location Data</h4>
                      <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                        <li>Real-time GPS coordinates from tracked devices</li>
                        <li>Location history (retained for 24 hours for trail visualization)</li>
                        <li>Geofence boundaries and breach notifications</li>
                        <li>Reverse-geocoded address information</li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium">Device Information</h4>
                      <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                        <li>Device names and relationship labels you assign</li>
                        <li>Device tokens for secure identification</li>
                        <li>Online/offline status and last update timestamps</li>
                      </ul>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">3. How We Use Your Information</h3>
                  <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                    <li>To provide real-time location tracking services</li>
                    <li>To send geofence breach alerts and notifications</li>
                    <li>To process payments and manage your account balance</li>
                    <li>To display location history and movement trails</li>
                    <li>To administer the referral program and credit bonuses</li>
                    <li>To improve our services and user experience</li>
                    <li>To communicate important service updates</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">4. Consent and Authorized Tracking</h3>
                  <p className="text-muted-foreground">
                    <strong>Important:</strong> SafeTrack Plus III is designed for consensual tracking of family members, team members, co-workers, and tour groups. By installing the tracker application on a device, the device owner explicitly consents to location sharing. It is your responsibility to ensure you have proper authorization before tracking any individual. Unauthorized tracking of individuals without their knowledge or consent may violate local laws and regulations.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">5. Data Retention</h3>
                  <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                    <li>Location history trails are retained for 24 hours</li>
                    <li>Transaction records are kept for accounting purposes</li>
                    <li>Account data is retained until you delete your account</li>
                    <li>You may request deletion of your data at any time</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">6. Data Security</h3>
                  <p className="text-muted-foreground">
                    We implement industry-standard security measures including encrypted data transmission (HTTPS/TLS), secure database storage with row-level security policies, unique device tokens for authentication, and regular security audits. However, no method of electronic transmission is 100% secure, and we cannot guarantee absolute security.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">7. Third-Party Services</h3>
                  <p className="text-muted-foreground">
                    We use the following third-party services: Mapbox for maps and reverse geocoding, PayMongo for payment processing (GCash, GoTyme, QR PH, credit/debit cards), and Supabase for secure data storage and authentication. Each service has its own privacy policy governing data handling.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">8. Your Rights</h3>
                  <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                    <li>Access and review your personal information</li>
                    <li>Correct inaccurate data</li>
                    <li>Delete your account and associated data</li>
                    <li>Withdraw consent for tracking at any time</li>
                    <li>Export your data upon request</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">9. Contact Us</h3>
                  <p className="text-muted-foreground">
                    For privacy-related inquiries or to exercise your rights, contact us at support@safetrackplus.com or call +63 2 8888 8888.
                  </p>
                </section>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Terms of Service */}
          <TabsContent value="terms">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Terms of Service
                </CardTitle>
                <p className="text-sm text-muted-foreground">Last updated: December 8, 2025</p>
              </CardHeader>
              <CardContent className="prose prose-sm dark:prose-invert max-w-none space-y-6">
                <section>
                  <h3 className="text-lg font-semibold">1. Acceptance of Terms</h3>
                  <p className="text-muted-foreground">
                    By accessing or using SafeTrack Plus III, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our service. We reserve the right to modify these terms at any time, and your continued use constitutes acceptance of any changes.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">2. Service Description</h3>
                  <p className="text-muted-foreground">
                    SafeTrack Plus III is a GPS location tracking platform that enables users to monitor the real-time location of registered devices. The service includes live map viewing, location history trails, geofence alerts, and multi-device management for tracking family members, classmates, co-workers, church mates, friends, and tour groups.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">3. Account Registration</h3>
                  <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                    <li>You must provide accurate and complete registration information</li>
                    <li>You are responsible for maintaining the security of your account</li>
                    <li>Each account can track a maximum of 16 registered devices</li>
                    <li>New accounts receive a 100 peso welcome bonus</li>
                    <li>You may not share or transfer your account to others</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">4. Prepaid Credit System</h3>
                  <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                    <li>Location inquiries cost ₱0.99 per request, deducted from your balance</li>
                    <li>Maximum account balance is 200 pesos</li>
                    <li>Top-ups are available via GCash, GoTyme, QR PH, and credit/debit cards</li>
                    <li>Credits are non-refundable and non-transferable</li>
                    <li>Unused credits do not expire while your account remains active</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">5. Referral Program</h3>
                  <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                    <li>Earn 15 pesos in credits for each successful referral</li>
                    <li>Maximum of 30 referrals per account</li>
                    <li>Referred users must complete registration to qualify</li>
                    <li>Abuse of the referral system may result in account suspension</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">6. Acceptable Use</h3>
                  <p className="text-muted-foreground">You agree NOT to:</p>
                  <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                    <li>Track individuals without their explicit consent</li>
                    <li>Use the service for stalking, harassment, or illegal surveillance</li>
                    <li>Attempt to reverse-engineer or exploit the platform</li>
                    <li>Share device tokens or registration links publicly</li>
                    <li>Create multiple accounts to abuse bonuses or referrals</li>
                    <li>Use the service for any unlawful purpose</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">7. Consent Requirements</h3>
                  <p className="text-muted-foreground">
                    <strong>Critical:</strong> You must obtain explicit consent from any individual before tracking their location. The installation of the tracker app on a device constitutes consent by the device owner. You are solely responsible for ensuring compliance with all applicable privacy laws, including but not limited to the Data Privacy Act of 2012 (Republic Act No. 10173) in the Philippines.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">8. Service Availability</h3>
                  <p className="text-muted-foreground">
                    We strive to maintain 99.9% uptime but do not guarantee uninterrupted service. Location accuracy depends on device GPS capabilities, network connectivity, and environmental factors. We are not liable for tracking failures, delayed updates, or inaccurate location data caused by factors beyond our control.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">9. Limitation of Liability</h3>
                  <p className="text-muted-foreground">
                    SafeTrack Plus III is provided "as is" without warranties of any kind. We shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the service. Our total liability shall not exceed the amount you paid for the service in the preceding 12 months.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">10. Termination</h3>
                  <p className="text-muted-foreground">
                    We reserve the right to suspend or terminate your account for violation of these terms, suspicious activity, or at our discretion. Upon termination, your access to tracking data will be immediately revoked, and any remaining credits will be forfeited.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">11. Governing Law</h3>
                  <p className="text-muted-foreground">
                    These terms are governed by the laws of the Republic of the Philippines. Any disputes shall be resolved in the courts of Iloilo City, Philippines.
                  </p>
                </section>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cookie Policy */}
          <TabsContent value="cookies">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cookie className="h-5 w-5 text-primary" />
                  Cookie Policy
                </CardTitle>
                <p className="text-sm text-muted-foreground">Last updated: December 8, 2025</p>
              </CardHeader>
              <CardContent className="prose prose-sm dark:prose-invert max-w-none space-y-6">
                <section>
                  <h3 className="text-lg font-semibold">1. What Are Cookies?</h3>
                  <p className="text-muted-foreground">
                    Cookies are small text files stored on your device when you visit our website or use our application. They help us provide you with a better experience by remembering your preferences, keeping you signed in, and understanding how you use our service.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">2. Types of Cookies We Use</h3>
                  <div className="space-y-3">
                    <div>
                      <h4 className="font-medium">Essential Cookies</h4>
                      <p className="text-muted-foreground">
                        Required for the platform to function. These include authentication tokens that keep you logged in, session identifiers for security, and CSRF protection tokens. You cannot opt out of these cookies.
                      </p>
                    </div>
                    <div>
                      <h4 className="font-medium">Functional Cookies</h4>
                      <p className="text-muted-foreground">
                        Enhance your experience by remembering your preferences such as notification tone settings (stored in localStorage), geofence configuration preferences, map view settings and downloaded offline areas, and language and display preferences.
                      </p>
                    </div>
                    <div>
                      <h4 className="font-medium">Analytics Cookies</h4>
                      <p className="text-muted-foreground">
                        Help us understand how users interact with our platform. We use anonymized analytics to identify popular features and usage patterns, improve app performance and load times, and fix bugs and optimize user flows.
                      </p>
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">3. Local Storage</h3>
                  <p className="text-muted-foreground">
                    In addition to cookies, we use browser localStorage to store notification preferences (tone, volume, duration) per device, offline map data for areas you download, and PWA installation preferences for the tracker app.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">4. Third-Party Cookies</h3>
                  <p className="text-muted-foreground">
                    Our platform integrates with third-party services that may set their own cookies:
                  </p>
                  <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                    <li><strong>Mapbox:</strong> For map rendering and location services</li>
                    <li><strong>PayMongo:</strong> For secure payment processing</li>
                    <li><strong>Supabase:</strong> For authentication and data storage</li>
                  </ul>
                  <p className="text-muted-foreground mt-2">
                    Each service operates under its own cookie policy. We encourage you to review their respective privacy and cookie policies.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">5. Managing Cookies</h3>
                  <p className="text-muted-foreground">
                    You can control cookies through your browser settings. Most browsers allow you to view, delete, and block cookies from specific or all websites. However, blocking essential cookies will prevent you from using SafeTrack Plus III.
                  </p>
                  <div className="mt-3">
                    <h4 className="font-medium">Browser Cookie Settings:</h4>
                    <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                      <li>Chrome: Settings → Privacy and Security → Cookies</li>
                      <li>Firefox: Options → Privacy & Security → Cookies</li>
                      <li>Safari: Preferences → Privacy → Cookies</li>
                      <li>Edge: Settings → Cookies and Site Permissions</li>
                    </ul>
                  </div>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">6. Cookie Duration</h3>
                  <ul className="list-disc pl-5 text-muted-foreground space-y-1">
                    <li><strong>Session cookies:</strong> Deleted when you close your browser</li>
                    <li><strong>Authentication cookies:</strong> Persist for 7 days or until logout</li>
                    <li><strong>Preference cookies:</strong> Persist until manually cleared</li>
                    <li><strong>Offline map data:</strong> Persists until you delete it</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">7. Updates to This Policy</h3>
                  <p className="text-muted-foreground">
                    We may update this Cookie Policy periodically. Changes will be posted on this page with an updated revision date. Continued use of the platform after changes constitutes acceptance of the updated policy.
                  </p>
                </section>

                <section>
                  <h3 className="text-lg font-semibold">8. Contact Us</h3>
                  <p className="text-muted-foreground">
                    If you have questions about our use of cookies, please contact us at support@safetrackplus.com.
                  </p>
                </section>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Back Button */}
        <div className="mt-8 flex justify-center">
          <Button variant="outline" asChild>
            <Link to="/">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Return to Home
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
};

export default Legal;
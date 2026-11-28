import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { config } from "@/lib/config";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [canResend, setCanResend] = useState(true);

  useEffect(() => {
    // Check if user came from email confirmation
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('confirmed') === 'true') {
      toast({
        title: "Email verified",
        description: "Your college email has been confirmed. You can now log in to BU_Basket.",
      });
      // Clear the URL parameter
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Countdown timer effect
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
    } else if (countdown === 0 && !canResend) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [countdown, canResend]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        toast({
          title: "Welcome back!",
          description: "You're now logged in.",
        });
        navigate("/", { replace: true });
      }
      
      if (event === 'TOKEN_REFRESHED' && session?.user) {
        // Email confirmed via link, redirect to main page
        toast({
          title: "Email verified!",
          description: "Your college email has been confirmed. Welcome to BU_Basket!",
        });
        navigate("/", { replace: true });
      }
    });
    
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        navigate("/", { replace: true });
      }
    });
    
    return () => subscription.unsubscribe();
  }, [navigate]);

  const isCollegeEmail = (val: string) => config.isCollegeEmail(val);

  const sendOTP = async () => {
    if (!isCollegeEmail(email)) {
      toast({
        title: "Use your college email",
        description: `Only addresses ending with @${config.collegeEmailDomain} are allowed.`,
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // Check rate limiting
      const { data: rateLimitOk } = await supabase.rpc('check_otp_rate_limit', { 
        user_email: email.trim() 
      });
      
      if (!rateLimitOk) {
        toast({
          title: "Rate Limit Exceeded",
          description: "Too many OTP requests. Please wait 60 seconds before trying again.",
          variant: "destructive",
        });
        setLoading(false);
        setCountdown(60);
        setCanResend(false);
        return;
      }

      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: config.emailRedirectUrl,
          data: {
            display_name: email.split('@')[0],
            college_email: email,
            college_domain: 'bennett.edu.in'
          }
        }
      });
      
      if (error) throw error;
      
      setOtpSent(true);
      setCountdown(60);
      setCanResend(false);
      toast({
        title: "Code sent",
        description: "Check your college email for the 6-digit verification code.",
      });
    } catch (err: unknown) {
      toast({
        title: "Error sending OTP",
        description: err instanceof Error ? err.message : "Failed to send verification code.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast({
        title: "Invalid OTP",
        description: "Please enter the complete 6-digit code.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'email'
      });
      
      if (error) throw error;
      
      if (data.session?.user) {
        toast({
          title: "Welcome",
          description: "You're now logged in.",
        });
        navigate("/", { replace: true });
      }
    } catch (err: unknown) {
      toast({
        title: "Invalid code",
        description: err instanceof Error ? err.message : "Please check your code and try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setOtpSent(false);
    setOtp("");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Helmet>
        <title>Login — BU_Basket | Student Marketplace Access</title>
        <meta name="description" content="Login to BU_Basket with your @bennett.edu.in email. Secure OTP verification for verified students only. Access campus marketplace safely." />
        <meta name="keywords" content="BU login, student login, college email verification, OTP login, secure marketplace" />
        <link rel="canonical" href="https://bu-basket.com/login" />
        <meta property="og:title" content="Login to BU_Basket" />
        <meta property="og:description" content="Access BU's trusted student marketplace with your college email." />
        <meta property="og:image" content="https://bu-basket.com/sweet.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://bu-basket.com/sweet.png" />
      </Helmet>
      <Navbar />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-12">
        <div className="rounded-2xl border bg-card p-6 sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="mb-2 text-2xl font-extrabold">
              {!otpSent ? "Welcome to " : "Verify your "}
              <span className="text-gradient-primary">{!otpSent ? "BU_Basket" : "email"}</span>
            </h1>
            <p className="break-words text-sm text-muted-foreground">
              {!otpSent
                ? `Sign in with your @${config.collegeEmailDomain} email`
                : `Enter the code sent to ${email}`}
            </p>
          </div>

          {!otpSent ? (
            <form onSubmit={(e) => { e.preventDefault(); sendOTP(); }} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">College email</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder={`you@${config.collegeEmailDomain}`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  pattern={`.*@${config.collegeEmailDomain.replace('.', '\\.')}`}
                  className="h-11 text-base"
                />
              </div>
              <Button type="submit" className="h-11 w-full text-base font-semibold" disabled={loading}>
                {loading && <Loader2 className="animate-spin" />}
                {loading ? "Sending code" : "Send code"}
              </Button>
            </form>
          ) : (
            <form onSubmit={verifyOTP} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp" className="block text-center">6-digit code</Label>
                <div className="flex justify-center">
                  <InputOTP id="otp" value={otp} onChange={setOtp} maxLength={6} autoFocus>
                    <InputOTPGroup>
                      {[0, 1, 2, 3, 4, 5].map((index) => (
                        <InputOTPSlot key={index} index={index} className="h-12 w-11 text-lg font-bold" />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>
              <Button type="submit" className="h-11 w-full text-base font-semibold" disabled={loading || otp.length !== 6}>
                {loading && <Loader2 className="animate-spin" />}
                {loading ? "Verifying" : "Sign in"}
              </Button>
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={handleBack} className="flex-1">
                  Back
                </Button>
                <Button type="button" variant="outline" onClick={sendOTP} disabled={loading || !canResend} className="flex-1">
                  {canResend ? "Resend code" : `Resend in ${countdown}s`}
                </Button>
              </div>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          By signing in, you agree to our terms of service
        </p>
      </main>
      <Footer />
    </div>
  );
};

export default Login;
